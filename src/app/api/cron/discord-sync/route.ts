import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseDiscordMessage } from "@/lib/discord-parser";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DISCORD_API = "https://discord.com/api/v10";
const MAX_PAGES_PER_HOUSEHOLD = 10; // 10 x 100 = up to 1000 backlog messages per run

type DiscordMessage = {
  id: string;
  content: string;
  timestamp: string;
  author: { id: string; bot?: boolean };
};

type SyncOutcome = {
  householdId: string;
  imported: number;
  skippedUnlinked: number;
  skippedUnparsed: number;
  error?: string;
};

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false; // fail closed: refuse to run an unsecured sync job
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

async function fetchNewMessages(channelId: string, after: string | null): Promise<DiscordMessage[]> {
  const botToken = process.env.DISCORD_BOT_TOKEN;
  if (!botToken) throw new Error("DISCORD_BOT_TOKEN is not configured");

  const collected: DiscordMessage[] = [];
  let cursor = after;

  for (let page = 0; page < MAX_PAGES_PER_HOUSEHOLD; page++) {
    const url = new URL(`${DISCORD_API}/channels/${channelId}/messages`);
    url.searchParams.set("limit", "100");
    if (cursor) url.searchParams.set("after", cursor);

    const res = await fetch(url, {
      headers: { Authorization: `Bot ${botToken}` },
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`Discord API ${res.status}: ${await res.text()}`);
    }

    const batch = (await res.json()) as DiscordMessage[];
    if (batch.length === 0) break;

    collected.push(...batch);

    // Discord returns newest-first; the next page's "after" cursor must be the
    // highest id seen so far, not the last element in this batch's array order.
    const highest = batch.reduce((max, m) => (BigInt(m.id) > BigInt(max) ? m.id : max), batch[0].id);
    cursor = highest;

    if (batch.length < 100) break;
  }

  return collected;
}

function toOccurredOn(isoTimestamp: string): string {
  // Store the date as the household's own local (KST) calendar day, not UTC.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(isoTimestamp));
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  const { data: households, error: householdsError } = await admin
    .from("households")
    .select("id, discord_channel_id, discord_last_message_id")
    .not("discord_channel_id", "is", null);

  if (householdsError) {
    return NextResponse.json({ error: householdsError.message }, { status: 500 });
  }

  const outcomes: SyncOutcome[] = [];

  for (const household of households ?? []) {
    const outcome: SyncOutcome = {
      householdId: household.id,
      imported: 0,
      skippedUnlinked: 0,
      skippedUnparsed: 0,
    };

    try {
      const { data: members } = await admin
        .from("profiles")
        .select("id, discord_user_id")
        .eq("household_id", household.id)
        .not("discord_user_id", "is", null);

      const userIdByDiscordId = new Map((members ?? []).map((m) => [m.discord_user_id as string, m.id]));

      const messages = await fetchNewMessages(household.discord_channel_id!, household.discord_last_message_id);
      // Oldest first, so we import in the order they were posted.
      messages.sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1));

      let latestProcessedId: string | null = household.discord_last_message_id;

      for (const message of messages) {
        latestProcessedId = message.id;

        if (message.author.bot) continue;

        const userId = userIdByDiscordId.get(message.author.id);
        if (!userId) {
          outcome.skippedUnlinked++;
          continue;
        }

        const parsed = parseDiscordMessage(message.content);
        if (!parsed) {
          outcome.skippedUnparsed++;
          continue;
        }

        const { error: insertError } = await admin.from("transactions").insert({
          household_id: household.id,
          user_id: userId,
          type: parsed.type,
          amount: parsed.amount,
          category: parsed.category,
          memo: parsed.memo,
          occurred_on: toOccurredOn(message.timestamp),
          source: "discord",
          source_message_id: message.id,
        });

        if (insertError) {
          // 23505 = unique_violation — this message was already imported in a
          // previous (possibly interrupted) run. Anything else is a real failure.
          if (insertError.code !== "23505") throw insertError;
        } else {
          outcome.imported++;
        }
      }

      if (latestProcessedId !== household.discord_last_message_id) {
        await admin
          .from("households")
          .update({ discord_last_message_id: latestProcessedId })
          .eq("id", household.id);
      }
    } catch (err) {
      outcome.error = err instanceof Error ? err.message : String(err);
    }

    outcomes.push(outcome);
  }

  return NextResponse.json({ synced: outcomes.length, outcomes });
}

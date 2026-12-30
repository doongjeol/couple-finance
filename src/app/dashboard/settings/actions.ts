"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { DISCORD_ID_PATTERN } from "@/lib/constants";

export async function setHouseholdDiscordChannel(formData: FormData) {
  const raw = String(formData.get("discord_channel_id") || "").trim();
  const channelId = raw ? raw : null;

  if (channelId && !DISCORD_ID_PATTERN.test(channelId)) {
    throw new Error("채널 ID 형식이 올바르지 않습니다. 숫자만 입력해주세요.");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_household_discord_channel", { channel_id: channelId });
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/settings");
}

export async function setMyDiscordUserId(formData: FormData) {
  const raw = String(formData.get("discord_user_id") || "").trim();
  const discordId = raw ? raw : null;

  if (discordId && !DISCORD_ID_PATTERN.test(discordId)) {
    throw new Error("디스코드 사용자 ID 형식이 올바르지 않습니다. 숫자만 입력해주세요.");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_my_discord_user_id", { discord_id: discordId });
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/settings");
}

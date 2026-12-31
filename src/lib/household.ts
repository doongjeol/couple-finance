import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type HouseholdMember = {
  id: string;
  displayName: string | null;
  email: string | null;
  isMe: boolean;
};

export type HouseholdContext = {
  userId: string;
  householdId: string;
  inviteCode: string;
  me: HouseholdMember;
  partner: HouseholdMember | null;
};

// Deduped per request: the layout and every page under it call this (and
// getCurrentUser), so without cache() each navigation re-ran the same
// getUser/profile/household round trips twice.
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/**
 * Null when the signed-in user hasn't created or joined a household yet —
 * callers should fall back to the "create/join a space" prompt in that case.
 */
export const getHouseholdContext = cache(async (): Promise<HouseholdContext | null> => {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("household_id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("[getHouseholdContext] profile query error", user.id, profileError);
  }
  if (!profile?.household_id) {
    console.error("[getHouseholdContext] no household_id", user.id, JSON.stringify(profile));
    return null;
  }

  const [{ data: household }, { data: members }] = await Promise.all([
    supabase.from("households").select("invite_code").eq("id", profile.household_id).single(),
    supabase.from("profiles").select("id, display_name").eq("household_id", profile.household_id),
  ]);

  const toMember = (m: { id: string; display_name: string | null }): HouseholdMember => ({
    id: m.id,
    displayName: m.display_name,
    email: m.id === user.id ? (user.email ?? null) : null,
    isMe: m.id === user.id,
  });

  const me = (members ?? []).find((m) => m.id === user.id);
  const partnerRow = (members ?? []).find((m) => m.id !== user.id);

  return {
    userId: user.id,
    householdId: profile.household_id,
    inviteCode: household?.invite_code ?? "",
    me: me ? toMember(me) : { id: user.id, displayName: null, email: user.email ?? null, isMe: true },
    partner: partnerRow ? toMember(partnerRow) : null,
  };
});

export function memberLabel(member: HouseholdMember): string {
  return member.displayName || member.email || "나";
}

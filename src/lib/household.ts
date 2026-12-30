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

/**
 * Null when the signed-in user hasn't created or joined a household yet —
 * callers should fall back to the "create/join a space" prompt in that case.
 */
export async function getHouseholdContext(): Promise<HouseholdContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("household_id")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.household_id) return null;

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
}

export function memberLabel(member: HouseholdMember): string {
  return member.displayName || member.email || "나";
}

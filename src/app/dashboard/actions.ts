"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  CATEGORIES,
  DATE_PATTERN,
  INVITE_CODE_PATTERN,
  MAX_AMOUNT,
  MAX_LABEL_LENGTH,
  MAX_MEMO_LENGTH,
  UUID_PATTERN,
} from "@/lib/constants";

export async function createHousehold() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("로그인이 필요합니다.");

  // Runs as a SECURITY DEFINER function in Postgres — creates the household
  // and attaches the caller's profile to it atomically. There is no direct
  // INSERT policy on households/profiles, so this RPC is the only way in.
  const { error } = await supabase.rpc("create_household");
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard");
}

export async function joinHousehold(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim();
  if (!INVITE_CODE_PATTERN.test(code)) {
    throw new Error("초대 코드 형식이 올바르지 않습니다.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("로그인이 필요합니다.");

  const { error } = await supabase.rpc("join_household", { code });
  if (error) throw new Error("유효하지 않은 초대 코드입니다.");

  revalidatePath("/dashboard");
}

export async function addTransaction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("로그인이 필요합니다.");

  const { data: profile } = await supabase
    .from("profiles")
    .select("household_id")
    .eq("id", user.id)
    .single();

  if (!profile?.household_id) throw new Error("먼저 가계부 스페이스를 만들어주세요.");

  const type = String(formData.get("type"));
  const amount = Number(formData.get("amount"));
  const category = String(formData.get("category") || "기타");
  const memo = String(formData.get("memo") || "").trim().slice(0, MAX_MEMO_LENGTH);
  const occurredOn = String(formData.get("occurred_on") || "");

  if (!["income", "expense"].includes(type)) {
    throw new Error("거래 유형이 올바르지 않습니다.");
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
    throw new Error("금액을 확인해주세요.");
  }
  if (!(CATEGORIES as readonly string[]).includes(category)) {
    throw new Error("카테고리가 올바르지 않습니다.");
  }
  if (occurredOn && !DATE_PATTERN.test(occurredOn)) {
    throw new Error("날짜 형식이 올바르지 않습니다.");
  }

  // user_id/household_id are also re-checked by the "household members can
  // insert transactions" RLS policy — this isn't the only line of defense.
  const { error } = await supabase.from("transactions").insert({
    household_id: profile.household_id,
    user_id: user.id,
    type,
    amount,
    category,
    memo,
    occurred_on: occurredOn || new Date().toISOString().slice(0, 10),
  });

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard");
}

export async function updateDisplayName(formData: FormData) {
  const name = String(formData.get("display_name") || "").trim().slice(0, MAX_LABEL_LENGTH);
  if (!name) throw new Error("이름을 입력해주세요.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_display_name", { name });
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard", "layout");
}

export async function deleteTransaction(id: string) {
  if (!UUID_PATTERN.test(id)) throw new Error("잘못된 요청입니다.");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("로그인이 필요합니다.");

  // RLS ("household members can delete transactions") still scopes this to
  // the caller's own household even if a malicious id for another
  // household were ever passed in.
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard");
}

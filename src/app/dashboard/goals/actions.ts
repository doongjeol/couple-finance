"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { DATE_PATTERN, MAX_LABEL_LENGTH, MAX_MEMO_LENGTH, MAX_NET_WORTH_AMOUNT, UUID_PATTERN } from "@/lib/constants";

export async function addGoal(formData: FormData) {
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

  const name = String(formData.get("name") || "").trim().slice(0, MAX_LABEL_LENGTH);
  const targetAmount = Number(formData.get("target_amount"));
  const currentAmount = Number(formData.get("current_amount") || 0);
  const targetDate = String(formData.get("target_date") || "");
  const memo = String(formData.get("memo") || "").trim().slice(0, MAX_MEMO_LENGTH);

  if (!name) throw new Error("목표명을 입력해주세요.");
  if (!Number.isFinite(targetAmount) || targetAmount <= 0 || targetAmount > MAX_NET_WORTH_AMOUNT) {
    throw new Error("목표 금액을 확인해주세요.");
  }
  if (!Number.isFinite(currentAmount) || currentAmount < 0 || currentAmount > MAX_NET_WORTH_AMOUNT) {
    throw new Error("현재 금액을 확인해주세요.");
  }
  if (targetDate && !DATE_PATTERN.test(targetDate)) {
    throw new Error("날짜 형식이 올바르지 않습니다.");
  }

  const { error } = await supabase.from("savings_goals").insert({
    household_id: profile.household_id,
    user_id: user.id,
    name,
    target_amount: targetAmount,
    current_amount: currentAmount,
    target_date: targetDate || null,
    memo: memo || null,
  });

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/goals");
}

export async function updateGoalProgress(formData: FormData) {
  const id = String(formData.get("id") || "");
  if (!UUID_PATTERN.test(id)) throw new Error("잘못된 요청입니다.");

  const currentAmount = Number(formData.get("current_amount"));
  if (!Number.isFinite(currentAmount) || currentAmount < 0 || currentAmount > MAX_NET_WORTH_AMOUNT) {
    throw new Error("현재 금액을 확인해주세요.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("savings_goals")
    .update({ current_amount: currentAmount })
    .eq("id", id);

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/goals");
}

export async function deleteGoal(id: string) {
  if (!UUID_PATTERN.test(id)) throw new Error("잘못된 요청입니다.");

  const supabase = await createClient();
  const { error } = await supabase.from("savings_goals").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/goals");
}

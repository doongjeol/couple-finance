"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { BUDGET_CATEGORIES, MAX_AMOUNT, MAX_LABEL_LENGTH, UUID_PATTERN } from "@/lib/constants";

async function requireHouseholdId(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data: profile } = await supabase
    .from("profiles")
    .select("household_id")
    .eq("id", userId)
    .single();

  if (!profile?.household_id) throw new Error("먼저 가계부 스페이스를 만들어주세요.");
  return profile.household_id as string;
}

export async function addFixedItem(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("로그인이 필요합니다.");

  const householdId = await requireHouseholdId(supabase, user.id);

  const type = String(formData.get("type"));
  const label = String(formData.get("label") || "").trim().slice(0, MAX_LABEL_LENGTH);
  const amount = Number(formData.get("amount"));

  if (!["income", "expense"].includes(type)) throw new Error("유형을 확인해주세요.");
  if (!label) throw new Error("항목명을 입력해주세요.");
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
    throw new Error("금액을 확인해주세요.");
  }

  const { error } = await supabase.from("fixed_items").insert({
    household_id: householdId,
    user_id: user.id,
    type,
    label,
    amount,
  });

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/budget");
  revalidatePath("/dashboard");
}

export async function deleteFixedItem(id: string) {
  if (!UUID_PATTERN.test(id)) throw new Error("잘못된 요청입니다.");

  const supabase = await createClient();
  const { error } = await supabase.from("fixed_items").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/budget");
  revalidatePath("/dashboard");
}

export async function setBudget(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("로그인이 필요합니다.");

  const householdId = await requireHouseholdId(supabase, user.id);

  const category = String(formData.get("category") || "");
  const monthlyAmount = Number(formData.get("monthly_amount"));

  if (!(BUDGET_CATEGORIES as readonly string[]).includes(category)) {
    throw new Error("카테고리가 올바르지 않습니다.");
  }
  if (!Number.isFinite(monthlyAmount) || monthlyAmount < 0 || monthlyAmount > MAX_AMOUNT) {
    throw new Error("예산 금액을 확인해주세요.");
  }

  const { error } = await supabase
    .from("budgets")
    .upsert(
      { household_id: householdId, user_id: user.id, category, monthly_amount: monthlyAmount },
      { onConflict: "user_id,category" }
    );

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/budget");
  revalidatePath("/dashboard");
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { MAX_ANNUAL_AMOUNT } from "@/lib/constants";

function parseRatePercent(formData: FormData, field: string): number {
  const value = Number(formData.get(field));
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error("비율은 0~100 사이로 입력해주세요.");
  }
  return value / 100;
}

function parseAmount(formData: FormData, field: string, required = false): number {
  const raw = formData.get(field);
  const value = Number(raw ?? 0);
  if (required && (!Number.isFinite(value) || value <= 0)) {
    throw new Error("금액을 확인해주세요.");
  }
  if (!Number.isFinite(value) || value < 0 || value > MAX_ANNUAL_AMOUNT) {
    throw new Error("금액을 확인해주세요.");
  }
  return value;
}

export async function upsertTaxTracker(formData: FormData) {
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

  const year = Number(formData.get("year"));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    throw new Error("연도를 확인해주세요.");
  }

  const payload = {
    household_id: profile.household_id,
    user_id: user.id,
    year,
    annual_salary: parseAmount(formData, "annual_salary"),
    threshold_rate: parseRatePercent(formData, "threshold_rate"),
    credit_rate: parseRatePercent(formData, "credit_rate"),
    check_cash_rate: parseRatePercent(formData, "check_cash_rate"),
    basic_limit: parseAmount(formData, "basic_limit"),
    marginal_tax_rate: parseRatePercent(formData, "marginal_tax_rate"),
    medical_threshold_rate: parseRatePercent(formData, "medical_threshold_rate"),
    medical_rate: parseRatePercent(formData, "medical_rate"),
    credit_usage: parseAmount(formData, "credit_usage"),
    check_cash_usage: parseAmount(formData, "check_cash_usage"),
    medical_usage: parseAmount(formData, "medical_usage"),
  };

  const { error } = await supabase.from("tax_trackers").upsert(payload, { onConflict: "user_id,year" });
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/tax");
}

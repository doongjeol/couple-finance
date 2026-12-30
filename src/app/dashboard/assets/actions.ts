"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  ASSET_CATEGORIES,
  LIABILITY_CATEGORIES,
  MAX_NET_WORTH_AMOUNT,
  UUID_PATTERN,
} from "@/lib/constants";

export async function addNetWorthItem(formData: FormData) {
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

  const kind = String(formData.get("kind"));
  const category = String(formData.get("category") || "");
  const amount = Number(formData.get("amount"));

  if (!["asset", "liability"].includes(kind)) throw new Error("종류를 확인해주세요.");

  const allowedCategories = kind === "asset" ? ASSET_CATEGORIES : LIABILITY_CATEGORIES;
  if (!(allowedCategories as readonly string[]).includes(category)) {
    throw new Error("분류가 올바르지 않습니다.");
  }
  if (!Number.isFinite(amount) || amount < 0 || amount > MAX_NET_WORTH_AMOUNT) {
    throw new Error("금액을 확인해주세요.");
  }

  const { error } = await supabase.from("net_worth_items").insert({
    household_id: profile.household_id,
    user_id: user.id,
    kind,
    category,
    amount,
  });

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/assets");
  revalidatePath("/dashboard");
}

export async function deleteNetWorthItem(id: string) {
  if (!UUID_PATTERN.test(id)) throw new Error("잘못된 요청입니다.");

  const supabase = await createClient();
  const { error } = await supabase.from("net_worth_items").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/assets");
  revalidatePath("/dashboard");
}

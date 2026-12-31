"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { parseBankSaladRows } from "@/lib/banksalad-parser";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function importBankSalad(formData: FormData) {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("파일을 선택해주세요.");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("파일이 너무 큽니다 (최대 10MB).");
  }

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

  const buffer = Buffer.from(await file.arrayBuffer());
  const rows = parseBankSaladRows(buffer);

  if (rows.length === 0) {
    throw new Error("가져올 거래 내역이 없습니다. 파일 형식을 확인해주세요.");
  }

  // Re-uploading the same export is a no-op: the unique (household_id,
  // source_message_id) index silently skips rows already imported.
  const { error, count } = await supabase
    .from("transactions")
    .upsert(
      rows.map((r) => ({
        household_id: profile.household_id,
        user_id: user.id,
        type: r.type,
        amount: r.amount,
        category: "기타",
        memo: r.memo,
        occurred_on: r.occurredOn,
        source: "banksalad",
        source_message_id: r.sourceMessageId,
      })),
      { onConflict: "household_id,source_message_id", ignoreDuplicates: true, count: "exact" },
    );

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard");

  return { imported: count ?? rows.length, total: rows.length };
}

import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { addTransaction, deleteTransaction } from "../actions";
import { CATEGORIES, CATEGORY_ICONS, MAX_AMOUNT, MAX_MEMO_LENGTH } from "@/lib/constants";
import { getHouseholdContext, memberLabel } from "@/lib/household";

export default async function TransactionsPage() {
  const household = await getHouseholdContext();

  if (!household) {
    return (
      <p className="text-sm text-neutral-500">
        먼저{" "}
        <Link href="/dashboard" className="underline">
          대시보드
        </Link>
        에서 가계부 스페이스를 만들어주세요.
      </p>
    );
  }

  const supabase = await createClient();
  const { data: transactions } = await supabase
    .from("transactions")
    .select("id, user_id, type, amount, category, memo, occurred_on")
    .eq("household_id", household.householdId)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });

  const members = [household.me, ...(household.partner ? [household.partner] : [])];
  const labelOf = (userId: string) => memberLabel(members.find((m) => m.id === userId) ?? household.me);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">거래 내역</h2>

      <form
        action={addTransaction}
        className="grid grid-cols-2 gap-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800 sm:max-w-lg"
      >
        <select
          name="type"
          defaultValue="expense"
          className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        >
          <option value="expense">지출</option>
          <option value="income">수입</option>
        </select>

        <input
          name="amount"
          type="number"
          min={1}
          max={MAX_AMOUNT}
          required
          placeholder="금액"
          className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        />

        <select
          name="category"
          defaultValue="기타"
          className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_ICONS[c]} {c}
            </option>
          ))}
        </select>

        <input
          name="occurred_on"
          type="date"
          defaultValue={today}
          className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        />

        <input
          name="memo"
          maxLength={MAX_MEMO_LENGTH}
          placeholder="메모 (선택)"
          className="col-span-2 rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        />

        <button className="col-span-2 rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white dark:bg-white dark:text-neutral-900">
          추가하기
        </button>
      </form>

      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800 sm:max-w-lg">
        {(transactions ?? []).length === 0 && (
          <li className="p-4 text-sm text-neutral-500">아직 등록된 거래가 없어요.</li>
        )}
        {(transactions ?? []).map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 p-4">
            <div>
              <p className="text-sm font-medium">
                {CATEGORY_ICONS[t.category] ?? "🗂️"} {t.category}
                {t.memo ? ` · ${t.memo}` : ""}
              </p>
              <p className="text-xs text-neutral-500">
                {t.occurred_on} · {labelOf(t.user_id)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`font-semibold ${t.type === "income" ? "text-blue-600" : "text-red-500"}`}
              >
                {t.type === "income" ? "+" : "-"}
                {Number(t.amount).toLocaleString()}원
              </span>
              {t.user_id === household.userId && (
                <form action={deleteTransaction.bind(null, t.id)}>
                  <button className="text-xs text-neutral-400 hover:text-red-500">삭제</button>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

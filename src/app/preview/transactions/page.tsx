import { CATEGORIES, CATEGORY_ICONS, MAX_AMOUNT, MAX_MEMO_LENGTH } from "@/lib/constants";
import { SAMPLE_MEMBERS, SAMPLE_TRANSACTIONS } from "../sample-data";

export default function PreviewTransactionsPage() {
  const labelOf = (userId: string) => SAMPLE_MEMBERS.find((m) => m.id === userId)?.displayName ?? "";
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">거래 내역</h2>

      <form className="grid grid-cols-2 gap-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800 sm:max-w-lg">
        <select
          defaultValue="expense"
          disabled
          className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        >
          <option value="expense">지출</option>
          <option value="income">수입</option>
        </select>

        <input
          type="number"
          min={1}
          max={MAX_AMOUNT}
          disabled
          placeholder="금액"
          className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        />

        <select
          defaultValue="기타"
          disabled
          className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_ICONS[c]} {c}
            </option>
          ))}
        </select>

        <input
          type="date"
          defaultValue={today}
          disabled
          className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        />

        <input
          maxLength={MAX_MEMO_LENGTH}
          disabled
          placeholder="메모 (선택)"
          className="col-span-2 rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        />

        <button
          type="button"
          disabled
          title="샘플 화면에서는 저장되지 않아요"
          className="col-span-2 rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white opacity-50 dark:bg-white dark:text-neutral-900"
        >
          추가하기
        </button>
      </form>

      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800 sm:max-w-lg">
        {SAMPLE_TRANSACTIONS.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 p-4">
            <div>
              <p className="text-sm font-medium">
                {CATEGORY_ICONS[t.category] ?? "🗂️"} {t.category}
                {t.memo ? ` · ${t.memo}` : ""}
              </p>
              <p className="text-xs text-neutral-500">
                {t.occurredOn} · {labelOf(t.userId)}
              </p>
            </div>
            <span className={`font-semibold ${t.type === "income" ? "text-blue-600" : "text-red-500"}`}>
              {t.type === "income" ? "+" : "-"}
              {t.amount.toLocaleString()}원
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

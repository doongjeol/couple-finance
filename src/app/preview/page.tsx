import Link from "next/link";
import { BUDGET_CATEGORIES, CATEGORY_ICONS } from "@/lib/constants";
import {
  SAMPLE_BUDGETS,
  SAMPLE_FIXED_EXPENSE,
  SAMPLE_FIXED_INCOME,
  SAMPLE_INVITE_CODE,
  SAMPLE_MEMBERS,
  SAMPLE_NET_WORTH,
  SAMPLE_TRANSACTIONS,
} from "./sample-data";

function sum(items: { amount: number }[]) {
  return items.reduce((total, item) => total + item.amount, 0);
}

export default function PreviewHomePage() {
  const fixedIncomeTotal = sum(SAMPLE_FIXED_INCOME);
  const fixedExpenseTotal = sum(SAMPLE_FIXED_EXPENSE);
  const variableExpense = sum(SAMPLE_TRANSACTIONS.filter((t) => t.type === "expense"));
  const variableIncome = sum(SAMPLE_TRANSACTIONS.filter((t) => t.type === "income"));

  const totalIncome = fixedIncomeTotal + variableIncome;
  const totalExpense = fixedExpenseTotal + variableExpense;
  const savings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((savings / totalIncome) * 100) : 0;

  const totalAssets = sum(SAMPLE_NET_WORTH.assets);
  const totalLiabilities = sum(SAMPLE_NET_WORTH.liabilities);
  const netWorth = totalAssets - totalLiabilities;

  const overBudget = SAMPLE_MEMBERS.flatMap((member) =>
    BUDGET_CATEGORIES.map((category) => {
      const row = SAMPLE_BUDGETS.find((b) => b.userId === member.id && b.category === category);
      return { member, category, budget: row?.budget ?? 0, spent: row?.spent ?? 0 };
    }).filter((row) => row.budget > 0 && row.spent > row.budget)
  );

  return (
    <div className="space-y-8">
      <h2 className="text-xl font-semibold">이번 달 요약</h2>

      <div className="grid grid-cols-2 gap-4 sm:max-w-lg sm:grid-cols-4">
        <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <p className="text-sm text-neutral-500">수입</p>
          <p className="mt-1 text-lg font-semibold text-blue-600">{totalIncome.toLocaleString()}원</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <p className="text-sm text-neutral-500">지출</p>
          <p className="mt-1 text-lg font-semibold text-red-500">{totalExpense.toLocaleString()}원</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <p className="text-sm text-neutral-500">저축</p>
          <p className={`mt-1 text-lg font-semibold ${savings < 0 ? "text-red-500" : ""}`}>
            {savings.toLocaleString()}원
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <p className="text-sm text-neutral-500">저축률</p>
          <p className={`mt-1 text-lg font-semibold ${savingsRate < 0 ? "text-red-500" : ""}`}>{savingsRate}%</p>
        </div>
      </div>

      <Link
        href="/preview/assets"
        className="block rounded-xl border border-neutral-200 p-4 dark:border-neutral-800 sm:max-w-sm"
      >
        <p className="text-sm text-neutral-500">
          순자산 (자산 {totalAssets.toLocaleString()}원 − 부채 {totalLiabilities.toLocaleString()}원)
        </p>
        <p className={`mt-1 text-xl font-semibold ${netWorth < 0 ? "text-red-500" : ""}`}>
          {netWorth.toLocaleString()}원
        </p>
      </Link>

      {overBudget.length > 0 && (
        <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm dark:border-red-900/50 dark:bg-red-950/30 sm:max-w-lg">
          <p className="font-medium text-red-600 dark:text-red-400">예산을 초과한 항목이 있어요</p>
          <ul className="space-y-1">
            {overBudget.map(({ member, category, budget, spent }) => (
              <li key={`${member.id}-${category}`} className="text-red-500">
                {member.displayName} · {CATEGORY_ICONS[category]} {category}: {spent.toLocaleString()}원 /{" "}
                {budget.toLocaleString()}원
              </li>
            ))}
          </ul>
          <Link href="/preview/budget" className="inline-block text-xs font-medium underline">
            예산 페이지에서 보기
          </Link>
        </div>
      )}

      <div className="rounded-xl border border-dashed border-neutral-300 p-4 text-sm dark:border-neutral-700 sm:max-w-sm">
        우리 스페이스 초대 코드: <span className="font-mono font-semibold">{SAMPLE_INVITE_CODE}</span>
        <p className="mt-1 text-neutral-500">(샘플) 아직 참여하지 않은 배우자가 있다면 이 코드를 공유하세요.</p>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:max-w-lg">
        <Link
          href="/preview/assets"
          className="rounded-xl border border-neutral-200 p-3 text-center text-sm hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
        >
          🏦
          <p className="mt-1">순자산</p>
        </Link>
        <Link
          href="/preview/tax"
          className="rounded-xl border border-neutral-200 p-3 text-center text-sm hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
        >
          🧾
          <p className="mt-1">절세 관리</p>
        </Link>
        <Link
          href="/preview/goals"
          className="rounded-xl border border-neutral-200 p-3 text-center text-sm hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
        >
          🎯
          <p className="mt-1">목표 저축</p>
        </Link>
      </div>
    </div>
  );
}

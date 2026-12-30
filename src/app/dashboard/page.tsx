import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getHouseholdContext, memberLabel } from "@/lib/household";
import { BUDGET_CATEGORIES, CATEGORY_ICONS } from "@/lib/constants";
import { createHousehold, joinHousehold, updateDisplayName } from "./actions";

export default async function DashboardPage() {
  const household = await getHouseholdContext();

  if (!household) {
    return (
      <div className="mx-auto max-w-sm space-y-8">
        <div>
          <h2 className="text-xl font-semibold">가계부 스페이스 만들기</h2>
          <p className="mt-1 text-sm text-neutral-500">
            새 스페이스를 만들고 남편에게 초대 코드를 공유하거나, 받은 코드로 참여하세요.
          </p>
        </div>

        <form action={createHousehold}>
          <button className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white dark:bg-white dark:text-neutral-900">
            새 스페이스 만들기
          </button>
        </form>

        <div className="flex items-center gap-3 text-xs text-neutral-400">
          <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
          또는
          <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
        </div>

        <form action={joinHousehold} className="space-y-3">
          <input
            name="code"
            placeholder="초대 코드 입력"
            required
            maxLength={8}
            pattern="[a-fA-F0-9]{8}"
            title="8자리 영문/숫자 코드를 입력해주세요."
            className="w-full rounded-lg border border-neutral-300 px-4 py-3 outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button className="w-full rounded-lg border border-neutral-300 px-4 py-3 font-medium dark:border-neutral-700">
            코드로 참여하기
          </button>
        </form>
      </div>
    );
  }

  if (!household.me.displayName) {
    return (
      <div className="mx-auto max-w-sm space-y-6">
        <div>
          <h2 className="text-xl font-semibold">이름을 알려주세요</h2>
          <p className="mt-1 text-sm text-neutral-500">
            이메일 대신 표시할 이름이에요. 배우자에게도 이 이름으로 보여요.
          </p>
        </div>
        <form action={updateDisplayName} className="space-y-3">
          <input
            name="display_name"
            required
            maxLength={60}
            placeholder="예: 김다인"
            className="w-full rounded-lg border border-neutral-300 px-4 py-3 outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white dark:bg-white dark:text-neutral-900">
            시작하기
          </button>
        </form>
      </div>
    );
  }

  const supabase = await createClient();
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  const startOfMonthStr = startOfMonth.toISOString().slice(0, 10);

  const [{ data: monthTx }, { data: fixedItems }, { data: budgets }, { data: netWorthItems }] =
    await Promise.all([
      supabase
        .from("transactions")
        .select("user_id, type, category, amount")
        .eq("household_id", household.householdId)
        .gte("occurred_on", startOfMonthStr),
      supabase
        .from("fixed_items")
        .select("type, amount")
        .eq("household_id", household.householdId),
      supabase
        .from("budgets")
        .select("user_id, category, monthly_amount")
        .eq("household_id", household.householdId),
      supabase
        .from("net_worth_items")
        .select("kind, amount")
        .eq("household_id", household.householdId),
    ]);

  const sumBy = <T,>(rows: T[], pick: (row: T) => number) => rows.reduce((total, r) => total + pick(r), 0);

  const fixedIncomeTotal = sumBy(
    (fixedItems ?? []).filter((i) => i.type === "income"),
    (i) => Number(i.amount)
  );
  const fixedExpenseTotal = sumBy(
    (fixedItems ?? []).filter((i) => i.type === "expense"),
    (i) => Number(i.amount)
  );
  const variableIncome = sumBy(
    (monthTx ?? []).filter((t) => t.type === "income"),
    (t) => Number(t.amount)
  );
  const variableExpense = sumBy(
    (monthTx ?? []).filter((t) => t.type === "expense"),
    (t) => Number(t.amount)
  );

  const totalIncome = fixedIncomeTotal + variableIncome;
  const totalExpense = fixedExpenseTotal + variableExpense;
  const savings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((savings / totalIncome) * 100) : 0;

  const totalAssets = sumBy(
    (netWorthItems ?? []).filter((i) => i.kind === "asset"),
    (i) => Number(i.amount)
  );
  const totalLiabilities = sumBy(
    (netWorthItems ?? []).filter((i) => i.kind === "liability"),
    (i) => Number(i.amount)
  );
  const netWorth = totalAssets - totalLiabilities;

  const members = [household.me, ...(household.partner ? [household.partner] : [])];
  const overBudget = members.flatMap((member) =>
    BUDGET_CATEGORIES.map((category) => {
      const budget =
        (budgets ?? []).find((b) => b.user_id === member.id && b.category === category)?.monthly_amount ?? 0;
      const spent = sumBy(
        (monthTx ?? []).filter((t) => t.user_id === member.id && t.category === category && t.type === "expense"),
        (t) => Number(t.amount)
      );
      return { member, category, budget, spent };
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
        href="/dashboard/assets"
        className="block rounded-xl border border-neutral-200 p-4 dark:border-neutral-800 sm:max-w-sm"
      >
        <p className="text-sm text-neutral-500">순자산 (자산 {totalAssets.toLocaleString()}원 − 부채{" "}
          {totalLiabilities.toLocaleString()}원)</p>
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
                {memberLabel(member)} · {CATEGORY_ICONS[category]} {category}: {spent.toLocaleString()}원 /{" "}
                {budget.toLocaleString()}원
              </li>
            ))}
          </ul>
          <Link href="/dashboard/budget" className="inline-block text-xs font-medium underline">
            예산 페이지에서 보기
          </Link>
        </div>
      )}

      {!household.partner && (
        <div className="rounded-xl border border-dashed border-neutral-300 p-4 text-sm dark:border-neutral-700 sm:max-w-sm">
          우리 스페이스 초대 코드:{" "}
          <span className="font-mono font-semibold">{household.inviteCode}</span>
          <p className="mt-1 text-neutral-500">아직 참여하지 않은 배우자가 있다면 이 코드를 공유하세요.</p>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3 sm:max-w-lg">
        <Link
          href="/dashboard/assets"
          className="rounded-xl border border-neutral-200 p-3 text-center text-sm hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
        >
          🏦
          <p className="mt-1">순자산</p>
        </Link>
        <Link
          href="/dashboard/tax"
          className="rounded-xl border border-neutral-200 p-3 text-center text-sm hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
        >
          🧾
          <p className="mt-1">절세 관리</p>
        </Link>
        <Link
          href="/dashboard/goals"
          className="rounded-xl border border-neutral-200 p-3 text-center text-sm hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
        >
          🎯
          <p className="mt-1">목표 저축</p>
        </Link>
      </div>
    </div>
  );
}

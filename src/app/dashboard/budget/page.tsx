import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getHouseholdContext, memberLabel, type HouseholdMember } from "@/lib/household";
import { BUDGET_CATEGORIES, CATEGORY_ICONS, MAX_AMOUNT } from "@/lib/constants";
import { addFixedItem, deleteFixedItem, setBudget } from "./actions";

type FixedItem = { id: string; user_id: string; type: "income" | "expense"; label: string; amount: number };
type Budget = { user_id: string; category: string; monthly_amount: number };
type TxRow = { user_id: string; category: string; amount: number };

function sum(items: { amount: number }[]) {
  return items.reduce((total, item) => total + Number(item.amount), 0);
}

export default async function BudgetPage() {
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
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  const startOfMonthStr = startOfMonth.toISOString().slice(0, 10);

  const [{ data: fixedItems }, { data: budgets }, { data: monthTx }] = await Promise.all([
    supabase
      .from("fixed_items")
      .select("id, user_id, type, label, amount")
      .eq("household_id", household.householdId)
      .order("created_at", { ascending: true }),
    supabase
      .from("budgets")
      .select("user_id, category, monthly_amount")
      .eq("household_id", household.householdId),
    supabase
      .from("transactions")
      .select("user_id, category, amount")
      .eq("household_id", household.householdId)
      .eq("type", "expense")
      .gte("occurred_on", startOfMonthStr),
  ]);

  const members = [household.me, ...(household.partner ? [household.partner] : [])];

  const fixedIncome = (fixedItems ?? []).filter((i: FixedItem) => i.type === "income");
  const fixedExpense = (fixedItems ?? []).filter((i: FixedItem) => i.type === "expense");

  const budgetFor = (userId: string, category: string) =>
    (budgets ?? []).find((b: Budget) => b.user_id === userId && b.category === category)?.monthly_amount ?? 0;

  const spentFor = (userId: string, category: string) =>
    sum((monthTx ?? []).filter((t: TxRow) => t.user_id === userId && t.category === category));

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-xl font-semibold">예산 관리</h2>
        <p className="mt-1 text-sm text-neutral-500">고정 수입·지출과 카테고리별 예산을 설정하고, 이번 달 실제 지출과 비교해보세요.</p>
      </div>

      <FixedItemsSection
        title="고정 수입"
        type="income"
        members={members}
        items={fixedIncome}
        myId={household.userId}
      />

      <FixedItemsSection
        title="고정 지출"
        type="expense"
        members={members}
        items={fixedExpense}
        myId={household.userId}
      />

      <section className="space-y-4">
        <h3 className="text-lg font-semibold">카테고리별 예산 대비 실제 (이번 달)</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {members.map((member) => (
            <div
              key={member.id}
              className="space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800"
            >
              <p className="text-sm font-semibold">
                {memberLabel(member)}
                {member.isMe && <span className="ml-1 text-xs font-normal text-neutral-400">(나)</span>}
              </p>

              {BUDGET_CATEGORIES.map((category) => {
                const budget = budgetFor(member.id, category);
                const spent = spentFor(member.id, category);
                const remaining = budget - spent;
                const pct = budget > 0 ? Math.min(Math.round((spent / budget) * 100), 999) : spent > 0 ? 100 : 0;
                const over = budget > 0 && spent > budget;

                return (
                  <div key={category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span>
                        {CATEGORY_ICONS[category]} {category}
                      </span>
                      <span className={over ? "font-medium text-red-500" : "text-neutral-500"}>
                        {spent.toLocaleString()} / {budget.toLocaleString()}원
                      </span>
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                      <div
                        className={`h-full rounded-full ${over ? "bg-red-500" : "bg-neutral-900 dark:bg-white"}`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-xs ${over ? "text-red-500" : "text-neutral-400"}`}>
                        {over ? `${Math.abs(remaining).toLocaleString()}원 초과` : `${remaining.toLocaleString()}원 남음`}
                      </p>

                      {member.isMe && (
                        <form action={setBudget} className="flex items-center gap-1">
                          <input type="hidden" name="category" value={category} />
                          <input
                            name="monthly_amount"
                            type="number"
                            min={0}
                            max={MAX_AMOUNT}
                            defaultValue={budget || undefined}
                            placeholder="예산"
                            className="w-24 rounded border border-neutral-300 px-2 py-1 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                          />
                          <button className="rounded border border-neutral-300 px-2 py-1 text-xs dark:border-neutral-700">
                            저장
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function FixedItemsSection({
  title,
  type,
  members,
  items,
  myId,
}: {
  title: string;
  type: "income" | "expense";
  members: HouseholdMember[];
  items: FixedItem[];
  myId: string;
}) {
  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold">{title}</h3>

      <div className="grid gap-4 sm:grid-cols-2">
        {members.map((member) => {
          const memberItems = items.filter((i) => i.user_id === member.id);
          const total = sum(memberItems);

          return (
            <div
              key={member.id}
              className="space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">
                  {memberLabel(member)}
                  {member.isMe && <span className="ml-1 text-xs font-normal text-neutral-400">(나)</span>}
                </p>
                <p className="text-sm font-semibold">{total.toLocaleString()}원</p>
              </div>

              <ul className="divide-y divide-neutral-100 text-sm dark:divide-neutral-800">
                {memberItems.length === 0 && <li className="py-2 text-neutral-400">등록된 항목이 없어요.</li>}
                {memberItems.map((item) => (
                  <li key={item.id} className="flex items-center justify-between py-2">
                    <span>{item.label}</span>
                    <span className="flex items-center gap-2">
                      {Number(item.amount).toLocaleString()}원
                      {member.id === myId && (
                        <form action={deleteFixedItem.bind(null, item.id)}>
                          <button className="text-xs text-neutral-400 hover:text-red-500">삭제</button>
                        </form>
                      )}
                    </span>
                  </li>
                ))}
              </ul>

              {member.id === myId && (
                <form action={addFixedItem} className="flex gap-2">
                  <input type="hidden" name="type" value={type} />
                  <input
                    name="label"
                    required
                    placeholder="항목명 (예: 월세)"
                    className="min-w-0 flex-1 rounded border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                  />
                  <input
                    name="amount"
                    type="number"
                    min={1}
                    max={MAX_AMOUNT}
                    required
                    placeholder="금액"
                    className="w-24 rounded border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                  />
                  <button className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white dark:bg-white dark:text-neutral-900">
                    추가
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

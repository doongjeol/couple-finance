import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getHouseholdContext, memberLabel } from "@/lib/household";
import { MAX_LABEL_LENGTH, MAX_MEMO_LENGTH, MAX_NET_WORTH_AMOUNT } from "@/lib/constants";
import { addGoal, deleteGoal, updateGoalProgress } from "./actions";

type Goal = {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  memo: string | null;
};

export default async function GoalsPage() {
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
  const { data: goals } = await supabase
    .from("savings_goals")
    .select("id, user_id, name, target_amount, current_amount, target_date, memo")
    .eq("household_id", household.householdId)
    .order("created_at", { ascending: true });

  const members = [household.me, ...(household.partner ? [household.partner] : [])];
  const labelOf = (userId: string) => memberLabel(members.find((m) => m.id === userId) ?? household.me);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold">목표 저축</h2>
        <p className="mt-1 text-sm text-neutral-500">비상금, 내 집 마련 같은 저축 목표를 세우고 달성률을 추적해보세요.</p>
      </div>

      <ul className="grid gap-4 sm:max-w-lg">
        {(goals ?? []).length === 0 && (
          <li className="rounded-xl border border-neutral-200 p-4 text-sm text-neutral-500 dark:border-neutral-800">
            아직 등록된 목표가 없어요.
          </li>
        )}
        {(goals ?? []).map((goal: Goal) => {
          const pct = Math.min(Math.round((goal.current_amount / goal.target_amount) * 100), 100);
          const achieved = goal.current_amount >= goal.target_amount;

          return (
            <li key={goal.id} className="space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{goal.name}</p>
                  <p className="text-xs text-neutral-500">
                    {labelOf(goal.user_id)}
                    {goal.target_date ? ` · ${goal.target_date}까지` : ""}
                    {goal.memo ? ` · ${goal.memo}` : ""}
                  </p>
                </div>
                {goal.user_id === household.userId && (
                  <form action={deleteGoal.bind(null, goal.id)}>
                    <button className="text-xs text-neutral-400 hover:text-red-500">삭제</button>
                  </form>
                )}
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                <div
                  className={`h-full rounded-full ${achieved ? "bg-blue-600" : "bg-neutral-900 dark:bg-white"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-500">
                  {goal.current_amount.toLocaleString()} / {goal.target_amount.toLocaleString()}원
                </span>
                <span className={`font-semibold ${achieved ? "text-blue-600" : ""}`}>{pct}%</span>
              </div>

              {goal.user_id === household.userId && (
                <form action={updateGoalProgress} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={goal.id} />
                  <input
                    name="current_amount"
                    type="number"
                    min={0}
                    max={MAX_NET_WORTH_AMOUNT}
                    defaultValue={goal.current_amount}
                    className="w-32 rounded border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                  />
                  <button className="rounded border border-neutral-300 px-3 py-1 text-sm dark:border-neutral-700">
                    현재 금액 업데이트
                  </button>
                </form>
              )}
            </li>
          );
        })}
      </ul>

      <section className="space-y-3 sm:max-w-lg">
        <h3 className="text-lg font-semibold">새 목표 추가</h3>
        <form action={addGoal} className="grid grid-cols-2 gap-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <input
            name="name"
            required
            maxLength={MAX_LABEL_LENGTH}
            placeholder="목표명 (예: 비상금)"
            className="col-span-2 rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          />
          <input
            name="target_amount"
            type="number"
            min={1}
            max={MAX_NET_WORTH_AMOUNT}
            required
            placeholder="목표 금액"
            className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          />
          <input
            name="current_amount"
            type="number"
            min={0}
            max={MAX_NET_WORTH_AMOUNT}
            placeholder="현재 금액 (선택)"
            className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          />
          <input
            name="target_date"
            type="date"
            className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          />
          <input
            name="memo"
            maxLength={MAX_MEMO_LENGTH}
            placeholder="메모 (선택)"
            className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button className="col-span-2 rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white dark:bg-white dark:text-neutral-900">
            목표 추가
          </button>
        </form>
      </section>
    </div>
  );
}

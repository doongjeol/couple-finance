import { MAX_NET_WORTH_AMOUNT } from "@/lib/constants";
import { SAMPLE_GOALS, SAMPLE_MEMBERS } from "../sample-data";

export default function PreviewGoalsPage() {
  const labelOf = (userId: string) => SAMPLE_MEMBERS.find((m) => m.id === userId)?.displayName ?? "";

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold">목표 저축</h2>
        <p className="mt-1 text-sm text-neutral-500">비상금, 내 집 마련 같은 저축 목표를 세우고 달성률을 추적해보세요.</p>
      </div>

      <ul className="grid gap-4 sm:max-w-lg">
        {SAMPLE_GOALS.map((goal) => {
          const pct = Math.min(Math.round((goal.current / goal.target) * 100), 100);
          const achieved = goal.current >= goal.target;

          return (
            <li key={goal.id} className="space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
              <div>
                <p className="font-medium">{goal.name}</p>
                <p className="text-xs text-neutral-500">
                  {labelOf(goal.userId)} · {goal.targetDate}까지
                </p>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                <div
                  className={`h-full rounded-full ${achieved ? "bg-blue-600" : "bg-neutral-900 dark:bg-white"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-500">
                  {goal.current.toLocaleString()} / {goal.target.toLocaleString()}원
                </span>
                <span className={`font-semibold ${achieved ? "text-blue-600" : ""}`}>{pct}%</span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={MAX_NET_WORTH_AMOUNT}
                  defaultValue={goal.current}
                  disabled
                  className="w-32 rounded border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                />
                <button
                  type="button"
                  disabled
                  title="샘플 화면에서는 저장되지 않아요"
                  className="rounded border border-neutral-300 px-3 py-1 text-sm opacity-50 dark:border-neutral-700"
                >
                  현재 금액 업데이트
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

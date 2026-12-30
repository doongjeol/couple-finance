import { BUDGET_CATEGORIES, CATEGORY_ICONS, MAX_AMOUNT } from "@/lib/constants";
import { SAMPLE_BUDGETS, SAMPLE_FIXED_EXPENSE, SAMPLE_FIXED_INCOME, SAMPLE_MEMBERS } from "../sample-data";

function sum(items: { amount: number }[]) {
  return items.reduce((total, item) => total + item.amount, 0);
}

export default function PreviewBudgetPage() {
  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-xl font-semibold">예산 관리</h2>
        <p className="mt-1 text-sm text-neutral-500">고정 수입·지출과 카테고리별 예산을 설정하고, 이번 달 실제 지출과 비교해보세요.</p>
      </div>

      <FixedItemsSection title="고정 수입" items={SAMPLE_FIXED_INCOME} />
      <FixedItemsSection title="고정 지출" items={SAMPLE_FIXED_EXPENSE} />

      <section className="space-y-4">
        <h3 className="text-lg font-semibold">카테고리별 예산 대비 실제 (이번 달)</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {SAMPLE_MEMBERS.map((member) => (
            <div key={member.id} className="space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
              <p className="text-sm font-semibold">
                {member.displayName}
                {member.isMe && <span className="ml-1 text-xs font-normal text-neutral-400">(나)</span>}
              </p>

              {BUDGET_CATEGORIES.map((category) => {
                const row = SAMPLE_BUDGETS.find((b) => b.userId === member.id && b.category === category);
                const budget = row?.budget ?? 0;
                const spent = row?.spent ?? 0;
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
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            max={MAX_AMOUNT}
                            defaultValue={budget || undefined}
                            disabled
                            placeholder="예산"
                            className="w-24 rounded border border-neutral-300 px-2 py-1 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                          />
                          <button
                            type="button"
                            disabled
                            title="샘플 화면에서는 저장되지 않아요"
                            className="rounded border border-neutral-300 px-2 py-1 text-xs opacity-50 dark:border-neutral-700"
                          >
                            저장
                          </button>
                        </div>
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
  items,
}: {
  title: string;
  items: { id: string; userId: string; label: string; amount: number }[];
}) {
  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold">{title}</h3>

      <div className="grid gap-4 sm:grid-cols-2">
        {SAMPLE_MEMBERS.map((member) => {
          const memberItems = items.filter((i) => i.userId === member.id);
          const total = sum(memberItems);

          return (
            <div key={member.id} className="space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">
                  {member.displayName}
                  {member.isMe && <span className="ml-1 text-xs font-normal text-neutral-400">(나)</span>}
                </p>
                <p className="text-sm font-semibold">{total.toLocaleString()}원</p>
              </div>

              <ul className="divide-y divide-neutral-100 text-sm dark:divide-neutral-800">
                {memberItems.length === 0 && <li className="py-2 text-neutral-400">등록된 항목이 없어요.</li>}
                {memberItems.map((item) => (
                  <li key={item.id} className="flex items-center justify-between py-2">
                    <span>{item.label}</span>
                    <span>{item.amount.toLocaleString()}원</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

import { ASSET_CATEGORIES, LIABILITY_CATEGORIES, MAX_NET_WORTH_AMOUNT } from "@/lib/constants";
import { SAMPLE_MEMBERS, SAMPLE_NET_WORTH } from "../sample-data";

export default function PreviewAssetsPage() {
  const labelOf = (userId: string) => SAMPLE_MEMBERS.find((m) => m.id === userId)?.displayName ?? "";
  const totalAssets = SAMPLE_NET_WORTH.assets.reduce((s, r) => s + r.amount, 0);
  const totalLiabilities = SAMPLE_NET_WORTH.liabilities.reduce((s, r) => s + r.amount, 0);
  const netWorth = totalAssets - totalLiabilities;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold">순자산</h2>
        <p className="mt-1 text-sm text-neutral-500">자산과 부채를 등록하면 순자산이 자동으로 계산돼요.</p>
      </div>

      <div className="rounded-xl border border-dashed border-neutral-300 p-4 dark:border-neutral-700 sm:max-w-sm">
        <p className="text-sm text-neutral-500">순자산 (자산 - 부채)</p>
        <p className={`mt-1 text-2xl font-semibold ${netWorth < 0 ? "text-red-500" : ""}`}>
          {netWorth.toLocaleString()}원
        </p>
      </div>

      <NetWorthSection
        title="자산"
        categories={ASSET_CATEGORIES}
        items={SAMPLE_NET_WORTH.assets}
        total={totalAssets}
        labelOf={labelOf}
      />
      <NetWorthSection
        title="부채"
        categories={LIABILITY_CATEGORIES}
        items={SAMPLE_NET_WORTH.liabilities}
        total={totalLiabilities}
        labelOf={labelOf}
      />
    </div>
  );
}

function NetWorthSection({
  title,
  categories,
  items,
  total,
  labelOf,
}: {
  title: string;
  categories: readonly string[];
  items: { id: string; userId: string; category: string; amount: number }[];
  total: number;
  labelOf: (userId: string) => string;
}) {
  return (
    <section className="space-y-3 sm:max-w-lg">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-sm font-semibold">{total.toLocaleString()}원</p>
      </div>

      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 p-4">
            <div>
              <p className="text-sm font-medium">{item.category}</p>
              <p className="text-xs text-neutral-500">{labelOf(item.userId)}</p>
            </div>
            <span className="font-semibold">{item.amount.toLocaleString()}원</span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-2">
        <select
          disabled
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={0}
          max={MAX_NET_WORTH_AMOUNT}
          disabled
          placeholder="금액"
          className="w-32 rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        />
        <button
          type="button"
          disabled
          title="샘플 화면에서는 저장되지 않아요"
          className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white opacity-50 dark:bg-white dark:text-neutral-900"
        >
          추가
        </button>
      </div>
    </section>
  );
}

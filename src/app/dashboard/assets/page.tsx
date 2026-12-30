import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getHouseholdContext, memberLabel } from "@/lib/household";
import { ASSET_CATEGORIES, LIABILITY_CATEGORIES, MAX_NET_WORTH_AMOUNT } from "@/lib/constants";
import { addNetWorthItem, deleteNetWorthItem } from "./actions";

type NetWorthRow = { id: string; user_id: string; kind: "asset" | "liability"; category: string; amount: number };

export default async function AssetsPage() {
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
  const { data: items } = await supabase
    .from("net_worth_items")
    .select("id, user_id, kind, category, amount")
    .eq("household_id", household.householdId)
    .order("created_at", { ascending: true });

  const rows = (items ?? []) as NetWorthRow[];
  const assets = rows.filter((r) => r.kind === "asset");
  const liabilities = rows.filter((r) => r.kind === "liability");
  const totalAssets = assets.reduce((sum, r) => sum + Number(r.amount), 0);
  const totalLiabilities = liabilities.reduce((sum, r) => sum + Number(r.amount), 0);
  const netWorth = totalAssets - totalLiabilities;

  const members = [household.me, ...(household.partner ? [household.partner] : [])];
  const labelOf = (userId: string) => memberLabel(members.find((m) => m.id === userId) ?? household.me);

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
        kind="asset"
        categories={ASSET_CATEGORIES}
        items={assets}
        total={totalAssets}
        labelOf={labelOf}
        myId={household.userId}
      />

      <NetWorthSection
        title="부채"
        kind="liability"
        categories={LIABILITY_CATEGORIES}
        items={liabilities}
        total={totalLiabilities}
        labelOf={labelOf}
        myId={household.userId}
      />
    </div>
  );
}

function NetWorthSection({
  title,
  kind,
  categories,
  items,
  total,
  labelOf,
  myId,
}: {
  title: string;
  kind: "asset" | "liability";
  categories: readonly string[];
  items: NetWorthRow[];
  total: number;
  labelOf: (userId: string) => string;
  myId: string;
}) {
  return (
    <section className="space-y-3 sm:max-w-lg">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-sm font-semibold">{total.toLocaleString()}원</p>
      </div>

      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
        {items.length === 0 && <li className="p-4 text-sm text-neutral-500">등록된 항목이 없어요.</li>}
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 p-4">
            <div>
              <p className="text-sm font-medium">{item.category}</p>
              <p className="text-xs text-neutral-500">{labelOf(item.user_id)}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-semibold">{Number(item.amount).toLocaleString()}원</span>
              {item.user_id === myId && (
                <form action={deleteNetWorthItem.bind(null, item.id)}>
                  <button className="text-xs text-neutral-400 hover:text-red-500">삭제</button>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>

      <form action={addNetWorthItem} className="flex flex-wrap gap-2">
        <input type="hidden" name="kind" value={kind} />
        <select
          name="category"
          required
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          name="amount"
          type="number"
          min={0}
          max={MAX_NET_WORTH_AMOUNT}
          required
          placeholder="금액"
          className="w-32 rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        />
        <button className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-neutral-900">
          추가
        </button>
      </form>
    </section>
  );
}

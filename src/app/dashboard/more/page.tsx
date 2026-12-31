import Link from "next/link";

const ITEMS = [
  { href: "/dashboard/assets", icon: "🏦", title: "순자산", description: "자산과 부채를 등록하고 순자산을 추적해요." },
  { href: "/dashboard/tax", icon: "🧾", title: "절세 관리", description: "신용카드 등 소득공제 현황과 예상 절세액을 확인해요." },
  { href: "/dashboard/goals", icon: "🎯", title: "목표 저축", description: "비상금, 내 집 마련 같은 저축 목표를 관리해요." },
  { href: "/dashboard/import", icon: "📥", title: "뱅크샐러드 가져오기", description: "뱅크샐러드 내보내기 파일로 개인 지출까지 한눈에 봐요." },
  { href: "/dashboard/settings", icon: "⚙️", title: "설정", description: "디스코드 연동 등 앱 설정을 관리해요." },
];

export default function MorePage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">더보기</h2>

      <ul className="grid gap-3 sm:max-w-lg">
        {ITEMS.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="flex items-center gap-4 rounded-xl border border-neutral-200 p-4 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
            >
              <span className="text-2xl">{item.icon}</span>
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="text-sm text-neutral-500">{item.description}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

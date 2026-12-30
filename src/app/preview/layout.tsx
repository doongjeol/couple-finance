import Link from "next/link";

const LINKS = [
  { href: "/preview", label: "홈", icon: "🏠" },
  { href: "/preview/transactions", label: "거래 내역", icon: "💸" },
  { href: "/preview/budget", label: "예산", icon: "📊" },
  { href: "/preview/assets", label: "순자산", icon: "🏦" },
  { href: "/preview/tax", label: "절세 관리", icon: "🧾" },
  { href: "/preview/goals", label: "목표 저축", icon: "🎯" },
];

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-neutral-50 dark:bg-neutral-950 sm:flex-row">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-neutral-200 p-4 dark:border-neutral-800 sm:flex">
        <h1 className="mb-1 px-3 text-lg font-semibold">우리집 가계부</h1>
        <p className="mb-6 px-3 text-xs text-neutral-400">샘플 데이터 미리보기</p>
        <nav className="flex flex-col gap-1">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
            >
              <span>{link.icon}</span>
              {link.label}
            </Link>
          ))}
        </nav>
      </aside>

      <header className="flex flex-col gap-1 border-b border-neutral-200 p-4 dark:border-neutral-800 sm:hidden">
        <h1 className="text-lg font-semibold">우리집 가계부</h1>
        <p className="text-xs text-neutral-400">샘플 데이터 미리보기</p>
      </header>

      <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-400 sm:hidden">
        실제 로그인 없이 보는 샘플 화면이에요. 입력해도 저장되지 않아요.
      </div>

      <main className="flex-1 overflow-y-auto p-4 pb-24 sm:p-8 sm:pb-8">
        <div className="mb-6 hidden rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-400 sm:block">
          실제 로그인 없이 보는 샘플 화면이에요. 숫자는 전부 예시이고, 입력해도 저장되지 않아요.
        </div>
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 flex overflow-x-auto border-t border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 sm:hidden">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex flex-1 flex-col items-center gap-0.5 py-2 text-xs text-neutral-400"
          >
            <span className="text-lg">{link.icon}</span>
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

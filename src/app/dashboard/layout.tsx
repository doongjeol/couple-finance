import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/actions";
import { NavLinks } from "@/components/nav-links";
import { getHouseholdContext, memberLabel } from "@/lib/household";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const household = await getHouseholdContext();
  const displayLabel = household ? memberLabel(household.me) : user?.email;

  return (
    <div className="flex min-h-dvh flex-col bg-neutral-50 dark:bg-neutral-950 sm:flex-row">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-neutral-200 p-4 dark:border-neutral-800 sm:flex">
        <h1 className="mb-6 px-3 text-lg font-semibold">우리집 가계부</h1>
        <nav className="flex flex-col gap-1">
          <NavLinks variant="sidebar" />
        </nav>
        <div className="mt-auto space-y-2 px-3">
          <p className="truncate text-xs text-neutral-400">{displayLabel}</p>
          <form action={signOut}>
            <button className="text-sm font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white">
              로그아웃
            </button>
          </form>
        </div>
      </aside>

      <header className="flex items-center justify-between border-b border-neutral-200 p-4 dark:border-neutral-800 sm:hidden">
        <h1 className="text-lg font-semibold">우리집 가계부</h1>
        <form action={signOut}>
          <button className="text-sm font-medium text-neutral-500">로그아웃</button>
        </form>
      </header>

      <main className="flex-1 overflow-y-auto p-4 pb-24 sm:p-8 sm:pb-8">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 flex border-t border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 sm:hidden">
        <NavLinks variant="bottom" />
      </nav>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavLink = { href: string; label: string; icon: string; matchPrefixes?: string[] };

const LINKS: NavLink[] = [
  { href: "/dashboard", label: "홈", icon: "🏠" },
  { href: "/dashboard/transactions", label: "거래 내역", icon: "💸" },
  { href: "/dashboard/budget", label: "예산", icon: "📊" },
  {
    href: "/dashboard/more",
    label: "더보기",
    icon: "⋯",
    matchPrefixes: [
      "/dashboard/more",
      "/dashboard/assets",
      "/dashboard/tax",
      "/dashboard/goals",
      "/dashboard/settings",
    ],
  },
];

function isActive(pathname: string, link: NavLink) {
  if (link.matchPrefixes) {
    return link.matchPrefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  }
  return pathname === link.href;
}

export function NavLinks({ variant }: { variant: "sidebar" | "bottom" }) {
  const pathname = usePathname();

  if (variant === "bottom") {
    return (
      <>
        {LINKS.map((link) => {
          const active = isActive(pathname, link);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${
                active ? "text-neutral-900 dark:text-white" : "text-neutral-400"
              }`}
            >
              <span className="text-lg">{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
      </>
    );
  }

  return (
    <>
      {LINKS.map((link) => {
        const active = isActive(pathname, link);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
              active
                ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
            }`}
          >
            <span>{link.icon}</span>
            {link.label}
          </Link>
        );
      })}
    </>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";
import { toArray } from "@/lib/api/normalize";

export type NavItem = {
  href: string;
  label: string;
  icon?: React.ReactNode;
};

type Props = {
  title: string;
  items: NavItem[];
  footer?: React.ReactNode;
};

export function Sidebar({ title, items, footer }: Props) {
  const pathname = usePathname();
  const navItems = toArray<NavItem>(items);

  return (
    <aside className="flex h-full w-64 flex-col border-r bg-card">
      <div className="border-b px-4 py-5">
        <p className="text-lg font-semibold tracking-tight">{title}</p>
        <p className="text-xs text-muted-foreground">Agora portal</p>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>
      {footer ? <div className="border-t p-3">{footer}</div> : null}
    </aside>
  );
}

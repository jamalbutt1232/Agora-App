"use client";

import { Sidebar, type NavItem } from "./sidebar";
import { Header } from "./header";

type Props = {
  sidebarTitle: string;
  navItems: NavItem[];
  headerTitle: string;
  headerSubtitle?: string;
  headerActions?: React.ReactNode;
  sidebarFooter?: React.ReactNode;
  children: React.ReactNode;
};

export function DashboardLayout({
  sidebarTitle,
  navItems,
  headerTitle,
  headerSubtitle,
  headerActions,
  sidebarFooter,
  children,
}: Props) {
  return (
    <div className="flex min-h-screen">
      <Sidebar title={sidebarTitle} items={navItems} footer={sidebarFooter} />
      <div className="flex flex-1 flex-col">
        <Header
          title={headerTitle}
          subtitle={headerSubtitle}
          actions={headerActions}
        />
        <div className="flex-1 overflow-auto p-6">{children}</div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import {
  clearAdminSession,
  getAdminName,
  getAdminToken,
} from "@/lib/auth/session";
import { ClipboardList, FileText, LogOut, BarChart3 } from "lucide-react";

const navItems = [
  {
    href: routes.admin.applications,
    label: "Politician applications",
    icon: <ClipboardList className="h-4 w-4" />,
  },
  {
    href: routes.admin.consultations,
    label: "Consultation requests",
    icon: <FileText className="h-4 w-4" />,
  },
  {
    href: routes.admin.polls,
    label: "Poll requests",
    icon: <BarChart3 className="h-4 w-4" />,
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const adminName = getAdminName();

  useEffect(() => {
    if (!getAdminToken()) {
      router.replace(routes.auth.adminLogin);
      return;
    }
    setReady(true);
  }, [router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  return (
    <DashboardLayout
      sidebarTitle="Agora Admin"
      navItems={navItems}
      headerTitle="Administration"
      headerSubtitle={adminName ?? "Administrator"}
      headerActions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            clearAdminSession();
            router.push(routes.auth.adminLogin);
          }}
        >
          <LogOut className="mr-1 h-4 w-4" />
          Sign out
        </Button>
      }
      sidebarFooter={
        <div className="space-y-2 text-xs text-muted-foreground">
          <p>
            Legacy Argon admin (figures, surveys) still in{" "}
            <code>AgoraWeb-master</code>.
          </p>
          <Link href={routes.home} className="text-primary hover:underline">
            Portal home
          </Link>
        </div>
      }
    >
      {children}
    </DashboardLayout>
  );
}

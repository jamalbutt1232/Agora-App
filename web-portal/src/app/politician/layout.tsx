"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import {
  clearPoliticianSession,
  getPoliticianSessionJson,
  getPoliticianToken,
} from "@/lib/auth/session";
import type { PoliticianSession } from "@/types/politician";
import { LayoutDashboard, CreditCard, ShieldCheck, BarChart3 } from "lucide-react";

const navItems = [
  {
    href: routes.politician.dashboard,
    label: "Dashboard",
    icon: <LayoutDashboard className="h-4 w-4" />,
  },
  {
    href: routes.politician.premium,
    label: "Premium analytics",
    icon: <BarChart3 className="h-4 w-4" />,
  },
  {
    href: routes.politician.payment,
    label: "Payment",
    icon: <CreditCard className="h-4 w-4" />,
  },
  {
    href: routes.politician.verificationStatus,
    label: "Verification",
    icon: <ShieldCheck className="h-4 w-4" />,
  },
];

export default function PoliticianLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [session, setSession] = useState<PoliticianSession | null>(null);

  useEffect(() => {
    const token = getPoliticianToken();
    const raw = getPoliticianSessionJson();
    if (!token || !raw) {
      router.replace(routes.auth.politicianLogin);
      return;
    }
    try {
      setSession(JSON.parse(raw) as PoliticianSession);
    } catch {
      router.replace(routes.auth.politicianLogin);
    }
  }, [router]);

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  return (
    <DashboardLayout
      sidebarTitle="Politician"
      navItems={navItems}
      headerTitle={session.fullName}
      headerSubtitle={session.email}
      headerActions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            clearPoliticianSession();
            router.push(routes.auth.politicianLogin);
          }}
        >
          Sign out
        </Button>
      }
      sidebarFooter={
        <Link
          href={routes.home}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          ← Portal home
        </Link>
      }
    >
      {children}
    </DashboardLayout>
  );
}

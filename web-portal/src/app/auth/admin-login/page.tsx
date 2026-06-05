"use client";

import Link from "next/link";
import { AuthLayout } from "@/components/layout/auth-layout";
import { LoginForm } from "@/components/forms/login-form";
import { adminLogin } from "@/lib/api/admin";
import { setAdminSession } from "@/lib/auth/session";
import { routes } from "@/config/routes";

export default function AdminLoginPage() {
  return (
    <AuthLayout
      title="Admin sign in"
      subtitle="Migrated from AgoraWeb Argon admin portal"
    >
      <LoginForm
        variant="admin"
        submitLabel="Sign in as admin"
        redirectTo={routes.admin.applications}
        onSubmit={async (values) => {
          const res = await adminLogin(values.email, values.password);
          if (res.error) throw new Error(res.error);
          setAdminSession(res.token, res.uName);
        }}
      />
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Uses existing <code className="rounded bg-muted px-1">POST /admin/login</code>{" "}
        API. Legacy CRUD screens remain in{" "}
        <code className="rounded bg-muted px-1">AgoraWeb-master</code> until fully
        migrated.
      </p>
      <p className="mt-2 text-center text-sm">
        <Link href="/" className="text-primary hover:underline">
          Back to home
        </Link>
      </p>
    </AuthLayout>
  );
}

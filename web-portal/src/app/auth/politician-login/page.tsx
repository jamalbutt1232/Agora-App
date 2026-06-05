"use client";

import Link from "next/link";
import { AuthLayout } from "@/components/layout/auth-layout";
import { LoginForm } from "@/components/forms/login-form";
import { politicianLogin } from "@/lib/api/politician";
import { setPoliticianSession } from "@/lib/auth/session";
import { routes } from "@/config/routes";

export default function PoliticianLoginPage() {
  return (
    <AuthLayout
      title="Politician sign in"
      subtitle="Not for citizens — use the Agora mobile app"
    >
      <LoginForm
        variant="politician"
        submitLabel="Sign in as politician"
        redirectTo={routes.politician.verificationStatus}
        onSubmit={async (values) => {
          const session = await politicianLogin(
            values.email,
            values.password,
          );
          setPoliticianSession(
            session.token,
            JSON.stringify(session),
          );
        }}
      />
      <p className="mt-4 text-center text-sm text-muted-foreground">
        New politician?{" "}
        <Link
          href={routes.auth.politicianSignup}
          className="font-medium text-primary hover:underline"
        >
          Register
        </Link>
      </p>
    </AuthLayout>
  );
}

import Link from "next/link";
import { AuthLayout } from "@/components/layout/auth-layout";
import { PoliticianSignupForm } from "@/components/forms/politician-signup-form";
import { routes } from "@/config/routes";

export default function PoliticianSignupPage() {
  return (
    <AuthLayout
      title="Politician registration"
      subtitle="Milestone 4 — separate from citizen accounts"
    >
      <PoliticianSignupForm />
      <p className="mt-4 text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link
          href={routes.auth.politicianLogin}
          className="font-medium text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

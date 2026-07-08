import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-muted/40 to-background">
      <header className="border-b bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <span className="text-lg font-semibold text-primary">
            {siteConfig.name}
          </span>
          <nav className="flex gap-2">
            <Button variant="ghost" asChild>
              <Link href={routes.auth.politicianLogin}>Politician login</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={routes.auth.adminLogin}>Admin login</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-16">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-bold tracking-tight">
            Politician registration &amp; verification
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Milestone 4 web portal: self-registration, participation fee,
            Agora team verification, and verified politician analytics.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>For politicians</CardTitle>
              <CardDescription>
                Register, pay the participation fee, and track verification.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button asChild>
                <Link href={routes.auth.politicianSignup}>Create account</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={routes.auth.politicianLogin}>Sign in</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>For Agora administrators</CardTitle>
              <CardDescription>
                Review applications, approve profiles, and manage legacy admin
                tools.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button asChild>
                <Link href={routes.admin.applications}>
                  Politician applications
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={routes.auth.adminLogin}>Admin sign in</Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        <p className="mt-12 text-sm text-muted-foreground">
          Citizen voting uses the React Native app. This portal does not replace
          citizen auth or mobile voting flows.
        </p>

        <footer className="mt-16 border-t pt-8 text-sm text-muted-foreground">
          <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Legal">
            <Link
              href={routes.legal.privacy}
              className="hover:text-foreground hover:underline"
            >
              Privacy Policy
            </Link>
            <Link
              href={routes.legal.terms}
              className="hover:text-foreground hover:underline"
            >
              Terms &amp; Conditions
            </Link>
            <Link
              href={routes.legal.contact}
              className="hover:text-foreground hover:underline"
            >
              Contact &amp; Support
            </Link>
          </nav>
        </footer>
      </main>
    </div>
  );
}

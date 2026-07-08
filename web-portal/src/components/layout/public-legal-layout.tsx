import Link from "next/link";

import { legalConfig } from "@/lib/constants/legal";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";

const legalLinks = [
  { href: routes.legal.privacy, label: "Privacy Policy" },
  { href: routes.legal.terms, label: "Terms & Conditions" },
  { href: routes.legal.contact, label: "Contact & Support" },
] as const;

export function PublicLegalLayout({
  children,
  title,
  description,
}: {
  children: React.ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-muted/30 to-background">
      <header className="border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Link href={routes.home} className="text-lg font-semibold text-primary">
            {siteConfig.name}
          </Link>
          <nav
            className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground"
            aria-label="Legal and support"
          >
            {legalLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-foreground hover:underline"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <header className="mb-8 border-b pb-6">
          <p className="text-sm font-medium text-primary">{legalConfig.appName}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground">
            {title}
          </h1>
          {description ? (
            <p className="mt-2 text-muted-foreground">{description}</p>
          ) : null}
          <p className="mt-3 text-xs text-muted-foreground">
            Last updated: {legalConfig.lastUpdated}
          </p>
        </header>

        <article className="legal-prose space-y-6 text-sm leading-relaxed text-foreground sm:text-base">
          {children}
        </article>
      </main>

      <footer className="border-t bg-card/50">
        <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {new Date().getFullYear()} {legalConfig.operatorName}.{" "}
            {legalConfig.appShortName} — civic participation platform.
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {legalLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-foreground hover:underline"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

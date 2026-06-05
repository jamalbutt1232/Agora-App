import Link from "next/link";
import { siteConfig } from "@/config/site";

export function AuthLayout({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      <div className="border-b bg-card px-6 py-4">
        <Link href="/" className="text-lg font-semibold text-primary">
          {siteConfig.name}
        </Link>
      </div>
      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md space-y-2">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-semibold">{title}</h1>
            {subtitle ? (
              <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

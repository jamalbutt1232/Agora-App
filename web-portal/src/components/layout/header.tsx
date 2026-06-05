"use client";

type Props = {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
};

export function Header({ title, subtitle, actions }: Props) {
  return (
    <header className="flex flex-col gap-2 border-b bg-background px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle ? (
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </header>
  );
}

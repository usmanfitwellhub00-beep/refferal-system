import type { ReactNode } from "react";

// Register-only layout (the one page that imports this). No side panel -
// just a single centered card, sized to fit one viewport without a
// vertical scrollbar on typical screens.
export function AuthLayout({
  title,
  subtitle,
  notice,
  children,
}: {
  title: string;
  subtitle: string;
  notice?: string;
  children: ReactNode;
}) {
  return (
    <main className="flex h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="mb-1 text-xl font-semibold text-slate-900 sm:text-2xl">{title}</h2>
        <p className="mb-5 text-sm text-slate-600">{subtitle}</p>
        {notice && (
          <p className="mb-5 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
            {notice}
          </p>
        )}
        {children}
      </div>
    </main>
  );
}

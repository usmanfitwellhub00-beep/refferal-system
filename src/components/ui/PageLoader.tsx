import { Tr } from "@/components/i18n/Tr";

// Shared visual for every route-level loading.tsx - Next.js shows this
// automatically while a Server Component page is fetching its data,
// swapping in just for the page content. The surrounding layout (sidebar,
// topbar, bottom nav) stays mounted the whole time, so only the content
// area blanks to this spinner rather than the whole screen flashing.
export function PageLoader() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 py-16">
      <div
        aria-hidden
        className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-brand-600"
      />
      <p className="text-sm text-muted-foreground">
        <Tr k="common.loading" />
      </p>
    </div>
  );
}

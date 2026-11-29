import { PageLoader } from "@/components/ui/PageLoader";

// Root-level fallback - covers the very first navigation into the portal
// (login/register/onboarding) before any section-specific loading.tsx
// below takes over.
export default function RootLoading() {
  return <PageLoader />;
}

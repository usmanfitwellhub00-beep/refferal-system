import { PageLoader } from "@/components/ui/PageLoader";

// Automatically shown by Next.js while any /admin/* page's Server
// Component is fetching from the DB - the sidebar/topbar from
// admin/layout.tsx keep rendering underneath, only this content area
// blanks to the spinner.
export default function AdminLoading() {
  return <PageLoader />;
}

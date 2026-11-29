import { LoginScreen } from "@/components/auth/LoginScreen";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;

  return <LoginScreen showIdleNotice={reason === "idle"} />;
}

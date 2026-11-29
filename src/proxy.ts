import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import authConfig from "@/auth.config";

// A second, edge-safe NextAuth instance built from the provider-less config
// - see src/auth.config.ts for why. This one is only ever used to read the
// JWT session cookie in middleware, never to sign in.
const { auth } = NextAuth(authConfig);

const PUBLIC_PATHS = ["/", "/login", "/register"];

function isPublicPath(pathname: string) {
  return (
    PUBLIC_PATHS.includes(pathname) ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/public")
  );
}

// Gates every non-public route behind authentication. Fine-grained
// status/role checks (pending_payment vs active, which role can see which
// section) live in each route group's layout via
// requireRole()/requireOnboarding() - see src/lib/auth.ts.
export const proxy = auth((req) => {
  const isLoggedIn = Boolean(req.auth);
  const { pathname } = req.nextUrl;

  if (!isLoggedIn && !isPublicPath(pathname)) {
    const redirectUrl = new URL("/login", req.url);
    redirectUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (isLoggedIn && (pathname === "/login" || pathname === "/register")) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    /*
     * Run on every path except static assets, so the session cookie check
     * stays fresh everywhere, but skip anything with a file extension
     * (images, fonts, etc.) and Next's own internals.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

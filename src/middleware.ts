import { NextRequest, NextResponse } from "next/server";

const PROTECTED = [
  "/dashboard",
  "/sessions/create",
  "/ai-practice",
  "/settings",
  "/profile",
];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isProtected = PROTECTED.some((p) => pathname.startsWith(p));

  if (!isProtected) return NextResponse.next();

  // Check for any NextAuth session cookie (works for both JWT and database strategies)
  const sessionCookie =
    req.cookies.get("__Host-authjs.session-token") ??
    req.cookies.get("authjs.session-token") ??
    req.cookies.get("__Secure-next-auth.session-token") ??
    req.cookies.get("next-auth.session-token");

  if (!sessionCookie) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
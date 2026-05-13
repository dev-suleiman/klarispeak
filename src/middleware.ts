import { NextRequest, NextResponse } from "next/server";

const PROTECTED = [
	"/dashboard",
	"/sessions/create",
	"/ai-practice",
	"/settings",
	"/profile",
	"/sessions",
	"/admin",
];

const AUTH_ROUTES = ["/login", "/register"];

/**
 * Auth.js v5 defaultCookies() uses `__Secure-authjs.session-token` when the app
 * URL is HTTPS, and plain `authjs.session-token` on HTTP (e.g. localhost).
 * Large JWTs are split into `.0`, `.1`, … chunk cookies — all share the same prefix.
 * @see node_modules/@auth/core/lib/utils/cookie.js `defaultCookies`
 */
function hasAuthJsSessionCookie(req: NextRequest): boolean {
  const prefixes = [
    "__Secure-authjs.session-token",
    "__Host-authjs.session-token",
    "authjs.session-token",
  ];
  for (const { name, value } of req.cookies.getAll()) {
    if (!value) continue;
    if (
      prefixes.some(
        (p) => name === p || name.startsWith(`${p}.`),
      )
    ) {
      return true;
    }
  }
  return false;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Don't apply middleware to auth routes
  if (AUTH_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  const isProtected = PROTECTED.some((p) => pathname.startsWith(p));

  if (!isProtected) return NextResponse.next();

  if (!hasAuthJsSessionCookie(req)) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
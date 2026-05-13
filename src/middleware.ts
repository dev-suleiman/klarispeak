import { NextRequest, NextResponse } from "next/server";

const PROTECTED = [
  "/dashboard",
  "/sessions/create",
  "/ai-practice",
  "/settings",
  "/profile",
  "/sessions",
];

const AUTH_ROUTES = ["/login", "/register"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  
  // Don't apply middleware to auth routes
  if (AUTH_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }
  
  const isProtected = PROTECTED.some((p) => pathname.startsWith(p));

  if (!isProtected) return NextResponse.next();

  // Check for NextAuth session cookie - check both possible names
  const sessionToken =
    req.cookies.get("__Host-authjs.session-token")?.value || // Production (HTTPS)
    req.cookies.get("authjs.session-token")?.value; // Development (HTTP)

  if (!sessionToken) {
    console.log(`[Middleware] No session found for ${pathname}, redirecting to login`);
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  console.log(`[Middleware] Session valid for ${pathname}`);
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
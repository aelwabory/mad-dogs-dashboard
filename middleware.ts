import { NextRequest, NextResponse } from "next/server"

const PUBLIC_PATHS = ["/login", "/api/login"]

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Allow login page, login API, Next internals, and favicon
  if (
    PUBLIC_PATHS.some((p) => pathname.startsWith(p)) ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon")
  ) {
    return NextResponse.next()
  }

  // Check for login cookie
  const role = req.cookies.get("md_role")?.value

  // If no cookie -> send to /login and remember where they came from
  if (!role) {
    const loginUrl = new URL("/login", req.url)
    loginUrl.searchParams.set("from", pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Logged in -> allow access
  return NextResponse.next()
}

// Match all routes except Next static/image stuff
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}

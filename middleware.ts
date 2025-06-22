import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// TEMPORARY - Set to true to bypass auth checks for testing
const BYPASS_AUTH = true

export async function middleware(request: NextRequest) {
  // TEMPORARY - Skip all checks when testing (put this first)
  if (BYPASS_AUTH) {
    console.log("[Middleware] BYPASSING ALL AUTH CHECKS FOR TESTING")
    return NextResponse.next()
  }

  // This code won't run when BYPASS_AUTH is true
  const isAdminRoute = request.nextUrl.pathname.startsWith("/admin")
  const isOperatorRoute = request.nextUrl.pathname.startsWith("/operator")

  console.log("[Middleware] Checking route:", request.nextUrl.pathname)
  console.log("[Middleware] Route type - Admin:", isAdminRoute, "Operator:", isOperatorRoute)

  // Skip middleware for non-protected routes
  if (!isAdminRoute && !isOperatorRoute) {
    return NextResponse.next()
  }

  console.log("[Middleware] Allowing access for development")
  return NextResponse.next()
}

// Apply this middleware to admin and operator routes
export const config = {
  matcher: ["/admin/:path*", "/operator/:path*"],
}

import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// TEMPORARY - Set to true to bypass auth checks for testing
const BYPASS_AUTH = true

export async function middleware(request: NextRequest) {
  // Determine required role based on the route
  const isAdminRoute = request.nextUrl.pathname.startsWith("/admin")
  const isOperatorRoute = request.nextUrl.pathname.startsWith("/operator")

  console.log("[Middleware] Checking route:", request.nextUrl.pathname)
  console.log("[Middleware] Route type - Admin:", isAdminRoute, "Operator:", isOperatorRoute)

  // TEMPORARY - Skip all checks when testing
  if (BYPASS_AUTH) {
    console.log("[Middleware] BYPASSING AUTH CHECK FOR TESTING")
    return NextResponse.next()
  }

  // Skip middleware for non-protected routes
  if (!isAdminRoute && !isOperatorRoute) {
    return NextResponse.next()
  }

  // For now, let's bypass the complex auth checking and allow access
  // We'll implement proper auth checking later
  console.log("[Middleware] Allowing access for development")
  return NextResponse.next()
}

// Apply this middleware to admin and operator routes
export const config = {
  matcher: ["/admin/:path*", "/operator/:path*"],
}

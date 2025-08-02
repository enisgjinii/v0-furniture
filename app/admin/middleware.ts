import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// This function can be marked `async` if using `await` inside
export function middleware(request: NextRequest) {
  console.log("Admin Middleware:", request.nextUrl.pathname)
  return NextResponse.next()
}

// See the documentation for more information about defining matchers
export const config = {
  matcher: "/admin/:path*",
}

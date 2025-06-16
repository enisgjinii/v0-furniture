"use client"

import Link from "next/link"
import { useState, useEffect } from "react"
import { Menu, ShoppingCart, X, User, ChevronDown, Settings, LogOut, FileText, ShieldCheck, Wrench } from "lucide-react"
import { useRouter, usePathname } from "next/navigation"

import { Button } from "@/components/ui/button"
import { AuthModal } from "@/components/auth-modal"
import { getSupabaseClient } from "@/utils/supabase-client"
import { hasRole } from "@/utils/role-utils"
import { isSupabaseConfigured } from "@/lib/env-check"
import type { User as SupabaseUser } from "@supabase/supabase-js"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isOperator, setIsOperator] = useState(false)
  const [roleCheckLoading, setRoleCheckLoading] = useState(false)
  const [supabaseAvailable, setSupabaseAvailable] = useState(false)
  const [cartItemCount, setCartItemCount] = useState(0)
  const router = useRouter()
  const pathname = usePathname()

  // Check for user authentication status on component mount
  useEffect(() => {
    const checkUser = async () => {
      try {
        // First check if Supabase is configured
        if (!isSupabaseConfigured()) {
          console.log("[Navbar] Supabase not configured")
          setSupabaseAvailable(false)
          setLoading(false)
          // Load cart count from localStorage for demo mode
          loadCartCountFromLocalStorage()
          return
        }

        setSupabaseAvailable(true)
        const supabase = getSupabaseClient()

        // Add timeout to prevent infinite loading
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Auth check timeout")), 5000),
        )

        const authPromise = supabase.auth.getSession()
        const { data, error } = (await Promise.race([authPromise, timeoutPromise])) as any

        if (error) throw error

        setUser(data.session?.user || null)

        // If user is logged in, check roles and fetch profile info
        if (data.session?.user) {
          setRoleCheckLoading(true)

          // Check roles using the role-utils with timeout
          console.log("[Navbar] Checking user roles...")
          try {
            const rolePromises = Promise.all([hasRole("admin"), hasRole("operator")])
            const roleTimeout = new Promise((_, reject) =>
              setTimeout(() => reject(new Error("Role check timeout")), 3000),
            )

            const [adminRoleCheck, operatorRoleCheck] = (await Promise.race([rolePromises, roleTimeout])) as [
              boolean,
              boolean,
            ]

            console.log("[Navbar] Role check results - Admin:", adminRoleCheck, "Operator:", operatorRoleCheck)

            setIsAdmin(adminRoleCheck)
            setIsOperator(operatorRoleCheck)
          } catch (roleError) {
            console.error("[Navbar] Role check failed:", roleError)
            setIsAdmin(false)
            setIsOperator(false)
          }

          setRoleCheckLoading(false)

          // Fetch profile info with timeout
          try {
            const profilePromise = supabase
              .from("profiles")
              .select("avatar_url")
              .eq("id", data.session.user.id)
              .single()
            const profileTimeout = new Promise((_, reject) =>
              setTimeout(() => reject(new Error("Profile fetch timeout")), 3000),
            )

            const { data: profileData } = (await Promise.race([profilePromise, profileTimeout])) as any

            if (profileData?.avatar_url) {
              setAvatarUrl(profileData.avatar_url)
            }
          } catch (profileError) {
            console.error("[Navbar] Profile fetch failed:", profileError)
          }

          // Load cart count from database
          loadCartCountFromDatabase(data.session.user.id)
        } else {
          setIsAdmin(false)
          setIsOperator(false)
          setRoleCheckLoading(false)
          // Load cart count from localStorage for anonymous users
          loadCartCountFromLocalStorage()
        }

        setLoading(false)
      } catch (error) {
        console.error("Error checking auth state:", error)
        setLoading(false)
        setUser(null)
        setIsAdmin(false)
        setIsOperator(false)
        setRoleCheckLoading(false)
        loadCartCountFromLocalStorage()
      }
    }

    checkUser()

    // Set up auth state listener with proper cleanup only if Supabase is available
    let authListener: any = null
    if (isSupabaseConfigured()) {
      try {
        const supabase = getSupabaseClient()
        const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
          console.log("[Navbar] Auth state changed:", event)
          setUser(session?.user || null)

          // Check roles on auth state change
          if (session?.user) {
            setRoleCheckLoading(true)
            console.log("[Navbar] Auth state change - checking roles...")

            try {
              const [adminRoleCheck, operatorRoleCheck] = await Promise.all([hasRole("admin"), hasRole("operator")])

              console.log(
                "[Navbar] Auth state change - Role results - Admin:",
                adminRoleCheck,
                "Operator:",
                operatorRoleCheck,
              )

              setIsAdmin(adminRoleCheck)
              setIsOperator(operatorRoleCheck)
            } catch (error) {
              console.error("[Navbar] Role check failed on auth change:", error)
              setIsAdmin(false)
              setIsOperator(false)
            }

            setRoleCheckLoading(false)

            // Fetch avatar
            try {
              const { data: profileData } = await supabase
                .from("profiles")
                .select("avatar_url")
                .eq("id", session.user.id)
                .single()

              if (profileData?.avatar_url) {
                setAvatarUrl(profileData.avatar_url)
              }
            } catch (error) {
              console.error("[Navbar] Avatar fetch failed:", error)
            }

            // Load cart count
            loadCartCountFromDatabase(session.user.id)
          } else {
            setIsAdmin(false)
            setIsOperator(false)
            setAvatarUrl(null)
            setRoleCheckLoading(false)
            loadCartCountFromLocalStorage()
          }
        })
        authListener = data
      } catch (error) {
        console.error("Failed to set up auth listener:", error)
      }
    }

    return () => {
      if (authListener?.subscription) {
        authListener.subscription.unsubscribe()
      }
    }
  }, [])

  // Load cart count from database
  const loadCartCountFromDatabase = async (userId: string) => {
    try {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase.from("plate_orders").select("quantity").eq("user_id", userId)

      if (error) throw error

      const totalItems = data?.reduce((sum, order) => sum + order.quantity, 0) || 0
      setCartItemCount(totalItems)
    } catch (error) {
      console.error("Error loading cart count:", error)
      loadCartCountFromLocalStorage()
    }
  }

  // Load cart count from localStorage
  const loadCartCountFromLocalStorage = () => {
    try {
      const savedOrders = localStorage.getItem("plate_orders")
      if (savedOrders) {
        const orders = JSON.parse(savedOrders)
        const totalItems = orders.reduce((sum: number, order: any) => sum + order.quantity, 0)
        setCartItemCount(totalItems)
      }
    } catch (error) {
      console.error("Error loading cart count from localStorage:", error)
      setCartItemCount(0)
    }
  }

  // Function to handle sign out
  const handleSignOut = async () => {
    if (!supabaseAvailable) return

    try {
      const supabase = getSupabaseClient()
      await supabase.auth.signOut()
      router.push("/")
    } catch (error) {
      console.error("Error signing out:", error)
    }
  }

  // Get user display name
  const getUserDisplayName = () => {
    if (!user) return "User"

    // If we have full_name in user metadata, use only the first name
    if (user.user_metadata?.full_name) {
      // Split the full name and return only the first part
      return user.user_metadata.full_name.split(" ")[0]
    }

    // Fallback to email or "User"
    return user.email?.split("@")[0] || "User"
  }

  // Get initials for avatar fallback
  const getInitials = () => {
    const name = getUserDisplayName()
    return name === "User"
      ? "U"
      : name
          .split(" ")
          .map((part: string) => part[0])
          .slice(0, 2)
          .join("")
          .toUpperCase()
  }

  // Check if a link is active
  const isActiveLink = (href: string) => {
    return pathname === href
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background shadow-sm">
      {/* Top banner */}
      <div className="bg-amber-100 py-2 px-4 text-center text-sm">
        <div className="flex justify-center items-center gap-6">
          <div className="flex items-center gap-2">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Bespoke Furniture</span>
          </div>
          <div className="flex items-center gap-2">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Sustainable Materials</span>
          </div>
          <div className="hidden md:flex items-center gap-2">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Free Delivery</span>
          </div>
        </div>
      </div>

      {/* Main navigation */}
      <div className="container flex h-16 items-center">
        <div className="mr-4 flex">
          <Link href="/" className="flex items-center space-x-2">
            <span className="font-bold text-xl">FurniConfig</span>
          </Link>
        </div>
        <div className="hidden md:flex items-center space-x-6 text-sm font-medium">
          <Link
            href="/gallery"
            className={`transition-colors hover:text-foreground/80 relative group ${
              isActiveLink("/gallery") ? "text-foreground" : "text-foreground/60"
            }`}
          >
            Shop for furniture
            <span
              className={`absolute inset-x-0 -bottom-1 h-0.5 bg-foreground transition-transform origin-left ${
                isActiveLink("/gallery") ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
              }`}
            ></span>
          </Link>
          <Link
            href="/builder"
            className={`transition-colors hover:text-foreground/80 relative group ${
              isActiveLink("/builder") ? "text-foreground" : "text-foreground/60"
            }`}
          >
            Design your own
            <span
              className={`absolute inset-x-0 -bottom-1 h-0.5 bg-foreground transition-transform origin-left ${
                isActiveLink("/builder") ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
              }`}
            ></span>
          </Link>
          <Link
            href="/order-plates"
            className={`transition-colors hover:text-foreground/80 relative group ${
              isActiveLink("/order-plates") ? "text-foreground" : "text-foreground/60"
            }`}
          >
            Order Plates
            <span
              className={`absolute inset-x-0 -bottom-1 h-0.5 bg-foreground transition-transform origin-left ${
                isActiveLink("/order-plates") ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
              }`}
            ></span>
          </Link>
          <Link
            href="/help"
            className={`transition-colors hover:text-foreground/80 relative group ${
              isActiveLink("/help") ? "text-foreground" : "text-foreground/60"
            }`}
          >
            Services & Help
            <span
              className={`absolute inset-x-0 -bottom-1 h-0.5 bg-foreground transition-transform origin-left ${
                isActiveLink("/help") ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
              }`}
            ></span>
          </Link>
        </div>
        <div className="flex items-center ml-auto">
          {/* Cart Icon with Badge */}
          <Button variant="ghost" size="icon" className="mr-2 relative" onClick={() => router.push("/order-plates")}>
            <ShoppingCart className="h-5 w-5" />
            {cartItemCount > 0 && (
              <Badge
                variant="destructive"
                className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
              >
                {cartItemCount > 99 ? "99+" : cartItemCount}
              </Badge>
            )}
            <span className="sr-only">Shopping cart ({cartItemCount} items)</span>
          </Button>

          {/* Conditional rendering based on authentication state */}
          {!supabaseAvailable ? (
            <Button variant="outline" size="sm" className="hidden md:inline-flex mr-2" disabled>
              Auth Unavailable
            </Button>
          ) : loading ? (
            <Button variant="outline" size="sm" className="hidden md:inline-flex mr-2" disabled>
              <span className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
              Loading...
            </Button>
          ) : user ? (
            <div className="hidden md:flex items-center gap-3">
              <Link href="/my-projects">
                <Button variant="outline" size="sm">
                  My Projects
                </Button>
              </Link>

              {/* Show role loading state */}
              {roleCheckLoading ? (
                <Button variant="outline" size="sm" disabled>
                  <span className="h-3 w-3 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                  Checking roles...
                </Button>
              ) : (
                <>
                  {/* Operator Quick Access Button for Desktop */}
                  {isOperator && (
                    <Link href="/operator">
                      <Button
                        variant="default"
                        size="sm"
                        className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
                      >
                        <Wrench className="h-4 w-4" />
                        <span>Operator</span>
                      </Button>
                    </Link>
                  )}

                  {/* Admin Quick Access Button for Desktop */}
                  {isAdmin && (
                    <Button
                      variant="default"
                      size="sm"
                      className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white shadow-sm"
                      onClick={() => {
                        console.log("Admin button clicked - attempting navigation to /admin")
                        router.push("/admin")
                      }}
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>Admin</span>
                    </Button>
                  )}
                </>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="flex items-center gap-2 font-normal">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={avatarUrl || undefined} alt={getUserDisplayName()} />
                      <AvatarFallback>{getInitials()}</AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:inline-block">{getUserDisplayName()}</span>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{getUserDisplayName()}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                      {/* Show roles in dropdown */}
                      <div className="flex gap-1 mt-1">
                        {isAdmin && <span className="text-xs bg-amber-100 text-amber-800 px-1 rounded">Admin</span>}
                        {isOperator && (
                          <span className="text-xs bg-indigo-100 text-indigo-800 px-1 rounded">Operator</span>
                        )}
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <Link href="/profile">
                    <DropdownMenuItem>
                      <User className="mr-2 h-4 w-4" />
                      <span>Profile</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/my-projects">
                    <DropdownMenuItem>
                      <FileText className="mr-2 h-4 w-4" />
                      <span>My Projects</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/order-plates">
                    <DropdownMenuItem>
                      <ShoppingCart className="mr-2 h-4 w-4" />
                      <span>Order Plates</span>
                      {cartItemCount > 0 && (
                        <Badge variant="secondary" className="ml-auto">
                          {cartItemCount}
                        </Badge>
                      )}
                    </DropdownMenuItem>
                  </Link>

                  {/* Operator Option in Dropdown */}
                  {isOperator && (
                    <Link href="/operator">
                      <DropdownMenuItem className="text-indigo-600 font-medium">
                        <Wrench className="mr-2 h-4 w-4" />
                        <span>Operator Dashboard</span>
                      </DropdownMenuItem>
                    </Link>
                  )}

                  {/* Admin Option in Dropdown */}
                  {isAdmin && (
                    <DropdownMenuItem
                      className="text-amber-600 font-medium"
                      onClick={() => {
                        console.log("Admin dropdown item clicked - attempting navigation to /admin")
                        router.push("/admin")
                      }}
                    >
                      <ShieldCheck className="mr-2 h-4 w-4" />
                      <span>Admin Dashboard</span>
                    </DropdownMenuItem>
                  )}
                  <Link href="/profile?tab=security">
                    <DropdownMenuItem>
                      <Settings className="mr-2 h-4 w-4" />
                      <span>Settings</span>
                    </DropdownMenuItem>
                  </Link>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Sign out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="hidden md:inline-flex mr-2"
              onClick={() => setIsAuthModalOpen(true)}
            >
              <User className="h-4 w-4 mr-2" />
              Sign In
            </Button>
          )}

          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setIsMenuOpen(true)}>
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle menu</span>
          </Button>
        </div>
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 bg-background md:hidden">
          <div className="flex h-16 items-center justify-between px-4 border-b">
            <Link href="/" className="flex items-center space-x-2">
              <span className="font-bold text-xl">FurniConfig</span>
            </Link>
            <Button variant="ghost" size="icon" onClick={() => setIsMenuOpen(false)}>
              <X className="h-5 w-5" />
              <span className="sr-only">Close menu</span>
            </Button>
          </div>

          {/* User info at top of mobile menu if logged in */}
          {user && supabaseAvailable && (
            <div className="p-4 border-b flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={avatarUrl || undefined} alt={getUserDisplayName()} />
                <AvatarFallback>{getInitials()}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{getUserDisplayName()}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
                <div className="flex gap-1 mt-1">
                  {isAdmin && <span className="text-xs bg-amber-100 text-amber-800 px-1 rounded">Admin</span>}
                  {isOperator && <span className="text-xs bg-indigo-100 text-indigo-800 px-1 rounded">Operator</span>}
                </div>
              </div>
            </div>
          )}

          <nav className="grid gap-1 p-4 text-lg">
            <Link
              href="/gallery"
              className={`flex items-center p-3 rounded-md hover:bg-muted transition-colors ${
                isActiveLink("/gallery") ? "bg-muted font-medium" : ""
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              Shop for furniture
            </Link>
            <Link
              href="/builder"
              className={`flex items-center p-3 rounded-md hover:bg-muted transition-colors ${
                isActiveLink("/builder") ? "bg-muted font-medium" : ""
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              Design your own
            </Link>
            <Link
              href="/order-plates"
              className={`flex items-center justify-between p-3 rounded-md hover:bg-muted transition-colors ${
                isActiveLink("/order-plates") ? "bg-muted font-medium" : ""
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              <span>Order Plates</span>
              {cartItemCount > 0 && <Badge variant="secondary">{cartItemCount}</Badge>}
            </Link>
            <Link
              href="/help"
              className={`flex items-center p-3 rounded-md hover:bg-muted transition-colors ${
                isActiveLink("/help") ? "bg-muted font-medium" : ""
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              Services & Help
            </Link>

            {/* Mobile auth options */}
            {supabaseAvailable && user ? (
              <>
                <div className="h-px bg-border my-2"></div>
                <Link
                  href="/profile"
                  className="flex items-center p-3 rounded-md hover:bg-muted transition-colors"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <User className="mr-3 h-5 w-5" />
                  Profile
                </Link>
                <Link
                  href="/my-projects"
                  className="flex items-center p-3 rounded-md hover:bg-muted transition-colors"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <FileText className="mr-3 h-5 w-5" />
                  My Projects
                </Link>

                {/* Operator Option in Mobile Menu */}
                {isOperator && (
                  <Link
                    href="/operator"
                    className="flex items-center p-3 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <Wrench className="mr-3 h-5 w-5" />
                    <span className="font-medium">Operator Dashboard</span>
                  </Link>
                )}

                {/* Admin Option in Mobile Menu */}
                {isAdmin && (
                  <Button
                    className="flex items-center justify-start p-3 w-full rounded-md bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
                    variant="ghost"
                    onClick={() => {
                      console.log("Mobile admin button clicked - attempting navigation to /admin")
                      setIsMenuOpen(false)
                      router.push("/admin")
                    }}
                  >
                    <ShieldCheck className="mr-3 h-5 w-5" />
                    <span className="font-medium">Admin Dashboard</span>
                  </Button>
                )}
                <Link
                  href="/profile?tab=security"
                  className="flex items-center p-3 rounded-md hover:bg-muted transition-colors"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Settings className="mr-3 h-5 w-5" />
                  Settings
                </Link>
                <div className="h-px bg-border my-2"></div>
                <Button
                  variant="outline"
                  className="mt-2 w-full justify-start"
                  onClick={() => {
                    handleSignOut()
                    setIsMenuOpen(false)
                  }}
                >
                  <LogOut className="mr-3 h-5 w-5" />
                  Sign Out
                </Button>
              </>
            ) : supabaseAvailable ? (
              <>
                <div className="h-px bg-border my-2"></div>
                <Button
                  variant="outline"
                  className="w-full justify-start mt-2"
                  onClick={() => {
                    setIsMenuOpen(false)
                    setIsAuthModalOpen(true)
                  }}
                >
                  <User className="mr-3 h-5 w-5" />
                  Sign In
                </Button>
              </>
            ) : (
              <>
                <div className="h-px bg-border my-2"></div>
                <div className="p-3 text-sm text-muted-foreground text-center">
                  Authentication unavailable
                  <br />
                  <span className="text-xs">Database not configured</span>
                </div>
              </>
            )}
          </nav>
        </div>
      )}

      {/* Auth Modal - only show if Supabase is available */}
      {supabaseAvailable && isAuthModalOpen && (
        <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      )}
    </header>
  )
}

"use client"

import Link from "next/link"
import { useState, useEffect } from "react"
import { Menu, ShoppingCart, X, User, ChevronDown, Settings, LogOut, FileText, ShieldCheck, Wrench } from "lucide-react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { AuthModal } from "@/components/auth-modal"
import { getSupabaseClient } from "@/utils/supabase-client"
import { getCurrentUserRoles } from "@/utils/role-utils"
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

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [userRoles, setUserRoles] = useState<string[]>([])
  const router = useRouter()

  const isAdmin = userRoles.includes("admin")
  const isOperator = userRoles.includes("operator")

  useEffect(() => {
    let mounted = true

    const forceStopLoading = setTimeout(() => {
      if (mounted) {
        setLoading(false)
      }
    }, 2000)

    const checkUser = async () => {
      try {
        const supabase = getSupabaseClient()

        const authPromise = supabase.auth.getSession()
        const timeoutPromise = new Promise<any>((resolve) => {
          setTimeout(() => resolve({ data: { session: null }, error: null }), 1500)
        })

        const { data, error } = await Promise.race([authPromise, timeoutPromise])

        if (!mounted) return

        const currentUser = data.session?.user || null
        setUser(currentUser)

        if (currentUser) {
          try {
            const rolesPromise = getCurrentUserRoles()
            const rolesTimeoutPromise = new Promise<string[]>((resolve) => {
              setTimeout(() => resolve([]), 1500)
            })

            const roles = await Promise.race([rolesPromise, rolesTimeoutPromise])

            if (mounted) {
              setUserRoles(roles)
            }
          } catch (roleError) {
            console.error("[v0] Navbar: Role fetch failed:", roleError)
            if (mounted) {
              setUserRoles([])
            }
          }

          supabase
            .from("profiles")
            .select("avatar_url")
            .eq("id", currentUser.id)
            .single()
            .then(({ data: profileData }) => {
              if (profileData?.avatar_url && mounted) {
                setAvatarUrl(profileData.avatar_url)
              }
            })
            .catch((err) => console.error("[v0] Profile fetch failed:", err))
        } else {
          setUserRoles([])
          setAvatarUrl(null)
        }

        if (mounted) {
          setLoading(false)
          clearTimeout(forceStopLoading)
        }
      } catch (error) {
        console.error("Error checking auth state:", error)
        if (mounted) {
          setLoading(false)
          setUser(null)
          setUserRoles([])
          clearTimeout(forceStopLoading)
        }
      }
    }

    checkUser()

    const supabase = getSupabaseClient()
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return

      const currentUser = session?.user || null
      setUser(currentUser)

      if (currentUser) {
        if (event === "SIGNED_IN" || event === "USER_UPDATED") {
          try {
            const roles = await getCurrentUserRoles()
            if (mounted) {
              setUserRoles(roles)
            }
          } catch (error) {
            console.error("[v0] Role fetch in auth listener failed:", error)
          }

          const { data: profileData } = await supabase
            .from("profiles")
            .select("avatar_url")
            .eq("id", currentUser.id)
            .single()

          if (profileData?.avatar_url && mounted) {
            setAvatarUrl(profileData.avatar_url)
          }
        }
      } else {
        setUserRoles([])
        setAvatarUrl(null)
      }
    })

    return () => {
      mounted = false
      clearTimeout(forceStopLoading)
      if (authListener?.subscription) {
        authListener.subscription.unsubscribe()
      }
    }
  }, [])

  const handleSignOut = async () => {
    try {
      const supabase = getSupabaseClient()
      await supabase.auth.signOut()
      router.push("/")
    } catch (error) {
      console.error("Error signing out:", error)
    }
  }

  const getUserDisplayName = () => {
    if (!user) return "User"

    if (user.user_metadata?.full_name) {
      return user.user_metadata.full_name.split(" ")[0]
    }

    return user.email?.split("@")[0] || "User"
  }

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

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background shadow-sm">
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

      <div className="container flex h-16 items-center">
        <div className="mr-4 flex">
          <Link href="/" className="flex items-center space-x-2">
            <span className="font-bold text-xl">MojMizar</span>
          </Link>
        </div>
        <div className="hidden md:flex items-center space-x-6 text-sm font-medium">
          <Link href="/gallery" className="transition-colors hover:text-foreground/80 relative group">
            Shop for furniture
            <span className="absolute inset-x-0 -bottom-1 h-0.5 bg-foreground scale-x-0 group-hover:scale-x-100 transition-transform origin-left"></span>
          </Link>
          <Link href="/builder" className="transition-colors hover:text-foreground/80 relative group">
            Design your own
            <span className="absolute inset-x-0 -bottom-1 h-0.5 bg-foreground scale-x-0 group-hover:scale-x-100 transition-transform origin-left"></span>
          </Link>
          <Link href="/help" className="transition-colors hover:text-foreground/80 relative group">
            Services & Help
            <span className="absolute inset-x-0 -bottom-1 h-0.5 bg-foreground scale-x-0 group-hover:scale-x-100 transition-transform origin-left"></span>
          </Link>
        </div>
        <div className="flex items-center ml-auto">
          <Button variant="ghost" size="icon" className="mr-2">
            <ShoppingCart className="h-5 w-5" />
            <span className="sr-only">Shopping cart</span>
          </Button>

          {loading ? (
            <Button variant="outline" size="sm" className="hidden md:inline-flex mr-2 bg-transparent" disabled>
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

              {isAdmin && (
                <Button
                  variant="default"
                  size="sm"
                  className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white shadow-sm"
                  onClick={() => {
                    router.push("/admin")
                  }}
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Admin</span>
                </Button>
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

                  {isOperator && (
                    <Link href="/operator">
                      <DropdownMenuItem className="text-indigo-600 font-medium">
                        <Wrench className="mr-2 h-4 w-4" />
                        <span>Operator Dashboard</span>
                      </DropdownMenuItem>
                    </Link>
                  )}

                  {isAdmin && (
                    <DropdownMenuItem
                      className="text-amber-600 font-medium"
                      onClick={() => {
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
              className="hidden md:inline-flex mr-2 bg-transparent"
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

      {isMenuOpen && (
        <div className="fixed inset-0 z-50 bg-background md:hidden">
          <div className="flex h-16 items-center justify-between px-4 border-b">
            <Link href="/" className="flex items-center space-x-2">
              <span className="font-bold text-xl">MojMizar</span>
            </Link>
            <Button variant="ghost" size="icon" onClick={() => setIsMenuOpen(false)}>
              <X className="h-5 w-5" />
              <span className="sr-only">Close menu</span>
            </Button>
          </div>

          {user && (
            <div className="p-4 border-b flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={avatarUrl || undefined} alt={getUserDisplayName()} />
                <AvatarFallback>{getInitials()}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{getUserDisplayName()}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>
          )}

          <nav className="grid gap-1 p-4 text-lg">
            <Link
              href="/gallery"
              className="flex items-center p-3 rounded-md hover:bg-muted transition-colors"
              onClick={() => setIsMenuOpen(false)}
            >
              Shop for furniture
            </Link>
            <Link
              href="/builder"
              className="flex items-center p-3 rounded-md hover:bg-muted transition-colors"
              onClick={() => setIsMenuOpen(false)}
            >
              Design your own
            </Link>
            <Link
              href="/help"
              className="flex items-center p-3 rounded-md hover:bg-muted transition-colors"
              onClick={() => setIsMenuOpen(false)}
            >
              Services & Help
            </Link>

            {user ? (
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

                {isAdmin && (
                  <Button
                    className="flex items-center justify-start p-3 w-full rounded-md bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
                    variant="ghost"
                    onClick={() => {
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
                  className="mt-2 w-full justify-start bg-transparent"
                  onClick={() => {
                    handleSignOut()
                    setIsMenuOpen(false)
                  }}
                >
                  <LogOut className="mr-3 h-5 w-5" />
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <div className="h-px bg-border my-2"></div>
                <Button
                  variant="outline"
                  className="w-full justify-start mt-2 bg-transparent"
                  onClick={() => {
                    setIsMenuOpen(false)
                    setIsAuthModalOpen(true)
                  }}
                >
                  <User className="mr-3 h-5 w-5" />
                  Sign In
                </Button>
              </>
            )}
          </nav>
        </div>
      )}

      {isAuthModalOpen && <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />}
    </header>
  )
}

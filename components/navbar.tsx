"use client"

import Link from "next/link"
import { useState, useEffect } from "react"
import { Menu, ShoppingCart, X, User, ChevronDown, Settings, LogOut, FileText, ShieldCheck, Wrench } from "lucide-react"
import { useRouter, usePathname } from "next/navigation"
import Image from "next/image"

import { Button } from "@/components/ui/button"
import { AuthModal } from "@/components/auth-modal"
import { getSupabaseClient } from "@/utils/supabase-client"
import { hasRole } from "@/utils/role-utils"
import { isSupabaseConfigured } from "@/lib/env-check"
import { useCart } from "@/contexts/cart-context"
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
import { useI18n } from "@/contexts/i18n-context"
import { LanguageSwitcher } from "@/components/language-switcher"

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
  const router = useRouter()
  const pathname = usePathname()
  const { t } = useI18n()

  // Use cart context
  const { getCartItemCount } = useCart()
  const cartItemCount = getCartItemCount()

  // Check for user authentication status on component mount
  useEffect(() => {
    let mounted = true
    let authListener: any = null

    const checkUser = async () => {
      try {
        if (!isSupabaseConfigured()) {
          console.log("[Navbar] Supabase not configured")
          setSupabaseAvailable(false)
          setLoading(false)
          return
        }

        setSupabaseAvailable(true)
        const supabase = getSupabaseClient()

        // Get session without waiting for role checks
        const { data, error } = await supabase.auth.getSession()
        if (error) throw error

        if (!mounted) return

        const currentUser = data.session?.user || null
        setUser(currentUser)
        setLoading(false) // Set loading to false immediately after getting user

        if (currentUser) {
          // Load avatar (non-blocking)
          supabase
            .from("profiles")
            .select("avatar_url")
            .eq("id", currentUser.id)
            .single()
            .then(({ data: profileData }) => {
              if (mounted && profileData?.avatar_url) {
                setAvatarUrl(profileData.avatar_url)
              }
            })
            .catch(() => {}) // Ignore avatar errors

          setRoleCheckLoading(true)

          try {
            const [adminCheck, operatorCheck] = await Promise.all([hasRole("admin"), hasRole("operator")])
            if (mounted) {
              console.log("[Navbar] Role results - Admin:", adminCheck, "Operator:", operatorCheck)
              setIsAdmin(adminCheck)
              setIsOperator(operatorCheck)
            }
          } catch (error) {
            console.warn("[Navbar] Role check failed, using defaults:", error)
            if (mounted) {
              // Default to false if role check fails
              setIsAdmin(false)
              setIsOperator(false)
            }
          } finally {
            if (mounted) {
              setRoleCheckLoading(false)
            }
          }
        } else {
          setIsAdmin(false)
          setIsOperator(false)
          setRoleCheckLoading(false)
        }
      } catch (error) {
        console.error("Error checking auth state:", error)
        if (mounted) {
          setLoading(false)
          setUser(null)
          setIsAdmin(false)
          setIsOperator(false)
          setRoleCheckLoading(false)
        }
      }
    }

    checkUser()

    // Simplified auth state listener
    if (isSupabaseConfigured()) {
      try {
        const supabase = getSupabaseClient()
        const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
          if (!mounted) return

          console.log("[Navbar] Auth state changed:", event)
          setUser(session?.user || null)

          if (session?.user && event === "SIGNED_IN") {
            setRoleCheckLoading(true)

            try {
              const [adminCheck, operatorCheck] = await Promise.all([hasRole("admin"), hasRole("operator")])
              if (mounted) {
                setIsAdmin(adminCheck)
                setIsOperator(operatorCheck)
              }
            } catch (error) {
              console.warn("[Navbar] Auth state role check failed, using defaults:", error)
              if (mounted) {
                setIsAdmin(false)
                setIsOperator(false)
              }
            } finally {
              if (mounted) {
                setRoleCheckLoading(false)
              }
            }
          } else if (!session?.user) {
            setIsAdmin(false)
            setIsOperator(false)
            setAvatarUrl(null)
            setRoleCheckLoading(false)
          }
        })
        authListener = data
      } catch (error) {
        console.error("Failed to set up auth listener:", error)
      }
    }

    return () => {
      mounted = false
      if (authListener?.subscription) {
        authListener.subscription.unsubscribe()
      }
    }
  }, [])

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
    <header className="z-50 w-full border-b bg-background shadow-sm">
      {/* Top banner with Language Switcher on the right */}
      <div className="bg-amber-100 py-2 px-4 text-sm">
        <div className="container mx-auto flex items-center justify-between gap-3">
          {/* Left spacer (keeps center content centered when switcher present) */}
          <div className="hidden md:block w-6" />

          {/* Center banner items - single line */}
          <div className="flex flex-nowrap items-center gap-6 mx-auto overflow-hidden">
            <div className="flex items-center gap-2">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="whitespace-nowrap">{t("banner.bespokeFurniture")}</span>
            </div>
            <div className="hidden sm:flex items-center gap-2">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="whitespace-nowrap">{t("banner.sustainableMaterials")}</span>
            </div>
            <div className="hidden md:flex items-center gap-2">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="whitespace-nowrap">{t("banner.freeDelivery")}</span>
            </div>
          </div>

          {/* Right - Language Switcher */}
          <div className="flex-shrink-0">
            <LanguageSwitcher />
          </div>
        </div>
      </div>

      {/* Main navigation */}
      <div className="container flex h-16 items-center">
        <div className="mr-4 flex">
          <Link href="/" className="flex items-center space-x-2">
            <Image
              src="https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/landing/logo_moj_mizar.png"
              alt="MojMizar Logo"
              width={32}
              height={32}
              className="h-8 w-8"
            />
            <span className="font-bold text-xl">{t("brand")}</span>
          </Link>
        </div>
        <div className="hidden md:flex items-center space-x-6 text-sm font-medium">
          <Link
            href="/gallery"
            className={`transition-colors hover:text-foreground/80 relative group ${
              isActiveLink("/gallery") ? "text-foreground" : "text-foreground/60"
            }`}
          >
            {t("nav.shopForFurniture")}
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
            {t("nav.designYourOwn")}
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
            {t("nav.orderPlatesMenu")}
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
            {t("nav.servicesHelp")}
            <span
              className={`absolute inset-x-0 -bottom-1 h-0.5 bg-foreground transition-transform origin-left ${
                isActiveLink("/help") ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
              }`}
            ></span>
          </Link>
        </div>
        <div className="flex items-center ml-auto gap-2">
          {/* Cart Icon with Badge */}
          <Button variant="ghost" size="icon" className="mr-2 relative" onClick={() => router.push("/cart")}>
            <ShoppingCart className="h-5 w-5" />
            {cartItemCount > 0 && (
              <Badge
                variant="destructive"
                className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
              >
                {cartItemCount > 99 ? "99+" : cartItemCount}
              </Badge>
            )}
            <span className="sr-only">{t("nav.shoppingCartAria", { count: String(cartItemCount) })}</span>
          </Button>

          {/* Conditional rendering based on authentication state */}
          {!supabaseAvailable ? (
            <Button variant="outline" size="sm" className="hidden md:inline-flex mr-2 bg-transparent" disabled>
              {t("nav.authUnavailable")}
            </Button>
          ) : loading ? (
            <Button variant="outline" size="sm" className="hidden md:inline-flex mr-2 bg-transparent" disabled>
              <span className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
              {t("nav.loading")}
            </Button>
          ) : user ? (
            <div className="hidden md:flex items-center gap-3">
              <Link href="/my-projects">
                <Button variant="outline" size="sm">
                  {t("nav.myProjects")}
                </Button>
              </Link>

              {/* Show role loading state */}
              {roleCheckLoading ? (
                <Button variant="outline" size="sm" disabled>
                  <span className="h-3 w-3 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                  {t("nav.checkingRoles")}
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
                        <span>{t("nav.operatorDashboard")}</span>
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
                      <span>{t("nav.adminDashboard")}</span>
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
                        {isAdmin && (
                          <span className="text-xs bg-amber-100 text-amber-800 px-1 rounded">{t("nav.admin")}</span>
                        )}
                        {isOperator && (
                          <span className="text-xs bg-indigo-100 text-indigo-800 px-1 rounded">
                            {t("nav.operator")}
                          </span>
                        )}
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <Link href="/profile">
                    <DropdownMenuItem>
                      <User className="mr-2 h-4 w-4" />
                      <span>{t("nav.profile")}</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/my-projects">
                    <DropdownMenuItem>
                      <FileText className="mr-2 h-4 w-4" />
                      <span>{t("nav.myProjects")}</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/cart">
                    <DropdownMenuItem>
                      <ShoppingCart className="mr-2 h-4 w-4" />
                      <span>{t("nav.shoppingCart")}</span>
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
                        <span>{t("nav.operatorDashboard")}</span>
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
                      <span>{t("nav.adminDashboard")}</span>
                    </DropdownMenuItem>
                  )}
                  <Link href="/profile?tab=security">
                    <DropdownMenuItem>
                      <Settings className="mr-2 h-4 w-4" />
                      <span>{t("nav.settings")}</span>
                    </DropdownMenuItem>
                  </Link>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>{t("nav.signOut")}</span>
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
              {t("nav.signIn")}
            </Button>
          )}

          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setIsMenuOpen(true)}>
            <Menu className="h-5 w-5" />
            <span className="sr-only">{t("nav.toggleMenu")}</span>
          </Button>
        </div>
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 bg-background md:hidden">
          <div className="flex h-16 items-center justify-between px-4 border-b">
            <Link href="/" className="flex items-center space-x-2">
              <Image
                src="https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/landing/logo_moj_mizar.png"
                alt="MojMizar Logo"
                width={32}
                height={32}
                className="h-8 w-8"
              />
              <span className="font-bold text-xl">{t("brand")}</span>
            </Link>
            <Button variant="ghost" size="icon" onClick={() => setIsMenuOpen(false)}>
              <X className="h-5 w-5" />
              <span className="sr-only">{t("nav.closeMenu")}</span>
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
                  {isAdmin && (
                    <span className="text-xs bg-amber-100 text-amber-800 px-1 rounded">{t("nav.admin")}</span>
                  )}
                  {isOperator && (
                    <span className="text-xs bg-indigo-100 text-indigo-800 px-1 rounded">{t("nav.operator")}</span>
                  )}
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
              {t("nav.shopForFurniture")}
            </Link>
            <Link
              href="/builder"
              className={`flex items-center p-3 rounded-md hover:bg-muted transition-colors ${
                isActiveLink("/builder") ? "bg-muted font-medium" : ""
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              {t("nav.designYourOwn")}
            </Link>
            <Link
              href="/order-plates"
              className={`flex items-center justify-between p-3 rounded-md hover:bg-muted transition-colors ${
                isActiveLink("/order-plates") ? "bg-muted font-medium" : ""
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              <span>{t("nav.orderPlatesMenu")}</span>
              {cartItemCount > 0 && <Badge variant="secondary">{cartItemCount}</Badge>}
            </Link>
            <Link
              href="/cart"
              className={`flex items-center justify-between p-3 rounded-md hover:bg-muted transition-colors ${
                isActiveLink("/cart") ? "bg-muted font-medium" : ""
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              <span>{t("nav.shoppingCart")}</span>
              {cartItemCount > 0 && <Badge variant="secondary">{cartItemCount}</Badge>}
            </Link>
            <Link
              href="/help"
              className={`flex items-center p-3 rounded-md hover:bg-muted transition-colors ${
                isActiveLink("/help") ? "bg-muted font-medium" : ""
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              {t("nav.servicesHelp")}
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
                  {t("nav.profile")}
                </Link>
                <Link
                  href="/my-projects"
                  className="flex items-center p-3 rounded-md hover:bg-muted transition-colors"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <FileText className="mr-3 h-5 w-5" />
                  {t("nav.myProjects")}
                </Link>

                {/* Operator Option in Mobile Menu */}
                {isOperator && (
                  <Link
                    href="/operator"
                    className="flex items-center p-3 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <Wrench className="mr-3 h-5 w-5" />
                    <span className="font-medium">{t("nav.operatorDashboard")}</span>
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
                    <span className="font-medium">{t("nav.adminDashboard")}</span>
                  </Button>
                )}
                <Link
                  href="/profile?tab=security"
                  className="flex items-center p-3 rounded-md hover:bg-muted transition-colors"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Settings className="mr-3 h-5 w-5" />
                  {t("nav.settings")}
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
                  {t("nav.signOut")}
                </Button>
              </>
            ) : supabaseAvailable ? (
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
                  {t("nav.signIn")}
                </Button>
              </>
            ) : (
              <>
                <div className="h-px bg-border my-2"></div>
                <div className="p-3 text-sm text-muted-foreground text-center">
                  {t("nav.authUnavailable")}
                  <br />
                  <span className="text-xs">{t("nav.databaseNotConfigured")}</span>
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

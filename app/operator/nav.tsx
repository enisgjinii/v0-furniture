"use client"

import Link from "next/link"
import { useState, useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { hasAnyRole } from "@/utils/role-utils"

export default function OperatorNav() {
  const pathname = usePathname()
  const router = useRouter()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [hasAdminRole, setHasAdminRole] = useState(false)

  useEffect(() => {
    // Check if the user has admin role in addition to operator
    const checkRoles = async () => {
      const isAdmin = await hasAnyRole(["admin"])
      setHasAdminRole(isAdmin)
    }

    checkRoles()
  }, [])

  const isActive = (path: string) => {
    return pathname === path || pathname?.startsWith(path + "/")
  }

  const navItems = [
    { name: "Dashboard", href: "/operator" },
    { name: "Inventory", href: "/operator/inventory" },
    { name: "Order Processing", href: "/operator/orders" },
    { name: "Materials", href: "/operator/materials" },
    { name: "Components", href: "/operator/components" },
    { name: "Production", href: "/operator/production" },
    { name: "Return to Site", href: "/" },
  ]

  const handleSwitchToAdmin = () => {
    router.push("/admin")
  }

  return (
    <nav className="w-64 flex-none border-e bg-secondary text-secondary-foreground">
      <div className="flex h-16 items-center justify-center">
        <Link href="/" className="font-bold">
          Furniture 3D - Operator
        </Link>
      </div>
      <div className="flex flex-col gap-2 p-4">
        {navItems.map((item) => (
          <Link
            key={item.name}
            href={item.href}
            className={`block px-3 py-2 rounded-md text-base font-medium ${
              isActive(item.href) ? "bg-indigo-800 text-white" : "text-indigo-100 hover:bg-indigo-700"
            }`}
          >
            {item.name}
          </Link>
        ))}
      </div>
    </nav>
  )
}

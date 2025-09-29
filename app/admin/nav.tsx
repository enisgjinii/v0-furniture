"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  Package,
  Settings,
  BarChart3,
  ShoppingCart,
  Wrench,
  Scissors,
  Palette,
  FolderOpen,
  Stethoscope,
  Bug,
} from "lucide-react"

const adminNavItems = [
  {
    title: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
    title: "Analytics",
    href: "/admin/analytics",
    icon: BarChart3,
  },
  {
    title: "Users",
    href: "/admin/users",
    icon: Users,
  },
  {
    title: "Orders",
    href: "/admin/orders",
    icon: ShoppingCart,
  },
  {
    title: "Materials",
    href: "/admin/materials",
    icon: Package,
  },
  {
    title: "Categories",
    href: "/admin/categories",
    icon: FolderOpen,
  },
  {
    title: "Finish Types",
    href: "/admin/finish-types",
    icon: Palette,
  },
  {
    title: "Edge Options",
    href: "/admin/edges",
    icon: Scissors,
  },
  {
    title: "Hardware",
    href: "/admin/hardware",
    icon: Wrench,
  },
  {
    title: "System",
    href: "/admin/system",
    icon: Settings,
  },
  {
    title: "Diagnostics",
    href: "/admin/diagnostics",
    icon: Stethoscope,
  },
  {
    title: "Order Debug",
    href: "/admin/order-debug",
    icon: Bug,
  },
]

export function AdminNav() {
  const pathname = usePathname()

  return (
    <nav className="flex flex-wrap gap-2">
      {adminNavItems.map((item) => {
        const isActive = pathname === item.href
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${
                isActive
                  ? "bg-blue-100 text-blue-700 border border-blue-200"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              }
            `}
          >
            <item.icon className="h-4 w-4" />
            <span>{item.title}</span>
          </Link>
        )
      })}
    </nav>
  )
}

export default AdminNav

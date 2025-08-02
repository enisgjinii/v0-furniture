"use client"

import type React from "react"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

interface NavLinkProps {
  href: string
  icon: LucideIcon
  children: React.ReactNode
  className?: string
}

export default function NavLink({ href, icon: Icon, children, className }: NavLinkProps) {
  const pathname = usePathname()
  const isActive = pathname === href

  return (
    <Link
      href={href}
      className={cn(
        "group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors",
        isActive ? "bg-gray-100 text-gray-900" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
        className,
      )}
    >
      <Icon
        className={cn(
          "mr-3 h-5 w-5 flex-shrink-0",
          isActive ? "text-gray-500" : "text-gray-400 group-hover:text-gray-500",
        )}
      />
      {children}
    </Link>
  )
}

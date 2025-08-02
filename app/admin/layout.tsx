import type React from "react"
import { Sidebar } from "@/components/ui/sidebar"
import { getCurrentUserRoles, hasRole } from "@/utils/role-utils"
import { redirect } from "next/navigation"

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const userRoles = await getCurrentUserRoles()
  const isAdmin = await hasRole("admin")

  if (!isAdmin) {
    redirect("/")
  }

  return (
    <div className="flex">
      <Sidebar />
      <main className="flex-1 p-4">{children}</main>
    </div>
  )
}

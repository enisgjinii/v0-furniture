"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { 
  Package, 
  Users, 
  Palette, 
  ChevronRight,
  Grid,
  Layers,
  Wrench,
  Scissors,
  Menu,
  X,
  SwitchCamera
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { hasAnyRole } from "@/utils/role-utils"
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"

export default function AdminNav() {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [hasOperatorRole, setHasOperatorRole] = useState(false)
  
  useEffect(() => {
    // Check if the user has operator role in addition to admin
    const checkRoles = async () => {
      const isOperator = await hasAnyRole(['operator'])
      setHasOperatorRole(isOperator)
    }
    
    checkRoles()
  }, [])
  
  const isActive = (path: string) => {
    return pathname === path || pathname.startsWith(`${path}/`)
  }
  
  const links = [
    {
      name: "Dashboard",
      href: "/admin",
      icon: <Grid className="h-4 w-4 mr-2" />,
      exact: true
    },
    {
      name: "Orders",
      href: "/admin/orders",
      icon: <Package className="h-4 w-4 mr-2" />,
      exact: false
    },
    {
      name: "Materials",
      href: "/admin/materials",
      icon: <Layers className="h-4 w-4 mr-2" />,
      exact: false
    },
    {
      name: "Hardware",
      href: "/admin/hardware",
      icon: <Wrench className="h-4 w-4 mr-2" />,
      exact: false
    },
    {
      name: "Edge Options",
      href: "/admin/edges",
      icon: <Scissors className="h-4 w-4 mr-2" />,
      exact: false
    },
    {
      name: "Patterns",
      href: "/admin/patterns",
      icon: <Palette className="h-4 w-4 mr-2" />,
      exact: false
    },
    {
      name: "Users",
      href: "/admin/users",
      icon: <Users className="h-4 w-4 mr-2" />,
      exact: false
    }
  ]

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen)
  }
  
  const handleSwitchToOperator = () => {
    router.push('/operator')
  }
  
  return (
    <div className="bg-white border-b mb-6">
      <div className="container mx-auto">
        {/* Mobile Menu Button and Role Switcher */}
        <div className="md:hidden flex justify-between items-center py-3 px-4">
          <span className="font-medium">Admin Panel</span>
          <div className="flex gap-2">
            {hasOperatorRole && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleSwitchToOperator}
                className="px-2"
              >
                <SwitchCamera className="h-4 w-4 mr-1" />
                <span className="text-xs">Switch to Operator</span>
              </Button>
            )}
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={toggleMobileMenu}
              className="p-1"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        <div className={cn(
          "md:hidden overflow-hidden transition-all duration-300 ease-in-out",
          mobileMenuOpen ? "max-h-[500px]" : "max-h-0"
        )}>
          <div className="flex flex-col space-y-1 py-2">
            {links.map((link) => {
              const active = link.exact 
                ? pathname === link.href 
                : isActive(link.href)
              
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center px-4 py-3 text-sm font-medium ${
                    active 
                      ? "bg-gray-100 text-black border-l-4 border-black" 
                      : "text-gray-600 hover:text-black hover:bg-gray-50"
                  }`}
                >
                  {link.icon}
                  {link.name}
                  {active && <ChevronRight className="h-3 w-3 ml-auto" />}
                </Link>
              )
            })}
          </div>
        </div>

        {/* Desktop Navigation with Role Switcher */}
        <div className="hidden md:flex items-center overflow-x-auto">
          {links.map((link) => {
            const active = link.exact 
              ? pathname === link.href 
              : isActive(link.href)
            
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center px-4 py-3 text-sm font-medium border-b-2 ${
                  active 
                    ? "border-black text-black" 
                    : "border-transparent text-gray-500 hover:text-black hover:border-gray-300"
                }`}
              >
                {link.icon}
                {link.name}
                {active && <ChevronRight className="h-3 w-3 ml-1 text-gray-400" />}
              </Link>
            )
          })}
          
          {/* Role switcher dropdown for desktop */}
          {hasOperatorRole && (
            <div className="ml-auto mr-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <SwitchCamera className="h-4 w-4 mr-2" />
                    Switch Role
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleSwitchToOperator}>
                    <Wrench className="h-4 w-4 mr-2 text-blue-600" />
                    Switch to Operator
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </div>
    </div>
  )
} 
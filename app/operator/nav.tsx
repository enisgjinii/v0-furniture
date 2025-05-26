"use client"

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { hasAnyRole } from '@/utils/role-utils'
import { Button } from '@/components/ui/button'
import { SwitchCamera, Settings } from 'lucide-react'
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"

export default function OperatorNav() {
  const pathname = usePathname()
  const router = useRouter()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [hasAdminRole, setHasAdminRole] = useState(false)
  
  useEffect(() => {
    // Check if the user has admin role in addition to operator
    const checkRoles = async () => {
      const isAdmin = await hasAnyRole(['admin'])
      setHasAdminRole(isAdmin)
    }
    
    checkRoles()
  }, [])
  
  const isActive = (path: string) => {
    return pathname === path || pathname?.startsWith(path + '/')
  }
  
  const navItems = [
    { name: 'Dashboard', href: '/operator' },
    { name: 'Inventory', href: '/operator/inventory' },
    { name: 'Order Processing', href: '/operator/orders' },
    { name: 'Materials', href: '/operator/materials' },
    { name: 'Components', href: '/operator/components' },
    { name: 'Return to Site', href: '/' },
  ]

  const handleSwitchToAdmin = () => {
    router.push('/admin')
  }

  return (
    <nav className="bg-indigo-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <span className="text-white text-xl font-semibold">Operator Dashboard</span>
            </div>
            
            {/* Desktop menu */}
            <div className="hidden md:block">
              <div className="ml-10 flex items-baseline space-x-4">
                {navItems.map((item) => (
                  <Link 
                    key={item.name}
                    href={item.href}
                    className={`px-3 py-2 rounded-md text-sm font-medium ${
                      isActive(item.href)
                        ? 'bg-indigo-800 text-white'
                        : 'text-indigo-100 hover:bg-indigo-700'
                    }`}
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          
          <div className="flex items-center">
            {/* Role switcher for desktop */}
            {hasAdminRole && (
              <div className="hidden md:block mr-4">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="secondary" size="sm" className="bg-indigo-700 hover:bg-indigo-800 text-white border-none">
                      <SwitchCamera className="h-4 w-4 mr-2" />
                      Switch Role
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={handleSwitchToAdmin}>
                      <Settings className="h-4 w-4 mr-2 text-red-600" />
                      Switch to Admin
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
            
            {/* Mobile menu button */}
            <div className="md:hidden flex items-center">
              {hasAdminRole && (
                <Button 
                  variant="secondary" 
                  size="sm" 
                  className="mr-2 bg-indigo-700 hover:bg-indigo-800 text-white border-none" 
                  onClick={handleSwitchToAdmin}
                >
                  <SwitchCamera className="h-4 w-4 mr-1" />
                  <span className="text-xs">Admin</span>
                </Button>
              )}
              <button 
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="bg-indigo-700 inline-flex items-center justify-center p-2 rounded-md text-indigo-100 hover:text-white hover:bg-indigo-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-indigo-800 focus:ring-white"
              >
                <span className="sr-only">Open main menu</span>
                {/* Icon when menu is closed */}
                <svg
                  className={`${isMobileMenuOpen ? 'hidden' : 'block'} h-6 w-6`}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
                {/* Icon when menu is open */}
                <svg
                  className={`${isMobileMenuOpen ? 'block' : 'hidden'} h-6 w-6`}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <div className={`${isMobileMenuOpen ? 'block' : 'hidden'} md:hidden`}>
        <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
          {navItems.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`block px-3 py-2 rounded-md text-base font-medium ${
                isActive(item.href)
                  ? 'bg-indigo-800 text-white'
                  : 'text-indigo-100 hover:bg-indigo-700'
              }`}
            >
              {item.name}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  )
}

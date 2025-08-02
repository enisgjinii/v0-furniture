import React from "react"
import { Package, ListChecks, LayoutDashboard, Boxes } from "lucide-react"
import { NavLink } from "./nav-link"

export const OperatorNav = () => {
  return (
    <React.Fragment>
      <span className="font-bold">Operator</span>
      <ul className="flex flex-col gap-2">
        <li>
          <NavLink href="/operator" icon={LayoutDashboard}>
            Dashboard
          </NavLink>
        </li>
        <li>
          <NavLink href="/operator/inventory" icon={Package}>
            Inventory
          </NavLink>
        </li>
        <li>
          <NavLink href="/operator/orders" icon={ListChecks}>
            Orders
          </NavLink>
        </li>
        <li>
          <NavLink href="/operator/components" icon={Boxes}>
            Components
          </NavLink>
        </li>
      </ul>
    </React.Fragment>
  )
}

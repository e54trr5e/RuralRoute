
import {
  LayoutDashboard,
  Package,
  Truck,
  Route,
  Bot,
  ChartNoAxesCombined,
  MessageSquare,
  Settings,
  LogOut,
  Leaf,
  PlusCircle,
  Users,
  Warehouse,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";

// ==========================================
// ADMIN NAVIGATION
// ==========================================

const adminNavigation = [
  { name: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  { name: "All Orders", path: "/orders", icon: Package },
  { name: "Shipments", path: "/shipments", icon: Truck },
  { name: "Route Optimizer", path: "/routes", icon: Route },
  { name: "AI Agents", path: "/agents", icon: Bot },
  { name: "Analytics", path: "/analytics", icon: ChartNoAxesCombined },
  { name: "User Management", path: "/admin/users", icon: Users },
  {
    name: "Warehouse Management",
    path: "/admin/warehouses",
    icon: Warehouse,
  },
  {
    name: "Driver Management",
    path: "/admin/drivers",
    icon: Truck,
  },
  {
    name: "Vehicle Management",
    path: "/admin/vehicles",
    icon: Truck,
  },
  {
    name: "Messages",
    path: "/admin/messages",
    icon: MessageSquare,
  },
  {
    name: "Settings",
    path: "/admin/settings",
    icon: Settings,
  },
];

// ==========================================
// RETAILER NAVIGATION
// ==========================================

const retailerNavigation = [
  {
    name: "Dashboard",
    path: "/customer/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Place Order",
    path: "/place-order",
    icon: PlusCircle,
  },
  {
    name: "My Orders",
    path: "/my-orders",
    icon: Package,
  },
  {
    name: "My Shipments",
    path: "/shipments",
    icon: Truck,
  },
  {
    name: "Messages",
    path: "/messages",
    icon: MessageSquare,
  },
  {
    name: "Settings",
    path: "/settings",
    icon: Settings,
  },
];

// ==========================================
// SIDEBAR COMPONENT
// ==========================================

export default function Sidebar() {
  const navigate = useNavigate();

  let user = {};

  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    user = {};
  }

  const role = user.role || "retailer";

  const navigation =
    role === "retailer"
      ? retailerNavigation
      : adminNavigation;

  // ========================================
  // LOGOUT
  // ========================================

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login", { replace: true });
  };

  // ========================================
  // UI
  // ========================================

  return (
    <div className="flex h-screen w-[250px] min-w-[250px] max-w-[250px] shrink-0 flex-col overflow-y-auto border-r border-white/[0.07] bg-[#090a09] px-3 py-5">

      {/* Logo */}
      <div className="mb-12 flex items-center gap-3 px-2">
        <Leaf
          size={32}
          strokeWidth={2.2}
          className="shrink-0 text-[#c6f135]"
        />

        <h1 className="whitespace-nowrap text-[23px] font-bold tracking-tight text-white">
          RuralRoute <span className="text-[#c6f135]">AI</span>
        </h1>
      </div>

      {/* Menu title */}
      <div className="mb-6 px-3">
        <p className="text-xs font-bold tracking-[2.5px] text-gray-500">
          MAIN MENU
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-3">
        {navigation.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end
            className={({ isActive }) =>
              `flex min-h-[60px] items-center gap-4 rounded-xl px-4 text-[16px] font-semibold transition-all duration-200 ${
                isActive
                  ? "bg-[#c6f135] text-black shadow-[0_4px_15px_rgba(198,241,53,0.10)]"
                  : "text-gray-400 hover:bg-[#1b1d1a] hover:text-white"
              }`
            }
          >
            <Icon
              size={22}
              strokeWidth={2}
              className="shrink-0"
            />

            <span className="whitespace-nowrap">
              {name}
            </span>
          </NavLink>
        ))}
      </nav>

      {/* System status */}
      {role !== "retailer" && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#171917] px-3 py-3">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#c6f135] shadow-[0_0_10px_#c6f135]" />

          <span className="text-xs font-medium text-gray-400">
            AI Systems Operational
          </span>
        </div>
      )}

      {/* Logout */}
      <button
        type="button"
        onClick={handleLogout}
        className="flex min-h-[55px] w-full items-center gap-4 rounded-xl px-4 text-left text-[16px] font-medium text-gray-500 transition hover:bg-red-500/10 hover:text-red-400"
      >
        <LogOut size={22} />
        Logout
      </button>
    </div>
  );
}

import { Outlet, Link, NavLink, useNavigate } from "react-router-dom";
import {
  Leaf,
  LayoutDashboard,
  PlusCircle,
  MessageSquare,
  Settings,
  LogOut,
  Package,
} from "lucide-react";

export default function CustomerLayout() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const navItems = [
    { name: "Dashboard", path: "/customer/dashboard", icon: LayoutDashboard },
    { name: "Place Order", path: "/place-order", icon: PlusCircle },
    { name: "My Orders", path: "/my-orders", icon: Package },
    { name: "Messages", path: "/messages", icon: MessageSquare },
    { name: "Settings", path: "/settings", icon: Settings },
  ];

  return (
    <div className="flex min-h-screen bg-[#0B0C0B] text-white">
      <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/10 bg-[#0B0C0B] p-5">
        <Link to="/customer/dashboard" className="mb-10 flex items-center gap-3">
          <div className="rounded-xl bg-[#C6F135] p-2">
            <Leaf className="text-black" size={23} />
          </div>
          <div>
            <h1 className="font-bold">RuralRoute AI</h1>
            <p className="text-xs text-gray-500">Smart Rural Logistics</p>
          </div>
        </Link>

        <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
          Customer Menu
        </p>

        <nav className="flex-1 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                    isActive
                      ? "bg-[#C6F135] font-semibold text-black"
                      : "text-gray-400 hover:bg-[#171817] hover:text-white"
                  }`
                }
              >
                <Icon size={19} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 pt-5">
          <p className="truncate text-sm font-semibold">
            {user.name || "Customer"}
          </p>
          <p className="mt-1 text-xs capitalize text-[#C6F135]">
            {user.role || "retailer"}
          </p>

          <button
            onClick={handleLogout}
            className="mt-5 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-400 hover:bg-[#171817] hover:text-white"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      <div className="ml-64 flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="flex h-20 items-center justify-between border-b border-white/10 px-8">
          <div>
            <p className="text-sm text-gray-400">Customer Portal</p>
            <p className="font-semibold">Welcome, {user.name || "Customer"}</p>
          </div>
          <div className="rounded-full border border-[#C6F135]/30 bg-[#171817] px-4 py-2 text-xs text-[#C6F135]">
            Retailer Account
          </div>
        </header>

        <main className="flex-1 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
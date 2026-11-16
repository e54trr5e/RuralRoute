
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Bell,
  ChevronDown,
  User,
  Settings,
  LogOut,
  Package,
  Truck,
  Bot,
  X,
  CheckCheck,
} from "lucide-react";

const pages = [
  { name: "Dashboard", path: "/", icon: Package },
  { name: "Orders", path: "/orders", icon: Package },
  { name: "Shipments", path: "/shipments", icon: Truck },
  { name: "Route Optimizer", path: "/routes", icon: Truck },
  { name: "AI Agents", path: "/agents", icon: Bot },
  { name: "Analytics", path: "/analytics", icon: Package },
  { name: "Messages", path: "/messages", icon: Package },
  { name: "Settings", path: "/settings", icon: Settings },
];

export default function Header() {
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filteredPages = pages.filter((page) =>
    page.name.toLowerCase().includes(search.toLowerCase())
  );

  const closeMenus = () => {
    setSearchOpen(false);
    setNotificationOpen(false);
    setProfileOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("authToken");

    sessionStorage.clear();

    closeMenus();
    navigate("/login");
  };

  const openPage = (path) => {
    navigate(path);
    setSearch("");
    closeMenus();
  };

  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-5">

      {/* Welcome section */}
      <div className="min-w-0">
        <p className="mb-2 text-xs font-bold tracking-[3px] text-[#c6f135]">
          WELCOME BACK
        </p>

        <h1 className="text-3xl font-bold tracking-tight text-white max-sm:text-2xl">
          Good morning!
        </h1>

        <p className="mt-2 text-sm text-gray-400">
          Your intelligent rural logistics command center.
        </p>
      </div>

      {/* Header actions */}
      <div className="flex items-center gap-3">

        {/* SEARCH */}
        <div className="relative">
          <button
            type="button"
            aria-label="Search"
            onClick={() => {
              setSearchOpen(!searchOpen);
              setNotificationOpen(false);
              setProfileOpen(false);
            }}
            className="grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-[#1b1d1a] text-gray-400 transition hover:border-[#c6f135]/40 hover:text-[#c6f135]"
          >
            {searchOpen ? <X size={21} /> : <Search size={21} />}
          </button>

          {searchOpen && (
            <div className="absolute right-0 top-16 z-50 w-[300px] rounded-xl border border-white/10 bg-[#171917] p-3 shadow-2xl">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                />

                <input
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search pages..."
                  className="w-full rounded-lg border border-white/10 bg-[#101210] py-3 pl-9 pr-3 text-sm text-white outline-none focus:border-[#c6f135]"
                />
              </div>

              <p className="mb-2 mt-4 px-1 text-[10px] font-semibold tracking-wider text-gray-500">
                NAVIGATION
              </p>

              <div className="max-h-64 space-y-1 overflow-y-auto">
                {filteredPages.map((page) => {
                  const Icon = page.icon;

                  return (
                    <button
                      key={page.path}
                      onClick={() => openPage(page.path)}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-gray-300 transition hover:bg-[#c6f135]/10 hover:text-[#c6f135]"
                    >
                      <Icon size={17} />
                      {page.name}
                    </button>
                  );
                })}

                {filteredPages.length === 0 && (
                  <p className="px-3 py-4 text-center text-xs text-gray-500">
                    No pages found.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* NOTIFICATIONS */}
        <div className="relative">
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => {
              setNotificationOpen(!notificationOpen);
              setSearchOpen(false);
              setProfileOpen(false);
            }}
            className="relative grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-[#1b1d1a] text-gray-400 transition hover:border-[#c6f135]/40 hover:text-[#c6f135]"
          >
            <Bell size={21} />

            <span className="absolute right-3 top-2 h-2.5 w-2.5 rounded-full border-2 border-[#1b1d1a] bg-[#c6f135]" />
          </button>

          {notificationOpen && (
            <div className="absolute right-0 top-16 z-50 w-[320px] rounded-xl border border-white/10 bg-[#171917] shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/[0.07] p-4">
                <h3 className="text-sm font-semibold text-white">
                  Notifications
                </h3>

                <span className="rounded-md bg-[#c6f135]/10 px-2 py-1 text-[10px] text-[#c6f135]">
                  Demo
                </span>
              </div>

              <div className="space-y-1 p-2">
                <div className="flex gap-3 rounded-lg p-3 hover:bg-white/[0.04]">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#c6f135]/10">
                    <Truck size={17} className="text-[#c6f135]" />
                  </div>

                  <div>
                    <p className="text-xs font-medium text-white">
                      Shipment update
                    </p>
                    <p className="mt-1 text-[11px] leading-5 text-gray-500">
                      A delivery vehicle is ready for dispatch.
                    </p>
                    <p className="mt-1 text-[10px] text-gray-600">
                      Just now
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 rounded-lg p-3 hover:bg-white/[0.04]">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#c6f135]/10">
                    <Bot size={17} className="text-[#c6f135]" />
                  </div>

                  <div>
                    <p className="text-xs font-medium text-white">
                      AI Agent update
                    </p>
                    <p className="mt-1 text-[11px] leading-5 text-gray-500">
                      Route optimization preview is available.
                    </p>
                    <p className="mt-1 text-[10px] text-gray-600">
                      10 minutes ago
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => openPage("/messages")}
                className="flex w-full items-center justify-center gap-2 border-t border-white/[0.07] p-3 text-xs text-[#c6f135] transition hover:bg-white/[0.03]"
              >
                <CheckCheck size={14} />
                Open Messages
              </button>
            </div>
          )}
        </div>

        {/* PROFILE */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen(!profileOpen);
              setSearchOpen(false);
              setNotificationOpen(false);
            }}
            className="flex items-center gap-3 rounded-full border border-white/10 bg-[#1b1d1a] px-3 py-2 transition hover:border-[#c6f135]/40"
          >
            <div className="grid h-10 w-10 place-items-center rounded-full bg-[#c6f135] text-lg font-bold text-black">
              K
            </div>

            <div className="hidden text-left sm:block">
              <p className="text-sm font-semibold text-white">
                Fleet Manager
              </p>

              <p className="text-xs text-gray-500">
                Administrator
              </p>
            </div>

            <ChevronDown
              size={17}
              className={`text-gray-500 transition ${
                profileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-16 z-50 w-60 rounded-xl border border-white/10 bg-[#171917] p-2 shadow-2xl">

              <div className="border-b border-white/[0.07] px-3 py-3">
                <p className="text-sm font-semibold text-white">
                  Fleet Manager
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Administrator
                </p>
              </div>

              <button
                onClick={() => openPage("/settings")}
                className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-gray-300 transition hover:bg-white/[0.05] hover:text-[#c6f135]"
              >
                <User size={17} />
                Account Settings
              </button>

              <button
                onClick={() => openPage("/settings")}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-gray-300 transition hover:bg-white/[0.05] hover:text-[#c6f135]"
              >
                <Settings size={17} />
                Preferences
              </button>

              <div className="my-2 border-t border-white/[0.07]" />

              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-red-400 transition hover:bg-red-400/10"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

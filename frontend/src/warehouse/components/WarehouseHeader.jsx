
import { Bell, Warehouse } from "lucide-react";

export default function WarehouseHeader() {
  let user = {};

  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    user = {};
  }

  return (
    <header className="flex min-h-[76px] items-center justify-between rounded-2xl border border-white/[0.07] bg-[#171817] px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c6f135]/10">
          <Warehouse className="text-[#c6f135]" size={21} />
        </div>

        <div>
          <h2 className="text-lg font-bold text-white">
            Warehouse Management
          </h2>
          <p className="text-xs text-gray-500">
            Manage your warehouse operations
          </p>
        </div>
      </div>

      <div className="flex items-center gap-5">
        <button className="relative text-gray-400 transition hover:text-[#c6f135]">
          <Bell size={21} />
        </button>

        <div className="h-9 w-9 rounded-full bg-[#c6f135] flex items-center justify-center text-black font-bold">
          {user.name?.charAt(0)?.toUpperCase() || "W"}
        </div>

        <div className="hidden sm:block">
          <p className="text-sm font-semibold text-white">
            {user.name || "Warehouse Manager"}
          </p>
          <p className="text-xs text-gray-500">Warehouse Manager</p>
        </div>
      </div>
    </header>
  );
}

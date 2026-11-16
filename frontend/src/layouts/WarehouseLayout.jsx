
import { Outlet } from "react-router-dom";
import WarehouseSidebar from "../warehouse/components/WarehouseSidebar";
import WarehouseHeader from "../warehouse/components/WarehouseHeader";

export default function WarehouseLayout() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#090a09] text-white">

      <aside className="fixed left-0 top-0 z-[100] h-screen w-[250px] overflow-y-auto overflow-x-hidden bg-[#090a09]">
        <WarehouseSidebar />
      </aside>

      <div className="ml-[250px] flex h-screen min-w-0 w-[calc(100%-250px)] flex-col overflow-hidden">

        <div className="shrink-0 px-5 pt-5">
          <WarehouseHeader />
        </div>

        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden p-5">
          <Outlet />
        </main>

      </div>
    </div>
  );
}

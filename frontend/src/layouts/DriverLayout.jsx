
import { Outlet } from "react-router-dom";
import DriverSidebar from "../driver/components/DriverSidebar";
import DriverHeader from "../driver/components/DriverHeader";

export default function DriverLayout() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#090a09] text-white">

      <aside className="fixed left-0 top-0 z-[100] h-screen w-[250px] overflow-y-auto overflow-x-hidden bg-[#090a09]">
        <DriverSidebar />
      </aside>

      <div className="ml-[250px] flex h-screen min-w-0 w-[calc(100%-250px)] flex-col overflow-hidden">

        <div className="shrink-0 px-5 pt-5">
          <DriverHeader />
        </div>

        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden p-5">
          <Outlet />
        </main>

      </div>
    </div>
  );
}

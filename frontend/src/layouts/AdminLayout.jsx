  import { Outlet } from "react-router-dom";
  import Sidebar from "../admin/components/AdminSidebar";
  import Header from "../admin/components/AdminHeader";

  export default function MainLayout() {
    return (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100vh",
          overflow: "hidden",
          background: "#090a09",
          color: "white",
        }}
      >
        {/* Fixed Sidebar */}
        <aside
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "250px",
            height: "100vh",
            flexShrink: 0,
            zIndex: 100,
            overflowY: "auto",
            overflowX: "hidden",
            background: "#090a09",
          }}
        >
          <Sidebar />
        </aside>

        {/* Main Content */}
        <div
          style={{
            marginLeft: "250px",
            width: "calc(100% - 250px)",
            height: "100vh",
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          {/* Header */}
          <div style={{ flexShrink: 0, padding: "20px 20px 0" }}>
            <Header />
          </div>

          {/* Scrollable Content */}
          <main
            style={{
              flex: 1,
              minHeight: 0,
              minWidth: 0,
              overflowY: "auto",
              overflowX: "hidden",
              padding: "20px",
            }}
          >
            <Outlet />
          </main>
        </div>
      </div>
    );
  }


import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

// Layouts
import AdminLayout from "./layouts/AdminLayout";
import CustomerLayout from "./layouts/CustomerLayout";
import WarehouseLayout from "./layouts/WarehouseLayout";
import DriverLayout from "./layouts/DriverLayout";

// Authentication pages
import Login from "./pages/Login";
import Register from "./pages/Register";

// Shared pages
import Settings from "./pages/Settings";

// Admin pages
import AdminDashboard from "./admin/pages/AdminDashboard";
import AdminOrders from "./admin/pages/AdminOrders";
import AdminShipments from "./admin/pages/AdminShipments";
import RouteOptimizer from "./admin/pages/RouteOptimizer";
import AIAgents from "./admin/pages/AIAgents";
import Analytics from "./admin/pages/Analytics";
import AdminMessages from "./admin/pages/AdminMessages";
import AgentActivity from "./admin/pages/AgentActivity";
import AdminUsers from "./admin/pages/AdminUsers";
import WarehouseManagement from "./admin/pages/WarehouseManagement";
import DriverManagement from "./admin/pages/DriverManagement";
import VehicleManagement from "./admin/pages/VehicleManagement";

// Customer pages
import CustomerDashboard from "./customer/pages/CustomerDashboard";
import PlaceOrder from "./customer/pages/PlaceOrder";
import MyOrders from "./customer/pages/MyOrders";
import CustomerSettings from "./customer/pages/CustomerSettings";
import CustomerMessages from "./customer/pages/CustomerMessages";

// Warehouse pages
import WarehouseDashboard from "./warehouse/pages/WarehouseDashboard";
import WarehouseOrders from "./warehouse/pages/WarehouseOrders";
import WarehouseShipments from "./warehouse/pages/WarehouseShipments";
import WarehouseVehicles from "./warehouse/pages/WarehouseVehicles";
import WarehouseDrivers from "./warehouse/pages/WarehouseDrivers";
import WarehouseMessages from "./warehouse/pages/WarehouseMessages";
import WarehouseSettings from "./warehouse/pages/WarehouseSettings";

// Driver pages
import DriverDashboard from "./driver/pages/DriverDashboard";
import DriverShipments from "./driver/pages/DriverShipments";
import DriverDelivery from "./driver/pages/DriverDelivery";
import DriverMessages from "./driver/pages/DriverMessages";
import DriverProfile from "./driver/pages/DriverProfile";

// --------------------------------------------------
// ROLE-BASED DASHBOARD REDIRECTION
// --------------------------------------------------

function getDashboardPath(role) {
  const dashboards = {
    admin: "/admin/dashboard",
    warehouse_manager: "/warehouse/dashboard",
    driver: "/driver/dashboard",
    retailer: "/customer/dashboard",
  };

  return dashboards[role] || "/login";
}

// --------------------------------------------------
// SAFE USER RETRIEVAL
// --------------------------------------------------

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

// --------------------------------------------------
// PROTECTED ROLE ROUTES
// --------------------------------------------------

function RequireRole({ role }) {
  const token = localStorage.getItem("token");
  const user = getStoredUser();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== role) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  return <Outlet />;
}

// --------------------------------------------------
// ROOT REDIRECT
// --------------------------------------------------

function HomeRedirect() {
  const token = localStorage.getItem("token");
  const user = getStoredUser();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getDashboardPath(user.role)} replace />;
}

// --------------------------------------------------
// MAIN APP
// --------------------------------------------------

export default function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* ================= PUBLIC ROUTES ================= */}

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* ================= ROOT REDIRECT ================= */}

        <Route path="/" element={<HomeRedirect />} />

        {/* ================= ADMIN ROUTES ================= */}

        <Route element={<RequireRole role="admin" />}>
          <Route element={<AdminLayout />}>

            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/orders" element={<AdminOrders />} />
            <Route path="/shipments" element={<AdminShipments />} />
            <Route path="/routes" element={<RouteOptimizer />} />
            <Route path="/agents" element={<AIAgents />} />
            <Route path="/analytics" element={<Analytics />} />

            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/warehouses" element={<WarehouseManagement />} />
            <Route path="/admin/drivers" element={<DriverManagement />} />
            <Route path="/admin/vehicles" element={<VehicleManagement />} />

            <Route path="/admin/messages" element={<AdminMessages />} />
            <Route path="/admin/agent-activity" element={<AgentActivity />} />
            <Route path="/admin/settings" element={<Settings />} />

          </Route>
        </Route>

        {/* ================= WAREHOUSE MANAGER ROUTES ================= */}

        <Route element={<RequireRole role="warehouse_manager" />}>
          <Route element={<WarehouseLayout />}>

            <Route path="/warehouse/dashboard" element={<WarehouseDashboard />} />
            <Route path="/warehouse/orders" element={<WarehouseOrders />} />
            <Route path="/warehouse/shipments" element={<WarehouseShipments />} />
            <Route path="/warehouse/vehicles" element={<WarehouseVehicles />} />
            <Route path="/warehouse/drivers" element={<WarehouseDrivers />} />
            <Route path="/warehouse/messages" element={<WarehouseMessages />} />
            <Route path="/warehouse/settings" element={<WarehouseSettings />} />

          </Route>
        </Route>

        {/* ================= DRIVER ROUTES ================= */}

        <Route element={<RequireRole role="driver" />}>
          <Route element={<DriverLayout />}>

            <Route
              path="/driver/dashboard"
              element={<DriverDashboard />}
            />

            <Route
              path="/driver/shipments"
              element={<DriverShipments />}
            />

            <Route
              path="/driver/delivery"
              element={<DriverDelivery />}
            />

            <Route
              path="/driver/messages"
              element={<DriverMessages />}
            />

            <Route
              path="/driver/profile"
              element={<DriverProfile />}
            />

          </Route>
        </Route>

        {/* ================= CUSTOMER ROUTES ================= */}

        <Route element={<RequireRole role="retailer" />}>
          <Route element={<CustomerLayout />}>

            <Route path="/customer/dashboard" element={<CustomerDashboard />} />
            <Route path="/place-order" element={<PlaceOrder />} />
            <Route path="/my-orders" element={<MyOrders />} />
            <Route path="/messages" element={<CustomerMessages />} />
            <Route path="/settings" element={<CustomerSettings />} />

          </Route>
        </Route>

        {/* ================= UNKNOWN ROUTES ================= */}

        <Route path="*" element={<HomeRedirect />} />

      </Routes>
    </BrowserRouter>
  );
}

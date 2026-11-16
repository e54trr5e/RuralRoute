
import { useEffect, useState, useCallback } from "react";

import {
  Package,
  Truck,
  Warehouse,
  Clock,
  RefreshCw,
  Activity,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  MapPin,
} from "lucide-react";

import API from "../../utils/api";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getArray = (response, possibleKeys = []) => {
  const data = response?.data;

  if (Array.isArray(data)) return data;

  for (const key of possibleKeys) {
    if (Array.isArray(data?.[key])) return data[key];

    if (Array.isArray(data?.data?.[key])) {
      return data.data[key];
    }
  }

  if (Array.isArray(data?.data)) return data.data;

  return [];
};

const formatStatus = (status = "") => {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getStatusStyle = (status) => {
  switch (status) {
    case "Delivered":
      return "bg-green-500/10 text-green-400 border-green-500/20";

    case "In Transit":
    case "Assigned":
      return "bg-blue-500/10 text-blue-400 border-blue-500/20";

    case "Delayed":
    case "Cancelled":
      return "bg-red-500/10 text-red-400 border-red-500/20";

    case "Pending":
    case "Confirmed":
    case "Planned":
      return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";

    default:
      return "bg-gray-500/10 text-gray-400 border-gray-500/20";
  }
};

// --------------------------------------------------
// STAT CARD
// --------------------------------------------------

const StatCard = ({
  title,
  value,
  description,
  icon: Icon,
  iconColor,
}) => {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#171817] p-5 transition hover:border-[#C6F135]/20">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-400">{title}</p>

          <h2 className="mt-3 text-3xl font-bold text-white">
            {value}
          </h2>
        </div>

        <div className={`rounded-xl p-3 ${iconColor}`}>
          <Icon size={22} />
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-500">
        {description}
      </p>
    </div>
  );
};

// --------------------------------------------------
// LOADING SKELETON
// --------------------------------------------------

const LoadingCard = () => (
  <div className="animate-pulse rounded-2xl border border-white/[0.07] bg-[#171817] p-5">
    <div className="h-3 w-28 rounded bg-white/10" />
    <div className="mt-5 h-8 w-16 rounded bg-white/10" />
    <div className="mt-5 h-3 w-36 rounded bg-white/10" />
  </div>
);

// --------------------------------------------------
// MAIN DASHBOARD
// --------------------------------------------------

const WarehouseDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);

  // ------------------------------------------------
  // FETCH DASHBOARD DATA
  // ------------------------------------------------

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrors([]);

    const endpoints = [
      "/orders",
      "/shipments",
      "/vehicles",
    ];

    const results = await Promise.allSettled([
      API.get("/orders"),
      API.get("/shipments"),
      API.get("/vehicles"),
    ]);

    const failedRequests = [];

    // Orders
    if (results[0].status === "fulfilled") {
      setOrders(
        getArray(results[0].value, ["orders"])
      );
    } else {
      const error = results[0].reason;

      failedRequests.push({
        endpoint: endpoints[0],
        status: error.response?.status || "Network Error",
        message:
          error.response?.data?.message ||
          error.message ||
          "Unable to load orders",
      });
    }

    // Shipments
    if (results[1].status === "fulfilled") {
      setShipments(
        getArray(results[1].value, ["shipments"])
      );
    } else {
      const error = results[1].reason;

      failedRequests.push({
        endpoint: endpoints[1],
        status: error.response?.status || "Network Error",
        message:
          error.response?.data?.message ||
          error.message ||
          "Unable to load shipments",
      });
    }

    // Vehicles
    if (results[2].status === "fulfilled") {
      setVehicles(
        getArray(results[2].value, ["vehicles"])
      );
    } else {
      const error = results[2].reason;

      failedRequests.push({
        endpoint: endpoints[2],
        status: error.response?.status || "Network Error",
        message:
          error.response?.data?.message ||
          error.message ||
          "Unable to load vehicles",
      });
    }

    // Show actual endpoint errors
    if (failedRequests.length > 0) {
      console.error(
        "Warehouse Dashboard API Errors:",
        failedRequests
      );

      setErrors(failedRequests);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // ------------------------------------------------
  // CALCULATE STATISTICS
  // ------------------------------------------------

  const pendingOrders = orders.filter((order) =>
    ["Pending", "Confirmed"].includes(order.status)
  ).length;

  const activeShipments = shipments.filter((shipment) =>
    [
      "Assigned",
      "In Transit",
      "Partially Delivered",
      "Delayed",
    ].includes(shipment.status)
  ).length;

  const deliveredShipments = shipments.filter(
    (shipment) => shipment.status === "Delivered"
  ).length;

  const availableVehicles = vehicles.filter(
    (vehicle) => vehicle.status === "Available"
  ).length;

  const totalVehicles = vehicles.length;

  const utilization =
    totalVehicles > 0
      ? Math.round(
          ((totalVehicles - availableVehicles) / totalVehicles) * 100
        )
      : 0;

  // ------------------------------------------------
  // RECENT DATA
  // ------------------------------------------------

  const recentShipments = [...shipments]
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0) -
        new Date(a.createdAt || 0)
    )
    .slice(0, 5);

  const recentOrders = [...orders]
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0) -
        new Date(a.createdAt || 0)
    )
    .slice(0, 5);

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <div className="min-h-screen space-y-7 bg-[#0B0C0B] p-4 text-white sm:p-6 lg:p-8">

      {/* ------------------------------------------ */}
      {/* HEADER */}
      {/* ------------------------------------------ */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#C6F135]">
            WAREHOUSE MANAGEMENT
          </p>

          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            Warehouse Dashboard
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Monitor your warehouse operations and logistics activity.
          </p>
        </div>

        <button
          onClick={loadDashboard}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#171817] px-5 py-3 text-sm font-medium text-gray-300 transition hover:border-[#C6F135]/40 hover:text-[#C6F135] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />

          {loading ? "Refreshing..." : "Refresh Data"}
        </button>

      </div>

      {/* ------------------------------------------ */}
      {/* API ERRORS */}
      {/* ------------------------------------------ */}

      {errors.length > 0 && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/[0.07] p-5">

          <div className="flex items-center gap-3">
            <AlertCircle className="text-red-400" size={21} />

            <div>
              <h3 className="font-semibold text-red-300">
                Some dashboard information could not be loaded
              </h3>

              <p className="mt-1 text-xs text-gray-400">
                Check these API endpoints and their backend responses.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {errors.map((error) => (
              <div
                key={error.endpoint}
                className="rounded-lg border border-red-500/10 bg-black/20 p-3"
              >
                <p className="text-sm font-medium text-white">
                  {error.endpoint}
                </p>

                <p className="mt-1 text-xs text-red-300">
                  HTTP {error.status}: {error.message}
                </p>
              </div>
            ))}
          </div>

        </div>
      )}

      {/* ------------------------------------------ */}
      {/* STATISTICS */}
      {/* ------------------------------------------ */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {loading ? (
          <>
            <LoadingCard />
            <LoadingCard />
            <LoadingCard />
            <LoadingCard />
          </>
        ) : (
          <>
            <StatCard
              title="Total Orders"
              value={orders.length}
              description="Orders assigned to your warehouse"
              icon={Package}
              iconColor="bg-[#C6F135]/10 text-[#C6F135]"
            />

            <StatCard
              title="Pending Orders"
              value={pendingOrders}
              description="Orders awaiting processing"
              icon={Clock}
              iconColor="bg-yellow-500/10 text-yellow-400"
            />

            <StatCard
              title="Active Shipments"
              value={activeShipments}
              description="Currently active deliveries"
              icon={Truck}
              iconColor="bg-blue-500/10 text-blue-400"
            />

            <StatCard
              title="Available Vehicles"
              value={availableVehicles}
              description="Vehicles ready for assignment"
              icon={Warehouse}
              iconColor="bg-green-500/10 text-green-400"
            />
          </>
        )}

      </div>

      {/* ------------------------------------------ */}
      {/* MAIN CONTENT */}
      {/* ------------------------------------------ */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* RECENT SHIPMENTS */}

        <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#171817] xl:col-span-2">

          <div className="flex items-center justify-between border-b border-white/[0.07] p-5">
            <div>
              <h2 className="font-semibold">
                Recent Shipments
              </h2>

              <p className="mt-1 text-xs text-gray-500">
                Latest warehouse shipment activity
              </p>
            </div>

            <Truck className="text-[#C6F135]" size={21} />
          </div>

          {loading ? (
            <div className="space-y-4 p-5">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-12 animate-pulse rounded-lg bg-white/[0.04]"
                />
              ))}
            </div>
          ) : recentShipments.length === 0 ? (
            <div className="p-10 text-center">
              <Package
                size={34}
                className="mx-auto text-gray-600"
              />

              <p className="mt-3 text-sm text-gray-400">
                No shipments available yet.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">

              {recentShipments.map((shipment) => (
                <div
                  key={shipment._id || shipment.shipmentId}
                  className="flex flex-col justify-between gap-3 p-5 transition hover:bg-white/[0.02] sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-medium text-white">
                      {shipment.shipmentId || "Shipment"}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {shipment.orders?.length || 0} orders
                      {" · "}
                      {shipment.vehicle?.registrationNumber ||
                        "Vehicle not assigned"}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-full border px-3 py-1 text-xs font-medium ${getStatusStyle(
                      shipment.status
                    )}`}
                  >
                    {formatStatus(shipment.status)}
                  </span>
                </div>
              ))}

            </div>
          )}

        </div>

        {/* OPERATIONS OVERVIEW */}

        <div className="space-y-6">

          <div className="rounded-2xl border border-white/[0.07] bg-[#171817] p-5">

            <div className="flex items-center gap-2">
              <Activity
                className="text-[#C6F135]"
                size={20}
              />

              <h2 className="font-semibold">
                Operations Overview
              </h2>
            </div>

            <div className="mt-6 space-y-5">

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-400">
                  Total Orders
                </span>

                <span className="font-semibold">
                  {loading ? "—" : orders.length}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-400">
                  Total Shipments
                </span>

                <span className="font-semibold">
                  {loading ? "—" : shipments.length}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-400">
                  Delivered Shipments
                </span>

                <span className="font-semibold text-green-400">
                  {loading ? "—" : deliveredShipments}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-400">
                  Total Vehicles
                </span>

                <span className="font-semibold">
                  {loading ? "—" : totalVehicles}
                </span>
              </div>

            </div>
          </div>

          {/* FLEET AVAILABILITY */}

          <div className="rounded-2xl border border-[#C6F135]/20 bg-[#C6F135]/[0.05] p-5">

            <div className="flex items-center gap-2">
              <TrendingUp
                size={20}
                className="text-[#C6F135]"
              />

              <h2 className="font-semibold">
                Fleet Overview
              </h2>
            </div>

            <div className="mt-5 flex items-end justify-between">
              <div>
                <p className="text-3xl font-bold text-[#C6F135]">
                  {loading ? "—" : availableVehicles}
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  Available vehicles
                </p>
              </div>

              <p className="text-sm text-gray-400">
                {loading ? "—" : `${utilization}% in use`}
              </p>
            </div>

            <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#C6F135] transition-all duration-500"
                style={{
                  width: `${loading ? 0 : utilization}%`,
                }}
              />
            </div>

            <p className="mt-3 text-xs text-gray-500">
              Based on vehicle availability status.
            </p>

          </div>

        </div>

      </div>

      {/* ------------------------------------------ */}
      {/* RECENT ORDERS */}
      {/* ------------------------------------------ */}

      <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#171817]">

        <div className="flex items-center justify-between border-b border-white/[0.07] p-5">
          <div>
            <h2 className="font-semibold">
              Recent Orders
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Latest orders received by your warehouse
            </p>
          </div>

          <Package
            size={21}
            className="text-[#C6F135]"
          />
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Loading orders...
          </div>
        ) : recentOrders.length === 0 ? (
          <div className="p-8 text-center">
            <Package
              size={32}
              className="mx-auto text-gray-600"
            />

            <p className="mt-3 text-sm text-gray-400">
              No orders available yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[650px] text-left text-sm">

              <thead className="border-b border-white/[0.06] text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4">Order ID</th>
                  <th className="px-5 py-4">Retailer</th>
                  <th className="px-5 py-4">Village</th>
                  <th className="px-5 py-4">Weight</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/[0.06]">

                {recentOrders.map((order) => (
                  <tr
                    key={order._id || order.orderId}
                    className="text-gray-300 transition hover:bg-white/[0.02]"
                  >
                    <td className="px-5 py-4 font-medium text-white">
                      {order.orderId || "—"}
                    </td>

                    <td className="px-5 py-4">
                      {order.retailer?.shopName ||
                        order.retailer?.name ||
                        "—"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <MapPin
                          size={14}
                          className="text-gray-500"
                        />

                        {order.deliveryAddress?.village || "—"}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      {order.totalWeightTons ?? "—"} tons
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs ${getStatusStyle(
                          order.status
                        )}`}
                      >
                        {formatStatus(order.status)}
                      </span>
                    </td>
                  </tr>
                ))}

              </tbody>
            </table>

          </div>
        )}

      </div>

      {/* ------------------------------------------ */}
      {/* FOOTER */}
      {/* ------------------------------------------ */}

      <div className="flex items-center gap-2 border-t border-white/[0.06] pt-5 text-xs text-gray-600">
        <CheckCircle2 size={14} className="text-[#C6F135]" />

        RuralRoute AI · Warehouse Operations
      </div>

    </div>
  );
};

export default WarehouseDashboard;

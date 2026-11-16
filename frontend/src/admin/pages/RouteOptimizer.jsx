
import { useEffect, useMemo, useState } from "react";
import {
  Truck,
  Package,
  MapPin,
  Zap,
  Fuel,
  ArrowRight,
  CheckCircle2,
  CircleDot,
  Navigation,
  RefreshCw,
  Search,
  AlertCircle,
  Route as RouteIcon,
} from "lucide-react";

import MapView from "../components/MapView";
import API from "../../utils/api";

const DEFAULT_REGION = "Patiala, Punjab, India";

const routeColors = [
  "#c6f135",
  "#648cff",
  "#b78cff",
  "#f59e0b",
];

const getPayload = (response) => {
  const body = response?.data;

  return (
    body?.data ??
    body?.orders ??
    body?.shipments ??
    []
  );
};

// IMPORTANT: MongoDB _id is used for API requests.
// shipmentId is only used for displaying the readable ID.
const getMongoShipmentId = (shipment) =>
  shipment?._id || shipment?.id || "";

const getDisplayShipmentId = (shipment) =>
  shipment?.shipmentId ||
  shipment?._id ||
  shipment?.id ||
  "N/A";

const getOrderId = (order) =>
  order?.orderId ||
  order?._id ||
  order?.id ||
  "N/A";

const getDestination = (order) =>
  order?.deliveryAddress?.city ||
  order?.deliveryAddress?.village ||
  order?.deliveryLocation?.name ||
  order?.destination?.name ||
  (typeof order?.deliveryAddress === "string"
    ? order.deliveryAddress
    : null) ||
  order?.village ||
  (typeof order?.destination === "string"
    ? order.destination
    : null) ||
  "Destination unavailable";

const getWeight = (item) =>
  Number(
    item?.totalWeightTons ??
    item?.weightTons ??
    item?.totalWeight ??
    0
  );

const getStopName = (stop) => {
  if (typeof stop === "string") return stop;

  return (
    stop?.retailerName ||
    stop?.retailer ||
    stop?.village ||
    stop?.destination ||
    stop?.deliveryAddress?.city ||
    stop?.deliveryAddress?.village ||
    stop?.order?.retailerName ||
    stop?.order?.orderId ||
    stop?.orderId ||
    "Delivery stop"
  );
};

function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = "#c6f135",
}) {
  return (
    <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#121412] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-gray-400">{title}</p>
        <Icon size={19} style={{ color }} />
      </div>

      <h3 className="mt-3 text-2xl font-bold text-white">
        {value}
      </h3>

      <p className="mt-1 text-xs text-gray-500">
        {subtitle}
      </p>
    </div>
  );
}

function RouteCard({ route, selected, onSelect }) {
  const stops = route.optimizedStops || [];

  return (
    <div
      className={`rounded-xl border p-4 transition ${
        selected
          ? "border-[#c6f135]/50 bg-[#1b2014]"
          : "border-white/[0.07] bg-[#171917]"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: route.color }}
            />

            <h3 className="text-sm font-semibold text-white">
              {route.displayId}
            </h3>

            <span className="rounded-md bg-white/[0.06] px-2 py-1 text-[10px] text-gray-300">
              {route.status}
            </span>
          </div>

          <p className="mt-2 text-xs text-gray-500">
            {route.vehicle || "Vehicle not assigned"}
          </p>

          <p className="mt-1 text-xs text-gray-400">
            {route.driver || "Driver not assigned"}
          </p>
        </div>

        <div className="text-right">
          <p className="text-lg font-semibold text-white">
            {route.distanceKm != null
              ? `${Number(route.distanceKm).toFixed(2)} km`
              : "—"}
          </p>

          <p className="text-[10px] text-gray-500">
            Total distance
          </p>
        </div>
      </div>

      {stops.length > 0 ? (
        <div className="my-4 flex flex-wrap items-center gap-2">
          {stops.map((stop, index) => (
            <div
              key={`${route.id}-${index}`}
              className="flex items-center gap-2"
            >
              <span className="rounded-md bg-[#242724] px-2 py-1.5 text-xs text-gray-300">
                {getStopName(stop)}
              </span>

              {index !== stops.length - 1 && (
                <ArrowRight
                  size={13}
                  className="text-gray-600"
                />
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="my-4 text-xs text-gray-500">
          Optimize this shipment to view its delivery sequence.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-xs">
        <span className="text-gray-400">
          Load:{" "}
          <span className="font-medium text-white">
            {route.load > 0
              ? `${route.load} tons`
              : "Not available"}
          </span>
        </span>

        <span className="text-gray-400">
          {route.durationMinutes != null
            ? `${Math.round(route.durationMinutes)} min`
            : "Duration unavailable"}
        </span>
      </div>

      <button
        onClick={() => onSelect(route)}
        className={`mt-4 w-full rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
          selected
            ? "bg-[#c6f135] text-black"
            : "border border-white/10 bg-[#222522] text-gray-200 hover:border-[#c6f135]/40"
        }`}
      >
        {selected ? "Selected shipment" : "Select shipment"}
      </button>
    </div>
  );
}

export default function RouteOptimizer() {
  const [orders, setOrders] = useState([]);
  const [shipments, setShipments] = useState([]);

  // Stores MongoDB _id, not the readable shipmentId.
  const [selectedShipment, setSelectedShipment] = useState("");

  const [capacity, setCapacity] = useState("10");

  const [region, setRegion] = useState(DEFAULT_REGION);
  const [locationSearch, setLocationSearch] = useState(DEFAULT_REGION);

  const [optimizationResult, setOptimizationResult] = useState(null);

  const [loading, setLoading] = useState(true);
  const [optimizing, setOptimizing] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Fetch actual orders and shipments.
  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      const [ordersResponse, shipmentsResponse] =
        await Promise.all([
          API.get("/orders"),
          API.get("/shipments"),
        ]);

      const orderData = getPayload(ordersResponse);
      const shipmentData = getPayload(shipmentsResponse);

      const validOrders = Array.isArray(orderData)
        ? orderData
        : [];

      const validShipments = Array.isArray(shipmentData)
        ? shipmentData
        : [];

      setOrders(validOrders);
      setShipments(validShipments);

      setSelectedShipment((current) => {
        const stillExists = validShipments.some(
          (shipment) =>
            getMongoShipmentId(shipment) === current
        );

        if (current && stillExists) {
          return current;
        }

        return validShipments.length
          ? getMongoShipmentId(validShipments[0])
          : "";
      });
    } catch (err) {
      console.error("Route optimizer data error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load orders and shipments. Check your backend connection."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Prepare shipment cards.
  const routeCards = useMemo(() => {
    return shipments.map((shipment, index) => ({
      ...shipment,

      id: getMongoShipmentId(shipment),

      displayId: getDisplayShipmentId(shipment),

      color: routeColors[index % routeColors.length],

      status: shipment.status || "Planned",

      vehicle:
        shipment.vehicle?.registrationNumber ||
        shipment.vehicle?.vehicleNumber ||
        shipment.vehicleNumber ||
        (typeof shipment.vehicle === "string"
          ? shipment.vehicle
          : null),

      driver:
        shipment.driver?.name ||
        shipment.driverName ||
        (typeof shipment.driver === "string"
          ? shipment.driver
          : null),

      load: getWeight(shipment),

      distanceKm:
        shipment.routeDistanceKm ??
        shipment.distanceKm ??
        null,

      durationMinutes:
        shipment.durationMinutes ?? null,

      optimizedStops:
        shipment.optimizedStops ||
        shipment.stops ||
        [],
    }));
  }, [shipments]);

  const activeRoute = routeCards.find(
    (route) => route.id === selectedShipment
  );

  // Orders that are not delivered or cancelled.
  const pendingOrders = orders.filter((order) => {
    const status = String(order.status || "").toLowerCase();

    return ![
      "delivered",
      "cancelled",
      "canceled",
    ].includes(status);
  });

  // Count actual assigned vehicles, if vehicle information exists.
  const activeVehicles = new Set(
    shipments
      .map((shipment) => {
        return (
          shipment.vehicle?.registrationNumber ||
          shipment.vehicle?.vehicleNumber ||
          shipment.vehicleNumber ||
          (typeof shipment.vehicle === "string"
            ? shipment.vehicle
            : null)
        );
      })
      .filter(Boolean)
  ).size;

  const totalLoad = shipments.reduce(
    (sum, shipment) => sum + getWeight(shipment),
    0
  );

  const optimizedCount = shipments.filter((shipment) => {
    const status = String(
      shipment.status || ""
    ).toLowerCase();

    return (
      status.includes("optimized") ||
      Number(
        shipment.routeDistanceKm ??
        shipment.distanceKm ??
        0
      ) > 0
    );
  }).length;

  // Call the actual route optimization agent.
  const handleOptimize = async () => {
    if (!selectedShipment) {
      setError(
        "Select a shipment before optimizing its route."
      );
      return;
    }

    setOptimizing(true);
    setError("");
    setSuccessMessage("");
    setOptimizationResult(null);

    try {
      const response = await API.post(
        "/agents/optimize-route",
        {
          shipmentId: selectedShipment,
        }
      );

      const result =
        response.data?.data ?? response.data;

      setOptimizationResult(result);

      setSuccessMessage(
        response.data?.message ||
          "Route optimized successfully."
      );

      // Refresh shipment data to show persisted results.
      await fetchData();
    } catch (err) {
      console.error("Route optimization error:", err);

      setError(
        err.response?.data?.message ||
          "Route optimization failed. Check the backend terminal for details."
      );
    } finally {
      setOptimizing(false);
    }
  };

  const handleLocationSearch = (event) => {
    event.preventDefault();

    const value = locationSearch.trim();

    if (!value) return;

    setRegion(value);
  };

  // Optimization result fields.
  const resultStops =
    optimizationResult?.stops || [];

  const resultDistance =
    optimizationResult?.distanceKm;

  const resultDuration =
    optimizationResult?.durationMinutes;

  const resultSaved =
    optimizationResult?.timeSavedMinutes;

  const algorithm =
    optimizationResult?.algorithm;

  return (
    <div className="min-w-0 space-y-5">

      {/* Page actions */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          onClick={fetchData}
          disabled={loading || optimizing}
          className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#171917] px-4 py-3 text-sm text-gray-300 transition hover:border-[#c6f135]/40 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>

        <button
          onClick={handleOptimize}
          disabled={
            optimizing ||
            loading ||
            !selectedShipment
          }
          className="flex items-center gap-2 rounded-lg bg-[#c6f135] px-4 py-3 text-sm font-semibold text-black transition hover:bg-[#b5df2e] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Zap size={17} />

          {optimizing
            ? "Optimizing..."
            : "Optimize Selected Route"}
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-400/20 bg-red-400/[0.07] p-3 text-sm text-red-300">
          <AlertCircle
            size={17}
            className="mt-0.5 shrink-0"
          />
          {error}
        </div>
      )}

      {/* Success message */}
      {successMessage && (
        <div className="flex items-start gap-2 rounded-lg border border-[#c6f135]/20 bg-[#c6f135]/[0.07] p-3 text-sm text-[#c6f135]">
          <CheckCircle2
            size={17}
            className="mt-0.5 shrink-0"
          />
          {successMessage}
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard
          title="Active Vehicles"
          value={loading ? "—" : activeVehicles}
          subtitle="Vehicles assigned to shipments"
          icon={Truck}
        />

        <MetricCard
          title="Pending Orders"
          value={loading ? "—" : pendingOrders.length}
          subtitle="Orders not yet delivered"
          icon={Package}
        />

        <MetricCard
          title="Shipments"
          value={loading ? "—" : shipments.length}
          subtitle={`${optimizedCount} with route data`}
          icon={RouteIcon}
        />

        <MetricCard
          title="Total Shipment Load"
          value={
            loading
              ? "—"
              : `${totalLoad.toFixed(2)} t`
          }
          subtitle="Combined recorded shipment weight"
          icon={Fuel}
        />
      </div>

      {/* Optimization settings */}
      <section className="rounded-xl border border-white/[0.07] bg-[#121412] p-4">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-white">
            Optimization Settings
          </h2>

          <p className="mt-1 text-xs text-gray-500">
            Choose a shipment and run the backend route optimization algorithm.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

          {/* Location search */}
          <div className="md:col-span-2">
            <label className="mb-2 block text-xs text-gray-400">
              Delivery Location
            </label>

            <form
              onSubmit={handleLocationSearch}
              className="flex gap-2"
            >
              <div className="relative min-w-0 flex-1">
                <MapPin
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                />

                <input
                  type="text"
                  value={locationSearch}
                  onChange={(event) =>
                    setLocationSearch(event.target.value)
                  }
                  placeholder="Search a city, village or country..."
                  className="w-full rounded-lg border border-white/10 bg-[#1b1d1a] py-3 pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#c6f135]"
                />
              </div>

              <button
                type="submit"
                disabled={!locationSearch.trim()}
                className="flex shrink-0 items-center gap-2 rounded-lg bg-[#c6f135] px-4 py-3 text-sm font-semibold text-black transition hover:bg-[#b5df2e] disabled:opacity-50"
              >
                <Search size={16} />

                <span className="hidden sm:inline">
                  Search
                </span>
              </button>
            </form>

            <p className="mt-2 text-[10px] text-gray-500">
              This changes the map search location. Route optimization uses the selected shipment's saved stops.
            </p>
          </div>

          {/* Vehicle capacity */}
          <div>
            <label className="mb-2 block text-xs text-gray-400">
              Vehicle Capacity Preference
            </label>

            <select
              value={capacity}
              onChange={(event) =>
                setCapacity(event.target.value)
              }
              className="w-full rounded-lg border border-white/10 bg-[#1b1d1a] px-3 py-3 text-sm text-white outline-none focus:border-[#c6f135]"
            >
              <option value="8">8 Tons</option>
              <option value="10">10 Tons</option>
              <option value="12">12 Tons</option>
              <option value="15">15 Tons</option>
            </select>

            <p className="mt-2 text-[10px] text-gray-500">
              Preference only; not currently sent to the optimizer API.
            </p>
          </div>
        </div>
      </section>

      {/* Optimization result */}
      {optimizationResult && (
        <section className="rounded-xl border border-[#c6f135]/20 bg-[#121412] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">
                Latest Optimization Result
              </h2>

              <p className="mt-1 text-xs text-gray-500">
                {algorithm ||
                  "Backend route optimization"}
              </p>
            </div>

            <span className="rounded-md bg-[#c6f135]/10 px-2 py-1 text-xs text-[#c6f135]">
              Completed
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-lg bg-[#1b1d1a] p-3">
              <p className="text-xs text-gray-500">
                Optimized distance
              </p>

              <p className="mt-2 text-xl font-bold text-white">
                {resultDistance != null
                  ? `${Number(resultDistance).toFixed(2)} km`
                  : "—"}
              </p>
            </div>

            <div className="rounded-lg bg-[#1b1d1a] p-3">
              <p className="text-xs text-gray-500">
                Estimated duration
              </p>

              <p className="mt-2 text-xl font-bold text-white">
                {resultDuration != null
                  ? `${Math.round(resultDuration)} min`
                  : "—"}
              </p>
            </div>

            <div className="rounded-lg bg-[#1b1d1a] p-3">
              <p className="text-xs text-gray-500">
                Time saved
              </p>

              <p className="mt-2 text-xl font-bold text-[#c6f135]">
                {resultSaved != null
                  ? `${Math.round(resultSaved)} min`
                  : "—"}
              </p>
            </div>

            <div className="rounded-lg bg-[#1b1d1a] p-3">
              <p className="text-xs text-gray-500">
                Delivery stops
              </p>

              <p className="mt-2 text-xl font-bold text-white">
                {resultStops.length || "—"}
              </p>
            </div>
          </div>

          {resultStops.length > 0 && (
            <div className="mt-4">
              <p className="mb-3 text-xs font-medium text-gray-400">
                Optimized delivery sequence
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {resultStops.map((stop, index) => (
                  <div
                    key={`result-stop-${index}`}
                    className="flex items-center gap-2"
                  >
                    <span className="rounded-md border border-[#c6f135]/20 bg-[#c6f135]/[0.07] px-3 py-2 text-xs text-white">
                      <span className="mr-2 text-[#c6f135]">
                        {index + 1}.
                      </span>

                      {getStopName(stop)}
                    </span>

                    {index !== resultStops.length - 1 && (
                      <ArrowRight
                        size={13}
                        className="text-gray-600"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Map and selected shipment */}
      <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">

        {/* Map */}
        <section className="min-w-0 rounded-xl border border-white/[0.07] bg-[#121412] p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-white">
                Rural Delivery Network
              </h2>

              <p className="mt-1 truncate text-xs text-gray-500">
                {region}
              </p>
            </div>

            <MapPin
              size={19}
              className="shrink-0 text-[#c6f135]"
            />
          </div>

          <MapView location={region} />
        </section>

        {/* Selected shipment */}
        <section className="rounded-xl border border-white/[0.07] bg-[#121412] p-4">
          <h2 className="text-base font-semibold text-white">
            Selected Shipment
          </h2>

          <p className="mt-1 text-xs text-gray-500">
            Shipment details from your backend
          </p>

          {activeRoute ? (
            <div className="mt-5 space-y-4">
              <div>
                <p className="text-xs text-gray-500">
                  Shipment ID
                </p>

                <p className="mt-1 break-all text-sm font-semibold text-[#c6f135]">
                  {activeRoute.displayId}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">
                  Current status
                </p>

                <p className="mt-1 text-sm text-white">
                  {activeRoute.status}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">
                  Recorded load
                </p>

                <p className="mt-1 text-sm text-white">
                  {activeRoute.load > 0
                    ? `${activeRoute.load} tons`
                    : "Not available"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">
                  Vehicle
                </p>

                <p className="mt-1 text-sm text-white">
                  {activeRoute.vehicle || "Not assigned"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">
                  Driver
                </p>

                <p className="mt-1 text-sm text-white">
                  {activeRoute.driver || "Not assigned"}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded-lg bg-[#191b19] p-4 text-sm text-gray-500">
              {loading
                ? "Loading shipments..."
                : "No shipments are available. Create a shipment before optimizing a route."}
            </div>
          )}
        </section>
      </div>

      {/* Available shipments */}
      <section className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-white">
              Shipments Available for Optimization
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Select a shipment, then run the route optimization agent.
            </p>
          </div>

          <span className="rounded-lg border border-[#c6f135]/20 bg-[#c6f135]/10 px-3 py-2 text-xs text-[#c6f135]">
            {routeCards.length} shipments
          </span>
        </div>

        {loading ? (
          <div className="rounded-xl border border-white/[0.07] bg-[#121412] p-6 text-center text-sm text-gray-400">
            Loading shipment data...
          </div>
        ) : routeCards.length === 0 ? (
          <div className="rounded-xl border border-white/[0.07] bg-[#121412] p-6 text-center">
            <Package
              className="mx-auto text-gray-500"
              size={28}
            />

            <p className="mt-3 text-sm text-white">
              No shipments found
            </p>

            <p className="mt-1 text-xs text-gray-500">
              Create a shipment first, then return here to optimize its route.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {routeCards.map((route) => (
              <RouteCard
                key={route.id}
                route={route}
                selected={selectedShipment === route.id}
                onSelect={(item) => {
                  setSelectedShipment(item.id);
                  setOptimizationResult(null);
                  setSuccessMessage("");
                  setError("");
                }}
              />
            ))}
          </div>
        )}
      </section>

      {/* Orders awaiting delivery */}
      <section className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#121412]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] p-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Orders Awaiting Delivery
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Orders currently stored in your database, excluding delivered and cancelled orders.
            </p>
          </div>

          <span className="rounded-full bg-yellow-400/10 px-3 py-1 text-xs text-yellow-400">
            {pendingOrders.length} Orders
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left">
            <thead className="bg-[#191b19] text-[10px] uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-4 py-3 font-medium">
                  Order ID
                </th>

                <th className="px-4 py-3 font-medium">
                  Destination
                </th>

                <th className="px-4 py-3 font-medium">
                  Weight
                </th>

                <th className="px-4 py-3 font-medium">
                  Priority
                </th>

                <th className="px-4 py-3 font-medium">
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/[0.05]">
              {pendingOrders.map((order, index) => (
                <tr
                  key={order._id || getOrderId(order) || index}
                  className="hover:bg-white/[0.02]"
                >
                  <td className="px-4 py-4 text-xs font-semibold text-[#c6f135]">
                    {getOrderId(order)}
                  </td>

                  <td className="px-4 py-4 text-xs text-gray-300">
                    <span className="flex items-center gap-2">
                      <MapPin
                        size={13}
                        className="text-gray-500"
                      />
                      {getDestination(order)}
                    </span>
                  </td>

                  <td className="px-4 py-4 text-xs text-gray-300">
                    {getWeight(order) > 0
                      ? `${getWeight(order)} tons`
                      : "—"}
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`rounded-md px-2 py-1 text-[10px] ${
                        String(order.priority).toLowerCase() === "high"
                          ? "bg-red-400/10 text-red-400"
                          : "bg-blue-400/10 text-blue-400"
                      }`}
                    >
                      {order.priority || "Normal"}
                    </span>
                  </td>

                  <td className="px-4 py-4 text-xs text-gray-300">
                    <span className="flex items-center gap-1.5">
                      <CircleDot
                        size={13}
                        className="text-yellow-400"
                      />
                      {order.status || "Pending"}
                    </span>
                  </td>
                </tr>
              ))}

              {!pendingOrders.length && (
                <tr>
                  <td
                    colSpan="5"
                    className="px-4 py-8 text-center text-xs text-gray-500"
                  >
                    No pending orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Explanation */}
      <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-[#171917] p-4">
        <Navigation
          size={18}
          className="mt-0.5 shrink-0 text-[#c6f135]"
        />

        <div>
          <p className="text-sm font-medium text-white">
            How RuralRoute AI optimizes routes
          </p>

          <p className="mt-1 text-xs leading-5 text-gray-500">
            The backend uses OSRM road-network travel times with a
            Nearest Neighbour initial sequence and 2-opt improvement.
            The result is calculated for the selected shipment and
            its saved delivery stops.
          </p>
        </div>
      </div>
    </div>
  );
}

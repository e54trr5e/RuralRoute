
import { useEffect, useMemo, useState } from "react";
import {
  Package,
  Truck,
  MapPin,
  Filter,
  MoreHorizontal,
  RefreshCw,
  Navigation,
  Route,
  Clock,
  CheckCircle2,
  X,
} from "lucide-react";

import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Popup,
  useMap,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";
import API from "../../utils/api";
const statusStyles = {
  Planned: "bg-yellow-400/15 text-yellow-400",
  Assigned: "bg-blue-500/15 text-blue-400",
  "In Transit": "bg-purple-500/15 text-purple-400",
  Delivered: "bg-[#c6f135]/15 text-[#c6f135]",
  Completed: "bg-[#c6f135]/15 text-[#c6f135]",
  Delayed: "bg-red-500/15 text-red-400",
  Cancelled: "bg-red-500/15 text-red-400",
};

function formatDate(date) {
  if (!date) return "Not scheduled";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not scheduled";

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStops(shipment) {
  return Array.isArray(shipment.stops) ? shipment.stops : [];
}

function getStopLocation(stop) {
  const order = stop.order || stop;
  const address =
    order.deliveryAddress ||
    stop.deliveryAddress ||
    stop.address ||
    {};

  return [
    address.village,
    address.district,
    address.state,
  ]
    .filter(Boolean)
    .join(", ");
}

function getOrigin(shipment) {
  return (
    shipment.warehouse?.name ||
    shipment.originWarehouse?.name ||
    shipment.origin?.name ||
    shipment.source?.name ||
    shipment.warehouse?.city ||
    "Warehouse"
  );
}

function getDestination(shipment) {
  const stops = getStops(shipment);

  if (!stops.length) {
    return shipment.destination?.name ||
      shipment.destination ||
      "No delivery stops";
  }

  const locations = stops
    .map(getStopLocation)
    .filter(Boolean);

  if (locations.length) {
    return locations.join(" → ");
  }

  return `${stops.length} delivery stop${stops.length > 1 ? "s" : ""}`;
}

function getDistance(shipment) {
  return (
    shipment.routeDistanceKm ??
    shipment.distanceKm ??
    shipment.route?.distanceKm ??
    null
  );
}

function getDuration(shipment) {
  return (
    shipment.estimatedDurationMinutes ??
    shipment.durationMinutes ??
    shipment.routeDurationMinutes ??
    null
  );
}

function getCoordinates(shipment) {
  const geometry = shipment.routeGeometry?.coordinates;

  if (!Array.isArray(geometry)) return [];

  return geometry
    .filter(
      (point) =>
        Array.isArray(point) &&
        point.length >= 2 &&
        Number.isFinite(Number(point[0])) &&
        Number.isFinite(Number(point[1]))
    )
    .map((point) => [Number(point[1]), Number(point[0])]);
}

function MapBounds({ positions }) {
  const map = useMap();

  useEffect(() => {
    if (positions.length > 1) {
      map.fitBounds(positions, { padding: [30, 30] });
    } else if (positions.length === 1) {
      map.setView(positions[0], 12);
    }
  }, [positions, map]);

  return null;
}

function StatusBadge({ status }) {
  return (
    <span
      className={`whitespace-nowrap rounded-md px-2 py-1 text-[10px] font-semibold ${
        statusStyles[status] ||
        "bg-gray-500/15 text-gray-400"
      }`}
    >
      {status || "Unknown"}
    </span>
  );
}

function MetricCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-[#171917] p-4">
      <div className="min-w-0">
        <p className="text-sm text-gray-400">{title}</p>

        <h3 className="mt-3 text-3xl font-semibold tracking-tight text-white">
          {value}
        </h3>

        <p className="mt-1 text-[11px] text-gray-500">
          {subtitle}
        </p>
      </div>

      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#111311]">
        <Icon size={22} />
      </div>
    </div>
  );
}

function RouteMap({ shipment }) {
  const positions = useMemo(
    () => (shipment ? getCoordinates(shipment) : []),
    [shipment]
  );

  const defaultCenter = [30.356, 76.364];

  return (
    <div className="relative h-[280px] overflow-hidden rounded-2xl bg-[#e9e9e4]">
      <MapContainer
        center={positions[0] || defaultCenter}
        zoom={11}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {positions.length > 0 && (
          <>
            <MapBounds positions={positions} />

            {positions.length > 1 && (
              <Polyline
                positions={positions}
                pathOptions={{
                  color: "#9ac51d",
                  weight: 5,
                  opacity: 0.9,
                }}
              />
            )}

            <CircleMarker
              center={positions[0]}
              radius={8}
              pathOptions={{
                color: "#ffffff",
                fillColor: "#111311",
                fillOpacity: 1,
                weight: 2,
              }}
            >
              <Popup>Route starting point</Popup>
            </CircleMarker>

            {positions.length > 1 && (
              <CircleMarker
                center={positions[positions.length - 1]}
                radius={8}
                pathOptions={{
                  color: "#ffffff",
                  fillColor: "#c6f135",
                  fillOpacity: 1,
                  weight: 2,
                }}
              >
                <Popup>Route destination</Popup>
              </CircleMarker>
            )}
          </>
        )}
      </MapContainer>

      <div className="absolute left-3 top-3 z-[500] rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-gray-700 shadow">
        <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#a5cf25]" />
        {positions.length > 1 ? "Optimized route" : "Route map"}
      </div>

      {positions.length === 0 && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 z-[500] -translate-x-1/2 rounded-lg bg-white/95 px-3 py-2 text-center text-xs text-gray-700 shadow">
          Route geometry not available for this shipment
        </div>
      )}
    </div>
  );
}

function ShipmentDetails({ shipment, onClose }) {
  if (!shipment) return null;

  const distance = getDistance(shipment);
  const duration = getDuration(shipment);

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/10 bg-[#171917] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500">Shipment details</p>
            <h3 className="mt-1 text-xl font-bold text-[#c6f135]">
              {shipment.shipmentId || "Shipment"}
            </h3>
          </div>

          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">Status</span>
            <StatusBadge status={shipment.status} />
          </div>

          <Detail label="Origin" value={getOrigin(shipment)} />
          <Detail label="Destination" value={getDestination(shipment)} />
          <Detail
            label="Delivery stops"
            value={getStops(shipment).length}
          />
          <Detail
            label="Total weight"
            value={
              shipment.totalWeightTons != null
                ? `${shipment.totalWeightTons} tons`
                : "—"
            }
          />
          <Detail
            label="Route distance"
            value={distance != null ? `${distance} km` : "—"}
          />
          <Detail
            label="Estimated duration"
            value={duration != null ? `${duration} minutes` : "—"}
          />
          <Detail
            label="Vehicle"
            value={
              shipment.assignedVehicle?.vehicleNumber ||
              shipment.vehicle?.vehicleNumber ||
              "Not assigned"
            }
          />
          <Detail
            label="Driver"
            value={
              shipment.assignedDriver?.name ||
              shipment.driver?.name ||
              "Not assigned"
            }
          />
          <Detail
            label="Expected delivery"
            value={formatDate(
              shipment.expectedDeliveryDate ||
              shipment.estimatedDeliveryDate
            )}
          />
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full rounded-lg bg-[#c6f135] py-3 text-sm font-semibold text-black hover:bg-[#b5df2e]"
        >
          Close
        </button>
      </div>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/[0.05] pb-3">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="max-w-[65%] text-right text-sm font-medium text-white">
        {value ?? "—"}
      </span>
    </div>
  );
}

export default function Shipments() {
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filter, setFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [selectedShipment, setSelectedShipment] = useState(null);

  const pageSize = 5;

  const fetchShipments = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/shipments");

      const fetchedShipments =
        response.data?.data ||
        response.data?.shipments ||
        [];

      setShipments(
        Array.isArray(fetchedShipments) ? fetchedShipments : []
      );
    } catch (err) {
      console.error("Failed to fetch shipments:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load shipments. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShipments();
  }, []);

  const filters = useMemo(() => {
    const statuses = [
      ...new Set(
        shipments.map((shipment) => shipment.status).filter(Boolean)
      ),
    ];

    return ["All", ...statuses];
  }, [shipments]);

  const filteredShipments = useMemo(() => {
    return filter === "All"
      ? shipments
      : shipments.filter((shipment) => shipment.status === filter);
  }, [shipments, filter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredShipments.length / pageSize)
  );

  const visibleShipments = filteredShipments.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const planned = shipments.filter(
    (shipment) => shipment.status === "Planned"
  ).length;

  const delivered = shipments.filter(
    (shipment) =>
      ["Delivered", "Completed"].includes(shipment.status)
  ).length;

  const active = shipments.filter(
    (shipment) =>
      ["Assigned", "In Transit"].includes(shipment.status)
  ).length;

  const totalWeight = shipments.reduce(
    (sum, shipment) => sum + (Number(shipment.totalWeightTons) || 0),
    0
  );

  const totalDistance = shipments.reduce(
    (sum, shipment) => sum + (Number(getDistance(shipment)) || 0),
    0
  );

  const selectedMapShipment =
    selectedShipment ||
    shipments.find((shipment) => getCoordinates(shipment).length > 0) ||
    shipments[0] ||
    null;

  const statusCounts = useMemo(() => {
    const counts = {};

    shipments.forEach((shipment) => {
      const status = shipment.status || "Unknown";
      counts[status] = (counts[status] || 0) + 1;
    });

    return Object.entries(counts);
  }, [shipments]);

  return (
    <div className="min-w-0 space-y-4">

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <MetricCard
          title="Total Shipments"
          value={shipments.length}
          subtitle="All registered shipments"
          icon={Package}
        />

        <MetricCard
          title="Delivered"
          value={delivered}
          subtitle="Successfully completed"
          icon={CheckCircle2}
        />

        <MetricCard
          title="Active Shipments"
          value={active}
          subtitle="Assigned or in transit"
          icon={Truck}
        />
      </div>

      {/* Route and Shipment Analytics */}
      <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[1.55fr_1fr]">

        {/* Shipment Performance */}
        <section className="min-w-0 rounded-2xl border border-white/[0.06] bg-[#171917] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Shipment Performance
              </h2>
              <p className="mt-1 text-[10px] text-gray-500">
                Current shipment status distribution
              </p>
            </div>

            <Package size={20} className="text-[#c6f135]" />
          </div>

          <div className="mt-5 space-y-5">
            {statusCounts.length > 0 ? (
              statusCounts.map(([status, count]) => {
                const percentage =
                  shipments.length > 0
                    ? (count / shipments.length) * 100
                    : 0;

                return (
                  <div key={status}>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs text-gray-300">
                        {status}
                      </span>
                      <span className="text-xs font-semibold text-white">
                        {count}
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#c6f135] transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="py-10 text-center text-sm text-gray-500">
                No shipment statistics available.
              </p>
            )}
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 border-t border-white/[0.07] pt-4">
            <div>
              <p className="text-xs text-gray-500">Planned</p>
              <p className="mt-1 text-xl font-semibold text-white">
                {planned}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Total route distance</p>
              <p className="mt-1 text-xl font-semibold text-white">
                {totalDistance.toFixed(2)} km
              </p>
            </div>
          </div>
        </section>

        {/* Shipment Load */}
        <section className="flex min-w-0 flex-col rounded-2xl border border-white/[0.06] bg-[#171917] p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Shipment Load
            </h2>
            <Truck size={20} className="text-[#c6f135]" />
          </div>

          <div className="mt-7">
            <p className="text-xs text-gray-500">
              Combined shipment weight
            </p>

            <h3 className="mt-2 text-4xl font-semibold text-white">
              {totalWeight.toFixed(2)}
              <span className="ml-2 text-lg text-gray-400">tons</span>
            </h3>

            <p className="mt-2 text-xs text-gray-500">
              Across {shipments.length} shipment
              {shipments.length !== 1 ? "s" : ""}
            </p>
          </div>

          <div className="mt-7 space-y-4 border-t border-white/[0.07] pt-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs text-gray-400">
                <Navigation size={15} />
                Planned shipments
              </span>
              <span className="text-sm font-semibold text-white">
                {planned}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs text-gray-400">
                <Truck size={15} />
                Active shipments
              </span>
              <span className="text-sm font-semibold text-white">
                {active}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs text-gray-400">
                <CheckCircle2 size={15} />
                Delivered shipments
              </span>
              <span className="text-sm font-semibold text-white">
                {delivered}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Shipment Overview and Map */}
      <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[1.55fr_1fr]">

        {/* Shipment Table */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-white/[0.06] bg-[#171917]">

          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Shipment Overview
              </h2>
              <p className="mt-1 text-[10px] text-gray-500">
                Manage and monitor delivery shipments
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Filter size={14} className="text-gray-500" />

              <select
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(1);
                }}
                className="max-w-[140px] rounded-lg border border-white/10 bg-[#202320] px-2 py-2 text-xs text-gray-300 outline-none"
              >
                {filters.map((status) => (
                  <option key={status} value={status}>
                    {status === "All" ? "All statuses" : status}
                  </option>
                ))}
              </select>

              <button
                onClick={fetchShipments}
                disabled={loading}
                title="Refresh shipments"
                className="rounded-lg border border-white/10 bg-[#202320] p-2 text-gray-400 hover:text-[#c6f135] disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />
              </button>

              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="rounded-md p-1 text-gray-400 hover:bg-white/10 disabled:opacity-30"
              >
                <ChevronLeftIcon />
              </button>

              <button
                onClick={() =>
                  setPage(Math.min(totalPages, page + 1))
                }
                disabled={page === totalPages}
                className="rounded-md p-1 text-gray-400 hover:bg-white/10 disabled:opacity-30"
              >
                <ChevronRightIcon />
              </button>
            </div>
          </div>

          {error && (
            <div className="mx-4 mb-3 rounded-lg border border-red-400/20 bg-red-400/10 p-3">
              <p className="text-xs text-red-400">{error}</p>
              <button
                onClick={fetchShipments}
                className="mt-2 text-xs text-[#c6f135] hover:underline"
              >
                Try again
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead className="bg-[#202320] text-[10px] uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Shipment ID</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Origin</th>
                  <th className="px-4 py-3 font-medium">Destination</th>
                  <th className="px-4 py-3 font-medium">Distance</th>
                  <th className="px-4 py-3 font-medium">ETA</th>
                  <th className="px-4 py-3 font-medium">More</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/[0.06]">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-12 text-center text-sm text-gray-500">
                      Loading shipments...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-12 text-center text-sm text-gray-500">
                      Shipments could not be loaded.
                    </td>
                  </tr>
                ) : visibleShipments.length > 0 ? (
                  visibleShipments.map((shipment) => (
                    <tr
                      key={shipment._id || shipment.shipmentId}
                      className="hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-4 text-xs font-semibold text-[#c6f135]">
                        {shipment.shipmentId || "—"}
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge status={shipment.status} />
                      </td>

                      <td className="px-4 py-4 text-xs text-gray-300">
                        {getOrigin(shipment)}
                      </td>

                      <td className="max-w-[180px] px-4 py-4 text-xs text-gray-300">
                        {getDestination(shipment)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-xs text-gray-300">
                        {getDistance(shipment) != null
                          ? `${getDistance(shipment)} km`
                          : "—"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-[11px] text-gray-400">
                        {formatDate(
                          shipment.expectedDeliveryDate ||
                          shipment.estimatedDeliveryDate
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <button
                          onClick={() => {
                            setSelectedShipment(shipment);
                          }}
                          title="View shipment"
                          className="text-gray-500 hover:text-[#c6f135]"
                        >
                          <MoreHorizontal size={17} />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="7"
                      className="px-4 py-10 text-center text-sm text-gray-500"
                    >
                      No shipments found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-3 text-[10px] text-gray-500">
            <span>
              Showing {visibleShipments.length} of {filteredShipments.length} shipments
            </span>
            <span>
              Page {page} of {totalPages}
            </span>
          </div>
        </section>

        {/* Real Route Map */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-white/[0.06] bg-[#171917] p-3">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Optimized Route Map
              </h2>
              <p className="mt-1 text-[10px] text-gray-500">
                {selectedMapShipment?.shipmentId ||
                  "Select a shipment"}
              </p>
            </div>

            <span className="flex items-center gap-1.5 rounded-full bg-[#c6f135]/10 px-2 py-1 text-[10px] text-[#c6f135]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#c6f135]" />
              Route data
            </span>
          </div>

          {selectedMapShipment ? (
            <>
              <RouteMap shipment={selectedMapShipment} />

              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-[#202320] p-3">
                  <p className="text-[10px] text-gray-500">
                    Route distance
                  </p>
                  <p className="mt-1 text-lg font-semibold text-white">
                    {getDistance(selectedMapShipment) != null
                      ? `${getDistance(selectedMapShipment)} km`
                      : "—"}
                  </p>
                </div>

                <div className="rounded-lg bg-[#202320] p-3">
                  <p className="text-[10px] text-gray-500">
                    Estimated duration
                  </p>
                  <p className="mt-1 text-lg font-semibold text-white">
                    {getDuration(selectedMapShipment) != null
                      ? `${getDuration(selectedMapShipment)} min`
                      : "—"}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-[280px] items-center justify-center rounded-xl bg-[#202320] text-sm text-gray-500">
              No shipment available.
            </div>
          )}
        </section>
      </div>

      {/* Details Modal */}
      {selectedShipment && (
        <ShipmentDetails
          shipment={selectedShipment}
          onClose={() => setSelectedShipment(null)}
        />
      )}
    </div>
  );
}

function ChevronLeftIcon() {
  return <span className="text-sm">‹</span>;
}

function ChevronRightIcon() {
  return <span className="text-sm">›</span>;
}

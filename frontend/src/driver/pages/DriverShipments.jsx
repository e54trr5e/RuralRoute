
import { useEffect, useState } from "react";
import {
  Truck,
  MapPin,
  Package,
  Clock3,
  CheckCircle2,
  Play,
  RefreshCw,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import API from "../../utils/api";

const getShipments = (response) =>
  response?.data?.shipments ||
  response?.data?.data ||
  [];

const formatDate = (date) => {
  if (!date) return "Not available";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusClass = {
  Assigned: "bg-blue-500/10 text-blue-400",
  "In Transit": "bg-[#c6f135]/10 text-[#c6f135]",
  "Partially Delivered": "bg-orange-500/10 text-orange-400",
  Delayed: "bg-red-500/10 text-red-400",
  Delivered: "bg-emerald-500/10 text-emerald-400",
};

function StatusBadge({ status }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-medium ${
        statusClass[status] || "bg-white/10 text-gray-300"
      }`}
    >
      {status || "Unknown"}
    </span>
  );
}

export default function DriverShipments() {
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [filter, setFilter] = useState("All");

  const loadShipments = async () => {
    try {
      setError("");
      const response = await API.get("/shipments/driver/my");
      setShipments(getShipments(response));
    } catch (err) {
      console.error("Load driver shipments error:", err);
      setError(
        err.response?.data?.message ||
        "Unable to load shipments."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShipments();
  }, []);

  const startShipment = async (shipmentId) => {
    try {
      setBusy(shipmentId);
      setError("");

      await API.patch(`/shipments/driver/${shipmentId}/status`);

      await loadShipments();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to start this shipment."
      );
    } finally {
      setBusy("");
    }
  };

  const updateStop = async (shipmentId, stopId, status) => {
    try {
      setBusy(stopId);
      setError("");

      await API.patch(
        `/shipments/driver/${shipmentId}/stops/${stopId}`,
        { status }
      );

      await loadShipments();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update this delivery stop."
      );
    } finally {
      setBusy("");
    }
  };

  const filters = [
    "All",
    "Assigned",
    "In Transit",
    "Partially Delivered",
    "Delivered",
    "Delayed",
  ];

  const filteredShipments =
    filter === "All"
      ? shipments
      : shipments.filter((shipment) => shipment.status === filter);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <RefreshCw className="animate-spin text-[#c6f135]" size={28} />
      </div>
    );
  }

  return (
    <div className="space-y-7 text-white">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-gray-400">Driver workspace</p>
          <h1 className="mt-1 text-2xl font-semibold">My Shipments</h1>
          <p className="mt-2 text-sm text-gray-500">
            View your assignments and manage delivery progress.
          </p>
        </div>

        <button
          onClick={loadShipments}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-2">
        {filters.map((item) => (
          <button
            key={item}
            onClick={() => setFilter(item)}
            className={`shrink-0 rounded-xl px-4 py-2 text-sm transition ${
              filter === item
                ? "bg-[#c6f135] font-semibold text-black"
                : "border border-white/10 bg-[#171817] text-gray-400 hover:text-white"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {filteredShipments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-[#171817] py-16 text-center">
          <Package className="mx-auto mb-3 text-gray-600" size={36} />
          <h3 className="font-medium text-gray-300">
            No shipments found
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Shipments matching this filter will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredShipments.map((shipment) => {
            const isExpanded = expanded === shipment._id;
            const stops = shipment.stops || [];
            const deliveredStops = stops.filter(
              (stop) => stop.status === "Delivered"
            ).length;

            const vehicle =
              shipment.vehicle?.vehicleNumber ||
              shipment.vehicle?.registrationNumber ||
              shipment.vehicle?.name ||
              "Vehicle assigned";

            return (
              <section
                key={shipment._id}
                className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#171817]"
              >
                <div className="p-5">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-[#c6f135]/10 p-3">
                        <Truck size={22} className="text-[#c6f135]" />
                      </div>

                      <div>
                        <h2 className="font-semibold">
                          {shipment.shipmentId || "Shipment"}
                        </h2>
                        <p className="mt-1 text-xs text-gray-500">
                          {vehicle}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          Created: {formatDate(shipment.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <StatusBadge status={shipment.status} />

                      {shipment.status === "Assigned" && (
                        <button
                          disabled={busy === shipment._id}
                          onClick={() => startShipment(shipment._id)}
                          className="flex items-center gap-2 rounded-xl bg-[#c6f135] px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-[#d5ff45] disabled:opacity-50"
                        >
                          {busy === shipment._id ? (
                            <RefreshCw size={16} className="animate-spin" />
                          ) : (
                            <Play size={16} />
                          )}
                          Start shipment
                        </button>
                      )}

                      <button
                        onClick={() =>
                          setExpanded(isExpanded ? null : shipment._id)
                        }
                        className="rounded-xl border border-white/10 p-2.5 text-gray-300 hover:bg-white/5"
                        title="Toggle delivery stops"
                      >
                        {isExpanded ? (
                          <ChevronUp size={18} />
                        ) : (
                          <ChevronDown size={18} />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl bg-[#101110] p-3">
                      <p className="text-xs text-gray-500">Total stops</p>
                      <p className="mt-1 text-lg font-semibold">{stops.length}</p>
                    </div>
                    <div className="rounded-xl bg-[#101110] p-3">
                      <p className="text-xs text-gray-500">Delivered</p>
                      <p className="mt-1 text-lg font-semibold text-emerald-400">
                        {deliveredStops}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#101110] p-3">
                      <p className="text-xs text-gray-500">Distance</p>
                      <p className="mt-1 text-lg font-semibold">
                        {shipment.routeDistanceKm ?? "—"}
                        <span className="ml-1 text-xs text-gray-500">km</span>
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#101110] p-3">
                      <p className="text-xs text-gray-500">Est. duration</p>
                      <p className="mt-1 text-lg font-semibold">
                        {shipment.estimatedDurationMinutes ?? "—"}
                        <span className="ml-1 text-xs text-gray-500">min</span>
                      </p>
                    </div>
                  </div>

                  {stops.length > 0 && (
                    <div className="mt-4">
                      <div className="mb-2 flex justify-between text-xs text-gray-500">
                        <span>Delivery progress</span>
                        <span>
                          {Math.round((deliveredStops / stops.length) * 100)}%
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#c6f135] transition-all"
                          style={{
                            width: `${(deliveredStops / stops.length) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {isExpanded && (
                  <div className="border-t border-white/[0.07] bg-[#101110] p-5">
                    <h3 className="mb-4 font-semibold">Delivery stops</h3>

                    {stops.length === 0 ? (
                      <p className="text-sm text-gray-500">
                        No delivery stops are listed for this shipment.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {stops
                          .slice()
                          .sort((a, b) => (a.sequence || 0) - (b.sequence || 0))
                          .map((stop, index) => {
                            const order = stop.order || {};
                            const stopId = stop._id;
                            const canUpdate =
                              ["In Transit", "Partially Delivered"].includes(
                                shipment.status
                              );

                            return (
                              <div
                                key={stopId || index}
                                className="rounded-xl border border-white/[0.06] bg-[#171817] p-4"
                              >
                                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                  <div className="flex gap-3">
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#c6f135]/10 text-sm font-semibold text-[#c6f135]">
                                      {stop.sequence || index + 1}
                                    </div>

                                    <div>
                                      <p className="font-medium text-white">
                                        {stop.village ||
                                          stop.order?.deliveryAddress?.village ||
                                          "Delivery location"}
                                      </p>
                                      <p className="mt-1 text-xs text-gray-500">
                                        {order.orderId
                                          ? `Order ${order.orderId}`
                                          : "Order details"}
                                      </p>
                                      <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                                        <MapPin size={12} />
                                        {stop.order?.deliveryAddress?.district ||
                                          "Location details available in shipment"}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2">
                                    <span
                                      className={`rounded-full px-3 py-1 text-xs ${
                                        stop.status === "Delivered"
                                          ? "bg-emerald-500/10 text-emerald-400"
                                          : stop.status === "Reached"
                                          ? "bg-orange-500/10 text-orange-400"
                                          : "bg-white/10 text-gray-400"
                                      }`}
                                    >
                                      {stop.status || "Pending"}
                                    </span>

                                    {canUpdate &&
                                      stop.status === "Pending" && (
                                        <button
                                          disabled={!stopId || busy === stopId}
                                          onClick={() =>
                                            updateStop(
                                              shipment._id,
                                              stopId,
                                              "Reached"
                                            )
                                          }
                                          className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-200 hover:bg-white/5 disabled:opacity-50"
                                        >
                                          Mark reached
                                        </button>
                                      )}

                                    {canUpdate &&
                                      stop.status === "Reached" && (
                                        <button
                                          disabled={!stopId || busy === stopId}
                                          onClick={() =>
                                            updateStop(
                                              shipment._id,
                                              stopId,
                                              "Delivered"
                                            )
                                          }
                                          className="flex items-center gap-1 rounded-lg bg-[#c6f135] px-3 py-2 text-xs font-semibold text-black hover:bg-[#d5ff45] disabled:opacity-50"
                                        >
                                          {busy === stopId ? (
                                            <RefreshCw
                                              size={13}
                                              className="animate-spin"
                                            />
                                          ) : (
                                            <CheckCircle2 size={13} />
                                          )}
                                          Mark delivered
                                        </button>
                                      )}
                                  </div>
                                </div>

                                {stop.estimatedArrival && (
                                  <p className="mt-3 flex items-center gap-2 text-xs text-gray-500">
                                    <Clock3 size={13} />
                                    Estimated arrival:{" "}
                                    {formatDate(stop.estimatedArrival)}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

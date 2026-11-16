
import { useEffect, useState } from "react";
import {
  MapPin,
  Truck,
  Package,
  Clock3,
  CheckCircle2,
  Navigation,
  RefreshCw,
  AlertCircle,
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

export default function DriverDelivery() {
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const loadDeliveries = async () => {
    try {
      setError("");

      const response = await API.get("/shipments/driver/my");

      const allShipments = getShipments(response);

      setShipments(
        allShipments.filter((shipment) =>
          ["In Transit", "Partially Delivered"].includes(shipment.status)
        )
      );
    } catch (err) {
      console.error("Load deliveries error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load your delivery information."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeliveries();
  }, []);

  const updateStop = async (shipmentId, stopId, status) => {
    try {
      setBusy(stopId);
      setError("");

      await API.patch(
        `/shipments/driver/${shipmentId}/stops/${stopId}`,
        { status }
      );

      await loadDeliveries();
    } catch (err) {
      console.error("Update delivery stop error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to update delivery status."
      );
    } finally {
      setBusy("");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <RefreshCw
          size={28}
          className="animate-spin text-[#c6f135]"
        />
      </div>
    );
  }

  const totalStops = shipments.reduce(
    (total, shipment) => total + (shipment.stops?.length || 0),
    0
  );

  const completedStops = shipments.reduce(
    (total, shipment) =>
      total +
      (shipment.stops || []).filter(
        (stop) => stop.status === "Delivered"
      ).length,
    0
  );

  return (
    <div className="space-y-7 text-white">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-gray-400">Driver workspace</p>
          <h1 className="mt-1 text-2xl font-semibold">
            Delivery Management
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Track your current deliveries and update each delivery stop.
          </p>
        </div>

        <button
          onClick={loadDeliveries}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-gray-300 transition hover:bg-white/5"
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

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/[0.07] bg-[#171817] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">Active deliveries</p>
            <Truck className="text-[#c6f135]" size={21} />
          </div>
          <p className="mt-4 text-3xl font-semibold">
            {shipments.length}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Shipments currently in transit
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-[#171817] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">Total stops</p>
            <MapPin className="text-[#c6f135]" size={21} />
          </div>
          <p className="mt-4 text-3xl font-semibold">{totalStops}</p>
          <p className="mt-1 text-xs text-gray-500">
            Stops in active shipments
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-[#171817] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">Completed stops</p>
            <CheckCircle2 className="text-emerald-400" size={21} />
          </div>
          <p className="mt-4 text-3xl font-semibold text-emerald-400">
            {completedStops}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Successfully delivered stops
          </p>
        </div>
      </div>

      <section>
        <div className="mb-5">
          <h2 className="text-lg font-semibold">Current delivery routes</h2>
          <p className="mt-1 text-sm text-gray-500">
            Your active shipments and their delivery progress.
          </p>
        </div>

        {shipments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-[#171817] py-16 text-center">
            <Navigation
              size={36}
              className="mx-auto mb-3 text-gray-600"
            />
            <h3 className="font-medium text-gray-300">
              No active deliveries
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Once you start an assigned shipment, it will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {shipments.map((shipment) => {
              const stops = (shipment.stops || [])
                .slice()
                .sort(
                  (a, b) => (a.sequence || 0) - (b.sequence || 0)
                );

              const delivered = stops.filter(
                (stop) => stop.status === "Delivered"
              ).length;

              const vehicle =
                shipment.vehicle?.vehicleNumber ||
                shipment.vehicle?.registrationNumber ||
                shipment.vehicle?.name ||
                "Assigned vehicle";

              return (
                <div
                  key={shipment._id}
                  className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#171817]"
                >
                  <div className="border-b border-white/[0.07] p-5">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-[#c6f135]/10 p-3">
                          <Truck
                            size={22}
                            className="text-[#c6f135]"
                          />
                        </div>

                        <div>
                          <h3 className="font-semibold">
                            {shipment.shipmentId || "Shipment"}
                          </h3>
                          <p className="mt-1 text-xs text-gray-500">
                            {vehicle}
                          </p>
                        </div>
                      </div>

                      <span className="w-fit rounded-full bg-[#c6f135]/10 px-3 py-1.5 text-xs font-medium text-[#c6f135]">
                        {shipment.status}
                      </span>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-5 text-xs text-gray-400">
                      <span className="flex items-center gap-2">
                        <Package size={14} />
                        {stops.length} stops
                      </span>

                      <span className="flex items-center gap-2">
                        <CheckCircle2 size={14} />
                        {delivered} delivered
                      </span>

                      <span className="flex items-center gap-2">
                        <Clock3 size={14} />
                        ETA: {formatDate(shipment.estimatedDeliveryAt)}
                      </span>
                    </div>

                    {stops.length > 0 && (
                      <div className="mt-5">
                        <div className="mb-2 flex justify-between text-xs text-gray-500">
                          <span>Route progress</span>
                          <span>
                            {Math.round(
                              (delivered / stops.length) * 100
                            )}
                            %
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-[#c6f135] transition-all"
                            style={{
                              width: `${(delivered / stops.length) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    <h4 className="mb-4 text-sm font-semibold text-gray-200">
                      Delivery sequence
                    </h4>

                    {stops.length === 0 ? (
                      <p className="text-sm text-gray-500">
                        No stops are available for this shipment.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {stops.map((stop, index) => {
                          const stopId = stop._id;
                          const isDelivered =
                            stop.status === "Delivered";
                          const isReached =
                            stop.status === "Reached";

                          const order = stop.order || {};

                          return (
                            <div
                              key={stopId || index}
                              className="relative flex gap-4"
                            >
                              <div className="flex flex-col items-center">
                                <div
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                                    isDelivered
                                      ? "bg-emerald-500/10 text-emerald-400"
                                      : isReached
                                      ? "bg-orange-500/10 text-orange-400"
                                      : "bg-white/10 text-gray-400"
                                  }`}
                                >
                                  {isDelivered ? (
                                    <CheckCircle2 size={18} />
                                  ) : (
                                    <MapPin size={18} />
                                  )}
                                </div>

                                {index !== stops.length - 1 && (
                                  <div className="my-1 min-h-10 w-px flex-1 bg-white/10" />
                                )}
                              </div>

                              <div className="mb-3 min-w-0 flex-1 rounded-xl border border-white/[0.06] bg-[#101110] p-4">
                                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                  <div>
                                    <p className="font-medium">
                                      {stop.village ||
                                        order.deliveryAddress?.village ||
                                        "Delivery location"}
                                    </p>

                                    <p className="mt-1 text-xs text-gray-500">
                                      {order.orderId
                                        ? `Order ${order.orderId}`
                                        : "Order details"}
                                    </p>

                                    <p className="mt-2 text-xs text-gray-500">
                                      {order.deliveryAddress?.district ||
                                        "District not available"}
                                      {order.deliveryAddress?.state
                                        ? `, ${order.deliveryAddress.state}`
                                        : ""}
                                    </p>
                                  </div>

                                  <span
                                    className={`w-fit rounded-full px-3 py-1 text-xs ${
                                      isDelivered
                                        ? "bg-emerald-500/10 text-emerald-400"
                                        : isReached
                                        ? "bg-orange-500/10 text-orange-400"
                                        : "bg-white/10 text-gray-400"
                                    }`}
                                  >
                                    {stop.status || "Pending"}
                                  </span>
                                </div>

                                {stop.estimatedArrival && (
                                  <p className="mt-3 text-xs text-gray-500">
                                    Estimated arrival:{" "}
                                    {formatDate(stop.estimatedArrival)}
                                  </p>
                                )}

                                {stop.actualArrival && (
                                  <p className="mt-1 text-xs text-gray-500">
                                    Reached: {formatDate(stop.actualArrival)}
                                  </p>
                                )}

                                {stop.deliveredAt && (
                                  <p className="mt-1 text-xs text-emerald-400">
                                    Delivered: {formatDate(stop.deliveredAt)}
                                  </p>
                                )}

                                {!isDelivered && (
                                  <div className="mt-4">
                                    {stop.status === "Pending" && (
                                      <button
                                        disabled={!stopId || busy === stopId}
                                        onClick={() =>
                                          updateStop(
                                            shipment._id,
                                            stopId,
                                            "Reached"
                                          )
                                        }
                                        className="flex items-center justify-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-gray-200 transition hover:bg-white/5 disabled:opacity-50"
                                      >
                                        {busy === stopId ? (
                                          <RefreshCw
                                            size={14}
                                            className="animate-spin"
                                          />
                                        ) : (
                                          <MapPin size={14} />
                                        )}
                                        Mark as reached
                                      </button>
                                    )}

                                    {isReached && (
                                      <button
                                        disabled={!stopId || busy === stopId}
                                        onClick={() =>
                                          updateStop(
                                            shipment._id,
                                            stopId,
                                            "Delivered"
                                          )
                                        }
                                        className="flex items-center justify-center gap-2 rounded-lg bg-[#c6f135] px-4 py-2 text-xs font-semibold text-black transition hover:bg-[#d5ff45] disabled:opacity-50"
                                      >
                                        {busy === stopId ? (
                                          <RefreshCw
                                            size={14}
                                            className="animate-spin"
                                          />
                                        ) : (
                                          <CheckCircle2 size={14} />
                                        )}
                                        Confirm delivery
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

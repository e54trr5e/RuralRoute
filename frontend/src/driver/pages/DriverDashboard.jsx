
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  Truck,
  CheckCircle2,
  Clock3,
  ArrowUpRight,
  MapPin,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import API from "../../utils/api";

const cardStyle =
  "rounded-2xl border border-white/[0.07] bg-[#171817] p-5";

const getShipments = (response) =>
  response?.data?.shipments ||
  response?.data?.data ||
  [];

const formatDate = (date) => {
  if (!date) return "Not scheduled";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const StatCard = ({ title, value, description, icon: Icon }) => (
  <div className={cardStyle}>
    <div className="flex items-center justify-between">
      <div className="rounded-xl bg-[#c6f135]/10 p-3">
        <Icon size={21} className="text-[#c6f135]" />
      </div>
      <span className="text-xs text-gray-500">Live data</span>
    </div>

    <p className="mt-5 text-3xl font-semibold text-white">{value}</p>
    <p className="mt-1 text-sm font-medium text-gray-300">{title}</p>
    <p className="mt-1 text-xs text-gray-500">{description}</p>
  </div>
);

const StatusBadge = ({ status }) => {
  const styles = {
    Assigned: "bg-blue-500/10 text-blue-400",
    "In Transit": "bg-[#c6f135]/10 text-[#c6f135]",
    "Partially Delivered": "bg-orange-500/10 text-orange-400",
    Delayed: "bg-red-500/10 text-red-400",
    Delivered: "bg-emerald-500/10 text-emerald-400",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-medium ${
        styles[status] || "bg-white/10 text-gray-300"
      }`}
    >
      {status || "Unknown"}
    </span>
  );
};

export default function DriverDashboard() {
  const [shipments, setShipments] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    try {
      setError("");

      const [shipmentResponse, profileResponse] = await Promise.all([
        API.get("/shipments/driver/my"),
        API.get("/users/profile"),
      ]);

      setShipments(getShipments(shipmentResponse));

      setProfile(
        profileResponse?.data?.user ||
        profileResponse?.data?.profile ||
        profileResponse?.data?.data ||
        null
      );
    } catch (err) {
      console.error("Driver dashboard error:", err);
      setError(
        err.response?.data?.message ||
        "Unable to load your dashboard. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const activeShipments = shipments.filter((shipment) =>
    ["Assigned", "In Transit", "Partially Delivered", "Delayed"].includes(
      shipment.status
    )
  );

  const completedShipments = shipments.filter(
    (shipment) => shipment.status === "Delivered"
  );

  const pendingShipments = shipments.filter(
    (shipment) => shipment.status === "Assigned"
  );

  const totalStops = shipments.reduce(
    (total, shipment) => total + (shipment.stops?.length || 0),
    0
  );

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
          <h1 className="mt-1 text-2xl font-semibold">
            Welcome back, {profile?.name || "Driver"}
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Here's an overview of your assigned deliveries.
          </p>
        </div>

        <button
          onClick={loadDashboard}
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active shipments"
          value={activeShipments.length}
          description="Shipments currently assigned to you"
          icon={Truck}
        />
        <StatCard
          title="Awaiting start"
          value={pendingShipments.length}
          description="Assigned and ready for dispatch"
          icon={Clock3}
        />
        <StatCard
          title="Completed shipments"
          value={completedShipments.length}
          description="Successfully delivered"
          icon={CheckCircle2}
        />
        <StatCard
          title="Total delivery stops"
          value={totalStops}
          description="Stops across your listed shipments"
          icon={MapPin}
        />
      </div>

      <section className={cardStyle}>
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Your active shipments</h2>
            <p className="mt-1 text-sm text-gray-500">
              Review your current delivery assignments.
            </p>
          </div>

          <Link
            to="/driver/shipments"
            className="flex shrink-0 items-center gap-1 text-sm font-medium text-[#c6f135] hover:underline"
          >
            View all <ArrowUpRight size={16} />
          </Link>
        </div>

        {activeShipments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 py-12 text-center">
            <Package className="mx-auto mb-3 text-gray-600" size={32} />
            <p className="font-medium text-gray-300">
              No active shipments
            </p>
            <p className="mt-1 text-sm text-gray-500">
              New assignments will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeShipments.slice(0, 5).map((shipment) => (
              <div
                key={shipment._id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.06] bg-[#101110] p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-[#c6f135]/10 p-3">
                    <Truck className="text-[#c6f135]" size={20} />
                  </div>

                  <div>
                    <p className="font-medium text-white">
                      {shipment.shipmentId || "Shipment"}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {shipment.stops?.length || 0} delivery stops
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Estimated delivery:{" "}
                      {formatDate(shipment.estimatedDeliveryAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <StatusBadge status={shipment.status} />
                  <Link
                    to="/driver/shipments"
                    className="rounded-lg bg-white/5 p-2 text-gray-300 hover:bg-white/10"
                    title="View shipments"
                  >
                    <ArrowUpRight size={17} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Link
          to="/driver/shipments"
          className={`${cardStyle} group transition hover:border-[#c6f135]/30`}
        >
          <div className="flex items-center justify-between">
            <div className="rounded-xl bg-[#c6f135]/10 p-3">
              <Package className="text-[#c6f135]" size={22} />
            </div>
            <ArrowUpRight
              className="text-gray-500 transition group-hover:text-[#c6f135]"
              size={20}
            />
          </div>
          <h3 className="mt-5 font-semibold">Manage shipments</h3>
          <p className="mt-1 text-sm text-gray-500">
            Start deliveries and update the status of each stop.
          </p>
        </Link>

        <Link
          to="/driver/messages"
          className={`${cardStyle} group transition hover:border-[#c6f135]/30`}
        >
          <div className="flex items-center justify-between">
            <div className="rounded-xl bg-[#c6f135]/10 p-3">
              <Package className="text-[#c6f135]" size={22} />
            </div>
            <ArrowUpRight
              className="text-gray-500 transition group-hover:text-[#c6f135]"
              size={20}
            />
          </div>
          <h3 className="mt-5 font-semibold">Messages & support</h3>
          <p className="mt-1 text-sm text-gray-500">
            Contact your administrator or warehouse team.
          </p>
        </Link>
      </div>
    </div>
  );
}

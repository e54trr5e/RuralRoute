
import { useEffect, useMemo, useState } from "react";
import {
  Package,
  Clock3,
  Truck,
  CheckCircle2,
  PackagePlus,
  ArrowRight,
  RefreshCw,
  MapPin,
  CalendarDays,
  MessageCircle,
  Activity,
  AlertCircle,
  Loader2,
  TrendingUp,
  Warehouse,
} from "lucide-react";
import { Link } from "react-router-dom";
import API from "../../utils/api";

const STATUS_COLORS = {
  Pending: {
    text: "text-yellow-400",
    bar: "bg-yellow-400",
    badge: "bg-yellow-400/10 text-yellow-400",
  },
  Confirmed: {
    text: "text-blue-400",
    bar: "bg-blue-400",
    badge: "bg-blue-400/10 text-blue-400",
  },
  Consolidated: {
    text: "text-purple-400",
    bar: "bg-purple-400",
    badge: "bg-purple-400/10 text-purple-400",
  },
  "In Transit": {
    text: "text-[#C6F135]",
    bar: "bg-[#C6F135]",
    badge: "bg-[#C6F135]/10 text-[#C6F135]",
  },
  Delivered: {
    text: "text-green-400",
    bar: "bg-green-400",
    badge: "bg-green-400/10 text-green-400",
  },
  Cancelled: {
    text: "text-red-400",
    bar: "bg-red-400",
    badge: "bg-red-400/10 text-red-400",
  },
};

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function CustomerDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const user = JSON.parse(localStorage.getItem("user") || "null");

  const loadOrders = async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await API.get("/orders");

      setOrders(response.data.orders || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your dashboard. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const stats = useMemo(() => {
    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === "Pending").length,
      active: orders.filter((o) =>
        ["Confirmed", "Consolidated", "In Transit"].includes(o.status)
      ).length,
      transit: orders.filter((o) => o.status === "In Transit").length,
      delivered: orders.filter((o) => o.status === "Delivered").length,
    };
  }, [orders]);

  const statusBreakdown = useMemo(() => {
    const statuses = [
      "Pending",
      "Confirmed",
      "Consolidated",
      "In Transit",
      "Delivered",
      "Cancelled",
    ];

    return statuses.map((status) => ({
      status,
      count: orders.filter((order) => order.status === status).length,
      color: STATUS_COLORS[status],
    }));
  }, [orders]);

  const recentActivity = useMemo(() => {
    return [...orders]
      .sort(
        (a, b) =>
          new Date(b.updatedAt || b.createdAt) -
          new Date(a.updatedAt || a.createdAt)
      )
      .slice(0, 3);
  }, [orders]);

  const completionRate =
    stats.total > 0
      ? Math.round((stats.delivered / stats.total) * 100)
      : 0;

  const metricCards = [
    {
      label: "Total Orders",
      value: stats.total,
      description: "Orders placed",
      icon: Package,
      color: "text-[#C6F135]",
      background: "bg-[#C6F135]/10",
    },
    {
      label: "Active Shipments",
      value: stats.active,
      description: "Confirmed and moving",
      icon: Truck,
      color: "text-blue-400",
      background: "bg-blue-400/10",
    },
    {
      label: "Pending Orders",
      value: stats.pending,
      description: "Awaiting confirmation",
      icon: Clock3,
      color: "text-yellow-400",
      background: "bg-yellow-400/10",
    },
    {
      label: "Delivered",
      value: stats.delivered,
      description: "Successfully completed",
      icon: CheckCircle2,
      color: "text-green-400",
      background: "bg-green-400/10",
    },
  ];

  return (
    <div className="min-h-full space-y-7 bg-[#0B0C0B] pb-10 text-white">
      

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {/* KPI cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-white/10 bg-[#171817] p-5 transition hover:border-white/20"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-400">{item.label}</p>

                  <p className="mt-3 text-3xl font-bold">
                    {loading ? (
                      <span className="text-gray-600">--</span>
                    ) : (
                      item.value
                    )}
                  </p>
                </div>

                <div className={`rounded-xl p-3 ${item.background}`}>
                  <Icon className={`h-5 w-5 ${item.color}`} />
                </div>
              </div>

              <p className="mt-3 text-xs text-gray-500">
                {item.description}
              </p>
            </div>
          );
        })}
      </section>

      {/* Main overview */}
      <section className="grid gap-5 xl:grid-cols-3">

        {/* Status distribution */}
        <div className="rounded-2xl border border-white/10 bg-[#171817] p-5 sm:p-6 xl:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold">Shipment Overview</h2>
              <p className="mt-1 text-xs text-gray-500">
                Distribution of your order statuses
              </p>
            </div>

            <div className="rounded-xl bg-[#C6F135]/10 p-3">
              <Activity className="h-5 w-5 text-[#C6F135]" />
            </div>
          </div>

          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#C6F135]" />
            </div>
          ) : stats.total === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center text-center">
              <Package className="mb-3 h-9 w-9 text-gray-600" />
              <p className="font-medium">No shipment activity yet</p>
              <p className="mt-1 text-xs text-gray-500">
                Your shipment overview will appear after your first order.
              </p>
            </div>
          ) : (
            <div className="mt-7 space-y-5">
              {statusBreakdown.map((item) => {
                const percentage = stats.total
                  ? (item.count / stats.total) * 100
                  : 0;

                return (
                  <div key={item.status}>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm text-gray-300">
                        {item.status}
                      </span>

                      <span className="text-sm font-semibold text-white">
                        {item.count}
                        <span className="ml-2 text-xs font-normal text-gray-500">
                          ({Math.round(percentage)}%)
                        </span>
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-[#292B29]">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${item.color.bar}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Delivery performance */}
        <div className="rounded-2xl border border-white/10 bg-[#171817] p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-green-400/10 p-3">
              <TrendingUp className="h-5 w-5 text-green-400" />
            </div>

            <div>
              <h2 className="font-bold">Delivery Performance</h2>
              <p className="mt-1 text-xs text-gray-500">
                Your completed orders
              </p>
            </div>
          </div>

          <div className="mt-8 text-center">
            <div className="relative mx-auto flex h-36 w-36 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(#C6F135 ${completionRate}%, #303230 ${completionRate}% 100%)`,
              }}
            >
              <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-[#171817]">
                <span className="text-3xl font-bold">
                  {loading ? "--" : `${completionRate}%`}
                </span>
                <span className="mt-1 text-xs text-gray-500">
                  Completed
                </span>
              </div>
            </div>

            <p className="mt-6 text-sm text-gray-300">
              {stats.delivered} of {stats.total} orders delivered
            </p>

            <p className="mt-2 text-xs text-gray-500">
              Based on your current order history
            </p>
          </div>

          <Link
            to="/my-orders"
            className="mt-7 flex items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-sm font-medium text-gray-300 transition hover:border-[#C6F135]/40 hover:text-[#C6F135]"
          >
            View Order History
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Quick actions */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold">Quick Actions</h2>
          <p className="mt-1 text-xs text-gray-500">
            Common tasks, just one click away.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            to="/place-order"
            className="group flex items-center justify-between rounded-2xl border border-[#C6F135]/20 bg-[#C6F135]/5 p-5 transition hover:border-[#C6F135]/50 hover:bg-[#C6F135]/10"
          >
            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-[#C6F135] p-3">
                <PackagePlus className="h-5 w-5 text-black" />
              </div>

              <div>
                <h3 className="font-semibold">Place New Order</h3>
                <p className="mt-1 text-xs text-gray-400">
                  Create a new shipment request
                </p>
              </div>
            </div>

            <ArrowRight className="h-5 w-5 text-[#C6F135] transition group-hover:translate-x-1" />
          </Link>

          <Link
            to="/messages"
            className="group flex items-center justify-between rounded-2xl border border-white/10 bg-[#171817] p-5 transition hover:border-white/20"
          >
            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-white/5 p-3">
                <MessageCircle className="h-5 w-5 text-gray-300" />
              </div>

              <div>
                <h3 className="font-semibold">Contact Support</h3>
                <p className="mt-1 text-xs text-gray-400">
                  Get help from the RuralRoute team
                </p>
              </div>
            </div>

            <ArrowRight className="h-5 w-5 text-gray-400 transition group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

      {/* Recent activity - compact, not a second order list */}
      <section className="rounded-2xl border border-white/10 bg-[#171817]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
          <div>
            <h2 className="font-bold">Recent Shipment Activity</h2>
            <p className="mt-1 text-xs text-gray-500">
              Latest changes to your shipments
            </p>
          </div>

          <Link
            to="/my-orders"
            className="flex items-center gap-2 text-sm font-medium text-[#C6F135] hover:underline"
          >
            All Orders <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-7 w-7 animate-spin text-[#C6F135]" />
          </div>
        ) : recentActivity.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <Activity className="mx-auto mb-3 h-8 w-8 text-gray-600" />
            <p className="text-sm text-gray-300">
              No recent activity
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Updates to your orders will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {recentActivity.map((order) => (
              <div
                key={order._id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-[#0B0C0B] p-3">
                    <Truck className="h-4 w-4 text-[#C6F135]" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold">
                      {order.orderId}
                    </p>

                    <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                      <MapPin className="h-3 w-3" />
                      {order.deliveryAddress?.village || "Location unavailable"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-500">
                    {formatDate(order.updatedAt || order.createdAt)}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      STATUS_COLORS[order.status]?.badge ||
                      "bg-white/5 text-gray-300"
                    }`}
                  >
                    {order.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Footer information */}
      <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#121412] p-4">
        <Warehouse className="h-5 w-5 shrink-0 text-[#C6F135]" />

        <p className="text-xs leading-relaxed text-gray-400">
          RuralRoute automatically identifies the nearest active warehouse
          when you place an order. Your order and delivery information is
          available in My Orders.
        </p>
      </div>
    </div>
  );
}

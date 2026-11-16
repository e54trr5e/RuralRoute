
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Package,
  Search,
  RefreshCw,
  MapPin,
  CalendarDays,
  Truck,
  Warehouse,
  Eye,
  X,
  AlertCircle,
  Loader2,
  PackageX,
  CheckCircle2,
  Clock3,
  Weight,
  Route,
  User,
  ChevronDown,
  Filter,
  Ban,
} from "lucide-react";

import CustomerShipmentMap from "../components/CustomerShipmentMap";
import API from "../../utils/api";

const statuses = [
  "All",
  "Pending",
  "Confirmed",
  "Consolidated",
  "In Transit",
  "Delivered",
  "Cancelled",
];

const statusStyles = {
  Pending: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  Confirmed: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  Consolidated: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  "In Transit": "bg-[#C6F135]/10 text-[#C6F135] border-[#C6F135]/20",
  Delivered: "bg-green-500/10 text-green-400 border-green-500/20",
  Cancelled: "bg-red-500/10 text-red-400 border-red-500/20",
};

const trackingSteps = [
  {
    label: "Shipment Planned",
    description: "Your order has been added to a shipment.",
  },
  {
    label: "Vehicle Assigned",
    description: "A delivery vehicle has been assigned.",
  },
  {
    label: "In Transit",
    description: "Your shipment is on its way.",
  },
  {
    label: "Delivered",
    description: "Your shipment has reached its destination.",
  },
];

const shipmentStatusRank = {
  Planned: 0,
  Assigned: 1,
  "In Transit": 2,
  "Partially Delivered": 2,
  Delivered: 3,
};

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatStatus = (status) => status || "Pending";

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [shipments, setShipments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedShipment, setSelectedShipment] = useState(null);

  const [cancellingId, setCancellingId] = useState(null);

  // Fetch retailer orders and shipments.
  const fetchOrders = useCallback(async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");
      setSuccess("");

      const orderResponse = await API.get("/orders?limit=100");

      setOrders(orderResponse.data.orders || []);

      try {
        const shipmentResponse = await API.get("/shipments/my");

        setShipments(shipmentResponse.data.data || []);
      } catch (shipmentError) {
        console.error("Shipment fetching error:", shipmentError);
        setShipments([]);
      }
    } catch (err) {
      console.error("Order fetching error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load your orders. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Find the shipment containing a particular order.
  const getOrderShipment = (orderId) => {
    return shipments.find((shipment) =>
      shipment.orders?.some((shipmentOrder) => {
        const id =
          typeof shipmentOrder === "object"
            ? shipmentOrder?._id
            : shipmentOrder;

        return String(id) === String(orderId);
      })
    );
  };

  // Determine whether an order can be cancelled.
  const canCancel = (order) => {
    return ["Pending", "Confirmed"].includes(order.status);
  };

  // Filter orders.
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const searchValue = search.toLowerCase();

      const matchesSearch =
        order.orderId?.toLowerCase().includes(searchValue) ||
        order.deliveryAddress?.village
          ?.toLowerCase()
          .includes(searchValue) ||
        order.deliveryAddress?.district
          ?.toLowerCase()
          .includes(searchValue) ||
        order.products?.some((product) =>
          product.name?.toLowerCase().includes(searchValue)
        );

      const matchesStatus =
        selectedStatus === "All" || order.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, selectedStatus]);

  // Cancel an order.
  const handleCancelOrder = async (orderId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this order?"
    );

    if (!confirmed) return;

    try {
      setCancellingId(orderId);
      setError("");
      setSuccess("");

      await API.patch(`/orders/${orderId}/cancel`);

      setSuccess("Your order has been cancelled successfully.");

      setSelectedOrder(null);

      await fetchOrders(true);
    } catch (err) {
      console.error("Order cancellation error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to cancel this order. Please try again."
      );
    } finally {
      setCancellingId(null);
    }
  };

  // Order statistics.
  const statistics = useMemo(() => {
    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === "Pending").length,
      active: orders.filter((o) =>
        ["Confirmed", "Consolidated", "In Transit"].includes(o.status)
      ).length,
      delivered: orders.filter((o) => o.status === "Delivered").length,
    };
  }, [orders]);

  // Shipment tracking timeline.
  const getTrackingProgress = (status, index) => {
    const rank = shipmentStatusRank[status];

    if (rank === undefined) return false;

    return index <= rank;
  };

  const getCurrentTrackingStep = (status) => {
    if (status === "Planned") return 0;
    if (status === "Assigned") return 1;
    if (status === "In Transit") return 2;
    if (status === "Partially Delivered") return 2;
    if (status === "Delivered") return 3;

    return -1;
  };

  return (
    <div className="min-h-screen space-y-7 bg-[#0B0C0B] p-4 text-white sm:p-6 lg:p-8">

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-[#C6F135]" />

            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C6F135]">
              Customer Portal
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            My Orders
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage your orders and track your deliveries.
          </p>
        </div>

        <button
          onClick={() => fetchOrders(true)}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 self-start rounded-xl border border-white/10 bg-[#171817] px-4 py-3 text-sm font-semibold text-gray-300 transition hover:border-[#C6F135]/30 hover:text-[#C6F135] disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
          />
          Refresh Orders
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

          <p>{error}</p>

          <button
            onClick={() => setError("")}
            className="ml-auto text-red-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-[#C6F135]/20 bg-[#C6F135]/10 p-4 text-sm text-[#C6F135]">
          <CheckCircle2 className="h-5 w-5" />

          {success}

          <button
            onClick={() => setSuccess("")}
            className="ml-auto"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Total Orders",
            value: statistics.total,
            icon: Package,
            color: "text-[#C6F135]",
          },
          {
            label: "Pending",
            value: statistics.pending,
            icon: Clock3,
            color: "text-yellow-400",
          },
          {
            label: "Active Orders",
            value: statistics.active,
            icon: Truck,
            color: "text-blue-400",
          },
          {
            label: "Delivered",
            value: statistics.delivered,
            icon: CheckCircle2,
            color: "text-green-400",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-white/5 bg-[#171817] p-4 sm:p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 sm:text-sm">
                  {item.label}
                </span>

                <Icon className={`h-5 w-5 ${item.color}`} />
              </div>

              <p className="mt-3 text-2xl font-bold sm:text-3xl">
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Search and Filters */}
      <div className="rounded-2xl border border-white/5 bg-[#171817] p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order ID, village or product..."
              className="w-full rounded-xl border border-white/10 bg-[#0B0C0B] py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#C6F135]/40"
            />
          </div>

          <div className="relative min-w-0 lg:w-56">
            <Filter className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full appearance-none rounded-xl border border-white/10 bg-[#0B0C0B] py-3 pl-11 pr-10 text-sm text-gray-300 outline-none focus:border-[#C6F135]/40"
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status === "All" ? "All Statuses" : status}
                </option>
              ))}
            </select>

            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
          </div>
        </div>

        <div className="mt-4 text-xs text-gray-500">
          Showing {filteredOrders.length} of {orders.length} orders
        </div>
      </div>

      {/* Orders */}
      {loading ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#C6F135]" />
          <p className="text-sm text-gray-500">
            Loading your orders...
          </p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-white/5 bg-[#171817] px-5 text-center">
          <div className="mb-4 rounded-2xl bg-[#0B0C0B] p-5">
            <PackageX className="h-9 w-9 text-gray-500" />
          </div>

          <h3 className="text-lg font-semibold">
            {orders.length === 0 ? "No orders yet" : "No matching orders"}
          </h3>

          <p className="mt-2 max-w-sm text-sm text-gray-500">
            {orders.length === 0
              ? "Your orders will appear here once you place your first delivery request."
              : "Try changing your search or status filter."}
          </p>

          {orders.length === 0 && (
            <button
              onClick={() => (window.location.href = "/place-order")}
              className="mt-5 rounded-xl bg-[#C6F135] px-5 py-3 text-sm font-bold text-[#0B0C0B] transition hover:bg-[#d5ff49]"
            >
              Place Your First Order
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {filteredOrders.map((order) => {
            const shipment = getOrderShipment(order._id);

            const isDetailsOpen = selectedOrder === order._id;

            const isTrackingOpen =
              selectedShipment?._id === shipment?._id && !!shipment;

            const orderStatus = formatStatus(order.status);

            return (
              <div
                key={order._id}
                className="rounded-2xl border border-white/5 bg-[#171817] p-4 transition hover:border-white/10 sm:p-6"
              >
                {/* Order Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Package className="h-5 w-5 text-[#C6F135]" />

                      <h3 className="font-bold">
                        {order.orderId || "Order"}
                      </h3>
                    </div>

                    <p className="mt-2 text-xs text-gray-500">
                      Placed on {formatDate(order.createdAt)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                      statusStyles[orderStatus] ||
                      "border-white/10 bg-white/5 text-gray-400"
                    }`}
                  >
                    {orderStatus}
                  </span>
                </div>

                {/* Order Information */}
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <MapPin className="h-4 w-4" />
                      Delivery Location
                    </div>

                    <p className="mt-2 text-sm font-semibold">
                      {order.deliveryAddress?.village || "Not available"}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {order.deliveryAddress?.district || ""}
                      {order.deliveryAddress?.state
                        ? `, ${order.deliveryAddress.state}`
                        : ""}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Package className="h-4 w-4" />
                      Products
                    </div>

                    <p className="mt-2 text-sm font-semibold">
                      {order.products?.length || 0} product types
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {order.products
                        ?.slice(0, 2)
                        .map((product) => product.name)
                        .join(", ") || "No products"}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Weight className="h-4 w-4" />
                      Total Weight
                    </div>

                    <p className="mt-2 text-sm font-semibold">
                      {Number(order.totalWeightTons || 0).toFixed(3)} tons
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <CalendarDays className="h-4 w-4" />
                      Expected Delivery
                    </div>

                    <p className="mt-2 text-sm font-semibold">
                      {formatDate(order.expectedDeliveryDate)}
                    </p>
                  </div>
                </div>

                {/* Shipment Information */}
                {shipment && (
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C6F135]/15 bg-[#C6F135]/5 p-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-[#C6F135]/10 p-2">
                        <Truck className="h-5 w-5 text-[#C6F135]" />
                      </div>

                      <div>
                        <p className="text-sm font-semibold">
                          {shipment.shipmentId}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          Shipment status: {shipment.status}
                        </p>
                      </div>
                    </div>

                    <span className="text-xs font-semibold text-[#C6F135]">
                      Shipment Created
                    </span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/5 pt-5">
                  {shipment && (
                    <button
                      onClick={() => {
                        setSelectedShipment(
                          isTrackingOpen ? null : shipment
                        );
                        setSelectedOrder(null);
                      }}
                      className="flex items-center gap-2 rounded-xl border border-[#C6F135]/30 bg-[#C6F135]/10 px-4 py-2.5 text-xs font-semibold text-[#C6F135] transition hover:bg-[#C6F135]/20"
                    >
                      <Truck className="h-4 w-4" />

                      {isTrackingOpen ? "Close Tracking" : "Track Shipment"}
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setSelectedOrder(isDetailsOpen ? null : order._id);
                      setSelectedShipment(null);
                    }}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B0C0B] px-4 py-2.5 text-xs font-semibold text-gray-300 transition hover:border-white/20 hover:text-white"
                  >
                    {isDetailsOpen ? (
                      <>
                        <X className="h-4 w-4" />
                        Close Details
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4" />
                        View Details
                      </>
                    )}
                  </button>

                  {canCancel(order) && (
                    <button
                      onClick={() => handleCancelOrder(order._id)}
                      disabled={cancellingId === order._id}
                      className="ml-auto flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-2.5 text-xs font-semibold text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
                    >
                      {cancellingId === order._id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Ban className="h-4 w-4" />
                      )}

                      Cancel Order
                    </button>
                  )}
                </div>

                {/* Expanded Order Details */}
                {isDetailsOpen && (
                  <div className="mt-5 space-y-5 rounded-2xl border border-white/5 bg-[#0B0C0B] p-4 sm:p-5">
                    <div>
                      <h4 className="font-semibold">Order Details</h4>

                      <p className="mt-1 text-xs text-gray-500">
                        Complete information about your order.
                      </p>
                    </div>

                    {/* Products */}
                    <div>
                      <h5 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                        Products
                      </h5>

                      <div className="space-y-2">
                        {order.products?.map((product, index) => (
                          <div
                            key={`${product.name}-${index}`}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#171817] p-3"
                          >
                            <div>
                              <p className="text-sm font-semibold">
                                {product.name}
                              </p>

                              <p className="mt-1 text-xs text-gray-500">
                                {product.category || "General"}
                              </p>
                            </div>

                            <p className="text-sm text-gray-300">
                              {product.quantity} {product.unit || "units"}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Delivery Address */}
                    <div>
                      <h5 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                        Delivery Address
                      </h5>

                      <div className="flex gap-3 rounded-xl bg-[#171817] p-4">
                        <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#C6F135]" />

                        <div className="text-sm">
                          <p className="font-semibold">
                            {order.deliveryAddress?.village}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {[
                              order.deliveryAddress?.district,
                              order.deliveryAddress?.state,
                              order.deliveryAddress?.country,
                            ]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Warehouse */}
                    <div>
                      <h5 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                        Warehouse
                      </h5>

                      <div className="flex items-center gap-3 rounded-xl bg-[#171817] p-4">
                        <Warehouse className="h-5 w-5 text-[#C6F135]" />

                        <div>
                          <p className="text-sm font-semibold">
                            {order.warehouse?.name || "Not available"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {order.warehouse?.city || ""}
                            {order.warehouse?.state
                              ? `, ${order.warehouse.state}`
                              : ""}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Priority and dates */}
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl bg-[#171817] p-4">
                        <p className="text-xs text-gray-500">
                          Order Priority
                        </p>

                        <p className="mt-2 text-sm font-semibold">
                          {order.priority || "Medium"}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#171817] p-4">
                        <p className="text-xs text-gray-500">
                          Last Updated
                        </p>

                        <p className="mt-2 text-sm font-semibold">
                          {formatDate(order.updatedAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Shipment Tracking Panel */}
                {isTrackingOpen && (
                  <div className="mt-5 space-y-6 rounded-2xl border border-[#C6F135]/20 bg-[#0B0C0B] p-4 sm:p-6">

                    {/* Tracking Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Truck className="h-5 w-5 text-[#C6F135]" />

                          <h4 className="font-bold">
                            Shipment Tracking
                          </h4>
                        </div>

                        <p className="mt-2 text-xs text-gray-500">
                          Shipment ID: {shipment.shipmentId}
                        </p>
                      </div>

                      <span className="rounded-full border border-[#C6F135]/20 bg-[#C6F135]/10 px-3 py-1.5 text-xs font-semibold text-[#C6F135]">
                        {shipment.status}
                      </span>
                    </div>

                    {/* Route Information */}
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl bg-[#171817] p-4">
                        <div className="flex items-center gap-2 text-gray-400">
                          <Warehouse className="h-4 w-4" />
                          <p className="text-xs">Origin Warehouse</p>
                        </div>

                        <p className="mt-2 text-sm font-semibold">
                          {shipment.warehouse?.name || "Not available"}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {shipment.warehouse?.city || ""}
                          {shipment.warehouse?.state
                            ? `, ${shipment.warehouse.state}`
                            : ""}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#171817] p-4">
                        <div className="flex items-center gap-2 text-gray-400">
                          <MapPin className="h-4 w-4" />
                          <p className="text-xs">Delivery Destination</p>
                        </div>

                        <p className="mt-2 text-sm font-semibold">
                          {order.deliveryAddress?.village || "Not available"}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {order.deliveryAddress?.district || ""}
                          {order.deliveryAddress?.state
                            ? `, ${order.deliveryAddress.state}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    {/* Delivery Metrics */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-[#171817] p-3">
                        <p className="text-xs text-gray-500">Distance</p>

                        <p className="mt-2 font-semibold">
                          {shipment.routeDistanceKm ?? 0} km
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#171817] p-3">
                        <p className="text-xs text-gray-500">
                          Estimated Duration
                        </p>

                        <p className="mt-2 font-semibold">
                          {shipment.estimatedDurationMinutes ?? 0} min
                        </p>
                      </div>

                      <div className="col-span-2 rounded-xl bg-[#171817] p-3 sm:col-span-1">
                        <p className="text-xs text-gray-500">
                          Shipment Weight
                        </p>

                        <p className="mt-2 font-semibold">
                          {Number(shipment.totalWeightTons || 0).toFixed(3)}{" "}
                          tons
                        </p>
                      </div>
                    </div>

                    {/* Customer-Specific Shipment Map */}
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-[#C6F135]" />

                          <h5 className="text-sm font-semibold">
                            Shipment Route Map
                          </h5>
                        </div>

                        <p className="mt-1 text-xs text-gray-500">
                          View your warehouse and your delivery locations.
                        </p>
                      </div>

                      <CustomerShipmentMap shipment={selectedShipment} />

                      <p className="text-[11px] leading-relaxed text-gray-500">
                        The map displays this retailer's delivery stops only.
                        The road route is calculated using OpenStreetMap
                        routing data and does not represent live vehicle GPS.
                      </p>
                    </div>

                    {/* Delivery Progress */}
                    <div>
                      <h5 className="mb-5 text-sm font-semibold">
                        Delivery Progress
                      </h5>

                      {["Cancelled", "Delayed"].includes(shipment.status) ? (
                        <p className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
                          {shipment.status === "Cancelled"
                            ? "This shipment has been cancelled."
                            : "This shipment is delayed. Please check again for updates."}
                        </p>
                      ) : (
                        <div className="space-y-5">
                          {trackingSteps.map((step, index) => {
                            const completed = getTrackingProgress(
                              shipment.status,
                              index
                            );

                            const currentStep = getCurrentTrackingStep(
                              shipment.status
                            );

                            const isCurrent = currentStep === index;

                            return (
                              <div key={step.label} className="flex gap-4">
                                <div className="flex flex-col items-center">
                                  <div
                                    className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                                      completed
                                        ? "border-[#C6F135]/40 bg-[#C6F135]/10 text-[#C6F135]"
                                        : "border-white/10 bg-[#171817] text-gray-600"
                                    }`}
                                  >
                                    {completed ? (
                                      <CheckCircle2 className="h-4 w-4" />
                                    ) : (
                                      <Clock3 className="h-4 w-4" />
                                    )}
                                  </div>

                                  {index !== trackingSteps.length - 1 && (
                                    <div
                                      className={`mt-1 min-h-7 w-px ${
                                        completed
                                          ? "bg-[#C6F135]/40"
                                          : "bg-white/10"
                                      }`}
                                    />
                                  )}
                                </div>

                                <div className="pb-2">
                                  <p
                                    className={`text-sm font-semibold ${
                                      completed
                                        ? "text-[#C6F135]"
                                        : "text-gray-500"
                                    }`}
                                  >
                                    {step.label}

                                    {isCurrent && (
                                      <span className="ml-2 text-[10px] font-medium uppercase tracking-wider">
                                        Current
                                      </span>
                                    )}
                                  </p>

                                  <p className="mt-1 text-xs text-gray-500">
                                    {step.description}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Vehicle and Driver */}
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl bg-[#171817] p-4">
                        <div className="flex items-center gap-2 text-gray-400">
                          <Truck className="h-4 w-4" />
                          <p className="text-xs">Assigned Vehicle</p>
                        </div>

                        <p className="mt-2 text-sm font-semibold">
                          {shipment.vehicle?.registrationNumber ||
                            "Awaiting vehicle assignment"}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#171817] p-4">
                        <div className="flex items-center gap-2 text-gray-400">
                          <User className="h-4 w-4" />
                          <p className="text-xs">Assigned Driver</p>
                        </div>

                        <p className="mt-2 text-sm font-semibold">
                          {shipment.driver?.name ||
                            "Awaiting driver assignment"}
                        </p>
                      </div>
                    </div>

                    {/* Estimated Delivery */}
                    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#171817] p-4">
                      <CalendarDays className="h-5 w-5 text-[#C6F135]" />

                      <div>
                        <p className="text-xs text-gray-500">
                          Estimated Delivery
                        </p>

                        <p className="mt-1 text-sm font-semibold">
                          {formatDate(shipment.estimatedDeliveryAt)}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-gray-500">
                      Shipment information is updated when the logistics team
                      updates its status. This page does not currently provide
                      live GPS vehicle tracking.
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Footer */}
      {!loading && orders.length > 0 && (
        <div className="flex items-center justify-center gap-2 border-t border-white/5 pt-5 text-xs text-gray-600">
          <Route className="h-4 w-4" />

          <span>
            Powered by RuralRoute AI Logistics Management
          </span>
        </div>
      )}
    </div>
  );
};

export default MyOrders;

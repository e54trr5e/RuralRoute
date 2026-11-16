
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  ShoppingBag,
  Clock,
  CheckCircle2,
  Truck,
  Eye,
  MapPin,
  RefreshCw,
  X,
} from "lucide-react";
import API from "../../utils/api";

const filters = [
  "All Orders",
  "Pending",
  "Confirmed",
  "Consolidated",
  "In Transit",
  "Delivered",
  "Cancelled",
];

const statusStyles = {
  Pending: "bg-yellow-400/10 text-yellow-400 border-yellow-400/20",
  Confirmed: "bg-blue-400/10 text-blue-400 border-blue-400/20",
  Consolidated: "bg-[#c6f135]/10 text-[#c6f135] border-[#c6f135]/20",
  "In Transit": "bg-purple-400/10 text-purple-400 border-purple-400/20",
  Delivered: "bg-[#c6f135]/10 text-[#c6f135] border-[#c6f135]/20",
  Cancelled: "bg-red-400/10 text-red-400 border-red-400/20",
};

function SummaryCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#121412] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-gray-400">{title}</p>
        <Icon size={19} className="shrink-0 text-[#c6f135]" />
      </div>
      <h3 className="mt-3 text-2xl font-bold text-white">{value}</h3>
      <p className="mt-1 text-xs text-gray-500">{subtitle}</p>
    </div>
  );
}

function formatDate(date) {
  if (!date) return "Not scheduled";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not scheduled";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function normalizeOrder(order) {
  const products = Array.isArray(order.products) ? order.products : [];

  const productNames = products.length
    ? products.map((product) => product.name).join(", ")
    : "No products";

  const totalQuantity = products.reduce(
    (sum, product) => sum + (Number(product.quantity) || 0),
    0
  );

  const address = order.deliveryAddress || {};

  return {
    id: order.orderId || order._id,
    retailer:
      order.retailer?.shopName ||
      order.retailer?.name ||
      "Unknown retailer",
    phone: order.retailer?.phone || "Not provided",
    village: address.village || "Unknown",
    district: address.district || "",
    state: address.state || "",
    fullAddress: [
      address.village,
      address.district,
      address.state,
      address.country,
    ]
      .filter(Boolean)
      .join(", "),
    products: productNames,
    quantity: `${totalQuantity} units`,
    weight:
      order.totalWeightTons != null
        ? `${Number(order.totalWeightTons).toFixed(2)} tons`
        : "Not available",
    status: order.status || "Pending",
    priority: order.priority || "Normal",
    date: formatDate(order.expectedDeliveryDate),
    createdAt: formatDate(order.createdAt),
    warehouse: order.warehouse?.name || "Your assigned warehouse",
  };
}

function Detail({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="shrink-0 text-sm text-gray-500">{label}</span>
      <span className="text-right text-sm font-medium text-white">
        {value || "—"}
      </span>
    </div>
  );
}

export default function WarehouseOrders() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All Orders");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/orders");
      const orderList = response.data?.orders || [];

      setOrders(orderList.map(normalizeOrder));
    } catch (err) {
      console.error("Warehouse orders fetch error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load warehouse orders. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const searchText = [
        order.id,
        order.retailer,
        order.village,
        order.district,
        order.products,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());

      const matchesStatus =
        activeFilter === "All Orders" || order.status === activeFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, activeFilter]);

  const total = orders.length;
  const pending = orders.filter((o) => o.status === "Pending").length;
  const inTransit = orders.filter((o) => o.status === "In Transit").length;
  const delivered = orders.filter((o) => o.status === "Delivered").length;

  return (
    <div className="min-w-0 space-y-5">
      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <SummaryCard
          title="Total Orders"
          value={total}
          subtitle="Orders at your warehouse"
          icon={ShoppingBag}
        />

        <SummaryCard
          title="Pending Orders"
          value={pending}
          subtitle="Awaiting confirmation"
          icon={Clock}
        />

        <SummaryCard
          title="In Transit"
          value={inTransit}
          subtitle="Currently being delivered"
          icon={Truck}
        />

        <SummaryCard
          title="Delivered"
          value={delivered}
          subtitle="Successfully completed"
          icon={CheckCircle2}
        />
      </div>

      {/* Orders table */}
      <section className="min-w-0 overflow-hidden rounded-xl border border-white/[0.07] bg-[#121412]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] p-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Warehouse Orders
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              View and monitor orders assigned to your warehouse
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="flex h-10 w-full max-w-[280px] items-center gap-2 rounded-lg border border-white/10 bg-[#090a09] px-3">
              <Search size={17} className="shrink-0 text-gray-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search orders..."
                className="w-full min-w-0 bg-transparent text-sm text-white outline-none placeholder:text-gray-600"
              />
            </div>

            <button
              onClick={fetchOrders}
              disabled={loading}
              className="flex h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-gray-300 transition hover:border-[#c6f135]/40 hover:text-[#c6f135] disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        {/* Status filters */}
        <div className="flex gap-2 overflow-x-auto border-b border-white/[0.07] px-4 py-3">
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`shrink-0 rounded-lg px-3 py-2 text-xs font-medium transition ${
                activeFilter === filter
                  ? "bg-[#c6f135] text-black"
                  : "bg-[#1b1d1a] text-gray-400 hover:text-white"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-16">
            <RefreshCw
              size={25}
              className="animate-spin text-[#c6f135]"
            />
            <p className="mt-3 text-sm text-gray-400">
              Loading warehouse orders...
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <p className="text-sm text-red-400">{error}</p>
            <button
              onClick={fetchOrders}
              className="mt-4 rounded-lg bg-[#c6f135] px-4 py-2 text-sm font-semibold text-black"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Orders */}
        {!loading && !error && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-[#191b19] text-xs uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-5 py-4 font-medium">Order ID</th>
                    <th className="px-5 py-4 font-medium">Retailer</th>
                    <th className="px-5 py-4 font-medium">Products</th>
                    <th className="px-5 py-4 font-medium">Weight</th>
                    <th className="px-5 py-4 font-medium">Status</th>
                    <th className="px-5 py-4 font-medium">Delivery</th>
                    <th className="px-5 py-4 text-right font-medium">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/[0.05]">
                  {filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="transition hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-4 text-sm font-semibold text-[#c6f135]">
                        {order.id}
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-white">
                          {order.retailer}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                          <MapPin size={12} />
                          {order.village}
                        </p>
                      </td>

                      <td className="max-w-[200px] px-5 py-4 text-sm text-gray-300">
                        <span className="line-clamp-2">
                          {order.products}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-300">
                        {order.weight}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${
                            statusStyles[order.status] ||
                            "border-white/10 bg-white/5 text-gray-300"
                          }`}
                        >
                          {order.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-400">
                        {order.date}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="rounded-lg p-2 text-gray-400 transition hover:bg-[#c6f135]/10 hover:text-[#c6f135]"
                          title="View order"
                        >
                          <Eye size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredOrders.length === 0 && (
                    <tr>
                      <td
                        colSpan="7"
                        className="px-5 py-12 text-center text-sm text-gray-500"
                      >
                        No orders found for this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-white/[0.07] px-5 py-3">
              <p className="text-xs text-gray-500">
                Showing {filteredOrders.length} of {total} orders
              </p>
            </div>
          </>
        )}
      </section>

      {/* Order details modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/10 bg-[#171917] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">Order details</p>
                <h3 className="mt-1 text-xl font-bold text-[#c6f135]">
                  {selectedOrder.id}
                </h3>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="text-gray-400 hover:text-white"
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <Detail label="Retailer" value={selectedOrder.retailer} />
              <Detail label="Phone" value={selectedOrder.phone} />
              <Detail
                label="Delivery address"
                value={selectedOrder.fullAddress}
              />
              <Detail label="Products" value={selectedOrder.products} />
              <Detail label="Total quantity" value={selectedOrder.quantity} />
              <Detail label="Total weight" value={selectedOrder.weight} />
              <Detail label="Priority" value={selectedOrder.priority} />
              <Detail label="Warehouse" value={selectedOrder.warehouse} />
              <Detail label="Created on" value={selectedOrder.createdAt} />
              <Detail
                label="Expected delivery"
                value={selectedOrder.date}
              />

              <div className="flex items-center justify-between border-t border-white/10 pt-4">
                <span className="text-sm text-gray-400">Order status</span>
                <span
                  className={`rounded-full border px-3 py-1 text-xs ${
                    statusStyles[selectedOrder.status] ||
                    "border-white/10 bg-white/5 text-gray-300"
                  }`}
                >
                  {selectedOrder.status}
                </span>
              </div>
            </div>

            <button
              onClick={() => setSelectedOrder(null)}
              className="mt-6 w-full rounded-lg bg-[#c6f135] py-3 text-sm font-semibold text-black hover:bg-[#b5df2e]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

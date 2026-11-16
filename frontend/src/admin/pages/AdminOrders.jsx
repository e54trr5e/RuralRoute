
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
  Plus,
  X,
  Package,
} from "lucide-react";
import API from "../../utils/api";

const filters = [
  "All Orders",
  "Pending",
  "Confirmed",
  "Consolidated",
  "In Transit",
  "Delivered",
];

const statusStyles = {
  Pending: "bg-yellow-400/10 text-yellow-400 border-yellow-400/20",
  Confirmed: "bg-blue-400/10 text-blue-400 border-blue-400/20",
  Consolidated: "bg-[#c6f135]/10 text-[#c6f135] border-[#c6f135]/20",
  Assigned: "bg-blue-400/10 text-blue-400 border-blue-400/20",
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

  if (Number.isNaN(parsed.getTime())) {
    return "Not scheduled";
  }

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Handles both populated and unpopulated warehouse references.
function getWarehouseId(warehouse) {
  if (!warehouse) return null;

  if (typeof warehouse === "string") {
    return warehouse;
  }

  return warehouse._id || warehouse.id || null;
}

function normalizeOrder(order) {
  const products = Array.isArray(order.products)
    ? order.products
    : [];

  const productNames = products.length
    ? products
        .map((product) => product.name)
        .filter(Boolean)
        .join(", ")
    : "No products";

  const totalQuantity = products.reduce(
    (sum, product) =>
      sum + (Number(product.quantity) || 0),
    0
  );

  const address = order.deliveryAddress || {};

  return {
    // Public order ID for displaying in the UI.
    id: order.orderId || order._id,

    // MongoDB ID required by the shipment API.
    mongoId: order._id,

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
    productDetails: products,

    quantity: `${totalQuantity} units`,

    weight:
      order.totalWeightTons != null
        ? `${Number(order.totalWeightTons).toFixed(2)} tons`
        : "Not available",

    amount: "—",

    status: order.status || "Pending",
    priority: order.priority || "Normal",

    date: formatDate(order.expectedDeliveryDate),
    createdAt: formatDate(order.createdAt),

    warehouse: order.warehouse?.name || "Not assigned",
    warehouseId: getWarehouseId(order.warehouse),

    orderId: order.orderId,
  };
}

function Detail({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="shrink-0 text-sm text-gray-500">
        {label}
      </span>

      <span className="text-right text-sm font-medium text-white">
        {value || "—"}
      </span>
    </div>
  );
}

export default function Orders() {
  const [orders, setOrders] = useState([]);

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All Orders");

  const [selectedOrder, setSelectedOrder] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Shipment creation states.
  const [selectedOrderIds, setSelectedOrderIds] = useState([]);
  const [showShipmentModal, setShowShipmentModal] = useState(false);
  const [creatingShipment, setCreatingShipment] = useState(false);
  const [shipmentError, setShipmentError] = useState("");
  const [shipmentSuccess, setShipmentSuccess] = useState("");

  // ==========================================
  // FETCH ORDERS
  // ==========================================

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/orders");

      const orderList = response.data?.orders || [];

      if (!Array.isArray(orderList)) {
        throw new Error("Invalid orders response from server.");
      }

      setOrders(orderList.map(normalizeOrder));

      // Remove selections for orders that are no longer eligible.
      setSelectedOrderIds((previous) => {
        const eligibleIds = new Set(
          orderList
            .filter(
              (order) =>
                ["Pending", "Confirmed"].includes(order.status) &&
                order._id &&
                getWarehouseId(order.warehouse)
            )
            .map((order) => String(order._id))
        );

        return previous.filter((id) => eligibleIds.has(id));
      });
    } catch (err) {
      console.error("Orders fetch error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load orders. Please check your backend connection."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // ==========================================
  // ORDER FILTERING
  // ==========================================

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch = [
        order.id,
        order.retailer,
        order.village,
        order.district,
        order.products,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        activeFilter === "All Orders" ||
        order.status === activeFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, activeFilter]);

  // ==========================================
  // ORDER SUMMARY
  // ==========================================

  const total = orders.length;

  const pending = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  const inTransit = orders.filter(
    (order) => order.status === "In Transit"
  ).length;

  const delivered = orders.filter(
    (order) => order.status === "Delivered"
  ).length;

  // ==========================================
  // SHIPMENT SELECTION
  // ==========================================

  const eligibleOrders = orders.filter(
    (order) =>
      ["Pending", "Confirmed"].includes(order.status) &&
      order.mongoId &&
      order.warehouseId
  );

  const selectedOrders = orders.filter((order) =>
    selectedOrderIds.includes(String(order.mongoId))
  );

  const selectedWarehouseId =
    selectedOrders.length > 0
      ? String(selectedOrders[0].warehouseId)
      : null;

  const toggleOrderSelection = (order) => {
    const orderId = String(order.mongoId);

    const isSelected = selectedOrderIds.includes(orderId);

    if (isSelected) {
      setSelectedOrderIds((previous) =>
        previous.filter((id) => id !== orderId)
      );

      setShipmentError("");
      return;
    }

    if (
      !["Pending", "Confirmed"].includes(order.status) ||
      !order.mongoId ||
      !order.warehouseId
    ) {
      return;
    }

    // Orders from different warehouses cannot be consolidated.
    if (
      selectedWarehouseId &&
      selectedWarehouseId !== String(order.warehouseId)
    ) {
      setShipmentError(
        "You can only combine orders belonging to the same warehouse. Deselect your current orders to select another warehouse."
      );

      return;
    }

    setShipmentError("");

    setSelectedOrderIds((previous) => [
      ...previous,
      orderId,
    ]);
  };

  const clearSelection = () => {
    setSelectedOrderIds([]);
    setShipmentError("");
  };

  // ==========================================
  // CREATE SHIPMENT
  // ==========================================

  const createShipment = async () => {
    if (creatingShipment) return;

    if (!selectedOrders.length) {
      setShipmentError("Please select at least one order.");
      return;
    }

    const warehouseId = selectedOrders[0].warehouseId;

    // Validate that all orders belong to the same warehouse.
    const sameWarehouse = selectedOrders.every(
      (order) =>
        String(order.warehouseId) === String(warehouseId)
    );

    if (!sameWarehouse) {
      setShipmentError(
        "All selected orders must belong to the same warehouse."
      );

      return;
    }

    // Make sure all selected orders are still eligible.
    const allEligible = selectedOrders.every(
      (order) =>
        ["Pending", "Confirmed"].includes(order.status) &&
        order.mongoId &&
        order.warehouseId
    );

    if (!allEligible) {
      setShipmentError(
        "One or more selected orders are no longer eligible. Refresh the orders and try again."
      );

      return;
    }

    try {
      setCreatingShipment(true);
      setShipmentError("");
      setShipmentSuccess("");

      const response = await API.post("/shipments", {
        warehouse: warehouseId,
        orders: selectedOrders.map((order) => order.mongoId),
      });

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Shipment creation failed."
        );
      }

      const successMessage =
        response.data?.message ||
        "Shipment created successfully.";

      setShipmentSuccess(successMessage);

      // Clear the selection and close the modal.
      setSelectedOrderIds([]);
      setShowShipmentModal(false);

      // Refresh order statuses.
      await fetchOrders();

      // Display confirmation.
      window.alert(successMessage);
    } catch (err) {
      console.error("Create shipment error:", err);

      setShipmentError(
        err.response?.data?.message ||
          err.message ||
          "Unable to create shipment. Please try again."
      );
    } finally {
      setCreatingShipment(false);
    }
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="min-w-0 space-y-5">

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <SummaryCard
          title="Total Orders"
          value={total}
          subtitle="All received orders"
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

      {/* ORDERS SECTION */}

      <section className="min-w-0 overflow-hidden rounded-xl border border-white/[0.07] bg-[#121412]">

        {/* HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] p-4">

          <div>
            <h2 className="text-lg font-semibold text-white">
              All Orders
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Manage retailer orders and deliveries
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">

            {/* SEARCH */}

            <div className="flex h-10 w-full max-w-[280px] items-center gap-2 rounded-lg border border-white/10 bg-[#090a09] px-3">
              <Search
                size={17}
                className="shrink-0 text-gray-500"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search orders..."
                className="w-full min-w-0 bg-transparent text-sm text-white outline-none placeholder:text-gray-600"
              />
            </div>

            {/* CREATE SHIPMENT */}

            {selectedOrderIds.length > 0 && (
              <button
                onClick={() => {
                  setShipmentError("");
                  setShowShipmentModal(true);
                }}
                className="flex h-10 items-center gap-2 rounded-lg bg-[#c6f135] px-4 text-sm font-semibold text-black transition hover:bg-[#b5df2e]"
              >
                <Plus size={16} />
                Create Shipment ({selectedOrderIds.length})
              </button>
            )}

            {/* REFRESH */}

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

        {/* SELECTION INFORMATION */}

        {selectedOrderIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c6f135]/20 bg-[#c6f135]/[0.05] px-4 py-3">

            <div className="flex items-center gap-2 text-sm text-[#c6f135]">
              <Package size={16} />

              <span>
                {selectedOrderIds.length} order(s) selected
              </span>

              <span className="text-xs text-gray-500">
                · {selectedOrders[0]?.warehouse || "Warehouse"}
              </span>
            </div>

            <button
              onClick={clearSelection}
              className="text-xs font-medium text-gray-400 transition hover:text-white"
            >
              Clear selection
            </button>
          </div>
        )}

        {/* FILTERS */}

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

        {/* LOADING */}

        {loading && (
          <div className="flex flex-col items-center justify-center py-16">

            <RefreshCw
              size={25}
              className="animate-spin text-[#c6f135]"
            />

            <p className="mt-3 text-sm text-gray-400">
              Loading orders...
            </p>

          </div>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">

            <p className="text-sm text-red-400">
              {error}
            </p>

            <button
              onClick={fetchOrders}
              className="mt-4 rounded-lg bg-[#c6f135] px-4 py-2 text-sm font-semibold text-black"
            >
              Try Again
            </button>

          </div>
        )}

        {/* TABLE */}

        {!loading && !error && (
          <>

            <div className="overflow-x-auto">

              <table className="w-full min-w-[950px] text-left">

                <thead className="bg-[#191b19] text-xs uppercase tracking-wider text-gray-500">

                  <tr>
                    <th className="px-4 py-4 font-medium">
                      Select
                    </th>

                    <th className="px-5 py-4 font-medium">
                      Order ID
                    </th>

                    <th className="px-5 py-4 font-medium">
                      Retailer
                    </th>

                    <th className="px-5 py-4 font-medium">
                      Products
                    </th>

                    <th className="px-5 py-4 font-medium">
                      Weight
                    </th>

                    <th className="px-5 py-4 font-medium">
                      Amount
                    </th>

                    <th className="px-5 py-4 font-medium">
                      Status
                    </th>

                    <th className="px-5 py-4 font-medium">
                      Delivery
                    </th>

                    <th className="px-5 py-4 text-right font-medium">
                      Action
                    </th>
                  </tr>

                </thead>

                <tbody className="divide-y divide-white/[0.05]">

                  {filteredOrders.map((order) => {
                    const isEligible =
                      ["Pending", "Confirmed"].includes(
                        order.status
                      ) &&
                      Boolean(order.mongoId) &&
                      Boolean(order.warehouseId);

                    const isSelected = selectedOrderIds.includes(
                      String(order.mongoId)
                    );

                    const belongsToDifferentWarehouse =
                      selectedWarehouseId &&
                      selectedWarehouseId !==
                        String(order.warehouseId);

                    return (
                      <tr
                        key={order.mongoId || order.id}
                        className={`transition hover:bg-white/[0.02] ${
                          isSelected
                            ? "bg-[#c6f135]/[0.04]"
                            : ""
                        }`}
                      >

                        {/* SELECTION CHECKBOX */}

                        <td className="px-4 py-4">

                          <input
                            type="checkbox"
                            checked={isSelected}
                            disabled={
                              !isEligible ||
                              Boolean(belongsToDifferentWarehouse)
                            }
                            onChange={() =>
                              toggleOrderSelection(order)
                            }
                            className="h-4 w-4 cursor-pointer accent-[#c6f135] disabled:cursor-not-allowed disabled:opacity-30"
                            title={
                              !order.warehouseId
                                ? "Order has no assigned warehouse"
                                : !isEligible
                                  ? "Only Pending and Confirmed orders can be selected"
                                  : belongsToDifferentWarehouse
                                    ? "Select orders from the same warehouse"
                                    : "Select order for shipment"
                            }
                          />

                        </td>

                        {/* ORDER ID */}

                        <td className="px-5 py-4 text-sm font-semibold text-[#c6f135]">
                          {order.id}
                        </td>

                        {/* RETAILER */}

                        <td className="px-5 py-4">

                          <p className="text-sm font-medium text-white">
                            {order.retailer}
                          </p>

                          <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                            <MapPin size={12} />
                            {order.village}
                          </p>

                        </td>

                        {/* PRODUCTS */}

                        <td className="max-w-[200px] px-5 py-4 text-sm text-gray-300">

                          <span className="line-clamp-2">
                            {order.products}
                          </span>

                        </td>

                        {/* WEIGHT */}

                        <td className="px-5 py-4 text-sm text-gray-300">
                          {order.weight}
                        </td>

                        {/* AMOUNT */}

                        <td className="px-5 py-4 text-sm font-medium text-white">
                          {order.amount}
                        </td>

                        {/* STATUS */}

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

                        {/* DELIVERY */}

                        <td className="px-5 py-4 text-sm text-gray-400">
                          {order.date}
                        </td>

                        {/* ACTION */}

                        <td className="px-5 py-4 text-right">

                          <button
                            onClick={() =>
                              setSelectedOrder(order)
                            }
                            className="rounded-lg p-2 text-gray-400 transition hover:bg-[#c6f135]/10 hover:text-[#c6f135]"
                            title="View order"
                          >
                            <Eye size={17} />
                          </button>

                        </td>

                      </tr>
                    );
                  })}

                  {filteredOrders.length === 0 && (
                    <tr>
                      <td
                        colSpan="9"
                        className="px-5 py-12 text-center text-sm text-gray-500"
                      >
                        No orders found.
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>

            {/* TABLE FOOTER */}

            <div className="border-t border-white/[0.07] px-5 py-3">

              <div className="flex flex-wrap items-center justify-between gap-2">

                <p className="text-xs text-gray-500">
                  Showing {filteredOrders.length} of {total} orders
                </p>

                <p className="text-xs text-gray-500">
                  {eligibleOrders.length} eligible for shipment
                </p>

              </div>

            </div>

          </>
        )}

      </section>

      {/* ==========================================
          ORDER DETAILS MODAL
      ========================================== */}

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
                <p className="text-xs text-gray-500">
                  Order details
                </p>

                <h3 className="mt-1 text-xl font-bold text-[#c6f135]">
                  {selectedOrder.id}
                </h3>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="text-gray-400 hover:text-white"
              >
                <X size={20} />
              </button>

            </div>

            <div className="space-y-4">

              <Detail
                label="Retailer"
                value={selectedOrder.retailer}
              />

              <Detail
                label="Phone"
                value={selectedOrder.phone}
              />

              <Detail
                label="Delivery address"
                value={selectedOrder.fullAddress}
              />

              <Detail
                label="Products"
                value={selectedOrder.products}
              />

              <Detail
                label="Total quantity"
                value={selectedOrder.quantity}
              />

              <Detail
                label="Total weight"
                value={selectedOrder.weight}
              />

              <Detail
                label="Priority"
                value={selectedOrder.priority}
              />

              <Detail
                label="Warehouse"
                value={selectedOrder.warehouse}
              />

              <Detail
                label="Created on"
                value={selectedOrder.createdAt}
              />

              <Detail
                label="Expected delivery"
                value={selectedOrder.date}
              />

              <div className="flex items-center justify-between border-t border-white/10 pt-4">

                <span className="text-sm text-gray-400">
                  Order status
                </span>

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

      {/* ==========================================
          CREATE SHIPMENT MODAL
      ========================================== */}

      {showShipmentModal && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4"
          onClick={() => {
            if (!creatingShipment) {
              setShowShipmentModal(false);
              setShipmentError("");
            }
          }}
        >

          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#171917] p-6"
            onClick={(e) => e.stopPropagation()}
          >

            {/* MODAL HEADER */}

            <div className="mb-5 flex items-center justify-between">

              <div>
                <h3 className="text-xl font-bold text-white">
                  Create Shipment
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  Consolidate selected orders into one shipment.
                </p>
              </div>

              <button
                disabled={creatingShipment}
                onClick={() => {
                  setShowShipmentModal(false);
                  setShipmentError("");
                }}
                className="text-gray-400 hover:text-white disabled:opacity-40"
              >
                <X size={20} />
              </button>

            </div>

            {/* SHIPMENT SUMMARY */}

            <div className="mb-5 rounded-xl border border-white/[0.07] bg-[#0b0c0b] p-4">

              <div className="flex items-center justify-between">

                <span className="text-sm text-gray-400">
                  Selected orders
                </span>

                <span className="font-semibold text-[#c6f135]">
                  {selectedOrders.length}
                </span>

              </div>

              <div className="mt-3 flex items-center justify-between gap-3">

                <span className="text-sm text-gray-400">
                  Warehouse
                </span>

                <span className="text-right text-sm font-medium text-white">
                  {selectedOrders[0]?.warehouse || "Not assigned"}
                </span>

              </div>

              <div className="mt-3 flex items-center justify-between">

                <span className="text-sm text-gray-400">
                  Initial shipment status
                </span>

                <span className="rounded-full border border-blue-400/20 bg-blue-400/10 px-2.5 py-1 text-xs text-blue-400">
                  Planned
                </span>

              </div>

            </div>

            {/* SELECTED ORDERS */}

            <div className="mb-5">

              <p className="mb-3 text-sm font-medium text-white">
                Orders included
              </p>

              <div className="max-h-48 space-y-2 overflow-y-auto">

                {selectedOrders.map((order) => (
                  <div
                    key={order.mongoId}
                    className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-[#111311] p-3"
                  >

                    <div className="min-w-0">

                      <p className="truncate text-sm font-semibold text-white">
                        {order.id}
                      </p>

                      <p className="mt-1 truncate text-xs text-gray-500">
                        {order.retailer} · {order.village}
                      </p>

                    </div>

                    <button
                      disabled={creatingShipment}
                      onClick={() =>
                        toggleOrderSelection(order)
                      }
                      className="shrink-0 text-gray-500 hover:text-red-400 disabled:opacity-40"
                      title="Remove order"
                    >
                      <X size={16} />
                    </button>

                  </div>
                ))}

                {selectedOrders.length === 0 && (
                  <p className="py-5 text-center text-sm text-gray-500">
                    No orders selected.
                  </p>
                )}

              </div>

            </div>

            {/* ERROR MESSAGE */}

            {shipmentError && (
              <div className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                {shipmentError}
              </div>
            )}

            {/* MODAL ACTIONS */}

            <div className="flex gap-3">

              <button
                disabled={creatingShipment}
                onClick={() => {
                  setShowShipmentModal(false);
                  setShipmentError("");
                }}
                className="flex-1 rounded-lg border border-white/10 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                disabled={
                  creatingShipment ||
                  selectedOrders.length === 0
                }
                onClick={createShipment}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#c6f135] py-3 text-sm font-bold text-black transition hover:bg-[#b5df2e] disabled:cursor-not-allowed disabled:opacity-50"
              >

                {creatingShipment ? (
                  <>
                    <RefreshCw
                      size={16}
                      className="animate-spin"
                    />
                    Creating...
                  </>
                ) : (
                  <>
                    <Truck size={16} />
                    Confirm Shipment
                  </>
                )}

              </button>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}

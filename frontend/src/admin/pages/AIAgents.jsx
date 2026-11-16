
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bot,
  Package,
  Route,
  Truck,
  TrendingUp,
  Activity,
  Zap,
  CheckCircle2,
  Clock,
  RefreshCw,
  BrainCircuit,
  ShieldCheck,
  Play,
  AlertCircle,
  XCircle,
  Warehouse,
  MapPin,
  ChevronRight,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const initialAgents = [
  {
    id: "Order Consolidation",
    name: "Order Consolidation Agent",
    description:
      "Identifies nearby pending orders and groups them according to geographic proximity and vehicle capacity.",
    icon: Package,
    color: "#c6f135",
    implemented: true,
  },
  {
    id: "Route Optimization",
    name: "Route Optimization Agent",
    description:
      "Uses real road-network travel times with Nearest Neighbour and 2-opt to optimize delivery sequences.",
    icon: Route,
    color: "#648cff",
    implemented: true,
  },
  {
    id: "Fleet Management",
    name: "Fleet Management Agent",
    description:
      "Monitors vehicle capacity, availability and driver assignments.",
    icon: Truck,
    color: "#b78cff",
    implemented: false,
  },
  {
    id: "Demand Prediction",
    name: "Demand Prediction Agent",
    description:
      "Analyzes historical orders to predict future FMCG demand.",
    icon: TrendingUp,
    color: "#f0b45c",
    implemented: false,
  },
  {
    id: "Delivery Monitoring",
    name: "Delivery Monitoring Agent",
    description:
      "Monitors delivery progress and identifies potential delays.",
    icon: Activity,
    color: "#55d6b0",
    implemented: false,
  },
];

async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || `Request failed with status ${response.status}.`
    );
  }

  return result;
}

function extractList(response) {
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.data?.shipments)) {
    return response.data.shipments;
  }
  if (Array.isArray(response?.data?.warehouses)) {
    return response.data.warehouses;
  }
  if (Array.isArray(response?.shipments)) return response.shipments;
  if (Array.isArray(response?.warehouses)) return response.warehouses;

  return [];
}

function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-[#121412] p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-400">{title}</p>
        <Icon size={19} className="text-[#c6f135]" />
      </div>

      <h3 className="mt-3 text-2xl font-bold text-white">{value}</h3>

      <p className="mt-1 text-xs text-gray-500">{subtitle}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    Completed: "bg-[#c6f135]/10 text-[#c6f135]",
    Running: "bg-blue-500/10 text-blue-400",
    Pending: "bg-yellow-500/10 text-yellow-400",
    Failed: "bg-red-500/10 text-red-400",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[10px] ${
        styles[status] || "bg-gray-500/10 text-gray-400"
      }`}
    >
      {status || "Unknown"}
    </span>
  );
}

function AgentCard({ agent, logs, summary }) {
  const Icon = agent.icon;

  const agentLogs = logs.filter(
    (log) => log.agentType === agent.id
  );

  const agentSummary = summary.find(
    (item) => item._id === agent.id
  );

  const completed =
    agentSummary?.completed ??
    agentLogs.filter((log) => log.status === "Completed").length;

  const failed =
    agentSummary?.failed ??
    agentLogs.filter((log) => log.status === "Failed").length;

  const latestLog = agentLogs[0];

  return (
    <div className="rounded-xl border border-white/[0.07] bg-[#121412] p-4 transition hover:border-white/15">
      <div className="flex items-start justify-between gap-3">
        <div
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl"
          style={{ backgroundColor: `${agent.color}15` }}
        >
          <Icon size={21} style={{ color: agent.color }} />
        </div>

        <span
          className={`rounded-full px-2.5 py-1 text-[10px] ${
            agent.implemented
              ? "bg-[#c6f135]/10 text-[#c6f135]"
              : "bg-gray-500/10 text-gray-400"
          }`}
        >
          {agent.implemented ? "Backend implemented" : "Coming soon"}
        </span>
      </div>

      <h3 className="mt-4 text-sm font-semibold text-white">
        {agent.name}
      </h3>

      <p className="mt-2 min-h-[55px] text-xs leading-5 text-gray-500">
        {agent.description}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-3">
        <div>
          <p className="text-[10px] text-gray-500">Completed</p>
          <p className="mt-1 text-sm font-semibold text-[#c6f135]">
            {completed}
          </p>
        </div>

        <div>
          <p className="text-[10px] text-gray-500">Failed</p>
          <p className="mt-1 text-sm font-semibold text-red-400">
            {failed}
          </p>
        </div>
      </div>

      <div className="mt-3 rounded-lg bg-[#191b19] p-3">
        <p className="text-[10px] text-gray-500">Latest execution</p>

        <p className="mt-1 text-xs text-gray-300">
          {latestLog?.task || "No execution recorded yet."}
        </p>

        {latestLog && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <StatusBadge status={latestLog.status} />

            <span className="text-[10px] text-gray-500">
              {latestLog.createdAt
                ? new Date(latestLog.createdAt).toLocaleString()
                : ""}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function ResultMetric({ label, value }) {
  return (
    <div className="rounded-lg bg-[#121412] p-3">
      <p className="text-[10px] text-gray-500">{label}</p>
      <p className="mt-2 text-lg font-bold text-white">{value}</p>
    </div>
  );
}

export default function AIAgents() {
  const [shipments, setShipments] = useState([]);
  const [warehouses, setWarehouses] = useState([]);

  const [selectedShipment, setSelectedShipment] = useState("");
  const [selectedWarehouse, setSelectedWarehouse] = useState("");
  const [maxDistance, setMaxDistance] = useState("15");

  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState([]);

  const [routeResult, setRouteResult] = useState(null);
  const [consolidationResult, setConsolidationResult] = useState(null);

  const [loading, setLoading] = useState(true);
  const [optimizing, setOptimizing] = useState(false);
  const [consolidating, setConsolidating] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [
        shipmentResponse,
        warehouseResponse,
        logResponse,
        summaryResponse,
      ] = await Promise.all([
        apiRequest("/api/shipments"),
        apiRequest("/api/warehouses"),
        apiRequest("/api/agents/logs?limit=50"),
        apiRequest("/api/agents/summary"),
      ]);

      const shipmentList = extractList(shipmentResponse);
      const warehouseList = extractList(warehouseResponse);
      const logList = extractList(logResponse);
      const summaryList = extractList(summaryResponse);

      setShipments(shipmentList);
      setWarehouses(warehouseList);
      setLogs(logList);
      setSummary(summaryList);

      setSelectedShipment((current) => {
        if (
          current &&
          shipmentList.some((shipment) => shipment._id === current)
        ) {
          return current;
        }

        const eligible = shipmentList.find(
          (shipment) =>
            ["Planned", "Assigned"].includes(shipment.status) &&
            shipment.stops?.length > 0
        );

        return eligible?._id || "";
      });

      setSelectedWarehouse((current) => {
        if (
          current &&
          warehouseList.some((warehouse) => warehouse._id === current)
        ) {
          return current;
        }

        const activeWarehouse = warehouseList.find(
          (warehouse) => warehouse.status === "Active"
        );

        return activeWarehouse?._id || warehouseList[0]?._id || "";
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totalExecutions = summary.reduce(
    (sum, item) => sum + (item.totalExecutions || 0),
    0
  );

  const completedExecutions = summary.reduce(
    (sum, item) => sum + (item.completed || 0),
    0
  );

  const failedExecutions = summary.reduce(
    (sum, item) => sum + (item.failed || 0),
    0
  );

  const completionRate = totalExecutions
    ? Math.round((completedExecutions / totalExecutions) * 100)
    : 0;

  const averageExecutionTime = useMemo(() => {
    const weightedTotal = summary.reduce(
      (sum, item) =>
        sum +
        (item.averageExecutionTimeMs || 0) *
          (item.totalExecutions || 0),
      0
    );

    return totalExecutions
      ? Math.round(weightedTotal / totalExecutions)
      : 0;
  }, [summary, totalExecutions]);

  const optimizeRoute = async () => {
    if (!selectedShipment) {
      setError("Please select a shipment first.");
      return;
    }

    try {
      setOptimizing(true);
      setError("");
      setSuccess("");
      setRouteResult(null);
      setConsolidationResult(null);

      const result = await apiRequest("/api/agents/optimize-route", {
        method: "POST",
        body: JSON.stringify({
          shipmentId: selectedShipment,
        }),
      });

      setRouteResult(result.data);
      setSuccess("Route optimization completed successfully.");

      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setOptimizing(false);
    }
  };

  const consolidateOrders = async () => {
    if (!selectedWarehouse) {
      setError("Please select a warehouse first.");
      return;
    }

    try {
      setConsolidating(true);
      setError("");
      setSuccess("");
      setConsolidationResult(null);
      setRouteResult(null);

      const result = await apiRequest(
        "/api/agents/consolidate-orders",
        {
          method: "POST",
          body: JSON.stringify({
            warehouseId: selectedWarehouse,
            maxDistanceKm: Number(maxDistance),
          }),
        }
      );

      setConsolidationResult(result.data);
      setSuccess(
        result.message || "Order consolidation completed successfully."
      );

      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setConsolidating(false);
    }
  };

  const recentLogs = logs.slice(0, 10);

  const activeAgentCount = initialAgents.filter(
    (agent) => agent.implemented
  ).length;

  return (
    <div className="min-w-0 space-y-5">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">
            AI Agent Command Center
          </h1>

          <p className="mt-1 text-xs text-gray-500">
            Monitor backend agent executions and manage logistics operations.
          </p>
        </div>

        <button
          onClick={loadDashboard}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 transition hover:border-[#c6f135]/40 hover:text-[#c6f135] disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-[#c6f135]/20 bg-[#c6f135]/10 p-3 text-sm text-[#c6f135]">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          title="Total Executions"
          value={loading ? "..." : totalExecutions}
          subtitle="Recorded backend executions"
          icon={Bot}
        />

        <StatCard
          title="Successful"
          value={loading ? "..." : completedExecutions}
          subtitle="Completed agent tasks"
          icon={CheckCircle2}
        />

        <StatCard
          title="Failed"
          value={loading ? "..." : failedExecutions}
          subtitle="Failed agent tasks"
          icon={XCircle}
        />

        <StatCard
          title="Success Rate"
          value={loading ? "..." : `${completionRate}%`}
          subtitle={`${averageExecutionTime} ms average execution`}
          icon={TrendingUp}
        />
      </div>

      {/* Orchestrator */}
      <section className="rounded-xl border border-[#c6f135]/20 bg-[#121412] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#c6f135]/10">
              <BrainCircuit size={24} className="text-[#c6f135]" />
            </div>

            <div>
              <h2 className="text-base font-semibold text-white">
                Rural Logistics Orchestrator
              </h2>

              <p className="mt-1 text-xs text-gray-500">
                Central monitoring for specialized logistics agents
              </p>
            </div>
          </div>

          <span className="flex items-center gap-2 rounded-full bg-[#c6f135]/10 px-3 py-1.5 text-xs text-[#c6f135]">
            <ShieldCheck size={14} />
            API connected
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-[#191b19] p-3">
            <p className="text-xs text-gray-500">Implemented agents</p>
            <p className="mt-2 text-xl font-bold text-white">
              {activeAgentCount} / {initialAgents.length}
            </p>
          </div>

          <div className="rounded-lg bg-[#191b19] p-3">
            <p className="text-xs text-gray-500">Total executions</p>
            <p className="mt-2 text-xl font-bold text-white">
              {totalExecutions}
            </p>
          </div>

          <div className="rounded-lg bg-[#191b19] p-3">
            <p className="text-xs text-gray-500">System status</p>
            <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#c6f135]">
              <Activity size={16} />
              Connected
            </p>
          </div>
        </div>

        <p className="mt-4 text-xs leading-5 text-gray-500">
          Execution statistics and history are retrieved from MongoDB.
          Currently, Order Consolidation and Route Optimization have
          implemented backend execution endpoints.
        </p>
      </section>

      {/* Order consolidation */}
      <section className="rounded-xl border border-white/[0.07] bg-[#121412] p-4">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#c6f135]/10">
            <Package size={21} className="text-[#c6f135]" />
          </div>

          <div>
            <h2 className="text-base font-semibold text-white">
              Order Consolidation Agent
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Group nearby pending orders based on vehicle capacity and distance.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-[1fr_180px_auto]">
          <select
            value={selectedWarehouse}
            onChange={(e) => {
              setSelectedWarehouse(e.target.value);
              setConsolidationResult(null);
              setSuccess("");
            }}
            className="w-full rounded-lg border border-white/10 bg-[#191b19] px-3 py-3 text-sm text-white outline-none focus:border-[#c6f135]"
          >
            <option value="">Select warehouse</option>

            {warehouses.map((warehouse) => (
              <option key={warehouse._id} value={warehouse._id}>
                {warehouse.name || warehouse.warehouseName}
              </option>
            ))}
          </select>

          <select
            value={maxDistance}
            onChange={(e) => setMaxDistance(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-[#191b19] px-3 py-3 text-sm text-white outline-none focus:border-[#c6f135]"
          >
            <option value="5">5 km radius</option>
            <option value="10">10 km radius</option>
            <option value="15">15 km radius</option>
            <option value="20">20 km radius</option>
            <option value="30">30 km radius</option>
            <option value="50">50 km radius</option>
            <option value="100">100 km radius</option>
          </select>

          <button
            onClick={consolidateOrders}
            disabled={consolidating || !selectedWarehouse}
            className="flex items-center justify-center gap-2 rounded-lg bg-[#c6f135] px-4 py-3 text-sm font-bold text-black transition hover:bg-[#b5df2e] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {consolidating ? (
              <RefreshCw size={16} className="animate-spin" />
            ) : (
              <Play size={16} />
            )}

            {consolidating ? "Analyzing..." : "Consolidate Orders"}
          </button>
        </div>

        {warehouses.length === 0 && !loading && (
          <p className="mt-3 text-xs text-yellow-400">
            No warehouses found. Add an active warehouse before running consolidation.
          </p>
        )}

        {consolidationResult && (
          <div className="mt-5 rounded-xl border border-[#c6f135]/20 bg-[#191b19] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-white">
                Consolidation Results
              </h3>

              <span className="rounded-full bg-[#c6f135]/10 px-2.5 py-1 text-[10px] text-[#c6f135]">
                Completed
              </span>
            </div>

            <p className="mt-2 text-xs text-gray-400">
              Warehouse: {consolidationResult.warehouse || "—"}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
              <ResultMetric
                label="Orders analyzed"
                value={consolidationResult.totalOrdersAnalyzed ?? 0}
              />

              <ResultMetric
                label="Groups proposed"
                value={consolidationResult.totalGroupsCreated ?? 0}
              />

              <ResultMetric
                label="Grouped orders"
                value={consolidationResult.totalGroupedOrders ?? 0}
              />

              <ResultMetric
                label="Total weight"
                value={`${consolidationResult.totalWeightTons ?? 0} tons`}
              />
            </div>

            {consolidationResult.vehicle && (
              <div className="mt-4 rounded-lg bg-[#121412] p-3">
                <p className="text-[10px] text-gray-500">
                  Selected vehicle
                </p>

                <p className="mt-1 text-sm font-semibold text-white">
                  {consolidationResult.vehicle.vehicleId || "Vehicle"}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Capacity: {consolidationResult.vehicle.capacityTons} tons
                </p>
              </div>
            )}

            <div className="mt-4">
              <p className="mb-3 text-xs font-semibold text-gray-300">
                Proposed delivery groups
              </p>

              {!consolidationResult.groups?.length ? (
                <p className="rounded-lg bg-[#121412] p-3 text-xs text-gray-500">
                  No groups were created from the available pending orders.
                </p>
              ) : (
                <div className="space-y-3">
                  {consolidationResult.groups.map((group, index) => (
                    <div
                      key={group.groupId || index}
                      className="rounded-lg border border-white/[0.06] bg-[#121412] p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-white">
                          Group {index + 1}
                        </p>

                        <span className="text-xs text-[#c6f135]">
                          {group.totalWeightTons ?? 0} tons
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-2">
                        {(group.orders || []).map((order, orderIndex) => (
                          <span
                            key={order._id || order.orderId || orderIndex}
                            className="rounded-md bg-[#20231e] px-2 py-1 text-[10px] text-gray-300"
                          >
                            {order.orderId || order.village || `Order ${orderIndex + 1}`}
                          </span>
                        ))}
                      </div>

                      <p className="mt-2 text-[10px] text-gray-500">
                        {group.totalOrders ?? group.orders?.length ?? 0} orders
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <p className="mt-4 text-[10px] leading-5 text-yellow-400/80">
              These are proposed groups. The current backend does not
              automatically create shipments or change order statuses.
            </p>
          </div>
        )}
      </section>

      {/* Route optimization */}
      <section className="rounded-xl border border-white/[0.07] bg-[#121412] p-4">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-500/10">
            <Route size={21} className="text-blue-400" />
          </div>

          <div>
            <h2 className="text-base font-semibold text-white">
              Route Optimization Agent
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Optimize a shipment using real road-network travel times.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto]">
          <select
            value={selectedShipment}
            onChange={(e) => {
              setSelectedShipment(e.target.value);
              setRouteResult(null);
              setSuccess("");
            }}
            className="w-full rounded-lg border border-white/10 bg-[#191b19] px-3 py-3 text-sm text-white outline-none focus:border-[#c6f135]"
          >
            <option value="">Select a shipment</option>

            {shipments.map((shipment) => (
              <option key={shipment._id} value={shipment._id}>
                {shipment.shipmentId || shipment._id} — {shipment.status} (
                {shipment.stops?.length || 0} stops)
              </option>
            ))}
          </select>

          <button
            onClick={optimizeRoute}
            disabled={optimizing || !selectedShipment}
            className="flex items-center justify-center gap-2 rounded-lg bg-[#c6f135] px-5 py-3 text-sm font-bold text-black transition hover:bg-[#b5df2e] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {optimizing ? (
              <RefreshCw size={16} className="animate-spin" />
            ) : (
              <Play size={16} />
            )}

            {optimizing ? "Optimizing..." : "Optimize Route"}
          </button>
        </div>

        {shipments.length === 0 && !loading && (
          <p className="mt-3 text-xs text-yellow-400">
            No shipments found. Create a shipment before optimizing a route.
          </p>
        )}

        {routeResult && (
          <div className="mt-5 rounded-xl border border-[#c6f135]/20 bg-[#191b19] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-white">
                Optimization Results
              </h3>

              <span className="rounded-full bg-[#c6f135]/10 px-2.5 py-1 text-[10px] text-[#c6f135]">
                Completed
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
              <ResultMetric
                label="Route distance"
                value={`${routeResult.routeDistanceKm ?? 0} km`}
              />

              <ResultMetric
                label="Estimated duration"
                value={`${routeResult.estimatedDurationMinutes ?? 0} min`}
              />

              <ResultMetric
                label="Previous duration"
                value={`${routeResult.originalDurationMinutes ?? 0} min`}
              />

              <ResultMetric
                label="Time saved"
                value={`${routeResult.timeSavedMinutes ?? 0} min`}
              />
            </div>

            <div className="mt-4">
              <p className="text-xs text-gray-500">Algorithm</p>

              <p className="mt-1 text-xs text-[#c6f135]">
                {routeResult.algorithm}
              </p>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold text-gray-300">
                Optimized stop sequence
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {(routeResult.stops || []).map((stop, index) => (
                  <div
                    key={stop._id || index}
                    className="flex items-center gap-2"
                  >
                    <span className="rounded-lg border border-white/10 bg-[#121412] px-3 py-2 text-xs text-gray-300">
                      {index + 1}.{" "}
                      {stop.village ||
                        stop.name ||
                        stop.address ||
                        `Stop ${index + 1}`}
                    </span>

                    {index !== routeResult.stops.length - 1 && (
                      <ChevronRight
                        size={14}
                        className="text-gray-600"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <p className="mt-4 text-[10px] leading-5 text-gray-500">
              The optimized sequence and route geometry are saved to the
              selected shipment in MongoDB.
            </p>
          </div>
        )}
      </section>

      {/* Specialized agents */}
      <section>
        <div className="mb-4">
          <h2 className="text-base font-semibold text-white">
            Specialized AI Agents
          </h2>

          <p className="mt-1 text-xs text-gray-500">
            Backend implementation status and actual execution statistics.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {initialAgents.map((agent) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              logs={logs}
              summary={summary}
            />
          ))}
        </div>
      </section>

      {/* Activity history */}
      <section className="rounded-xl border border-white/[0.07] bg-[#121412] p-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">
              Agent Activity History
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Recent executions retrieved from MongoDB.
            </p>
          </div>

          <Activity size={19} className="text-[#c6f135]" />
        </div>

        {recentLogs.length === 0 ? (
          <div className="rounded-lg bg-[#191b19] p-5 text-center">
            <Clock size={22} className="mx-auto text-gray-500" />

            <p className="mt-2 text-sm text-gray-400">
              No agent executions recorded yet.
            </p>

            <p className="mt-1 text-xs text-gray-600">
              Run an agent to see its activity here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentLogs.map((log, index) => {
              const agent = initialAgents.find(
                (item) => item.id === log.agentType
              );

              const Icon = agent?.icon || Bot;

              return (
                <div
                  key={log._id || index}
                  className="flex items-start gap-3"
                >
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#1d2118]">
                    <Icon size={17} className="text-[#c6f135]" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-200">
                      {log.task || log.agentName}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {log.agentName}
                    </p>

                    <p className="mt-1 text-[10px] text-gray-600">
                      {log.createdAt
                        ? new Date(log.createdAt).toLocaleString()
                        : "Date unavailable"}
                    </p>

                    {log.errorMessage && log.status === "Failed" && (
                      <p className="mt-1 break-words text-[10px] text-red-400">
                        {log.errorMessage}
                      </p>
                    )}
                  </div>

                  <StatusBadge status={log.status} />
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Footer */}
      <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-[#171917] p-4">
        <Zap size={18} className="mt-0.5 shrink-0 text-[#c6f135]" />

        <div>
          <p className="text-sm font-medium text-white">
            Multi-agent coordination
          </p>

          <p className="mt-1 text-xs leading-5 text-gray-500">
            RuralRoute records agent executions, proposes order groups
            using vehicle capacity and geographic proximity, and
            optimizes delivery routes using real road-network data.
            Additional agents will become operational as their backend
            services are implemented.
          </p>
        </div>
      </div>
    </div>
  );
}

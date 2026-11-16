
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Truck,
  Package,
  Route,
  Activity,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
} from "lucide-react";
import API from "../../utils/api";

const COLORS = [
  "#c6f135",
  "#60a5fa",
  "#f87171",
  "#a78bfa",
  "#fbbf24",
  "#34d399",
];

const tooltipStyle = {
  backgroundColor: "#191b19",
  border: "1px solid #333",
  borderRadius: "8px",
  color: "#fff",
};

const getArray = (response, keys = []) => {
  const data = response?.data;

  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
};

const getStatus = (item) =>
  String(item?.status || "Unknown").trim();

const normalizeStatus = (status) =>
  status.toLowerCase().replace(/[_-]/g, " ");

const isDelivered = (status) => {
  const value = normalizeStatus(status);
  return value === "delivered" || value === "completed";
};

const isDelayed = (status) =>
  normalizeStatus(status).includes("delayed");

const isActive = (status) => {
  const value = normalizeStatus(status);

  return [
    "planned",
    "assigned",
    "in transit",
    "in progress",
    "processing",
    "dispatched",
  ].includes(value);
};

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

function StatCard({ icon: Icon, label, value, description }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#141614] p-4">
      <div className="flex items-center justify-between">
        <div className="rounded-lg bg-[#c6f135]/10 p-2">
          <Icon size={18} className="text-[#c6f135]" />
        </div>
        <span className="text-[10px] text-gray-500">
          Live data
        </span>
      </div>

      <p className="mt-4 text-sm text-gray-400">{label}</p>
      <h3 className="mt-1 text-2xl font-semibold text-white">
        {value}
      </h3>
      <p className="mt-1 text-[11px] text-gray-500">
        {description}
      </p>
    </div>
  );
}

function EmptyChart({ message }) {
  return (
    <div className="flex h-full min-h-[180px] items-center justify-center rounded-lg border border-dashed border-white/10">
      <p className="px-4 text-center text-xs text-gray-500">
        {message}
      </p>
    </div>
  );
}

function getLastSixMonths() {
  const months = [];

  for (let i = 5; i >= 0; i--) {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - i);

    months.push({
      key: `${date.getFullYear()}-${date.getMonth()}`,
      month: date.toLocaleString("en-IN", { month: "short" }),
      shipments: 0,
    });
  }

  return months;
}

export default function Analytics() {
  const [orders, setOrders] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [logs, setLogs] = useState([]);
  const [agentSummary, setAgentSummary] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchAnalytics = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const results = await Promise.allSettled([
        API.get("/orders"),
        API.get("/shipments"),
        API.get("/agents/logs?limit=50"),
        API.get("/agents/summary"),
      ]);

      const [ordersResult, shipmentsResult, logsResult, summaryResult] =
        results;

      let failedRequests = 0;

      if (ordersResult.status === "fulfilled") {
        setOrders(
          getArray(ordersResult.value, ["orders", "data"])
        );
      } else {
        failedRequests++;
      }

      if (shipmentsResult.status === "fulfilled") {
        setShipments(
          getArray(shipmentsResult.value, ["shipments", "data"])
        );
      } else {
        failedRequests++;
      }

      if (logsResult.status === "fulfilled") {
        setLogs(
          getArray(logsResult.value, ["logs", "data"])
        );
      } else {
        failedRequests++;
      }

      if (summaryResult.status === "fulfilled") {
        setAgentSummary(
          getArray(summaryResult.value, ["summary", "data"])
        );
      } else {
        failedRequests++;
      }

      if (failedRequests === 4) {
        throw new Error("Unable to load analytics data from the backend.");
      }

      if (failedRequests > 0) {
        setError(
          `${failedRequests} analytics data source(s) could not be loaded. Some figures may be incomplete.`
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load analytics."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const metrics = useMemo(() => {
    const delivered = shipments.filter((item) =>
      isDelivered(getStatus(item))
    ).length;

    const active = shipments.filter((item) =>
      isActive(getStatus(item))
    ).length;

    const delayed = shipments.filter((item) =>
      isDelayed(getStatus(item))
    ).length;

    const totalDistance = shipments.reduce((total, item) => {
      const distance = Number(item.routeDistanceKm);
      return total + (Number.isFinite(distance) ? distance : 0);
    }, 0);

    const totalWeight = shipments.reduce((total, item) => {
      const weight = Number(item.totalWeightTons);
      return total + (Number.isFinite(weight) ? weight : 0);
    }, 0);

    const successfulLogs = logs.filter((log) =>
      ["success", "completed", "successful"].includes(
        normalizeStatus(log.status)
      )
    ).length;

    const failedLogs = logs.filter((log) =>
      ["failed", "error"].includes(normalizeStatus(log.status))
    ).length;

    const optimizedRoutes = logs.filter((log) =>
      normalizeStatus(log.agentName || "").includes("route optimization") &&
      ["success", "completed", "successful"].includes(
        normalizeStatus(log.status)
      )
    ).length;

    return {
      totalOrders: orders.length,
      totalShipments: shipments.length,
      delivered,
      active,
      delayed,
      totalDistance,
      totalWeight,
      successfulLogs,
      failedLogs,
      optimizedRoutes,
    };
  }, [orders, shipments, logs]);

  const deliveryData = useMemo(() => {
    const counts = {};

    shipments.forEach((shipment) => {
      const status = getStatus(shipment);
      counts[status] = (counts[status] || 0) + 1;
    });

    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
    }));
  }, [shipments]);

  const monthlyData = useMemo(() => {
    const months = getLastSixMonths();
    const monthMap = new Map(
      months.map((item) => [item.key, item])
    );

    shipments.forEach((shipment) => {
      const dateValue =
        shipment.createdAt ||
        shipment.created_at ||
        shipment.updatedAt;

      if (!dateValue) return;

      const date = new Date(dateValue);

      if (Number.isNaN(date.getTime())) return;

      const key = `${date.getFullYear()}-${date.getMonth()}`;
      const month = monthMap.get(key);

      if (month) {
        month.shipments += 1;
      }
    });

    return months;
  }, [shipments]);

  const agentData = useMemo(() => {
    return agentSummary.map((agent) => ({
      name: agent._id || agent.agentName || "Agent",
      completed: Number(agent.completed || 0),
      failed: Number(agent.failed || 0),
    }));
  }, [agentSummary]);

  const averageExecutionTime = useMemo(() => {
    if (!agentSummary.length) return 0;

    const totalExecutions = agentSummary.reduce(
      (sum, item) => sum + Number(item.totalExecutions || 0),
      0
    );

    if (!totalExecutions) return 0;

    const weightedTime = agentSummary.reduce(
      (sum, item) =>
        sum +
        Number(item.averageExecutionTimeMs || 0) *
          Number(item.totalExecutions || 0),
      0
    );

    return weightedTime / totalExecutions;
  }, [agentSummary]);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-gray-400">
          <RefreshCw size={18} className="animate-spin text-[#c6f135]" />
          Loading analytics from backend...
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Logistics Analytics
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Operational performance from your live backend data
          </p>
        </div>

        <button
          onClick={() => fetchAnalytics(true)}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#141614] px-3 py-2 text-xs text-gray-300 transition hover:border-[#c6f135]/40 hover:text-[#c6f135] disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-3 text-xs text-yellow-300">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Package}
          label="Total Orders"
          value={formatNumber(metrics.totalOrders)}
          description="Orders received by the system"
        />

        <StatCard
          icon={Truck}
          label="Total Shipments"
          value={formatNumber(metrics.totalShipments)}
          description={`${metrics.active} currently active`}
        />

        <StatCard
          icon={CheckCircle2}
          label="Delivered Shipments"
          value={formatNumber(metrics.delivered)}
          description={`${metrics.delayed} delayed shipments`}
        />

        <StatCard
          icon={Route}
          label="Recorded Route Distance"
          value={`${formatNumber(metrics.totalDistance)} km`}
          description="Sum of available shipment route distances"
        />
      </div>

      {/* Shipment activity and status */}
      <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#141614] p-4 xl:col-span-2">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-white">
              Shipment Activity
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              Shipments created per month · Last 6 months
            </p>
          </div>

          <div className="h-[250px] w-full">
            {shipments.some(
              (item) =>
                item.createdAt ||
                item.created_at ||
                item.updatedAt
            ) ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyData}>
                  <defs>
                    <linearGradient
                      id="shipmentGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#c6f135"
                        stopOpacity={0.25}
                      />
                      <stop
                        offset="100%"
                        stopColor="#c6f135"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    stroke="#ffffff0d"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="month"
                    stroke="#777"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                  />

                  <YAxis
                    allowDecimals={false}
                    stroke="#777"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                  />

                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) => [value, "Shipments"]}
                  />

                  <Area
                    type="monotone"
                    dataKey="shipments"
                    name="Shipments"
                    stroke="#c6f135"
                    fill="url(#shipmentGradient)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="Shipment date information is not available yet." />
            )}
          </div>
        </div>

        {/* Delivery status */}
        <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#141614] p-4">
          <h3 className="text-sm font-semibold text-white">
            Shipment Status
          </h3>
          <p className="mt-1 text-xs text-gray-500">
            Current shipment distribution
          </p>

          <div className="relative mt-2 h-[190px]">
            {deliveryData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={deliveryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={78}
                      paddingAngle={4}
                      stroke="none"
                    >
                      {deliveryData.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>

                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-semibold text-white">
                    {metrics.totalShipments}
                  </span>
                  <span className="text-xs text-gray-500">
                    Shipments
                  </span>
                </div>
              </>
            ) : (
              <EmptyChart message="No shipment records available." />
            )}
          </div>

          <div className="space-y-3">
            {deliveryData.map((item, index) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 text-gray-400">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: COLORS[index % COLORS.length],
                    }}
                  />
                  {item.name}
                </div>

                <span className="font-medium text-white">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Agent performance */}
      <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#141614] p-4">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-white">
              AI Agent Performance
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              Completed and failed executions by agent
            </p>
          </div>

          <div className="h-[240px] w-full">
            {agentData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={agentData}
                  margin={{ left: 0, right: 8 }}
                >
                  <CartesianGrid
                    stroke="#ffffff0d"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="name"
                    stroke="#777"
                    tickLine={false}
                    axisLine={false}
                    fontSize={10}
                    interval={0}
                  />

                  <YAxis
                    allowDecimals={false}
                    stroke="#777"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                  />

                  <Tooltip contentStyle={tooltipStyle} />

                  <Bar
                    dataKey="completed"
                    name="Completed"
                    fill="#c6f135"
                    radius={[4, 4, 0, 0]}
                  />

                  <Bar
                    dataKey="failed"
                    name="Failed"
                    fill="#f87171"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="No agent execution summary available." />
            )}
          </div>
        </div>

        {/* Operational insights */}
        <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#141614] p-4">
          <h3 className="text-sm font-semibold text-white">
            Operational Insights
          </h3>
          <p className="mt-1 text-xs text-gray-500">
            Calculated from recorded backend activity
          </p>

          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-lg bg-[#1b1e1a] p-3">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-[#c6f135]/10 p-2">
                  <CheckCircle2
                    size={17}
                    className="text-[#c6f135]"
                  />
                </div>
                <div>
                  <p className="text-xs text-gray-300">
                    Successful agent executions
                  </p>
                  <p className="mt-1 text-[10px] text-gray-500">
                    From recorded agent logs
                  </p>
                </div>
              </div>

              <span className="text-lg font-semibold text-[#c6f135]">
                {metrics.successfulLogs}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg bg-[#1b1e1a] p-3">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-red-400/10 p-2">
                  <AlertCircle size={17} className="text-red-400" />
                </div>
                <div>
                  <p className="text-xs text-gray-300">
                    Failed agent executions
                  </p>
                  <p className="mt-1 text-[10px] text-gray-500">
                    From recorded agent logs
                  </p>
                </div>
              </div>

              <span className="text-lg font-semibold text-red-400">
                {metrics.failedLogs}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg bg-[#1b1e1a] p-3">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-400/10 p-2">
                  <Route size={17} className="text-blue-400" />
                </div>
                <div>
                  <p className="text-xs text-gray-300">
                    Successful route optimizations
                  </p>
                  <p className="mt-1 text-[10px] text-gray-500">
                    Based on route optimization logs
                  </p>
                </div>
              </div>

              <span className="text-lg font-semibold text-blue-400">
                {metrics.optimizedRoutes}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg bg-[#1b1e1a] p-3">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-purple-400/10 p-2">
                  <Clock size={17} className="text-purple-400" />
                </div>
                <div>
                  <p className="text-xs text-gray-300">
                    Average execution time
                  </p>
                  <p className="mt-1 text-[10px] text-gray-500">
                    Weighted average from agent summary
                  </p>
                </div>
              </div>

              <span className="text-lg font-semibold text-white">
                {averageExecutionTime
                  ? `${formatNumber(averageExecutionTime)} ms`
                  : "N/A"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg bg-[#1b1e1a] p-3">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-yellow-400/10 p-2">
                  <Activity size={17} className="text-yellow-400" />
                </div>
                <div>
                  <p className="text-xs text-gray-300">
                    Shipment weight
                  </p>
                  <p className="mt-1 text-[10px] text-gray-500">
                    Total recorded shipment weight
                  </p>
                </div>
              </div>

              <span className="text-lg font-semibold text-white">
                {formatNumber(metrics.totalWeight)} tons
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Data availability */}
      <div className="rounded-xl border border-white/[0.07] bg-[#141614] p-4">
        <h3 className="text-sm font-semibold text-white">
          Additional Metrics
        </h3>

        <p className="mt-1 text-xs text-gray-500">
          These metrics need additional backend data before they can be
          calculated reliably.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            {
              label: "Transportation Cost",
              detail: "Requires shipment and fuel cost records",
            },
            {
              label: "Fleet Utilization",
              detail: "Requires vehicle capacity and assignment data",
            },
            {
              label: "Fuel Savings",
              detail: "Requires fuel consumption or baseline cost data",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-dashed border-white/10 p-3"
            >
              <p className="text-xs font-medium text-gray-300">
                {item.label}
              </p>
              <p className="mt-2 text-[10px] text-gray-500">
                {item.detail}
              </p>
              <span className="mt-3 inline-block rounded-md bg-white/5 px-2 py-1 text-[10px] text-gray-500">
                Data unavailable
              </span>
            </div>
          ))}
        </div>
      </div>

      <p className="text-right text-[10px] text-gray-600">
        Analytics generated from live orders, shipments and agent records
      </p>
    </div>
  );
}

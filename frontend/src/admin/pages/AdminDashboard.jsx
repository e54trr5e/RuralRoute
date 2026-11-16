
import { useEffect, useState } from "react";

import {
  CalendarDays,
  CheckCircle2,
  Package,
  Truck,
  Bot,
  Clock3,
  Map,
  AlertCircle,
  RefreshCw,
  Leaf,
  Zap,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";

import API from "../../utils/api";
// --------------------------------------------------
// Helpers
// --------------------------------------------------

const COLORS = {
  green: "#c6f135",
  red: "#ef4444",
  orange: "#f97316",
  yellow: "#eab308",
  gray: "#929792",
};

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (date) => {
  if (!date) return "";

  return new Date(date).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getCapacity = (shipment) => {
  return (
    shipment?.vehicle?.capacityTons ||
    shipment?.assignedVehicle?.capacityTons ||
    null
  );
};

const getUtilization = (shipment) => {
  const capacity = getCapacity(shipment);
  const weight = Number(shipment?.totalWeightTons || 0);

  if (!capacity || !weight) return null;

  return Math.min(100, (weight / capacity) * 100);
};

// --------------------------------------------------
// Reusable components
// --------------------------------------------------

function Card({ children, className = "" }) {
  return (
    <div
      className={`min-w-0 rounded-xl border border-white/[0.07] bg-[#191b19] p-4 ${className}`}
    >
      {children}
    </div>
  );
}

function CardTitle({ children, icon: Icon }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-sm font-semibold text-gray-200">
        {children}
      </h3>

      {Icon && (
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[0.06] text-[#c6f135]">
          <Icon size={17} />
        </div>
      )}
    </div>
  );
}

function MetricCard({
  title,
  value,
  icon: Icon,
  highlight = false,
  subtitle,
}) {
  return (
    <Card
      className={`flex min-h-[125px] flex-col justify-between ${
        highlight ? "border-[#c6f135]/20 bg-[#25291c]" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-gray-400">
          {title}
        </p>

        <Icon
          size={18}
          className={
            highlight
              ? "shrink-0 text-[#c6f135]"
              : "shrink-0 text-gray-500"
          }
        />
      </div>

      <div>
        <h2
          className={`text-2xl font-bold ${
            highlight ? "text-[#c6f135]" : "text-white"
          }`}
        >
          {value}
        </h2>

        {subtitle && (
          <p className="mt-1 text-[10px] text-gray-500">
            {subtitle}
          </p>
        )}
      </div>
    </Card>
  );
}

function StatusBadge({ status }) {
  const styles = {
    Completed: "bg-[#c6f135]/10 text-[#c6f135]",
    Failed: "bg-red-500/10 text-red-400",
    Running: "bg-blue-500/10 text-blue-400",
    Pending: "bg-yellow-500/10 text-yellow-400",
    Planned: "bg-blue-500/10 text-blue-400",
    Assigned: "bg-purple-500/10 text-purple-400",
    Delivered: "bg-[#c6f135]/10 text-[#c6f135]",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
        styles[status] || "bg-white/10 text-gray-400"
      }`}
    >
      {status || "Unknown"}
    </span>
  );
}

// --------------------------------------------------
// Shipment status chart
// --------------------------------------------------

function ShipmentChart({ shipments }) {
  const statuses = ["Planned", "Assigned", "In Transit", "Delivered"];

  const colors = [
    COLORS.yellow,
    COLORS.orange,
    "#3b82f6",
    COLORS.green,
  ];

  const chartData = statuses.map((status, index) => ({
    status,
    shipments: shipments.filter(
      (shipment) => shipment.status === status
    ).length,
    color: colors[index],
  }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={chartData}
        margin={{ top: 8, right: 0, left: -22, bottom: 0 }}
      >
        <CartesianGrid
          stroke="#ffffff"
          strokeOpacity={0.07}
          vertical={false}
        />

        <XAxis
          dataKey="status"
          tick={{ fill: "#929792", fontSize: 10 }}
          axisLine={false}
          tickLine={false}
        />

        <YAxis
          allowDecimals={false}
          tick={{ fill: "#929792", fontSize: 10 }}
          axisLine={false}
          tickLine={false}
        />

        <Tooltip
          contentStyle={{
            background: "#191b19",
            border: "1px solid #3b4036",
            borderRadius: "8px",
            color: "#fff",
            fontSize: "12px",
          }}
        />

        <Bar
          dataKey="shipments"
          radius={[5, 5, 0, 0]}
          barSize={35}
        >
          {chartData.map((item) => (
            <Cell key={item.status} fill={item.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// --------------------------------------------------
// Recent agent activity
// --------------------------------------------------

function RecentActivity({ logs }) {
  const recentLogs = [...logs].sort(
    (a, b) =>
      new Date(b.createdAt || 0) -
      new Date(a.createdAt || 0)
  );

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-gray-200">
          Recent Agent Activity
        </h3>

        <span className="text-[11px] text-gray-500">
          Latest executions
        </span>
      </div>

      {recentLogs.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">
          No agent activity available.
        </p>
      ) : (
        <div className="w-full overflow-x-auto rounded-lg border border-white/[0.07]">
          <table className="w-full min-w-[700px] text-left">
            <thead className="bg-[#252725] text-[11px] text-gray-400">
              <tr>
                <th className="px-3 py-3">Agent</th>
                <th className="px-3 py-3">Task</th>
                <th className="px-3 py-3">Shipment</th>
                <th className="px-3 py-3">Execution</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Date</th>
              </tr>
            </thead>

            <tbody>
              {recentLogs.slice(0, 8).map((log) => (
                <tr
                  key={log._id}
                  className="border-t border-white/[0.06] text-xs text-gray-300 hover:bg-white/[0.025]"
                >
                  <td className="whitespace-nowrap px-3 py-4 font-semibold text-white">
                    {log.agentName || log.agentType || "Agent"}
                  </td>

                  <td className="max-w-[190px] px-3 py-4">
                    <p className="truncate">
                      {log.task || log.decision || "Execution"}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-3 py-4">
                    {log.relatedShipment?.shipmentId || "N/A"}
                  </td>

                  <td className="whitespace-nowrap px-3 py-4">
                    {Number(log.executionTimeMs || 0).toFixed(0)} ms
                  </td>

                  <td className="px-3 py-4">
                    <StatusBadge status={log.status} />
                  </td>

                  <td className="whitespace-nowrap px-3 py-4 text-[11px] text-gray-400">
                    {formatDate(log.createdAt)}
                    <br />
                    {formatTime(log.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

// --------------------------------------------------
// Efficiency metrics
// --------------------------------------------------

function EfficiencyMetrics({
  completed,
  totalExecutions,
  shipments,
  logs,
}) {
  const successRate = totalExecutions
    ? (completed / totalExecutions) * 100
    : 0;

  const averageExecutionTime = logs.length
    ? logs.reduce(
        (sum, log) => sum + Number(log.executionTimeMs || 0),
        0
      ) / logs.length
    : 0;

  const totalDistance = shipments.reduce(
    (sum, shipment) =>
      sum + Number(shipment.routeDistanceKm || 0),
    0
  );

  const metrics = [
    {
      label: "Agent Success Rate",
      value: `${successRate.toFixed(1)}%`,
      progress: successRate,
    },
    {
      label: "Average Execution Time",
      value: `${averageExecutionTime.toFixed(0)} ms`,
      progress: Math.min(100, averageExecutionTime / 10),
    },
    {
      label: "Optimized Route Distance",
      value: `${totalDistance.toFixed(2)} km`,
      progress: totalDistance ? 100 : 0,
    },
    {
      label: "Active Shipments",
      value: shipments.filter(
        (shipment) =>
          !["Delivered", "Cancelled"].includes(shipment.status)
      ).length,
      progress: shipments.length
        ? (shipments.filter(
            (shipment) =>
              !["Delivered", "Cancelled"].includes(shipment.status)
          ).length /
            shipments.length) *
          100
        : 0,
    },
  ];

  return (
    <Card className="h-full">
      <CardTitle icon={Zap}>
        Operational Efficiency
      </CardTitle>

      <div className="mt-4 space-y-5 rounded-lg bg-[#222522] p-4">
        {metrics.map((item) => (
          <div key={item.label}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs text-gray-400">
                {item.label}
              </span>

              <span className="text-sm font-bold text-white">
                {item.value}
              </span>
            </div>

            <div className="h-1.5 rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#c6f135]"
                style={{ width: `${item.progress}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

// --------------------------------------------------
// Main Dashboard
// --------------------------------------------------

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [orders, setOrders] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState([]);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.allSettled([
        API.get("/orders"),
        API.get("/shipments"),
        API.get("/agents/logs?limit=50"),
        API.get("/agents/summary"),
      ]);

      const failed = results.filter(
        (result) => result.status === "rejected"
      );

      if (failed.length === results.length) {
        throw new Error(
          "Unable to connect to the backend. Check your server and login."
        );
      }

      const getPayload = (result) =>
        result.status === "fulfilled"
          ? result.value.data
          : {};

      const orderResponse = getPayload(results[0]);
      const shipmentResponse = getPayload(results[1]);
      const logResponse = getPayload(results[2]);
      const summaryResponse = getPayload(results[3]);

      setOrders(
        Array.isArray(orderResponse.orders)
          ? orderResponse.orders
          : []
      );

      setShipments(
        Array.isArray(shipmentResponse.data)
          ? shipmentResponse.data
          : Array.isArray(shipmentResponse.shipments)
          ? shipmentResponse.shipments
          : []
      );

      setLogs(
        Array.isArray(logResponse.data)
          ? logResponse.data
          : []
      );

      setSummary(
        Array.isArray(summaryResponse.data)
          ? summaryResponse.data
          : []
      );

      if (failed.length > 0) {
        setError(
          "Some dashboard information could not be loaded. Check your API access."
        );
      }
    } catch (err) {
      console.error("Dashboard error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Agent summary
  const totalExecutions = summary.reduce(
    (sum, item) => sum + Number(item.totalExecutions || 0),
    0
  );

  const completed = summary.reduce(
    (sum, item) => sum + Number(item.completed || 0),
    0
  );

  const failed = summary.reduce(
    (sum, item) => sum + Number(item.failed || 0),
    0
  );

  // Shipment metrics
  const totalDistance = shipments.reduce(
    (sum, shipment) =>
      sum + Number(shipment.routeDistanceKm || 0),
    0
  );

  const utilizationValues = shipments
    .map(getUtilization)
    .filter((value) => value !== null);

  const averageUtilization = utilizationValues.length
    ? utilizationValues.reduce((sum, value) => sum + value, 0) /
      utilizationValues.length
    : null;

  const priorityData = ["High", "Medium", "Low"].map(
    (priority, index) => ({
      priority,
      orders: orders.filter(
        (order) => order.priority === priority
      ).length,
      color: [COLORS.red, COLORS.orange, COLORS.green][index],
    })
  );

  const orderWeight = orders.reduce(
    (sum, order) =>
      sum + Number(order.totalWeightTons || 0),
    0
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={30}
            className="mx-auto animate-spin text-[#c6f135]"
          />
          <p className="mt-3 text-sm text-gray-400">
            Loading dashboard data...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-5">

      {/* Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">
            Dashboard Overview
          </h2>

          <p className="mt-1 text-xs text-gray-500">
            Live operational data from RuralRoute AI
          </p>
        </div>

        <button
          onClick={fetchDashboardData}
          className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#191b19] px-3 py-2 text-xs text-gray-300 transition hover:border-[#c6f135]/40 hover:text-[#c6f135]"
        >
          <RefreshCw size={14} />
          Refresh Data
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {/* KPI cards */}
      <div className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard
          title="Total Orders"
          value={orders.length}
          icon={Package}
          highlight
          subtitle="Orders stored in database"
        />

        <MetricCard
          title="Total Shipments"
          value={shipments.length}
          icon={Truck}
          subtitle="Created shipments"
        />

        <MetricCard
          title="Agent Executions"
          value={totalExecutions}
          icon={Bot}
          subtitle="Recorded executions"
        />

        <MetricCard
          title="Successful Executions"
          value={completed}
          icon={CheckCircle2}
          subtitle={`${failed} failed executions`}
        />
      </div>

      {/* Main dashboard grid */}
      <div className="grid min-w-0 grid-cols-1 gap-4 2xl:grid-cols-12">

        {/* Order overview */}
        <Card className="min-w-0 2xl:col-span-4">
          <CardTitle icon={Package}>
            Order Overview
          </CardTitle>

          <div className="mt-5 space-y-5">
            {priorityData.map((item) => (
              <div key={item.priority}>
                <div className="mb-2 flex justify-between text-xs">
                  <span className="text-gray-400">
                    {item.priority} Priority
                  </span>

                  <span className="font-semibold text-white">
                    {item.orders}
                  </span>
                </div>

                <div className="h-2 rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${
                        orders.length
                          ? (item.orders / orders.length) * 100
                          : 0
                      }%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-lg bg-[#242724] p-3">
            <p className="text-xs text-gray-400">
              Total order weight
            </p>

            <p className="mt-2 text-xl font-bold text-white">
              {orderWeight.toFixed(2)} tons
            </p>
          </div>
        </Card>

        {/* Shipment status */}
        <Card className="min-w-0 2xl:col-span-4">
          <CardTitle icon={Truck}>
            Shipment Status
          </CardTitle>

          <div className="mt-4 h-[210px] w-full">
            {shipments.length ? (
              <ShipmentChart shipments={shipments} />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-gray-500">
                No shipment data available
              </div>
            )}
          </div>

          <p className="text-center text-[11px] text-gray-500">
            Distribution by shipment status
          </p>
        </Card>

        {/* Route and utilization */}
        <Card className="min-w-0 2xl:col-span-4">
          <CardTitle icon={Zap}>
            Route & Fleet Overview
          </CardTitle>

          <div className="mt-5 space-y-4">
            <div className="rounded-lg bg-[#242724] p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-400">
                  Average Truck Utilization
                </p>

                <Truck size={17} className="text-gray-500" />
              </div>

              <p className="mt-3 text-2xl font-bold text-white">
                {averageUtilization === null
                  ? "N/A"
                  : `${averageUtilization.toFixed(1)}%`}
              </p>

              <p className="mt-1 text-[10px] text-gray-500">
                {averageUtilization === null
                  ? "Requires assigned vehicles with capacity data"
                  : "Calculated from shipment weight and vehicle capacity"}
              </p>
            </div>

            <div className="rounded-lg bg-[#242724] p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-400">
                  Total Optimized Distance
                </p>

                <Map size={17} className="text-gray-500" />
              </div>

              <p className="mt-3 text-2xl font-bold text-white">
                {totalDistance.toFixed(2)} km
              </p>
            </div>

            <div className="rounded-lg bg-[#242724] p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-400">
                  Failed Agent Executions
                </p>

                <AlertCircle size={17} className="text-red-400" />
              </div>

              <p className="mt-3 text-2xl font-bold text-red-400">
                {failed}
              </p>
            </div>
          </div>
        </Card>

        {/* Recent agent activity */}
        <div className="min-w-0 2xl:col-span-8">
          <RecentActivity logs={logs} />
        </div>

        {/* Efficiency */}
        <div className="min-w-0 2xl:col-span-4">
          <EfficiencyMetrics
            completed={completed}
            totalExecutions={totalExecutions}
            shipments={shipments}
            logs={logs}
          />
        </div>

      </div>

      {/* Footer information */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-4 text-[10px] text-gray-500">
        <span>
          <Leaf
            size={12}
            className="mr-1 inline text-[#c6f135]"
          />
          RuralRoute AI Operational Dashboard
        </span>

        <span>
          {orders.length} orders · {shipments.length} shipments ·{" "}
          {logs.length} recent agent logs
        </span>
      </div>
    </div>
  );
}

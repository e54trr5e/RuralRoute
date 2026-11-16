
import { useEffect, useState } from "react";
import {
  Search, RefreshCw, Truck, Package, MapPin, X,
  UserRound, CheckCircle, Clock, AlertCircle
} from "lucide-react";
import API from "../../utils/api";

const statuses = [
  "Planned", "Assigned", "In Transit",
  "Partially Delivered", "Delivered", "Delayed", "Cancelled"
];

const statusStyle = {
  Planned: "text-gray-300 bg-gray-500/10",
  Assigned: "text-blue-400 bg-blue-500/10",
  "In Transit": "text-yellow-400 bg-yellow-500/10",
  "Partially Delivered": "text-orange-400 bg-orange-500/10",
  Delivered: "text-lime-400 bg-lime-500/10",
  Delayed: "text-red-400 bg-red-500/10",
  Cancelled: "text-gray-400 bg-gray-500/10",
};

export default function WarehouseShipments() {
  const [shipments, setShipments] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [assigning, setAssigning] = useState(null);
  const [vehicleId, setVehicleId] = useState("");
  const [driverId, setDriverId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [s, v, d] = await Promise.all([
        API.get("/shipments"),
        API.get("/vehicles"),
        API.get("/users/drivers"),
      ]);

      setShipments(s.data?.data || []);
      setVehicles(v.data?.vehicles || []);
      setDrivers(d.data?.drivers || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load shipment data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const filtered = shipments.filter((s) => {
    const term = search.toLowerCase();
    const matchesSearch =
      (s.shipmentId || "").toLowerCase().includes(term) ||
      (s.vehicle?.registrationNumber || "").toLowerCase().includes(term) ||
      (s.driver?.name || "").toLowerCase().includes(term);

    return matchesSearch && (filter === "All" || s.status === filter);
  });

  const updateStatus = async (shipment, status) => {
    if (!window.confirm(`Change ${shipment.shipmentId} to ${status}?`)) return;
    try {
      await API.patch(`/shipments/${shipment._id}/status`, { status });
      await loadData();
      setSelected(null);
    } catch (err) {
      alert(err.response?.data?.message || "Could not update shipment.");
    }
  };

  const openAssign = (shipment) => {
    setAssigning(shipment);
    setVehicleId("");
    setDriverId("");
  };

  const assignResources = async (e) => {
    e.preventDefault();
    if (!vehicleId || !driverId) return;
    setSaving(true);
    try {
      await API.patch(`/shipments/${assigning._id}/assign`, {
        vehicleId,
        driverId,
      });
      setAssigning(null);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Could not assign resources.");
    } finally {
      setSaving(false);
    }
  };

  const availableVehicles = vehicles.filter(
    (v) => v.status === "Available"
  );

  const availableDrivers = drivers.filter((d) => {
    const busy = shipments.some(
      (s) =>
        String(s.driver?._id || s.driver) === String(d._id) &&
        ["Assigned", "In Transit", "Partially Delivered", "Delayed"].includes(s.status)
    );
    return !busy;
  });

  const stats = [
    ["Total shipments", shipments.length, Package],
    ["Planned", shipments.filter(s => s.status === "Planned").length, Clock],
    ["In transit", shipments.filter(s => s.status === "In Transit").length, Truck],
    ["Delivered", shipments.filter(s => s.status === "Delivered").length, CheckCircle],
  ];

  return (
    <div className="min-h-screen bg-[#0B0C0B] text-white p-6 lg:p-8">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <p className="text-sm text-gray-500 mb-1">Warehouse / Operations</p>
          <h1 className="text-3xl font-semibold">Shipments</h1>
          <p className="text-gray-500 mt-2">Monitor deliveries and assign fleet resources.</p>
        </div>
        <button onClick={loadData} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#171817] border border-white/10 hover:border-[#C6F135]/50">
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-7">
        {stats.map(([label, value, Icon]) => (
          <div key={label} className="bg-[#171817] border border-white/5 rounded-2xl p-5">
            <div className="flex justify-between text-gray-400">
              <span className="text-sm">{label}</span>
              <Icon size={18} className="text-[#C6F135]" />
            </div>
            <p className="text-3xl font-semibold mt-3">{value}</p>
          </div>
        ))}
      </div>

      {error && <p className="text-red-400 mb-4">{error}</p>}

      <div className="flex flex-col md:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 text-gray-500" size={18} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search shipment, vehicle or driver..."
            className="w-full bg-[#171817] border border-white/10 rounded-xl py-3 pl-10 pr-4 outline-none focus:border-[#C6F135]" />
        </div>
        <select value={filter} onChange={e => setFilter(e.target.value)}
          className="bg-[#171817] border border-white/10 rounded-xl px-4 py-3 outline-none">
          <option>All</option>
          {statuses.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="bg-[#171817] border border-white/5 rounded-2xl overflow-hidden">
        {loading ? (
          <p className="p-8 text-gray-400">Loading shipments...</p>
        ) : filtered.length === 0 ? (
          <p className="p-8 text-gray-400">No shipments found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[850px]">
              <thead className="text-gray-500 border-b border-white/10">
                <tr>
                  {["Shipment", "Orders", "Vehicle / Driver", "Weight", "Status", "Actions"].map(x =>
                    <th key={x} className="px-5 py-4 font-medium">{x}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => (
                  <tr key={s._id} className="border-b border-white/5 hover:bg-white/[0.02]">
                    <td className="px-5 py-4">
                      <p className="font-medium">{s.shipmentId}</p>
                      <p className="text-xs text-gray-500 mt-1">{s.warehouse?.name || "Your warehouse"}</p>
                    </td>
                    <td className="px-5 py-4">{s.orders?.length || 0} orders</td>
                    <td className="px-5 py-4">
                      <p>{s.vehicle?.registrationNumber || "Not assigned"}</p>
                      <p className="text-xs text-gray-500 mt-1">{s.driver?.name || "No driver"}</p>
                    </td>
                    <td className="px-5 py-4">{Number(s.totalWeightTons || 0).toFixed(2)} tons</td>
                    <td className="px-5 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs ${statusStyle[s.status] || ""}`}>{s.status}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex gap-2">
                        <button onClick={() => setSelected(s)} className="text-[#C6F135] hover:underline">Details</button>
                        {s.status === "Planned" && (
                          <button onClick={() => openAssign(s)} className="text-blue-400 hover:underline">Assign</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#171817] border border-white/10 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-6">
              <div><p className="text-gray-500 text-sm">Shipment details</p><h2 className="text-xl font-semibold">{selected.shipmentId}</h2></div>
              <button onClick={() => setSelected(null)}><X /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <p className="text-gray-400">Status <strong className="block text-white mt-1">{selected.status}</strong></p>
              <p className="text-gray-400">Weight <strong className="block text-white mt-1">{selected.totalWeightTons} tons</strong></p>
              <p className="text-gray-400">Distance <strong className="block text-white mt-1">{selected.routeDistanceKm || 0} km</strong></p>
              <p className="text-gray-400">Estimated duration <strong className="block text-white mt-1">{selected.estimatedDurationMinutes || 0} min</strong></p>
              <p className="text-gray-400">Vehicle <strong className="block text-white mt-1">{selected.vehicle?.registrationNumber || "Not assigned"}</strong></p>
              <p className="text-gray-400">Driver <strong className="block text-white mt-1">{selected.driver?.name || "Not assigned"}</strong></p>
            </div>
            <h3 className="font-medium mt-7 mb-3">Delivery stops</h3>
            <div className="space-y-2">
              {(selected.stops || []).sort((a,b) => a.sequence - b.sequence).map((stop, i) => (
                <div key={stop._id || i} className="flex justify-between gap-3 bg-[#0B0C0B] p-3 rounded-xl text-sm">
                  <span><MapPin size={14} className="inline mr-2 text-[#C6F135]" />{stop.village || "Delivery stop"}</span>
                  <span className="text-gray-400">{stop.status}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {selected.status === "Assigned" && (
                <button onClick={() => updateStatus(selected, "In Transit")} className="bg-[#C6F135] text-black px-4 py-2 rounded-xl font-medium">Dispatch shipment</button>
              )}
              {["In Transit", "Partially Delivered", "Delayed"].includes(selected.status) && (
                <button onClick={() => updateStatus(selected, "Delivered")} className="bg-[#C6F135] text-black px-4 py-2 rounded-xl font-medium">Mark delivered</button>
              )}
              {!["Delivered", "Cancelled"].includes(selected.status) && (
                <button onClick={() => updateStatus(selected, "Delayed")} className="bg-red-500/10 text-red-400 px-4 py-2 rounded-xl">Mark delayed</button>
              )}
            </div>
          </div>
        </div>
      )}

      {assigning && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={assignResources} className="w-full max-w-md bg-[#171817] border border-white/10 rounded-2xl p-6">
            <div className="flex justify-between mb-5">
              <div><p className="text-gray-500 text-sm">Assign resources</p><h2 className="text-xl font-semibold">{assigning.shipmentId}</h2></div>
              <button type="button" onClick={() => setAssigning(null)}><X /></button>
            </div>
            <label className="text-sm text-gray-400">Available vehicle</label>
            <select required value={vehicleId} onChange={e => setVehicleId(e.target.value)} className="w-full bg-[#0B0C0B] border border-white/10 rounded-xl p-3 mt-2 mb-4">
              <option value="">Select vehicle</option>
              {availableVehicles.map(v => <option key={v._id} value={v._id}>{v.registrationNumber} · {v.vehicleType} · {v.capacityTons} tons</option>)}
            </select>
            <label className="text-sm text-gray-400">Available driver</label>
            <select required value={driverId} onChange={e => setDriverId(e.target.value)} className="w-full bg-[#0B0C0B] border border-white/10 rounded-xl p-3 mt-2 mb-6">
              <option value="">Select driver</option>
              {availableDrivers.map(d => <option key={d._id} value={d._id}>{d.name} · {d.phone || d.email}</option>)}
            </select>
            <button disabled={saving} className="w-full bg-[#C6F135] text-black font-semibold rounded-xl py-3 disabled:opacity-50">
              {saving ? "Assigning..." : "Assign vehicle and driver"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

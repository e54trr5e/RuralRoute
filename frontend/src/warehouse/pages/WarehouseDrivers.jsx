
import { useEffect, useState } from "react";
import { Search, RefreshCw, Phone, Mail, UserRound, Truck } from "lucide-react";
import API from "../../utils/api";

export default function WarehouseDrivers() {
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const [d, v, s] = await Promise.all([
        API.get("/users/drivers"),
        API.get("/vehicles"),
        API.get("/shipments"),
      ]);
      setDrivers(d.data?.drivers || []);
      setVehicles(v.data?.vehicles || []);
      setShipments(s.data?.data || []);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to load drivers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const filtered = drivers.filter(d =>
    `${d.name} ${d.email} ${d.phone || ""}`.toLowerCase().includes(search.toLowerCase())
  );

  const getVehicle = (driver) => vehicles.find(v =>
    String(v.driver?._id || v.driver) === String(driver._id)
  );

  const getActiveShipment = (driver) => shipments.find(s =>
    String(s.driver?._id || s.driver) === String(driver._id) &&
    ["Assigned", "In Transit", "Partially Delivered", "Delayed"].includes(s.status)
  );

  const availableCount = drivers.filter(d => !getActiveShipment(d)).length;
  const assignedCount = drivers.length - availableCount;

  return (
    <div className="min-h-screen bg-[#0B0C0B] text-white p-6 lg:p-8">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <p className="text-sm text-gray-500 mb-1">Warehouse / Operations</p>
          <h1 className="text-3xl font-semibold">Drivers</h1>
          <p className="text-gray-500 mt-2">View drivers assigned to your warehouse.</p>
        </div>
        <button onClick={loadData} className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#171817] border border-white/10">
          <RefreshCw size={17} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-7">
        {[
          ["Total active drivers", drivers.length],
          ["Available", availableCount],
          ["On active shipment", assignedCount],
        ].map(([label, value]) => (
          <div key={label} className="bg-[#171817] border border-white/5 rounded-2xl p-5">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="text-3xl font-semibold mt-3">{value}</p>
          </div>
        ))}
      </div>

      <div className="relative mb-5">
        <Search size={18} className="absolute left-3 top-3 text-gray-500" />
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search driver by name, email or phone..."
          className="w-full bg-[#171817] border border-white/10 rounded-xl py-3 pl-10 pr-4 outline-none focus:border-[#C6F135]" />
      </div>

      {loading ? (
        <p className="text-gray-400 p-8">Loading drivers...</p>
      ) : filtered.length === 0 ? (
        <div className="bg-[#171817] rounded-2xl p-10 text-center text-gray-500">No active drivers found.</div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(driver => {
            const vehicle = getVehicle(driver);
            const activeShipment = getActiveShipment(driver);
            return (
              <div key={driver._id} className="bg-[#171817] border border-white/5 rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#C6F135]/10 flex items-center justify-center text-[#C6F135]">
                      <UserRound size={22} />
                    </div>
                    <div>
                      <h3 className="font-semibold">{driver.name}</h3>
                      <p className="text-xs text-gray-500 mt-1">Warehouse driver</p>
                    </div>
                  </div>
                  <span className={`text-xs px-3 py-1 rounded-full ${activeShipment ? "bg-yellow-500/10 text-yellow-400" : "bg-[#C6F135]/10 text-[#C6F135]"}`}>
                    {activeShipment ? "On delivery" : "Available"}
                  </span>
                </div>

                <div className="space-y-3 mt-6 text-sm">
                  <p className="flex items-center gap-3 text-gray-400 break-all">
                    <Mail size={15} className="text-gray-500 shrink-0" /> {driver.email}
                  </p>
                  <p className="flex items-center gap-3 text-gray-400">
                    <Phone size={15} className="text-gray-500 shrink-0" /> {driver.phone || "No phone number"}
                  </p>
                  <p className="flex items-center gap-3 text-gray-400">
                    <Truck size={15} className="text-gray-500 shrink-0" /> {vehicle?.registrationNumber || "No vehicle assigned"}
                  </p>
                </div>

                {activeShipment && (
                  <div className="mt-5 pt-4 border-t border-white/5">
                    <p className="text-xs text-gray-500">Current shipment</p>
                    <p className="text-sm text-[#C6F135] mt-1">{activeShipment.shipmentId}</p>
                    <p className="text-xs text-gray-500 mt-1">{activeShipment.status}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

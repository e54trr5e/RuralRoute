
import { useEffect, useState } from "react";
import { Truck, RefreshCw, Search, Plus, X } from "lucide-react";
import API from "../../utils/api";

const emptyForm = {
  vehicleId: "",
  registrationNumber: "",
  vehicleType: "Truck",
  capacityTons: "",
  fuelType: "Diesel",
  fuelCostPerKm: "",
  averageSpeedKmph: "",
  driver: "",
};

export default function WarehouseVehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [v, d] = await Promise.all([
        API.get("/vehicles"),
        API.get("/users/drivers"),
      ]);
      setVehicles(v.data?.vehicles || []);
      setDrivers(d.data?.drivers || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load fleet data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (v) => {
    setEditing(v);
    setForm({
      ...emptyForm,
      vehicleType: v.vehicleType || "Truck",
      capacityTons: v.capacityTons ?? "",
      fuelType: v.fuelType || "Diesel",
      fuelCostPerKm: v.fuelCostPerKm ?? "",
      averageSpeedKmph: v.averageSpeedKmph ?? "",
      driver: v.driver?._id || "",
    });
    setShowForm(true);
  };

  const saveVehicle = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const payload = {
          vehicleType: form.vehicleType,
          capacityTons: Number(form.capacityTons),
          fuelType: form.fuelType,
          fuelCostPerKm: Number(form.fuelCostPerKm || 0),
          averageSpeedKmph: Number(form.averageSpeedKmph || 0),
          driver: form.driver || null,
        };
        await API.put(`/vehicles/${editing._id}`, payload);
      } else {
        const payload = {
          vehicleId: form.vehicleId.trim(),
          registrationNumber: form.registrationNumber.trim(),
          vehicleType: form.vehicleType,
          capacityTons: Number(form.capacityTons),
          fuelType: form.fuelType,
          fuelCostPerKm: Number(form.fuelCostPerKm || 0),
          averageSpeedKmph: Number(form.averageSpeedKmph || 0),
          driver: form.driver || null,
        };
        await API.post("/vehicles", payload);
      }
      setShowForm(false);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Could not save vehicle.");
    } finally {
      setSaving(false);
    }
  };

  const filtered = vehicles.filter(v =>
    `${v.vehicleId} ${v.registrationNumber} ${v.vehicleType}`.toLowerCase().includes(search.toLowerCase())
  );

  const count = (status) => vehicles.filter(v => v.status === status).length;

  return (
    <div className="min-h-screen bg-[#0B0C0B] text-white p-6 lg:p-8">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <p className="text-sm text-gray-500 mb-1">Warehouse / Operations</p>
          <h1 className="text-3xl font-semibold">Fleet Management</h1>
          <p className="text-gray-500 mt-2">Manage vehicles assigned to your warehouse.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={loadData} className="p-3 rounded-xl bg-[#171817] border border-white/10"><RefreshCw size={18} /></button>
          <button onClick={openCreate} className="flex items-center gap-2 bg-[#C6F135] text-black font-semibold px-4 py-3 rounded-xl"><Plus size={18} /> Add vehicle</button>
        </div>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-7">
        {[
          ["Total vehicles", vehicles.length],
          ["Available", count("Available")],
          ["On delivery", count("On Delivery")],
          ["Maintenance", count("Maintenance")],
        ].map(([label, value]) => (
          <div key={label} className="bg-[#171817] border border-white/5 rounded-2xl p-5">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="text-3xl font-semibold mt-3">{value}</p>
          </div>
        ))}
      </div>

      {error && <p className="text-red-400 mb-4">{error}</p>}

      <div className="relative mb-5">
        <Search size={18} className="absolute left-3 top-3 text-gray-500" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search vehicle ID, registration or type..."
          className="w-full bg-[#171817] border border-white/10 rounded-xl py-3 pl-10 pr-4 outline-none focus:border-[#C6F135]" />
      </div>

      <div className="bg-[#171817] border border-white/5 rounded-2xl overflow-hidden">
        {loading ? <p className="p-8 text-gray-400">Loading vehicles...</p> :
          filtered.length === 0 ? <p className="p-8 text-gray-400">No vehicles found.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-sm text-left">
                <thead className="text-gray-500 border-b border-white/10">
                  <tr>{["Vehicle", "Type", "Capacity", "Driver", "Status", "Action"].map(x => <th key={x} className="px-5 py-4 font-medium">{x}</th>)}</tr>
                </thead>
                <tbody>
                  {filtered.map(v => (
                    <tr key={v._id} className="border-b border-white/5">
                      <td className="px-5 py-4"><p className="font-medium">{v.registrationNumber}</p><p className="text-xs text-gray-500 mt-1">{v.vehicleId}</p></td>
                      <td className="px-5 py-4">{v.vehicleType}</td>
                      <td className="px-5 py-4">{v.currentLoadTons || 0} / {v.capacityTons} tons</td>
                      <td className="px-5 py-4">{v.driver?.name || v.driverName || "Unassigned"}</td>
                      <td className="px-5 py-4"><span className="px-3 py-1 rounded-full bg-white/5 text-gray-300">{v.status}</span></td>
                      <td className="px-5 py-4"><button onClick={() => openEdit(v)} disabled={v.status === "On Delivery"} className="text-[#C6F135] disabled:text-gray-600">Edit</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={saveVehicle} className="w-full max-w-xl bg-[#171817] border border-white/10 rounded-2xl p-6 my-8">
            <div className="flex justify-between mb-6">
              <h2 className="text-xl font-semibold">{editing ? "Update vehicle" : "Register vehicle"}</h2>
              <button type="button" onClick={() => setShowForm(false)}><X /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {!editing && <>
                <Field label="Vehicle ID" value={form.vehicleId} onChange={v => setForm({...form, vehicleId:v})} />
                <Field label="Registration number" value={form.registrationNumber} onChange={v => setForm({...form, registrationNumber:v})} />
              </>}
              <div><label className="text-sm text-gray-400">Vehicle type</label><select value={form.vehicleType} onChange={e => setForm({...form, vehicleType:e.target.value})} className="field"><option>Truck</option><option>Van</option><option>Mini Truck</option><option>Pickup</option><option>Other</option></select></div>
              <Field label="Capacity (tons)" type="number" value={form.capacityTons} onChange={v => setForm({...form, capacityTons:v})} />
              <div><label className="text-sm text-gray-400">Fuel type</label><select value={form.fuelType} onChange={e => setForm({...form, fuelType:e.target.value})} className="field"><option>Diesel</option><option>Petrol</option><option>CNG</option><option>Electric</option><option>Hybrid</option></select></div>
              <Field label="Fuel cost / km" type="number" value={form.fuelCostPerKm} onChange={v => setForm({...form, fuelCostPerKm:v})} />
              <Field label="Average speed (km/h)" type="number" value={form.averageSpeedKmph} onChange={v => setForm({...form, averageSpeedKmph:v})} />
              <div className="sm:col-span-2"><label className="text-sm text-gray-400">Driver (optional)</label><select value={form.driver} onChange={e => setForm({...form, driver:e.target.value})} className="field"><option value="">No driver assigned</option>{drivers.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}</select></div>
            </div>
            <button disabled={saving} className="w-full mt-6 bg-[#C6F135] text-black font-semibold py-3 rounded-xl disabled:opacity-50">{saving ? "Saving..." : editing ? "Save changes" : "Register vehicle"}</button>
          </form>
        </div>
      )}
      <style>{`.field{display:block;width:100%;margin-top:8px;padding:12px;background:#0B0C0B;border:1px solid rgba(255,255,255,.1);border-radius:12px;color:white;outline:none}.field:focus{border-color:#C6F135}`}</style>
    </div>
  );
}

function Field({ label, value, onChange, type = "text" }) {
  return <div><label className="text-sm text-gray-400">{label}</label><input required type={type} min={type === "number" ? "0" : undefined} value={value} onChange={e => onChange(e.target.value)} className="field" /></div>;
}

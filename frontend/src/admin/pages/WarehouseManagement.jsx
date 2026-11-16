import { useEffect, useState } from "react";
import {
  Warehouse,
  Plus,
  Search,
  MapPin,
  Package,
  Users,
  Activity,
  RefreshCw,
  X,
  Building2,
  Map,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Pencil,
  Power,
} from "lucide-react";

import API from "../../utils/api";

const initialForm = {
  name: "",
  warehouseCode: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  latitude: "",
  longitude: "",
  capacityTons: "",
  status: "Active",
};

export default function WarehouseManagement() {
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [message, setMessage] = useState(null);
  const [form, setForm] = useState(initialForm);

  // ------------------------------------
  // FETCH WAREHOUSES
  // ------------------------------------

  const fetchWarehouses = async () => {
    try {
      setLoading(true);

      const response = await API.get("/warehouses");

      setWarehouses(response.data.warehouses || []);
    } catch (error) {
      console.error("Warehouse fetch error:", error);

      setMessage({
        type: "error",
        text: error.response?.data?.message || "Unable to load warehouses.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWarehouses();
  }, []);

  // ------------------------------------
  // FORM HANDLING
  // ------------------------------------

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openCreateForm = () => {
    setEditingWarehouse(null);
    setForm(initialForm);
    setShowForm(true);
    setMessage(null);
  };

  const openEditForm = (warehouse) => {
    setEditingWarehouse(warehouse);

    setForm({
      name: warehouse.name || "",
      warehouseCode: warehouse.warehouseCode || "",
      address: warehouse.address || "",
      city: warehouse.city || "",
      state: warehouse.state || "",
      country: warehouse.country || "India",
      latitude: warehouse.location?.coordinates?.[1] ?? "",
      longitude: warehouse.location?.coordinates?.[0] ?? "",
      capacityTons: warehouse.capacityTons ?? "",
      status: warehouse.status || "Active",
    });

    setShowForm(true);
    setMessage(null);
  };

  // ------------------------------------
  // CREATE / UPDATE WAREHOUSE
  // ------------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSubmitting(true);
    setMessage(null);

    try {
      const latitude = Number(form.latitude);
      const longitude = Number(form.longitude);
      const capacityTons = Number(form.capacityTons);

      if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
        throw new Error("Enter a valid latitude between -90 and 90.");
      }

      if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
        throw new Error("Enter a valid longitude between -180 and 180.");
      }

      if (!Number.isFinite(capacityTons) || capacityTons <= 0) {
        throw new Error("Capacity must be greater than zero.");
      }

      const payload = {
        name: form.name.trim(),
        warehouseCode: form.warehouseCode.trim().toUpperCase(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        country: form.country.trim(),
        location: {
          type: "Point",
          coordinates: [longitude, latitude],
        },
        capacityTons,
        status: form.status,
      };

      if (editingWarehouse) {
        await API.put(
          `/warehouses/${editingWarehouse._id || editingWarehouse.id}`,
          payload,
        );

        setMessage({
          type: "success",
          text: "Warehouse updated successfully.",
        });
      } else {
        await API.post("/warehouses", payload);

        setMessage({
          type: "success",
          text: "New warehouse created successfully.",
        });
      }

      setShowForm(false);
      setForm(initialForm);
      setEditingWarehouse(null);

      await fetchWarehouses();
    } catch (error) {
      console.error("Warehouse save error:", error);

      setMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          error.message ||
          "Unable to save warehouse.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // ------------------------------------
  // STATUS UPDATE
  // ------------------------------------

  const handleStatusToggle = async (warehouse) => {
    const newStatus = warehouse.status === "Active" ? "Inactive" : "Active";

    const confirmed = window.confirm(
      `Change ${warehouse.name} status to ${newStatus}?`,
    );

    if (!confirmed) return;

    try {
      await API.put(`/warehouses/${warehouse._id || warehouse.id}`, {
        status: newStatus,
      });

      setMessage({
        type: "success",
        text: `Warehouse marked ${newStatus}.`,
      });

      await fetchWarehouses();
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.response?.data?.message || "Unable to update warehouse status.",
      });
    }
  };

  // ------------------------------------
  // FILTERING
  // ------------------------------------

  const filteredWarehouses = warehouses.filter((warehouse) => {
    const query = search.toLowerCase();

    const matchesSearch =
      warehouse.name?.toLowerCase().includes(query) ||
      warehouse.warehouseCode?.toLowerCase().includes(query) ||
      warehouse.city?.toLowerCase().includes(query) ||
      warehouse.state?.toLowerCase().includes(query);

    const matchesStatus =
      statusFilter === "All" || warehouse.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // ------------------------------------
  // STATISTICS
  // ------------------------------------

  const totalWarehouses = warehouses.length;

  const activeWarehouses = warehouses.filter(
    (warehouse) => warehouse.status === "Active",
  ).length;

  const totalCapacity = warehouses.reduce(
    (total, warehouse) => total + Number(warehouse.capacityTons || 0),
    0,
  );

  const totalLoad = warehouses.reduce(
    (total, warehouse) => total + Number(warehouse.currentLoadTons || 0),
    0,
  );

  const formatNumber = (number) =>
    Number(number || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    });

  // ------------------------------------
  // UI
  // ------------------------------------

  return (
    <div className="min-h-screen bg-[#0B0C0B] p-5 text-white md:p-8">
      {/* HEADER */}

      <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-[#c6f135]">
            <Warehouse size={17} />
            <span className="font-semibold tracking-wider">ADMINISTRATION</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            Warehouse Management
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Manage warehouse locations, capacity and operations.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={fetchWarehouses}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#171817] px-4 py-3 text-sm font-semibold text-gray-300 transition hover:bg-[#242624]"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={openCreateForm}
            className="flex items-center gap-2 rounded-xl bg-[#c6f135] px-5 py-3 text-sm font-bold text-black transition hover:bg-[#d5ff42]"
          >
            <Plus size={19} />
            Add Warehouse
          </button>
        </div>
      </div>

      {/* ALERT MESSAGE */}

      {message && (
        <div
          className={`mb-6 flex items-center gap-3 rounded-xl border p-4 text-sm ${
            message.type === "success"
              ? "border-[#c6f135]/20 bg-[#c6f135]/10 text-[#c6f135]"
              : "border-red-500/20 bg-red-500/10 text-red-400"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 size={19} />
          ) : (
            <AlertCircle size={19} />
          )}

          <span>{message.text}</span>

          <button onClick={() => setMessage(null)} className="ml-auto">
            <X size={17} />
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Warehouses"
          value={totalWarehouses}
          subtitle="Registered locations"
          icon={Warehouse}
        />

        <StatCard
          title="Active Warehouses"
          value={activeWarehouses}
          subtitle="Currently operational"
          icon={Activity}
        />

        <StatCard
          title="Total Capacity"
          value={`${formatNumber(totalCapacity)} T`}
          subtitle="Combined storage capacity"
          icon={Package}
        />

        <StatCard
          title="Current Load"
          value={`${formatNumber(totalLoad)} T`}
          subtitle="Across all warehouses"
          icon={Building2}
        />
      </div>

      {/* WAREHOUSE TABLE */}

      <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#171817]">
        {/* TABLE HEADER */}

        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.07] p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-bold">Registered Warehouses</h2>

            <p className="mt-1 text-xs text-gray-500">
              View and manage all warehouse locations.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B0C0B] px-3">
              <Search size={17} className="text-gray-500" />

              <input
                type="text"
                placeholder="Search warehouses..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-transparent py-3 text-sm text-white outline-none placeholder:text-gray-600 sm:w-52"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#0B0C0B] px-4 py-3 text-sm text-white outline-none"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Under Maintenance">Under Maintenance</option>
            </select>
          </div>
        </div>

        {/* TABLE CONTENT */}

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-gray-400">
            <Loader2 className="animate-spin text-[#c6f135]" />
            Loading warehouses...
          </div>
        ) : filteredWarehouses.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
            <Warehouse size={42} className="mb-4 text-gray-600" />

            <h3 className="text-lg font-semibold">No warehouses found</h3>

            <p className="mt-2 max-w-sm text-sm text-gray-500">
              {warehouses.length === 0
                ? "Create your first warehouse to start managing rural logistics operations."
                : "Try changing your search or status filter."}
            </p>

            {warehouses.length === 0 && (
              <button
                onClick={openCreateForm}
                className="mt-5 rounded-xl bg-[#c6f135] px-5 py-3 text-sm font-bold text-black"
              >
                <Plus size={16} className="mr-2 inline" />
                Create First Warehouse
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="bg-[#101210] text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-6 py-4">Warehouse</th>
                  <th className="px-6 py-4">Location</th>
                  <th className="px-6 py-4">Manager</th>
                  <th className="px-6 py-4">Capacity</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/[0.06]">
                {filteredWarehouses.map((warehouse) => {
                  const load = Number(warehouse.currentLoadTons || 0);

                  const capacity = Number(warehouse.capacityTons || 0);

                  const percentage =
                    capacity > 0 ? Math.min((load / capacity) * 100, 100) : 0;

                  return (
                    <tr
                      key={warehouse._id || warehouse.id}
                      className="transition hover:bg-white/[0.02]"
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#c6f135]/10 text-[#c6f135]">
                            <Warehouse size={21} />
                          </div>

                          <div>
                            <p className="font-semibold text-white">
                              {warehouse.name}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              {warehouse.warehouseCode}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex items-start gap-2 text-sm text-gray-300">
                          <MapPin
                            size={16}
                            className="mt-0.5 shrink-0 text-[#c6f135]"
                          />

                          <div>
                            <p>
                              {warehouse.city}, {warehouse.state}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              {warehouse.country}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-5">
                        {warehouse.manager ? (
                          <div className="flex items-center gap-2">
                            <Users size={16} className="text-gray-500" />

                            <div>
                              <p className="text-sm text-white">
                                {warehouse.manager.name}
                              </p>

                              <p className="text-xs text-gray-500">
                                {warehouse.manager.email}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-500">
                            Not assigned
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-5">
                        <p className="text-sm font-semibold text-white">
                          {formatNumber(load)} / {formatNumber(capacity)} T
                        </p>

                        <div className="mt-2 h-1.5 w-28 overflow-hidden rounded-full bg-[#303330]">
                          <div
                            className="h-full rounded-full bg-[#c6f135]"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>

                        <p className="mt-1 text-xs text-gray-500">
                          {percentage.toFixed(1)}% utilized
                        </p>
                      </td>

                      <td className="px-6 py-5">
                        <StatusBadge status={warehouse.status} />
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEditForm(warehouse)}
                            title="Edit warehouse"
                            className="rounded-lg border border-white/10 p-2.5 text-gray-400 transition hover:border-[#c6f135]/30 hover:text-[#c6f135]"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            onClick={() => handleStatusToggle(warehouse)}
                            disabled={warehouse.status === "Under Maintenance"}
                            title="Activate / deactivate"
                            className="rounded-lg border border-white/10 p-2.5 text-gray-400 transition hover:border-red-500/30 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <Power size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-white/[0.07] px-6 py-4 text-xs text-gray-500">
          Showing {filteredWarehouses.length} of {warehouses.length} warehouses
        </div>
      </div>

      {/* CREATE / EDIT MODAL */}

      {showForm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/80 p-4 pl-[250px] backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[#171817] shadow-2xl">
            {" "}
            {/* MODAL HEADER */}
            <div className="flex items-center justify-between border-b border-white/[0.07] p-6">
              <div>
                <div className="mb-2 flex items-center gap-2 text-[#c6f135]">
                  <Warehouse size={19} />

                  <span className="text-xs font-bold tracking-wider">
                    WAREHOUSE CONFIGURATION
                  </span>
                </div>

                <h2 className="text-xl font-bold">
                  {editingWarehouse ? "Edit Warehouse" : "Create New Warehouse"}
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Enter warehouse details and operational capacity.
                </p>
              </div>

              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={21} />
              </button>
            </div>
            {/* FORM */}
            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <FormField label="Warehouse Name" required>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="e.g. Patiala Central Warehouse"
                    required
                    className="form-input"
                  />
                </FormField>

                <FormField label="Warehouse Code" required>
                  <input
                    name="warehouseCode"
                    value={form.warehouseCode}
                    onChange={handleChange}
                    placeholder="e.g. WH-PAT-002"
                    required
                    className="form-input uppercase"
                  />
                </FormField>

                <FormField label="Address" required>
                  <input
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Street / Area / Landmark"
                    required
                    className="form-input"
                  />
                </FormField>

                <FormField label="City" required>
                  <input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Enter city"
                    required
                    className="form-input"
                  />
                </FormField>

                <FormField label="State" required>
                  <input
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    placeholder="Enter state"
                    required
                    className="form-input"
                  />
                </FormField>

                <FormField label="Country" required>
                  <input
                    name="country"
                    value={form.country}
                    onChange={handleChange}
                    required
                    className="form-input"
                  />
                </FormField>

                <div className="md:col-span-2">
                  <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#c6f135]">
                    <Map size={17} />
                    MAP COORDINATES
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <FormField label="Latitude" required>
                      <input
                        type="number"
                        step="any"
                        name="latitude"
                        value={form.latitude}
                        onChange={handleChange}
                        placeholder="e.g. 30.3398"
                        required
                        className="form-input"
                      />
                    </FormField>

                    <FormField label="Longitude" required>
                      <input
                        type="number"
                        step="any"
                        name="longitude"
                        value={form.longitude}
                        onChange={handleChange}
                        placeholder="e.g. 76.3869"
                        required
                        className="form-input"
                      />
                    </FormField>
                  </div>

                  <p className="mt-2 text-xs text-gray-500">
                    Coordinates are used by the route optimization system.
                  </p>
                </div>

                <FormField label="Storage Capacity (Tons)" required>
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    name="capacityTons"
                    value={form.capacityTons}
                    onChange={handleChange}
                    placeholder="e.g. 100"
                    required
                    className="form-input"
                  />
                </FormField>

                <FormField label="Warehouse Status" required>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="form-input"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Under Maintenance">Under Maintenance</option>
                  </select>
                </FormField>
              </div>

              {/* FORM ACTIONS */}

              <div className="mt-8 flex flex-col-reverse justify-end gap-3 border-t border-white/[0.07] pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-white/10 px-6 py-3 text-sm font-semibold text-gray-300 transition hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#c6f135] px-7 py-3 text-sm font-bold text-black transition hover:bg-[#d5ff42] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus size={18} />
                      {editingWarehouse ? "Save Changes" : "Create Warehouse"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LOCAL INPUT STYLES */}

      <style>{`
        .form-input {
          width: 100%;
          margin-top: 8px;
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 10px;
          background: #0B0C0B;
          padding: 12px 14px;
          color: white;
          font-size: 14px;
          outline: none;
          transition: border-color 0.2s;
        }

        .form-input:focus {
          border-color: #c6f135;
        }

        .form-input::placeholder {
          color: #666;
        }

        .form-input option {
          background: #171817;
          color: white;
        }
      `}</style>
    </div>
  );
}

// ------------------------------------
// REUSABLE COMPONENTS
// ------------------------------------

function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#171817] p-5 transition hover:border-[#c6f135]/20">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-400">{title}</p>

          <h3 className="mt-3 text-2xl font-bold text-white">{value}</h3>

          <p className="mt-2 text-xs text-gray-500">{subtitle}</p>
        </div>

        <div className="rounded-xl bg-[#c6f135]/10 p-3 text-[#c6f135]">
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    Active: "bg-[#c6f135]/10 text-[#c6f135]",
    Inactive: "bg-gray-500/10 text-gray-400",
    "Under Maintenance": "bg-orange-500/10 text-orange-400",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
        styles[status] || styles.Inactive
      }`}
    >
      {status || "Unknown"}
    </span>
  );
}

function FormField({ label, required, children }) {
  return (
    <label className="block text-sm font-medium text-gray-300">
      {label}
      {required && <span className="ml-1 text-[#c6f135]">*</span>}
      {children}
    </label>
  );
}

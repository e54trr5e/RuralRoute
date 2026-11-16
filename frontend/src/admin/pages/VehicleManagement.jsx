
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Truck,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Fuel,
  Warehouse,
  Users,
  Gauge,
  Package,
  CheckCircle2,
  AlertCircle,
  Wrench,
  MapPin,
  ChevronDown,
} from "lucide-react";

// --------------------------------------------------
// API CONFIGURATION
// --------------------------------------------------

const API_BASE =
  (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(
    /\/$/,
    ""
  );

const initialForm = {
  vehicleId: "",
  registrationNumber: "",
  vehicleType: "Pickup",
  capacityTons: "1",
  currentLoadTons: "0",
  fuelType: "Diesel",
  fuelCostPerKm: "8",
  averageSpeedKmph: "35",
  status: "Available",
  warehouse: "",
  driver: "",
};

const vehicleTypes = [
  "Mini Truck",
  "Pickup",
  "Light Commercial Vehicle",
  "Medium Truck",
  "Heavy Truck",
];

const vehicleStatuses = [
  "Available",
  "On Delivery",
  "Maintenance",
  "Inactive",
];

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getId = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value._id || value.id || "";
};

const getErrorMessage = (error, fallback) => {
  return error?.message || fallback;
};

const getStatusStyle = (status) => {
  switch (status) {
    case "Available":
      return "bg-[#c6f135]/10 text-[#c6f135] border-[#c6f135]/20";

    case "On Delivery":
      return "bg-blue-500/10 text-blue-400 border-blue-500/20";

    case "Maintenance":
      return "bg-orange-500/10 text-orange-400 border-orange-500/20";

    case "Inactive":
      return "bg-gray-500/10 text-gray-400 border-gray-500/20";

    default:
      return "bg-gray-500/10 text-gray-400 border-gray-500/20";
  }
};

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function VehicleManagement() {
  const [vehicles, setVehicles] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [drivers, setDrivers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [form, setForm] = useState(initialForm);

  // ------------------------------------------------
  // API REQUEST HELPER
  // ------------------------------------------------

  const apiRequest = useCallback(async (endpoint, options = {}) => {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
      throw new Error(
        data.message || data.error || `Request failed (${response.status})`
      );
    }

    return data;
  }, []);

  // ------------------------------------------------
  // FETCH DATA
  // ------------------------------------------------

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [vehicleData, warehouseData, driverData] = await Promise.all([
        apiRequest("/vehicles"),
        apiRequest("/warehouses"),
        apiRequest("/users/managed"),
      ]);

      setVehicles(vehicleData.vehicles || []);
      setWarehouses(warehouseData.warehouses || []);
      setDrivers(
        (driverData.users || []).filter((user) => user.role === "driver")
      );
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to load vehicle management data. Please check your backend."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ------------------------------------------------
  // STATISTICS
  // ------------------------------------------------

  const stats = useMemo(() => {
    return {
      total: vehicles.length,
      available: vehicles.filter((v) => v.status === "Available").length,
      onDelivery: vehicles.filter((v) => v.status === "On Delivery").length,
      maintenance: vehicles.filter((v) => v.status === "Maintenance").length,
    };
  }, [vehicles]);

  // ------------------------------------------------
  // FILTER VEHICLES
  // ------------------------------------------------

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((vehicle) => {
      const query = search.toLowerCase();

      const matchesSearch =
        !query ||
        vehicle.vehicleId?.toLowerCase().includes(query) ||
        vehicle.registrationNumber?.toLowerCase().includes(query) ||
        vehicle.vehicleType?.toLowerCase().includes(query) ||
        vehicle.driverName?.toLowerCase().includes(query) ||
        vehicle.warehouse?.name?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" || vehicle.status === statusFilter;

      const matchesType =
        typeFilter === "All" || vehicle.vehicleType === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [vehicles, search, statusFilter, typeFilter]);

  // ------------------------------------------------
  // FORM HANDLING
  // ------------------------------------------------

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const openAddModal = () => {
    setEditingVehicle(null);
    setForm(initialForm);
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const openEditModal = (vehicle) => {
    setEditingVehicle(vehicle);

    setForm({
      vehicleId: vehicle.vehicleId || "",
      registrationNumber: vehicle.registrationNumber || "",
      vehicleType: vehicle.vehicleType || "Pickup",
      capacityTons: String(vehicle.capacityTons ?? 1),
      currentLoadTons: String(vehicle.currentLoadTons ?? 0),
      fuelType: vehicle.fuelType || "Diesel",
      fuelCostPerKm: String(vehicle.fuelCostPerKm ?? 8),
      averageSpeedKmph: String(vehicle.averageSpeedKmph ?? 35),
      status: vehicle.status || "Available",
      warehouse: getId(vehicle.warehouse),
      driver: getId(vehicle.driver),
    });

    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;

    setModalOpen(false);
    setEditingVehicle(null);
    setForm(initialForm);
  };

  // ------------------------------------------------
  // AVAILABLE DRIVERS FOR SELECTED WAREHOUSE
  // ------------------------------------------------

  const availableDrivers = useMemo(() => {
    const selectedWarehouse = form.warehouse;

    return drivers.filter((driver) => {
      const sameWarehouse =
        getId(driver.warehouse) === selectedWarehouse;

      const isActive = driver.isActive !== false;

      const alreadyAssigned = vehicles.some((vehicle) => {
        const assignedDriverId = getId(vehicle.driver);

        // Keep the current vehicle's driver selectable while editing.
        if (
          editingVehicle &&
          vehicle._id === editingVehicle._id
        ) {
          return false;
        }

        return assignedDriverId === driver._id;
      });

      return sameWarehouse && isActive && !alreadyAssigned;
    });
  }, [drivers, vehicles, form.warehouse, editingVehicle]);

  // ------------------------------------------------
  // CREATE / UPDATE VEHICLE
  // ------------------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.vehicleId.trim()) {
      setError("Vehicle ID is required.");
      return;
    }

    if (!form.registrationNumber.trim()) {
      setError("Registration number is required.");
      return;
    }

    if (!form.warehouse) {
      setError("Please select a warehouse.");
      return;
    }

    if (
      Number(form.capacityTons) <= 0 ||
      Number(form.currentLoadTons) < 0 ||
      Number(form.currentLoadTons) > Number(form.capacityTons)
    ) {
      setError("Please enter a valid vehicle capacity and current load.");
      return;
    }

    if (
      Number(form.fuelCostPerKm) < 0 ||
      Number(form.averageSpeedKmph) <= 0
    ) {
      setError("Please enter valid fuel cost and average speed values.");
      return;
    }

    if (
      form.driver &&
      !availableDrivers.some((driver) => driver._id === form.driver) &&
      form.driver !== getId(editingVehicle?.driver)
    ) {
      setError("The selected driver is no longer available.");
      return;
    }

    // A vehicle on delivery cannot have its protected fields changed.
    if (
      editingVehicle?.status === "On Delivery" &&
      (
        form.vehicleType !== editingVehicle.vehicleType ||
        Number(form.capacityTons) !== Number(editingVehicle.capacityTons) ||
        form.warehouse !== getId(editingVehicle.warehouse) ||
        form.driver !== getId(editingVehicle.driver)
      )
    ) {
      setError(
        "Vehicle type, capacity, warehouse and driver cannot be changed while the vehicle is on delivery."
      );
      return;
    }

    const payload = {
      vehicleId: form.vehicleId.trim(),
      registrationNumber: form.registrationNumber.trim().toUpperCase(),
      vehicleType: form.vehicleType,
      capacityTons: Number(form.capacityTons),
      currentLoadTons: Number(form.currentLoadTons),
      fuelType: form.fuelType,
      fuelCostPerKm: Number(form.fuelCostPerKm),
      averageSpeedKmph: Number(form.averageSpeedKmph),
      status: form.status,
      warehouse: form.warehouse,
      driver: form.driver || null,
    };

    setSubmitting(true);

    try {
      if (editingVehicle) {
        await apiRequest(`/vehicles/${editingVehicle._id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });

        setSuccess("Vehicle updated successfully.");
      } else {
        await apiRequest("/vehicles", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setSuccess("Vehicle registered successfully.");
      }

      setModalOpen(false);
      setEditingVehicle(null);
      setForm(initialForm);

      await fetchData();
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to save vehicle details.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ------------------------------------------------
  // DELETE VEHICLE
  // ------------------------------------------------

  const handleDelete = async (vehicle) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${vehicle.vehicleId} (${vehicle.registrationNumber})?`
    );

    if (!confirmed) return;

    setDeletingId(vehicle._id);
    setError("");
    setSuccess("");

    try {
      await apiRequest(`/vehicles/${vehicle._id}`, {
        method: "DELETE",
      });

      setSuccess(`${vehicle.vehicleId} deleted successfully.`);

      await fetchData();
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to delete vehicle. Vehicles on delivery cannot be deleted."
        )
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ------------------------------------------------
  // SMALL REUSABLE FORM FIELD
  // ------------------------------------------------

  const inputClass =
    "w-full rounded-xl border border-white/[0.08] bg-[#101210] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#c6f135]/60 focus:ring-1 focus:ring-[#c6f135]/20 disabled:cursor-not-allowed disabled:opacity-50";

  const labelClass =
    "mb-2 block text-sm font-medium text-gray-300";

  const isOnDelivery = editingVehicle?.status === "On Delivery";

  // ------------------------------------------------
  // LOADING SCREEN
  // ------------------------------------------------

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw
            size={30}
            className="animate-spin text-[#c6f135]"
          />
          <p className="text-sm text-gray-400">
            Loading fleet management...
          </p>
        </div>
      </div>
    );
  }

  // ------------------------------------------------
  // MAIN UI
  // ------------------------------------------------

  return (
    <div className="space-y-7 pb-10">

      {/* PAGE HEADER */}
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
            <span>Administration</span>
            <span>/</span>
            <span className="text-[#c6f135]">Vehicle Management</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-white">
            Vehicle Management
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Manage your fleet, vehicle availability and driver assignments.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={fetchData}
            className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#171817] px-4 py-3 text-sm font-semibold text-gray-300 transition hover:border-[#c6f135]/30 hover:text-white"
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center gap-2 rounded-xl bg-[#c6f135] px-5 py-3 text-sm font-bold text-black transition hover:bg-[#d4ff45]"
          >
            <Plus size={18} />
            Add Vehicle
          </button>
        </div>
      </div>

      {/* ALERTS */}
      {error && !modalOpen && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-[#c6f135]/20 bg-[#c6f135]/10 p-4 text-sm text-[#c6f135]">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess("")}
            className="ml-auto"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Total Vehicles"
          value={stats.total}
          icon={Truck}
          description="Registered fleet"
        />

        <StatCard
          title="Available"
          value={stats.available}
          icon={CheckCircle2}
          description="Ready for assignment"
          accent
        />

        <StatCard
          title="On Delivery"
          value={stats.onDelivery}
          icon={Package}
          description="Currently in operation"
        />

        <StatCard
          title="Maintenance"
          value={stats.maintenance}
          icon={Wrench}
          description="Under maintenance"
        />
      </div>

      {/* FILTERS */}
      <div className="rounded-2xl border border-white/[0.07] bg-[#171817] p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_190px_210px]">

          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vehicle ID, registration, driver or warehouse..."
              className={`${inputClass} pl-11`}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={inputClass}
          >
            <option value="All">All Statuses</option>
            {vehicleStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className={inputClass}
          >
            <option value="All">All Vehicle Types</option>
            {vehicleTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* VEHICLE DIRECTORY */}
      <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#171817]">

        <div className="flex flex-col justify-between gap-2 border-b border-white/[0.07] px-5 py-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-white">
              Fleet Directory
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              View and manage registered vehicles
            </p>
          </div>

          <span className="w-fit rounded-lg border border-white/[0.08] bg-[#101210] px-3 py-2 text-xs font-semibold text-gray-400">
            {filteredVehicles.length} Vehicles
          </span>
        </div>

        {filteredVehicles.length === 0 ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center px-5 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/[0.07] bg-[#101210]">
              <Truck size={30} className="text-gray-500" />
            </div>

            <h3 className="text-lg font-semibold text-white">
              {vehicles.length === 0
                ? "No vehicles registered yet"
                : "No matching vehicles"}
            </h3>

            <p className="mt-2 max-w-md text-sm text-gray-500">
              {vehicles.length === 0
                ? "Add your first vehicle to start managing your RuralRoute fleet."
                : "Try changing your search or filter settings."}
            </p>

            {vehicles.length === 0 && (
              <button
                type="button"
                onClick={openAddModal}
                className="mt-5 flex items-center gap-2 rounded-xl bg-[#c6f135] px-5 py-3 text-sm font-bold text-black hover:bg-[#d4ff45]"
              >
                <Plus size={17} />
                Register First Vehicle
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">

              <thead className="bg-[#101210]">
                <tr className="border-b border-white/[0.07] text-xs uppercase tracking-wider text-gray-500">
                  <th className="px-5 py-4 font-semibold">Vehicle</th>
                  <th className="px-5 py-4 font-semibold">Type / Capacity</th>
                  <th className="px-5 py-4 font-semibold">Driver</th>
                  <th className="px-5 py-4 font-semibold">Warehouse</th>
                  <th className="px-5 py-4 font-semibold">Fuel</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/[0.05]">
                {filteredVehicles.map((vehicle) => (
                  <tr
                    key={vehicle._id}
                    className="transition hover:bg-white/[0.02]"
                  >
                    {/* VEHICLE */}
                    <td className="px-5 py-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#c6f135]/15 bg-[#c6f135]/10">
                          <Truck
                            size={21}
                            className="text-[#c6f135]"
                          />
                        </div>

                        <div>
                          <p className="font-semibold text-white">
                            {vehicle.vehicleId}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {vehicle.registrationNumber}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* TYPE / CAPACITY */}
                    <td className="px-5 py-5">
                      <p className="text-sm font-medium text-white">
                        {vehicle.vehicleType}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {vehicle.currentLoadTons ?? 0} / {vehicle.capacityTons} Tons
                      </p>
                    </td>

                    {/* DRIVER */}
                    <td className="px-5 py-5">
                      <p className="text-sm text-white">
                        {vehicle.driver?.name ||
                          vehicle.driverName ||
                          "Unassigned"}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {vehicle.driver?.phone ||
                          vehicle.driverPhone ||
                          "No phone"}
                      </p>
                    </td>

                    {/* WAREHOUSE */}
                    <td className="px-5 py-5">
                      <div className="flex items-center gap-2">
                        <Warehouse
                          size={15}
                          className="text-gray-500"
                        />
                        <div>
                          <p className="text-sm text-white">
                            {vehicle.warehouse?.name || "Not assigned"}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {vehicle.warehouse?.city || ""}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* FUEL */}
                    <td className="px-5 py-5">
                      <p className="flex items-center gap-2 text-sm text-white">
                        <Fuel size={15} className="text-gray-500" />
                        {vehicle.fuelType}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        ₹{vehicle.fuelCostPerKm}/km
                      </p>
                    </td>

                    {/* STATUS */}
                    <td className="px-5 py-5">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusStyle(
                          vehicle.status
                        )}`}
                      >
                        {vehicle.status}
                      </span>
                    </td>

                    {/* ACTIONS */}
                    <td className="px-5 py-5">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(vehicle)}
                          title="Edit vehicle"
                          className="rounded-lg border border-white/[0.08] bg-[#101210] p-2.5 text-gray-400 transition hover:border-[#c6f135]/30 hover:text-[#c6f135]"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(vehicle)}
                          disabled={
                            deletingId === vehicle._id ||
                            vehicle.status === "On Delivery"
                          }
                          title={
                            vehicle.status === "On Delivery"
                              ? "Cannot delete a vehicle on delivery"
                              : "Delete vehicle"
                          }
                          className="rounded-lg border border-white/[0.08] bg-[#101210] p-2.5 text-gray-400 transition hover:border-red-500/30 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          {deletingId === vehicle._id ? (
                            <RefreshCw
                              size={16}
                              className="animate-spin"
                            />
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD / EDIT MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-white/[0.09] bg-[#171817] shadow-2xl">

            {/* MODAL HEADER */}
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-5 sm:px-7">
              <div>
                <h2 className="text-xl font-bold text-white">
                  {editingVehicle ? "Edit Vehicle" : "Register New Vehicle"}
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  {editingVehicle
                    ? "Update vehicle information and assignment."
                    : "Add a new vehicle to your logistics fleet."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg border border-white/[0.08] p-2 text-gray-400 transition hover:bg-white/[0.05] hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            {/* MODAL FORM */}
            <form onSubmit={handleSubmit}>
              <div className="max-h-[70vh] space-y-6 overflow-y-auto px-5 py-6 sm:px-7">

                {error && (
                  <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
                    <AlertCircle
                      size={18}
                      className="mt-0.5 shrink-0"
                    />
                    {error}
                  </div>
                )}

                {isOnDelivery && (
                  <div className="rounded-xl border border-blue-500/20 bg-blue-500/10 p-3 text-sm text-blue-300">
                    This vehicle is currently on delivery. Vehicle type,
                    capacity, warehouse and driver cannot be changed until
                    the delivery is complete.
                  </div>
                )}

                {/* VEHICLE DETAILS */}
                <section>
                  <div className="mb-4 flex items-center gap-2">
                    <Truck size={18} className="text-[#c6f135]" />
                    <h3 className="font-semibold text-white">
                      Vehicle Information
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                    <div>
                      <label className={labelClass}>
                        Vehicle ID *
                      </label>
                      <input
                        required
                        value={form.vehicleId}
                        onChange={(e) =>
                          updateForm("vehicleId", e.target.value.toUpperCase())
                        }
                        placeholder="e.g. RR-VEH-002"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Registration Number *
                      </label>
                      <input
                        required
                        value={form.registrationNumber}
                        onChange={(e) =>
                          updateForm(
                            "registrationNumber",
                            e.target.value.toUpperCase()
                          )
                        }
                        placeholder="e.g. PB11AB1234"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Vehicle Type *
                      </label>
                      <select
                        required
                        value={form.vehicleType}
                        disabled={isOnDelivery}
                        onChange={(e) =>
                          updateForm("vehicleType", e.target.value)
                        }
                        className={inputClass}
                      >
                        {vehicleTypes.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>
                        Capacity (Tons) *
                      </label>
                      <input
                        required
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={form.capacityTons}
                        disabled={isOnDelivery}
                        onChange={(e) =>
                          updateForm("capacityTons", e.target.value)
                        }
                        placeholder="e.g. 1"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Current Load (Tons)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.currentLoadTons}
                        onChange={(e) =>
                          updateForm("currentLoadTons", e.target.value)
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Vehicle Status
                      </label>
                      <select
                        value={form.status}
                        onChange={(e) =>
                          updateForm("status", e.target.value)
                        }
                        className={inputClass}
                      >
                        {vehicleStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </section>

                {/* FUEL DETAILS */}
                <section className="border-t border-white/[0.07] pt-6">
                  <div className="mb-4 flex items-center gap-2">
                    <Fuel size={18} className="text-[#c6f135]" />
                    <h3 className="font-semibold text-white">
                      Fuel & Performance
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                    <div>
                      <label className={labelClass}>
                        Fuel Type
                      </label>
                      <select
                        value={form.fuelType}
                        onChange={(e) =>
                          updateForm("fuelType", e.target.value)
                        }
                        className={inputClass}
                      >
                        <option value="Diesel">Diesel</option>
                        <option value="Petrol">Petrol</option>
                        <option value="CNG">CNG</option>
                        <option value="Electric">Electric</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>
                        Fuel Cost (₹/km)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={form.fuelCostPerKm}
                        onChange={(e) =>
                          updateForm("fuelCostPerKm", e.target.value)
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Average Speed (km/h)
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={form.averageSpeedKmph}
                        onChange={(e) =>
                          updateForm("averageSpeedKmph", e.target.value)
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>
                </section>

                {/* WAREHOUSE & DRIVER */}
                <section className="border-t border-white/[0.07] pt-6">
                  <div className="mb-4 flex items-center gap-2">
                    <Warehouse size={18} className="text-[#c6f135]" />
                    <h3 className="font-semibold text-white">
                      Warehouse & Driver Assignment
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                    <div>
                      <label className={labelClass}>
                        Warehouse *
                      </label>

                      <select
                        required
                        value={form.warehouse}
                        disabled={isOnDelivery}
                        onChange={(e) => {
                          updateForm("warehouse", e.target.value);
                          updateForm("driver", "");
                        }}
                        className={inputClass}
                      >
                        <option value="">Select Warehouse</option>

                        {warehouses
                          .filter((warehouse) => warehouse.status === "Active")
                          .map((warehouse) => (
                            <option
                              key={warehouse._id || warehouse.id}
                              value={warehouse._id || warehouse.id}
                            >
                              {warehouse.name} - {warehouse.city}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>
                        Assign Driver (Optional)
                      </label>

                      <select
                        value={form.driver}
                        disabled={isOnDelivery || !form.warehouse}
                        onChange={(e) =>
                          updateForm("driver", e.target.value)
                        }
                        className={inputClass}
                      >
                        <option value="">No Driver Assigned</option>

                        {editingVehicle?.driver &&
                          !availableDrivers.some(
                            (driver) =>
                              driver._id === getId(editingVehicle.driver)
                          ) && (
                            <option value={getId(editingVehicle.driver)}>
                              {editingVehicle.driver.name ||
                                editingVehicle.driverName}
                            </option>
                          )}

                        {availableDrivers.map((driver) => (
                          <option key={driver._id} value={driver._id}>
                            {driver.name} - {driver.phone || driver.email}
                          </option>
                        ))}
                      </select>

                      <p className="mt-2 text-xs text-gray-500">
                        Only active, unassigned drivers from the selected
                        warehouse are shown.
                      </p>
                    </div>
                  </div>
                </section>

              </div>

              {/* MODAL FOOTER */}
              <div className="flex flex-col-reverse justify-end gap-3 border-t border-white/[0.07] bg-[#121412] px-5 py-5 sm:flex-row sm:px-7">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="rounded-xl border border-white/[0.08] px-5 py-3 text-sm font-semibold text-gray-300 transition hover:bg-white/[0.05] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#c6f135] px-6 py-3 text-sm font-bold text-black transition hover:bg-[#d4ff45] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <RefreshCw size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={17} />
                      {editingVehicle ? "Save Changes" : "Register Vehicle"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// STATISTICS CARD
// --------------------------------------------------

function StatCard({
  title,
  value,
  icon: Icon,
  description,
  accent = false,
}) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#171817] p-5 transition hover:border-white/[0.12]">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-400">
            {title}
          </p>

          <h3
            className={`mt-3 text-3xl font-bold ${
              accent ? "text-[#c6f135]" : "text-white"
            }`}
          >
            {value}
          </h3>

          <p className="mt-2 text-xs text-gray-500">
            {description}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${
            accent
              ? "bg-[#c6f135]/10 text-[#c6f135]"
              : "bg-[#242624] text-gray-300"
          }`}
        >
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

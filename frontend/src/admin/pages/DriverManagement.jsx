
import { useEffect, useMemo, useState } from "react";
import {
  Truck,
  Search,
  RefreshCw,
  UserPlus,
  CheckCircle,
  XCircle,
  Loader2,
  Edit,
  Phone,
  Mail,
  ShieldCheck,
  X,
  Eye,
  EyeOff,
  User,
} from "lucide-react";

import API from "../../utils/api";

const initialForm = {
  name: "",
  email: "",
  password: "",
  phone: "",
  warehouseId: "",
};

export default function DriverManagement() {
  const [drivers, setDrivers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [assignmentSubmitting, setAssignmentSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [form, setForm] = useState(initialForm);
  const [editingDriver, setEditingDriver] = useState(null);

  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    warehouseId: "",
  });

  const [showPassword, setShowPassword] = useState(false);

  // Centralized vehicle assignment state
  const [assignmentDriverId, setAssignmentDriverId] = useState("");
  const [assignmentVehicleId, setAssignmentVehicleId] = useState("");

  // ==========================================
  // HELPERS
  // ==========================================

  const getDriverId = (driver) =>
    String(driver?._id || driver?.id || "");

  const getVehicleDriverId = (vehicle) =>
    String(vehicle?.driver?._id || vehicle?.driver || "");

  const getWarehouseId = (warehouse) => {
    if (!warehouse) return "";

    if (typeof warehouse === "string") {
      return warehouse;
    }

    return String(warehouse._id || warehouse.id || "");
  };

  const getDriverVehicle = (driver) => {
    const driverId = getDriverId(driver);

    return vehicles.find(
      (vehicle) => getVehicleDriverId(vehicle) === driverId
    );
  };

  // ==========================================
  // FETCH DATA
  // ==========================================

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        usersResponse,
        warehousesResponse,
        vehiclesResponse,
      ] = await Promise.all([
        API.get("/users/managed"),
        API.get("/warehouses"),
        API.get("/vehicles"),
      ]);

      const fetchedDrivers = (
        usersResponse.data.users || []
      ).filter((user) => user.role === "driver");

      setDrivers(fetchedDrivers);
      setWarehouses(warehousesResponse.data.warehouses || []);
      setVehicles(vehiclesResponse.data.vehicles || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load driver management data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ==========================================
  // DRIVER AND VEHICLE DERIVED DATA
  // ==========================================

  // Every driver without an assigned vehicle appears here.
  // Inactive drivers are displayed but cannot be selected.
  const unassignedDrivers = useMemo(() => {
    return drivers.filter((driver) => {
      const driverId = getDriverId(driver);

      const hasAssignedVehicle = vehicles.some(
        (vehicle) =>
          getVehicleDriverId(vehicle) === driverId
      );

      return !hasAssignedVehicle;
    });
  }, [drivers, vehicles]);

  const selectedAssignmentDriver = useMemo(
    () =>
      unassignedDrivers.find(
        (driver) =>
          getDriverId(driver) === assignmentDriverId
      ) || null,
    [unassignedDrivers, assignmentDriverId]
  );

  // Only show available, unassigned vehicles belonging
  // to the selected driver's warehouse.
  const eligibleVehicles = useMemo(() => {
    if (!selectedAssignmentDriver) return [];

    const driverWarehouseId = getWarehouseId(
      selectedAssignmentDriver.warehouse
    );

    if (!driverWarehouseId) return [];

    return vehicles.filter((vehicle) => {
      const vehicleWarehouseId = getWarehouseId(
        vehicle.warehouse
      );

      return (
        vehicle.status === "Available" &&
        !getVehicleDriverId(vehicle) &&
        vehicleWarehouseId === driverWarehouseId
      );
    });
  }, [vehicles, selectedAssignmentDriver]);

  const activeDrivers = drivers.filter(
    (driver) => driver.isActive
  );

  const assignedDrivers = drivers.filter((driver) =>
    vehicles.some(
      (vehicle) =>
        getVehicleDriverId(vehicle) === getDriverId(driver)
    )
  );

  const availableDriversCount = activeDrivers.filter(
    (driver) => !getDriverVehicle(driver)
  ).length;

  const activeWarehouses = warehouses.filter(
    (warehouse) => warehouse.status === "Active"
  );

  // ==========================================
  // FILTER DRIVERS
  // ==========================================

  const filteredDrivers = useMemo(() => {
    return drivers.filter((driver) => {
      const query = search.toLowerCase();

      const matchesSearch =
        driver.name?.toLowerCase().includes(query) ||
        driver.email?.toLowerCase().includes(query) ||
        driver.phone?.toLowerCase().includes(query) ||
        driver.warehouse?.name?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && driver.isActive) ||
        (statusFilter === "inactive" && !driver.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [drivers, search, statusFilter]);

  // ==========================================
  // CREATE DRIVER
  // ==========================================

  const handleInput = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleCreateDriver = async (event) => {
    event.preventDefault();

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const response = await API.post("/users/drivers", form);

      setSuccess(
        response.data.message ||
          "Driver account created successfully."
      );

      setForm(initialForm);
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create driver account."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ==========================================
  // EDIT DRIVER
  // ==========================================

  const openEditModal = (driver) => {
    setEditingDriver(driver);

    setEditForm({
      name: driver.name || "",
      phone: driver.phone || "",
      warehouseId: getWarehouseId(driver.warehouse),
    });

    setError("");
    setSuccess("");
  };

  const handleEditInput = (event) => {
    const { name, value } = event.target;

    setEditForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleUpdateDriver = async (event) => {
    event.preventDefault();

    if (!editingDriver) return;

    const driverId = getDriverId(editingDriver);

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const response = await API.put(
        `/users/managed/${driverId}`,
        editForm
      );

      setSuccess(
        response.data.message || "Driver updated successfully."
      );

      setEditingDriver(null);
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update driver."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ==========================================
  // ACTIVATE / DEACTIVATE DRIVER
  // ==========================================

  const handleStatusChange = async (driver) => {
    const action = driver.isActive ? "deactivate" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${driver.name}'s account?`
    );

    if (!confirmed) return;

    const driverId = getDriverId(driver);

    try {
      setUpdatingId(driverId);
      setError("");
      setSuccess("");

      await API.patch(`/users/managed/${driverId}/status`, {
        isActive: !driver.isActive,
      });

      setSuccess(
        `${driver.name}'s account ${
          action === "activate" ? "activated" : "deactivated"
        } successfully.`
      );

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update driver account status."
      );
    } finally {
      setUpdatingId("");
    }
  };

  // ==========================================
  // CENTRALIZED VEHICLE ASSIGNMENT
  // ==========================================

  const handleAssignmentDriverChange = (event) => {
    setAssignmentDriverId(event.target.value);
    setAssignmentVehicleId("");
    setError("");
    setSuccess("");
  };

  const handleAssignVehicle = async (event) => {
    event.preventDefault();

    if (!assignmentDriverId || !assignmentVehicleId) {
      setError("Please select both a driver and a vehicle.");
      return;
    }

    const selectedDriver = unassignedDrivers.find(
      (driver) =>
        getDriverId(driver) === assignmentDriverId
    );

    const selectedVehicle = vehicles.find(
      (vehicle) => vehicle._id === assignmentVehicleId
    );

    if (!selectedDriver) {
      setError(
        "This driver is no longer available for assignment. Please refresh."
      );
      return;
    }

    if (!selectedDriver.isActive) {
      setError("Inactive drivers cannot be assigned vehicles.");
      return;
    }

    if (getDriverVehicle(selectedDriver)) {
      setError(
        "This driver already has a vehicle assigned. Please refresh."
      );
      return;
    }

    if (
      !selectedVehicle ||
      selectedVehicle.status !== "Available" ||
      getVehicleDriverId(selectedVehicle)
    ) {
      setError(
        "This vehicle is no longer available. Please refresh and try again."
      );
      return;
    }

    const driverWarehouseId = getWarehouseId(
      selectedDriver.warehouse
    );

    const vehicleWarehouseId = getWarehouseId(
      selectedVehicle.warehouse
    );

    if (
      !driverWarehouseId ||
      driverWarehouseId !== vehicleWarehouseId
    ) {
      setError(
        "The selected vehicle does not belong to this driver's warehouse."
      );
      return;
    }

    try {
      setAssignmentSubmitting(true);
      setError("");
      setSuccess("");

      const response = await API.put(
        `/vehicles/${assignmentVehicleId}`,
        {
          driver: assignmentDriverId,
        }
      );

      setSuccess(
        response.data.message ||
          `Vehicle ${selectedVehicle.vehicleId} assigned to ${selectedDriver.name} successfully.`
      );

      setAssignmentDriverId("");
      setAssignmentVehicleId("");

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to assign vehicle."
      );
    } finally {
      setAssignmentSubmitting(false);
    }
  };

  // ==========================================
  // STYLING
  // ==========================================

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#101210] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#c6f135]";

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="min-h-screen space-y-7 bg-[#0B0C0B] p-6 text-white lg:p-8">

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-bold tracking-[3px] text-[#c6f135]">
            FLEET OPERATIONS
          </p>

          <h1 className="text-3xl font-bold tracking-tight">
            Driver Management
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Manage driver accounts, warehouse assignments and vehicle allocation.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#171817] px-4 py-3 text-sm font-semibold text-gray-300 transition hover:border-[#c6f135]/40 hover:text-[#c6f135] disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <XCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-[#c6f135]/20 bg-[#c6f135]/10 p-4 text-sm text-[#c6f135]">
          <CheckCircle size={18} />
          {success}
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Drivers",
            value: drivers.length,
            icon: Truck,
          },
          {
            label: "Active Drivers",
            value: activeDrivers.length,
            icon: ShieldCheck,
          },
          {
            label: "Vehicle Assigned",
            value: assignedDrivers.length,
            icon: CheckCircle,
          },
          {
            label: "Available Drivers",
            value: availableDriversCount,
            icon: UserPlus,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-white/[0.07] bg-[#171817] p-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">
                  {stat.label}
                </p>

                <h2 className="mt-3 text-3xl font-bold">
                  {stat.value}
                </h2>
              </div>

              <div className="rounded-xl bg-[#c6f135]/10 p-3 text-[#c6f135]">
                <stat.icon size={23} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create Driver */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#171817] p-5 sm:p-7">
        <div className="mb-6">
          <p className="text-xs font-bold tracking-[2px] text-[#c6f135]">
            DRIVER ONBOARDING
          </p>

          <h2 className="mt-2 text-xl font-bold">
            Add New Driver
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            Create a driver login and assign their warehouse.
          </p>
        </div>

        <form onSubmit={handleCreateDriver} className="space-y-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Full Name *
              </label>

              <input
                name="name"
                value={form.name}
                onChange={handleInput}
                placeholder="Enter driver's full name"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Email Address *
              </label>

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleInput}
                placeholder="driver@example.com"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Phone Number
              </label>

              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleInput}
                placeholder="Enter phone number"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Password *
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={handleInput}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  className={`${inputClass} pr-12`}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Assign Warehouse *
              </label>

              <select
                name="warehouseId"
                value={form.warehouseId}
                onChange={handleInput}
                className={inputClass}
                required
              >
                <option value="">Select a warehouse</option>

                {activeWarehouses.map((warehouse) => (
                  <option key={warehouse._id} value={warehouse._id}>
                    {warehouse.name} ({warehouse.warehouseCode})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end border-t border-white/[0.07] pt-5">
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#c6f135] px-6 py-3 text-sm font-bold text-black transition hover:bg-[#d6ff45] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <UserPlus size={18} />
              )}

              {submitting ? "Creating..." : "Create Driver"}
            </button>
          </div>
        </form>
      </section>

      {/* CENTRALIZED VEHICLE ASSIGNMENT */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#171817] p-5 sm:p-7">
        <div className="mb-6">
          <p className="text-xs font-bold tracking-[2px] text-[#c6f135]">
            FLEET ALLOCATION
          </p>

          <h2 className="mt-2 text-xl font-bold">
            Assign Vehicle to Driver
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            Select an unassigned driver and allocate an available vehicle from their warehouse.
          </p>
        </div>

        <form onSubmit={handleAssignVehicle} className="space-y-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

            {/* Driver Dropdown */}
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                <User size={16} className="text-[#c6f135]" />
                Select Driver *
              </label>

              <select
                value={assignmentDriverId}
                onChange={handleAssignmentDriverChange}
                className={inputClass}
                required
              >
                <option value="">Select an unassigned driver</option>

                {unassignedDrivers.map((driver) => (
                  <option
                    key={getDriverId(driver)}
                    value={getDriverId(driver)}
                    disabled={!driver.isActive}
                  >
                    {driver.name}
                    {" — "}
                    {driver.email}
                    {!driver.isActive ? " (Inactive)" : ""}
                  </option>
                ))}
              </select>

              {unassignedDrivers.length === 0 && (
                <p className="mt-2 text-xs text-amber-400">
                  All driver accounts already have a vehicle assigned, or no drivers have been created.
                </p>
              )}

              {selectedAssignmentDriver && (
                <p className="mt-2 text-xs text-gray-500">
                  Warehouse:{" "}
                  {selectedAssignmentDriver.warehouse?.name ||
                    "Not assigned"}
                </p>
              )}
            </div>

            {/* Vehicle Dropdown */}
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                <Truck size={16} className="text-[#c6f135]" />
                Select Available Vehicle *
              </label>

              <select
                value={assignmentVehicleId}
                onChange={(event) =>
                  setAssignmentVehicleId(event.target.value)
                }
                className={inputClass}
                disabled={!selectedAssignmentDriver}
                required
              >
                <option value="">Select an available vehicle</option>

                {eligibleVehicles.map((vehicle) => (
                  <option key={vehicle._id} value={vehicle._id}>
                    {vehicle.vehicleId} — {vehicle.registrationNumber}
                    {" ("}
                    {vehicle.capacityTons} Tons
                    {")"}
                  </option>
                ))}
              </select>

              {selectedAssignmentDriver &&
                !getWarehouseId(selectedAssignmentDriver.warehouse) && (
                  <p className="mt-2 text-xs text-amber-400">
                    This driver has no warehouse assigned. Edit the driver account and assign a warehouse first.
                  </p>
                )}

              {selectedAssignmentDriver &&
                getWarehouseId(selectedAssignmentDriver.warehouse) &&
                eligibleVehicles.length === 0 && (
                  <p className="mt-2 text-xs text-amber-400">
                    No available unassigned vehicles found in this driver's warehouse.
                  </p>
                )}
            </div>
          </div>

          {/* Assignment Preview */}
          {selectedAssignmentDriver && (
            <div className="rounded-xl border border-white/[0.07] bg-[#101210] p-4">
              <p className="mb-3 text-xs font-bold tracking-wider text-gray-500">
                ASSIGNMENT DETAILS
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-gray-500">Driver</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {selectedAssignmentDriver.name}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Warehouse</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {selectedAssignmentDriver.warehouse?.name ||
                      "Not assigned"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Available Vehicles</p>
                  <p className="mt-1 text-sm font-semibold text-[#c6f135]">
                    {eligibleVehicles.length}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col justify-between gap-4 border-t border-white/[0.07] pt-5 sm:flex-row sm:items-center">
            <p className="max-w-xl text-xs leading-5 text-gray-500">
              Drivers already assigned to a vehicle are automatically excluded.
              Vehicles on delivery, under maintenance, inactive, or already assigned
              cannot be selected.
            </p>

            <button
              type="submit"
              disabled={
                assignmentSubmitting ||
                !assignmentDriverId ||
                !assignmentVehicleId ||
                eligibleVehicles.length === 0 ||
                !selectedAssignmentDriver?.isActive
              }
              className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#c6f135] px-6 py-3 text-sm font-bold text-black transition hover:bg-[#d6ff45] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {assignmentSubmitting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Truck size={18} />
              )}

              {assignmentSubmitting ? "Assigning..." : "Assign Vehicle"}
            </button>
          </div>
        </form>
      </section>

      {/* Driver Directory */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#171817] p-5 sm:p-7">
        <div className="mb-6">
          <p className="text-xs font-bold tracking-[2px] text-[#c6f135]">
            DRIVER DIRECTORY
          </p>

          <h2 className="mt-2 text-xl font-bold">
            All Drivers
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            View driver details, account status and vehicle assignments.
          </p>
        </div>

        {/* Search and filters */}
        <div className="mb-6 flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, email, phone or warehouse..."
              className={`${inputClass} pl-11`}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className={`${inputClass} lg:w-52`}
          >
            <option value="all">All Drivers</option>
            <option value="active">Active Drivers</option>
            <option value="inactive">Inactive Drivers</option>
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-16 text-[#c6f135]">
            <Loader2 size={30} className="animate-spin" />
          </div>
        ) : filteredDrivers.length === 0 ? (
          <div className="py-16 text-center">
            <Truck
              size={36}
              className="mx-auto mb-3 text-gray-600"
            />

            <p className="font-semibold text-gray-300">
              No drivers found
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Try changing your filters or create a driver account.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-500">
                  <th className="px-4 py-4">Driver</th>
                  <th className="px-4 py-4">Warehouse</th>
                  <th className="px-4 py-4">Vehicle</th>
                  <th className="px-4 py-4">Availability</th>
                  <th className="px-4 py-4">Account</th>
                  <th className="px-4 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredDrivers.map((driver) => {
                  const driverId = getDriverId(driver);
                  const vehicle = getDriverVehicle(driver);

                  const availability = !driver.isActive
                    ? "Inactive"
                    : vehicle?.status === "On Delivery"
                      ? "On Delivery"
                      : vehicle
                        ? "Vehicle Assigned"
                        : "Unassigned";

                  return (
                    <tr
                      key={driverId}
                      className="border-b border-white/[0.05] transition hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-5">
                        <p className="font-semibold text-white">
                          {driver.name}
                        </p>

                        <p className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                          <Mail size={12} />
                          {driver.email}
                        </p>

                        <p className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                          <Phone size={12} />
                          {driver.phone || "No phone number"}
                        </p>
                      </td>

                      <td className="px-4 py-5">
                        <p className="text-sm text-gray-300">
                          {driver.warehouse?.name || "Not assigned"}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {driver.warehouse?.warehouseCode || ""}
                        </p>
                      </td>

                      <td className="px-4 py-5">
                        {vehicle ? (
                          <>
                            <p className="text-sm font-semibold text-gray-200">
                              {vehicle.vehicleId}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              {vehicle.registrationNumber}
                            </p>
                          </>
                        ) : (
                          <span className="text-sm text-gray-500">
                            No vehicle assigned
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-5">
                        <span
                          className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                            availability === "On Delivery"
                              ? "bg-blue-500/10 text-blue-400"
                              : availability === "Vehicle Assigned"
                                ? "bg-[#c6f135]/10 text-[#c6f135]"
                                : availability === "Inactive"
                                  ? "bg-red-500/10 text-red-400"
                                  : "bg-white/5 text-gray-400"
                          }`}
                        >
                          {availability}
                        </span>
                      </td>

                      <td className="px-4 py-5">
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                            driver.isActive
                              ? "bg-[#c6f135]/10 text-[#c6f135]"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          {driver.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-4 py-5">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(driver)}
                            className="rounded-lg border border-white/10 p-2.5 text-gray-400 transition hover:border-[#c6f135]/30 hover:text-[#c6f135]"
                            title="Edit driver"
                          >
                            <Edit size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleStatusChange(driver)}
                            disabled={updatingId === driverId}
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                              driver.isActive
                                ? "border-red-500/20 text-red-400 hover:bg-red-500/10"
                                : "border-[#c6f135]/20 text-[#c6f135] hover:bg-[#c6f135]/10"
                            }`}
                          >
                            {updatingId === driverId
                              ? "Updating..."
                              : driver.isActive
                                ? "Deactivate"
                                : "Activate"}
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
      </section>

      {/* Edit Driver Modal */}
      {editingDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg rounded-2xl border border-white/10 bg-[#171817] p-6 shadow-2xl">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-xs font-bold tracking-[2px] text-[#c6f135]">
                  DRIVER SETTINGS
                </p>

                <h2 className="mt-2 text-xl font-bold">
                  Edit Driver
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Update driver details and warehouse assignment.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditingDriver(null)}
                className="rounded-lg p-2 text-gray-400 hover:bg-white/5 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateDriver} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Full Name *
                </label>

                <input
                  name="name"
                  value={editForm.name}
                  onChange={handleEditInput}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Phone Number
                </label>

                <input
                  name="phone"
                  value={editForm.phone}
                  onChange={handleEditInput}
                  className={inputClass}
                  placeholder="Enter phone number"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Warehouse *
                </label>

                <select
                  name="warehouseId"
                  value={editForm.warehouseId}
                  onChange={handleEditInput}
                  className={inputClass}
                  required
                >
                  <option value="">Select warehouse</option>

                  {activeWarehouses.map((warehouse) => (
                    <option key={warehouse._id} value={warehouse._id}>
                      {warehouse.name} ({warehouse.warehouseCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={() => setEditingDriver(null)}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-gray-300 hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 rounded-xl bg-[#c6f135] px-5 py-3 text-sm font-bold text-black hover:bg-[#d6ff45] disabled:opacity-50"
                >
                  {submitting && (
                    <Loader2 size={16} className="animate-spin" />
                  )}

                  {submitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


import { useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  Warehouse,
  Truck,
  Search,
  RefreshCw,
  CheckCircle,
  XCircle,
  ShieldCheck,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";

import API from "../../utils/api";

const initialForm = {
  name: "",
  email: "",
  password: "",
  phone: "",
  warehouseId: "",
};

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [activeTab, setActiveTab] = useState("warehouse_manager");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState(initialForm);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [usersResponse, warehousesResponse] = await Promise.all([
        API.get("/users/managed"),
        API.get("/warehouses"),
      ]);

      setUsers(usersResponse.data.users || []);
      setWarehouses(warehousesResponse.data.warehouses || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load user management data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const managers = users.filter(
    (user) => user.role === "warehouse_manager"
  );

  const drivers = users.filter(
    (user) => user.role === "driver"
  );

  const activeUsers = users.filter((user) => user.isActive);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.name?.toLowerCase().includes(search.toLowerCase()) ||
        user.email?.toLowerCase().includes(search.toLowerCase()) ||
        user.warehouse?.name?.toLowerCase().includes(search.toLowerCase());

      const matchesRole =
        roleFilter === "all" || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const handleInput = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleCreateUser = async (event) => {
    event.preventDefault();

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const endpoint =
        activeTab === "warehouse_manager"
          ? "/users/warehouse-managers"
          : "/users/drivers";

      const response = await API.post(endpoint, form);

      setSuccess(response.data.message || "Account created successfully.");

      setForm(initialForm);

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create account."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (user) => {
    const action = user.isActive ? "deactivate" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${user.name}'s account?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(user._id || user.id);
      setError("");
      setSuccess("");

      await API.patch(
        `/users/managed/${user._id || user.id}/status`,
        { isActive: !user.isActive }
      );

      setSuccess(
        `${user.name}'s account ${action}d successfully.`
      );

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update account status."
      );
    } finally {
      setUpdatingId("");
    }
  };

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#101210] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#c6f135]";

  const selectedWarehouse = warehouses.find(
    (warehouse) => warehouse._id === form.warehouseId
  );

  return (
    <div className="min-h-screen space-y-7 bg-[#0B0C0B] p-6 text-white lg:p-8">

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-bold tracking-[3px] text-[#c6f135]">
            ADMINISTRATION
          </p>

          <h1 className="text-3xl font-bold tracking-tight">
            User Management
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Create and manage warehouse managers and delivery drivers.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#171817] px-4 py-3 text-sm font-semibold text-gray-300 transition hover:border-[#c6f135]/40 hover:text-[#c6f135] disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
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
            label: "Total Managed Users",
            value: users.length,
            icon: Users,
          },
          {
            label: "Warehouse Managers",
            value: managers.length,
            icon: Warehouse,
          },
          {
            label: "Drivers",
            value: drivers.length,
            icon: Truck,
          },
          {
            label: "Active Accounts",
            value: activeUsers.length,
            icon: ShieldCheck,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-white/[0.07] bg-[#171817] p-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">{stat.label}</p>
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

      {/* Create Account */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#171817] p-5 sm:p-7">
        <div className="mb-6">
          <p className="text-xs font-bold tracking-[2px] text-[#c6f135]">
            ACCOUNT CREATION
          </p>

          <h2 className="mt-2 text-xl font-bold">
            Create New Account
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            Assign employees to their respective warehouses.
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-7 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveTab("warehouse_manager");
              setForm(initialForm);
              setError("");
              setSuccess("");
            }}
            className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
              activeTab === "warehouse_manager"
                ? "bg-[#c6f135] text-black"
                : "border border-white/10 bg-[#101210] text-gray-400 hover:text-white"
            }`}
          >
            <Warehouse size={17} />
            Warehouse Manager
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("driver");
              setForm(initialForm);
              setError("");
              setSuccess("");
            }}
            className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
              activeTab === "driver"
                ? "bg-[#c6f135] text-black"
                : "border border-white/10 bg-[#101210] text-gray-400 hover:text-white"
            }`}
          >
            <Truck size={17} />
            Driver
          </button>
        </div>

        <form onSubmit={handleCreateUser} className="space-y-5">

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Full Name *
              </label>

              <input
                name="name"
                value={form.name}
                onChange={handleInput}
                placeholder="Enter full name"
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
                placeholder="example@ruralroute.com"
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
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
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

                {warehouses
                  .filter((warehouse) => {
                    if (warehouse.status !== "Active") return false;

                    if (activeTab === "warehouse_manager") {
                      return !warehouse.manager;
                    }

                    return true;
                  })
                  .map((warehouse) => (
                    <option key={warehouse._id} value={warehouse._id}>
                      {warehouse.name} ({warehouse.warehouseCode})
                    </option>
                  ))}
              </select>

              {selectedWarehouse && (
                <p className="mt-2 text-xs text-gray-500">
                  Selected: {selectedWarehouse.name} · {selectedWarehouse.city}
                </p>
              )}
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

              {submitting ? "Creating..." : "Create Account"}
            </button>
          </div>
        </form>
      </section>

      {/* User List */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#171817] p-5 sm:p-7">

        <div className="mb-6">
          <p className="text-xs font-bold tracking-[2px] text-[#c6f135]">
            ACCOUNT DIRECTORY
          </p>

          <h2 className="mt-2 text-xl font-bold">
            Managed Users
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            View and manage all warehouse managers and drivers.
          </p>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-col gap-3 lg:flex-row">

          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, email or warehouse..."
              className={`${inputClass} pl-11`}
            />
          </div>

          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            className={`${inputClass} lg:w-56`}
          >
            <option value="all">All Roles</option>
            <option value="warehouse_manager">Warehouse Managers</option>
            <option value="driver">Drivers</option>
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-16 text-[#c6f135]">
            <Loader2 size={30} className="animate-spin" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center">
            <Users size={36} className="mx-auto mb-3 text-gray-600" />

            <p className="font-semibold text-gray-300">
              No users found
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Try changing your filters or create a new account.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-500">
                  <th className="px-4 py-4">User</th>
                  <th className="px-4 py-4">Role</th>
                  <th className="px-4 py-4">Warehouse</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((user) => {
                  const userId = user._id || user.id;

                  return (
                    <tr
                      key={userId}
                      className="border-b border-white/[0.05] transition hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-5">
                        <p className="font-semibold text-white">
                          {user.name}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {user.email}
                        </p>

                        {user.phone && (
                          <p className="mt-1 text-xs text-gray-600">
                            {user.phone}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-5">
                        <span className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#101210] px-3 py-2 text-xs font-medium text-gray-300">
                          {user.role === "driver" ? (
                            <Truck size={14} />
                          ) : (
                            <Warehouse size={14} />
                          )}

                          {user.role === "driver" ? "Driver" : "Warehouse Manager"}
                        </span>
                      </td>

                      <td className="px-4 py-5">
                        <p className="text-sm text-gray-300">
                          {user.warehouse?.name || "Not assigned"}
                        </p>

                        {user.warehouse?.warehouseCode && (
                          <p className="mt-1 text-xs text-gray-500">
                            {user.warehouse.warehouseCode}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-5">
                        <span
                          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                            user.isActive
                              ? "bg-[#c6f135]/10 text-[#c6f135]"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              user.isActive ? "bg-[#c6f135]" : "bg-red-400"
                            }`}
                          />

                          {user.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-4 py-5 text-right">
                        <button
                          type="button"
                          onClick={() => handleStatusChange(user)}
                          disabled={updatingId === userId}
                          className={`rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                            user.isActive
                              ? "border border-red-500/20 text-red-400 hover:bg-red-500/10"
                              : "border border-[#c6f135]/20 text-[#c6f135] hover:bg-[#c6f135]/10"
                          }`}
                        >
                          {updatingId === userId
                            ? "Updating..."
                            : user.isActive
                              ? "Deactivate"
                              : "Activate"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

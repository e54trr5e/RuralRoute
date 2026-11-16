
import { useEffect, useState } from "react";
import {
  Settings, UserRound, Warehouse, Save, RefreshCw,
  MapPin, Mail, Phone, CheckCircle
} from "lucide-react";
import API from "../../utils/api";

export default function WarehouseSettings() {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    role: "",
    warehouse: null,
  });

  const [form, setForm] = useState({
    name: "",
    phone: "",
    location: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const loadProfile = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await API.get("/users/profile");
      const user = response.data?.user;

      if (!user) {
        throw new Error("Profile information was not returned.");
      }

      setProfile(user);
      setForm({
        name: user.name || "",
        phone: user.phone || "",
        location: user.location || "",
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load profile."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess("");
    setError("");

    try {
      const response = await API.put("/users/profile", {
        name: form.name.trim(),
        phone: form.phone.trim(),
        location: form.location.trim(),
      });

      const updatedUser = response.data?.user;

      if (updatedUser) {
        setProfile((prev) => ({ ...prev, ...updatedUser }));
        setForm({
          name: updatedUser.name || form.name,
          phone: updatedUser.phone || form.phone,
          location: updatedUser.location || form.location,
        });
      } else {
        await loadProfile();
      }

      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const warehouse = profile.warehouse;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0C0B] text-gray-400 p-8">
        Loading settings...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0C0B] text-white p-6 lg:p-8">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <p className="text-sm text-gray-500 mb-1">
            Warehouse / Account
          </p>
          <h1 className="text-3xl font-semibold">Settings</h1>
          <p className="text-gray-500 mt-2">
            Manage your account and warehouse information.
          </p>
        </div>

        <button
          onClick={loadProfile}
          className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#171817] border border-white/10 hover:border-[#C6F135]/50"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {success && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#C6F135]/20 bg-[#C6F135]/10 p-4 text-sm text-[#C6F135]">
          <CheckCircle size={18} />
          {success}
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="grid xl:grid-cols-[1.3fr_0.7fr] gap-6">
        {/* Profile settings */}
        <section className="bg-[#171817] border border-white/5 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-7">
            <div className="w-11 h-11 rounded-xl bg-[#C6F135]/10 flex items-center justify-center text-[#C6F135]">
              <UserRound size={21} />
            </div>
            <div>
              <h2 className="font-semibold text-lg">Personal information</h2>
              <p className="text-sm text-gray-500">
                Update your account details.
              </p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-5">
            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Full name
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                className="settings-input"
                placeholder="Enter your name"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Email address
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-4 top-3.5 text-gray-500"
                />
                <input
                  value={profile.email || ""}
                  disabled
                  className="settings-input pl-11 opacity-60 cursor-not-allowed"
                />
              </div>
              <p className="text-xs text-gray-600 mt-2">
                Email cannot be changed from this page.
              </p>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Phone number
              </label>
              <div className="relative">
                <Phone
                  size={17}
                  className="absolute left-4 top-3.5 text-gray-500"
                />
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  className="settings-input pl-11"
                  placeholder="Enter phone number"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Location
              </label>
              <div className="relative">
                <MapPin
                  size={17}
                  className="absolute left-4 top-3.5 text-gray-500"
                />
                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  className="settings-input pl-11"
                  placeholder="Enter your location"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 bg-[#C6F135] text-black font-semibold rounded-xl px-6 py-3 hover:bg-[#d4ff43] disabled:opacity-50"
            >
              <Save size={17} />
              {saving ? "Saving..." : "Save changes"}
            </button>
          </form>
        </section>

        {/* Warehouse information */}
        <section className="bg-[#171817] border border-white/5 rounded-2xl p-6 h-fit">
          <div className="flex items-center gap-3 mb-7">
            <div className="w-11 h-11 rounded-xl bg-[#C6F135]/10 flex items-center justify-center text-[#C6F135]">
              <Warehouse size={21} />
            </div>
            <div>
              <h2 className="font-semibold text-lg">Warehouse information</h2>
              <p className="text-sm text-gray-500">
                Your assigned warehouse.
              </p>
            </div>
          </div>

          {warehouse ? (
            <div className="space-y-5">
              <div>
                <p className="text-xs text-gray-500 mb-1">Warehouse name</p>
                <p className="font-medium">{warehouse.name || "Not available"}</p>
              </div>

              <div>
                <p className="text-xs text-gray-500 mb-1">Warehouse code</p>
                <p className="font-medium">{warehouse.warehouseCode || "Not available"}</p>
              </div>

              <div>
                <p className="text-xs text-gray-500 mb-1">Address</p>
                <p className="font-medium">
                  {[
                    warehouse.address,
                    warehouse.city,
                    warehouse.state,
                    warehouse.country,
                  ].filter(Boolean).join(", ") || "Not available"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500 mb-1">Capacity</p>
                <p className="font-medium">
                  {warehouse.capacityTons ?? "—"} tons
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500 mb-1">Current load</p>
                <p className="font-medium">
                  {warehouse.currentLoadTons ?? "—"} tons
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500 mb-1">Warehouse status</p>
                <span className="inline-block mt-1 px-3 py-1 rounded-full text-xs bg-[#C6F135]/10 text-[#C6F135]">
                  {warehouse.status || "Unknown"}
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-[#0B0C0B] rounded-xl p-4">
              <p className="text-sm text-gray-400">
                No warehouse information is currently linked to your profile.
              </p>
            </div>
          )}
        </section>
      </div>

      <div className="mt-6 bg-[#171817] border border-white/5 rounded-2xl p-6">
        <div className="flex items-center gap-3">
          <Settings className="text-[#C6F135]" size={20} />
          <h2 className="font-semibold">Account information</h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-5 mt-5">
          <div>
            <p className="text-xs text-gray-500 mb-1">Account role</p>
            <p className="text-sm font-medium">
              {profile.role || "Warehouse Manager"}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Account email</p>
            <p className="text-sm font-medium">{profile.email || "—"}</p>
          </div>
        </div>
      </div>

      <style>{`
        .settings-input {
          width: 100%;
          background: #0B0C0B;
          border: 1px solid rgba(255,255,255,.1);
          border-radius: 12px;
          padding: 12px 14px;
          color: white;
          outline: none;
        }
        .settings-input:focus {
          border-color: #C6F135;
        }
        .settings-input:disabled {
          color: #888;
        }
      `}</style>
    </div>
  );
}

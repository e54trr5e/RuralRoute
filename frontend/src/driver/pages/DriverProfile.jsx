
import { useEffect, useState } from "react";
import API from "../../utils/api";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Truck,
  ShieldCheck,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

export default function DriverProfile() {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    role: "driver",
    warehouse: null,
  });

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    location: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/users/profile");

      const user = response.data.user || response.data;

      setProfile({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        location: user.location || "",
        role: user.role || "driver",
        warehouse: user.warehouse || null,
      });

      setFormData({
        name: user.name || "",
        phone: user.phone || "",
        location: user.location || "",
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await API.put("/users/profile", formData);

      const updatedUser =
        response.data.user || response.data;

      setProfile((prev) => ({
        ...prev,
        name: updatedUser.name ?? formData.name,
        phone: updatedUser.phone ?? formData.phone,
        location: updatedUser.location ?? formData.location,
      }));

      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0C0B] flex items-center justify-center">
        <Loader2 className="animate-spin text-[#C6F135]" size={35} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0C0B] text-white p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-7">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-[#C6F135] text-xs font-semibold tracking-[0.2em] uppercase mb-2">
              Driver Account
            </p>

            <h1 className="text-3xl md:text-4xl font-bold">
              My Profile
            </h1>

            <p className="text-gray-400 mt-2">
              Manage your personal and delivery information.
            </p>
          </div>

          <button
            onClick={fetchProfile}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#343634] bg-[#171817] hover:border-[#C6F135] transition"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* Alerts */}
        {error && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
            <AlertCircle size={19} />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-[#C6F135]/10 border border-[#C6F135]/30 text-[#C6F135]">
            <CheckCircle2 size={19} />
            <p className="text-sm">{success}</p>
          </div>
        )}

        {/* Profile overview */}
        <div className="bg-[#171817] border border-[#292B29] rounded-2xl p-6 md:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="w-20 h-20 rounded-2xl bg-[#C6F135] flex items-center justify-center">
              <User size={38} className="text-[#0B0C0B]" />
            </div>

            <div className="flex-1">
              <h2 className="text-2xl font-bold">
                {profile.name || "Driver"}
              </h2>

              <p className="text-gray-400 mt-1">
                {profile.email}
              </p>

              <div className="flex flex-wrap gap-2 mt-3">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#C6F135]/10 text-[#C6F135] border border-[#C6F135]/20">
                  {profile.role.replace("_", " ").toUpperCase()}
                </span>

                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  <ShieldCheck size={13} className="inline mr-1" />
                  Verified Account
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Profile form */}
        <form onSubmit={handleSubmit} className="space-y-6">

          <div className="bg-[#171817] border border-[#292B29] rounded-2xl p-6 md:p-8">
            <h3 className="text-lg font-semibold mb-6">
              Personal Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* Name */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  Full Name
                </label>

                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />

                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="w-full bg-[#242624] border border-[#343634] rounded-xl py-3 pl-12 pr-4 text-white outline-none focus:border-[#C6F135] transition"
                    placeholder="Enter your name"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  Email Address
                </label>

                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />

                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    className="w-full bg-[#202220] border border-[#343634] rounded-xl py-3 pl-12 pr-4 text-gray-500 cursor-not-allowed"
                  />
                </div>
                <p className="text-xs text-gray-600 mt-2">
                  Email cannot be changed here.
                </p>
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  Phone Number
                </label>

                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />

                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full bg-[#242624] border border-[#343634] rounded-xl py-3 pl-12 pr-4 text-white outline-none focus:border-[#C6F135] transition"
                    placeholder="Enter phone number"
                  />
                </div>
              </div>

              {/* Location */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  Location
                </label>

                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />

                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    className="w-full bg-[#242624] border border-[#343634] rounded-xl py-3 pl-12 pr-4 text-white outline-none focus:border-[#C6F135] transition"
                    placeholder="Enter your location"
                  />
                </div>
              </div>

            </div>
          </div>

          {/* Warehouse details */}
          <div className="bg-[#171817] border border-[#292B29] rounded-2xl p-6 md:p-8">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-3 rounded-xl bg-[#C6F135]/10">
                <Truck className="text-[#C6F135]" size={22} />
              </div>

              <div>
                <h3 className="font-semibold">
                  Work Information
                </h3>
                <p className="text-sm text-gray-500">
                  Your assigned warehouse
                </p>
              </div>
            </div>

            <div className="bg-[#242624] rounded-xl p-4">
              <p className="text-xs text-gray-500 mb-2">
                ASSIGNED WAREHOUSE
              </p>

              <p className="font-medium text-white">
                {typeof profile.warehouse === "object"
                  ? profile.warehouse?.name || "Warehouse not assigned"
                  : "Warehouse not assigned"}
              </p>

              {profile.warehouse?.city && (
                <p className="text-sm text-gray-400 mt-1">
                  {profile.warehouse.city}
                </p>
              )}
            </div>
          </div>

          {/* Save button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 bg-[#C6F135] text-[#0B0C0B] font-bold px-7 py-3 rounded-xl hover:bg-[#d5ff45] disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {saving ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Save Changes
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}

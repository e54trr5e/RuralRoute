
import { useEffect, useState } from "react";
import { User, Bell, Save, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import API from "../../utils/api";

const inputClass =
  "mt-2 w-full rounded-lg border border-white/10 bg-[#191b19] px-3 py-3 text-sm text-white outline-none focus:border-[#c6f135]";

function Section({ icon: Icon, title, description, children }) {
  return (
    <section className="rounded-xl border border-white/[0.07] bg-[#121412] p-5">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#c6f135]/10">
          <Icon size={20} className="text-[#c6f135]" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">{title}</h2>
          <p className="mt-1 text-xs text-gray-500">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Toggle({ label, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] py-3 last:border-0">
      <p className="text-sm text-gray-200">{label}</p>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked ? "bg-[#c6f135]" : "bg-[#383b38]"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

export default function CustomerSettings() {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
  });

  const [notifications, setNotifications] = useState({
    delivery: true,
    orderConfirmation: true,
    delay: true,
    email: false,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await API.get("/users/profile");
        const user = response.data.user;

        setProfile({
          name: user.name || "",
          email: user.email || "",
          phone: user.phone || "",
          location: user.location || "",
        });

        setNotifications({
          delivery: user.notificationPreferences?.delivery ?? true,
          orderConfirmation:
            user.notificationPreferences?.orderConfirmation ?? true,
          delay: user.notificationPreferences?.delay ?? true,
          email: user.notificationPreferences?.email ?? false,
        });

        // Keep the local user information synchronized.
        const storedUser = JSON.parse(
          localStorage.getItem("user") || "{}"
        );

        localStorage.setItem(
          "user",
          JSON.stringify({ ...storedUser, ...user })
        );
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load your profile."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const updateProfile = (key, value) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
    setMessage("");
    setError("");
  };

  const updateNotification = (key, value) => {
    setNotifications((prev) => ({ ...prev, [key]: value }));
    setMessage("");
    setError("");
  };

  const saveSettings = async () => {
    if (!profile.name.trim()) {
      setError("Please enter your name.");
      return;
    }

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await API.put("/users/profile", {
        name: profile.name,
        phone: profile.phone,
        location: profile.location,
        notificationPreferences: notifications,
      });

      const updatedUser = response.data.user;

      setProfile({
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        location: updatedUser.location,
      });

      const storedUser = JSON.parse(
        localStorage.getItem("user") || "{}"
      );

      localStorage.setItem(
        "user",
        JSON.stringify({ ...storedUser, ...updatedUser })
      );

      setNotifications(updatedUser.notificationPreferences);
      setMessage("Your settings have been saved successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save your settings."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-400">
        <Loader2 className="mr-2 animate-spin" size={20} />
        Loading your settings...
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-white">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your personal information and delivery notifications.
        </p>
      </div>

      <Section
        icon={User}
        title="Profile Information"
        description="Your account information stored in RuralRoute AI."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="text-xs text-gray-400">
            Full Name
            <input
              className={inputClass}
              value={profile.name}
              onChange={(e) => updateProfile("name", e.target.value)}
            />
          </label>

          <label className="text-xs text-gray-400">
            Email Address
            <input
              className={`${inputClass} cursor-not-allowed opacity-70`}
              type="email"
              value={profile.email}
              readOnly
            />
          </label>

          <label className="text-xs text-gray-400">
            Phone Number
            <input
              className={inputClass}
              value={profile.phone}
              onChange={(e) => updateProfile("phone", e.target.value)}
            />
          </label>

          <label className="text-xs text-gray-400">
            Location
            <input
              className={inputClass}
              value={profile.location}
              onChange={(e) => updateProfile("location", e.target.value)}
              placeholder="Enter your location"
            />
          </label>
        </div>

        <p className="mt-3 text-xs text-gray-500">
          Your email address is currently read-only.
        </p>
      </Section>

      <Section
        icon={Bell}
        title="Notification Preferences"
        description="Choose which updates you prefer to receive."
      >
        <Toggle
          label="Delivery Updates"
          checked={notifications.delivery}
          onChange={(v) => updateNotification("delivery", v)}
        />

        <Toggle
          label="Order Confirmation"
          checked={notifications.orderConfirmation}
          onChange={(v) => updateNotification("orderConfirmation", v)}
        />

        <Toggle
          label="Route Delay Alerts"
          checked={notifications.delay}
          onChange={(v) => updateNotification("delay", v)}
        />

        <Toggle
          label="Email Notifications"
          checked={notifications.email}
          onChange={(v) => updateNotification("email", v)}
        />
      </Section>

      <div className="rounded-xl border border-white/[0.07] bg-[#121412] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Save Changes
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              Your changes will be saved to your account.
            </p>
          </div>

          <button
            onClick={saveSettings}
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-[#c6f135] px-5 py-3 text-sm font-semibold text-black hover:bg-[#b5df2e] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>

        {message && (
          <p className="mt-4 flex items-center gap-2 text-sm text-[#c6f135]">
            <CheckCircle2 size={16} />
            {message}
          </p>
        )}

        {error && (
          <p className="mt-4 flex items-center gap-2 text-sm text-red-400">
            <AlertCircle size={16} />
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

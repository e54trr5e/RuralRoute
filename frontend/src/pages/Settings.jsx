
import { useState } from "react";
import {
  User,
  Truck,
  Bell,
  Shield,
  Save,
  RotateCcw,
  MapPin,
  Gauge,
  Settings as SettingsIcon,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

const STORAGE_KEY = "ruralroute-settings";

const defaultFleet = {
  capacity: "1000",
  maxDistance: "150",
  region: "Punjab",
  vehicleType: "Mixed Fleet",
};

const defaultNotifications = {
  delivery: true,
  agent: true,
  delay: true,
  email: false,
};

const defaultPreferences = {
  autoOptimization: true,
  lowCapacityAlert: true,
  routeMonitoring: true,
};

function getLoggedInUser() {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");

    return {
      name: user.name || user.fullName || "",
      email: user.email || "",
      phone: user.phone || "",
      location: user.location || "Patiala, Punjab",
    };
  } catch {
    return {
      name: "",
      email: "",
      phone: "",
      location: "Patiala, Punjab",
    };
  }
}

function loadSettings() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "{}"
    );

    return {
      profile: {
        ...getLoggedInUser(),
        ...(saved.profile || {}),
      },
      fleet: {
        ...defaultFleet,
        ...(saved.fleet || {}),
      },
      notifications: {
        ...defaultNotifications,
        ...(saved.notifications || {}),
      },
      preferences: {
        ...defaultPreferences,
        ...(saved.preferences || {}),
      },
    };
  } catch {
    return {
      profile: getLoggedInUser(),
      fleet: { ...defaultFleet },
      notifications: { ...defaultNotifications },
      preferences: { ...defaultPreferences },
    };
  }
}

function Section({ icon: Icon, title, description, children }) {
  return (
    <section className="rounded-xl border border-white/[0.07] bg-[#121412] p-5">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#c6f135]/10">
          <Icon size={20} className="text-[#c6f135]" />
        </div>

        <div>
          <h2 className="text-sm font-semibold text-white">
            {title}
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            {description}
          </p>
        </div>
      </div>

      {children}
    </section>
  );
}

function Toggle({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm text-gray-200">{label}</p>
        <p className="mt-1 text-xs text-gray-500">
          {description}
        </p>
      </div>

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

const inputClass =
  "mt-2 w-full rounded-lg border border-white/10 bg-[#191b19] px-3 py-3 text-sm text-white outline-none focus:border-[#c6f135]";

export default function Settings() {
  const [initialSettings] = useState(loadSettings);

  const [profile, setProfile] = useState(initialSettings.profile);
  const [fleet, setFleet] = useState(initialSettings.fleet);
  const [notifications, setNotifications] = useState(
    initialSettings.notifications
  );
  const [preferences, setPreferences] = useState(
    initialSettings.preferences
  );

  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const updateProfile = (key, value) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
    setError("");
  };

  const updateFleet = (key, value) => {
    setFleet((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
    setError("");
  };

  const updateNotifications = (key, value) => {
    setNotifications((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
    setError("");
  };

  const updatePreferences = (key, value) => {
    setPreferences((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
    setError("");
  };

  const saveSettings = () => {
    const capacity = Number(fleet.capacity);
    const maxDistance = Number(fleet.maxDistance);

    if (!profile.name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (
      !profile.email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)
    ) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!Number.isFinite(capacity) || capacity <= 0) {
      setError("Vehicle capacity must be greater than zero.");
      return;
    }

    if (!Number.isFinite(maxDistance) || maxDistance <= 0) {
      setError("Maximum route distance must be greater than zero.");
      return;
    }

    const settings = {
      profile,
      fleet,
      notifications,
      preferences,
      updatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      setSaved(true);
      setError("");
    } catch {
      setSaved(false);
      setError("Unable to save settings in this browser.");
    }
  };

  const resetSettings = () => {
    const defaults = {
      profile: getLoggedInUser(),
      fleet: { ...defaultFleet },
      notifications: { ...defaultNotifications },
      preferences: { ...defaultPreferences },
    };

    setProfile(defaults.profile);
    setFleet(defaults.fleet);
    setNotifications(defaults.notifications);
    setPreferences(defaults.preferences);

    try {
      localStorage.removeItem(STORAGE_KEY);
      setSaved(false);
      setError("");
    } catch {
      setError("Unable to reset settings in this browser.");
    }
  };

  return (
    <div className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Platform Settings
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Manage your account and logistics preferences.
          </p>
        </div>

        <span className="rounded-lg border border-white/10 bg-[#141614] px-3 py-2 text-[10px] text-gray-400">
          Browser-level configuration
        </span>
      </div>

      {/* Profile */}
      <Section
        icon={User}
        title="Profile Information"
        description="Manage your administrator account details."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="text-xs text-gray-400">
            Full Name
            <input
              value={profile.name}
              onChange={(e) =>
                updateProfile("name", e.target.value)
              }
              className={inputClass}
              placeholder="Enter your name"
            />
          </label>

          <label className="text-xs text-gray-400">
            Email Address
            <input
              type="email"
              value={profile.email}
              onChange={(e) =>
                updateProfile("email", e.target.value)
              }
              className={inputClass}
              placeholder="Enter email"
            />
          </label>

          <label className="text-xs text-gray-400">
            Phone Number
            <input
              value={profile.phone}
              onChange={(e) =>
                updateProfile("phone", e.target.value)
              }
              className={inputClass}
              placeholder="Enter phone number"
            />
          </label>

          <label className="text-xs text-gray-400">
            Location
            <input
              value={profile.location}
              onChange={(e) =>
                updateProfile("location", e.target.value)
              }
              className={inputClass}
              placeholder="Enter location"
            />
          </label>
        </div>

        <p className="mt-3 text-[10px] text-gray-600">
          Editing this profile does not change your backend login
          credentials.
        </p>
      </Section>

      {/* Fleet configuration */}
      <Section
        icon={Truck}
        title="Fleet Configuration"
        description="Set your preferred vehicle and delivery constraints."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="text-xs text-gray-400">
            Default Vehicle Capacity (kg)
            <input
              type="number"
              min="1"
              value={fleet.capacity}
              onChange={(e) =>
                updateFleet("capacity", e.target.value)
              }
              className={inputClass}
            />
          </label>

          <label className="text-xs text-gray-400">
            Maximum Route Distance (km)
            <input
              type="number"
              min="1"
              value={fleet.maxDistance}
              onChange={(e) =>
                updateFleet("maxDistance", e.target.value)
              }
              className={inputClass}
            />
          </label>

          <label className="text-xs text-gray-400">
            Operating Region
            <select
              value={fleet.region}
              onChange={(e) =>
                updateFleet("region", e.target.value)
              }
              className={inputClass}
            >
              <option>Punjab</option>
              <option>Haryana</option>
              <option>Himachal Pradesh</option>
              <option>Uttar Pradesh</option>
            </select>
          </label>

          <label className="text-xs text-gray-400">
            Vehicle Type
            <select
              value={fleet.vehicleType}
              onChange={(e) =>
                updateFleet("vehicleType", e.target.value)
              }
              className={inputClass}
            >
              <option>Mixed Fleet</option>
              <option>Mini Trucks</option>
              <option>Medium Trucks</option>
              <option>Heavy Trucks</option>
            </select>
          </label>
        </div>
      </Section>

      {/* Notifications */}
      <Section
        icon={Bell}
        title="Notification Preferences"
        description="Choose which logistics updates you want to receive."
      >
        <div className="divide-y divide-white/[0.06]">
          <Toggle
            label="Delivery Updates"
            description="Preference for delivery completion notifications."
            checked={notifications.delivery}
            onChange={(value) =>
              updateNotifications("delivery", value)
            }
          />

          <Toggle
            label="AI Agent Activity"
            description="Preference for agent decision and execution notifications."
            checked={notifications.agent}
            onChange={(value) =>
              updateNotifications("agent", value)
            }
          />

          <Toggle
            label="Route Delay Alerts"
            description="Preference for delayed route notifications."
            checked={notifications.delay}
            onChange={(value) =>
              updateNotifications("delay", value)
            }
          />

          <Toggle
            label="Email Notifications"
            description="Preference for receiving updates through email."
            checked={notifications.email}
            onChange={(value) =>
              updateNotifications("email", value)
            }
          />
        </div>

        <p className="mt-3 text-[10px] text-gray-600">
          These are saved preferences. Notification delivery requires
          a backend notification service.
        </p>
      </Section>

      {/* System preferences */}
      <Section
        icon={SettingsIcon}
        title="System Preferences"
        description="Configure your preferred logistics operations."
      >
        <div className="divide-y divide-white/[0.06]">
          <Toggle
            label="Automatic Route Optimization"
            description="Preference for automatic route optimization."
            checked={preferences.autoOptimization}
            onChange={(value) =>
              updatePreferences("autoOptimization", value)
            }
          />

          <Toggle
            label="Low Capacity Alerts"
            description="Preference for alerts about vehicle capacity."
            checked={preferences.lowCapacityAlert}
            onChange={(value) =>
              updatePreferences("lowCapacityAlert", value)
            }
          />

          <Toggle
            label="Route Monitoring"
            description="Preference for monitoring active delivery routes."
            checked={preferences.routeMonitoring}
            onChange={(value) =>
              updatePreferences("routeMonitoring", value)
            }
          />
        </div>

        <p className="mt-3 text-[10px] text-gray-600">
          Saving these preferences does not automatically activate
          background agents or monitoring jobs yet.
        </p>
      </Section>

      {/* System information */}
      <Section
        icon={Shield}
        title="System Information"
        description="RuralRoute AI platform information."
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg bg-[#191b19] p-4">
            <p className="text-xs text-gray-500">Platform</p>
            <p className="mt-2 text-sm font-medium text-white">
              RuralRoute AI
            </p>
          </div>

          <div className="rounded-lg bg-[#191b19] p-4">
            <p className="text-xs text-gray-500">Version</p>
            <p className="mt-2 text-sm font-medium text-white">
              1.0.0
            </p>
          </div>

          <div className="rounded-lg bg-[#191b19] p-4">
            <p className="text-xs text-gray-500">Operating Region</p>
            <p className="mt-2 flex items-center gap-2 text-sm font-medium text-white">
              <MapPin size={15} className="text-[#c6f135]" />
              {fleet.region}
            </p>
          </div>

          <div className="rounded-lg bg-[#191b19] p-4">
            <p className="text-xs text-gray-500">
              Optimization Engine
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm font-medium text-white">
              <Gauge size={15} className="text-[#c6f135]" />
              OSRM + Nearest Neighbour + 2-opt
            </p>
          </div>
        </div>
      </Section>

      {/* Save and reset */}
      <div className="rounded-xl border border-white/[0.07] bg-[#121412] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-white">
              Save Configuration
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Save your preferences in this browser.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={resetSettings}
              className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2.5 text-xs text-gray-300 transition hover:bg-white/[0.05]"
            >
              <RotateCcw size={14} />
              Reset
            </button>

            <button
              onClick={saveSettings}
              className="flex items-center gap-2 rounded-lg bg-[#c6f135] px-4 py-2.5 text-xs font-semibold text-black transition hover:bg-[#b5df2e]"
            >
              <Save size={15} />
              Save Changes
            </button>
          </div>
        </div>

        {saved && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#c6f135]/20 bg-[#c6f135]/5 p-3 text-xs text-[#c6f135]">
            <CheckCircle2 size={15} />
            Settings successfully saved in this browser.
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-400">
            <AlertCircle size={15} />
            {error}
          </div>
        )}
      </div>
    </div>
  );
}

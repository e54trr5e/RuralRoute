import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Leaf,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Truck,
  ShieldCheck,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Login failed.");
      }

      if (!result.token) {
        throw new Error("Authentication token was not returned.");
      }

      // Store the real backend JWT and authenticated user.
      localStorage.setItem("token", result.token);
      localStorage.setItem("user", JSON.stringify(result.user));

      navigate("/");
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Cannot connect to the backend. Make sure your server is running."
          : err.message,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#090a09] px-4 py-8 text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-[#c6f135]/[0.04] blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-[#c6f135]/[0.04] blur-3xl" />
      </div>

      <div className="relative w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#121412] p-7 shadow-2xl sm:p-9">
        <div className="mb-9 flex flex-col items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#c6f135]">
            <Leaf size={32} className="text-black" />
          </div>

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-white">
            RuralRoute <span className="text-[#c6f135]">AI</span>
          </h1>

          <p className="mt-2 text-center text-sm text-gray-500">
            Intelligent Rural Logistics Management
          </p>
        </div>

        <div className="mb-7">
          <h2 className="text-xl font-semibold text-white">Welcome back</h2>

          <p className="mt-2 text-sm text-gray-500">
            Sign in to access your logistics command center.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-2 block text-xs font-medium text-gray-300">
              Email Address
            </label>

            <div className="relative">
              <Mail
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@ruralroute.ai"
                autoComplete="email"
                className="w-full rounded-xl border border-white/10 bg-[#191b19] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#c6f135]"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-gray-300">
              Password
            </label>

            <div className="relative">
              <Lock
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="w-full rounded-xl border border-white/10 bg-[#191b19] py-3.5 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#c6f135]"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 transition hover:text-[#c6f135]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#c6f135] py-3.5 text-sm font-bold text-black transition hover:bg-[#b5df2e] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
            {!loading && <ArrowRight size={17} />}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-400">
          Don't have an account?{" "}
          <Link
            to="/register"
            className="font-semibold text-[#c6f135] hover:underline"
          >
            Create Account
          </Link>
        </div>

        <div className="mt-7 flex items-center justify-center gap-2 border-t border-white/[0.07] pt-6">
          <ShieldCheck size={16} className="text-[#c6f135]" />
          <p className="text-xs text-gray-500">Secure Logistics Management</p>
        </div>
      </div>

      <div className="fixed bottom-5 left-0 right-0 hidden justify-center sm:flex">
        <p className="flex items-center gap-2 text-xs text-gray-600">
          <Truck size={14} />
          Powered by RuralRoute AI
        </p>
      </div>
    </div>
  );
}

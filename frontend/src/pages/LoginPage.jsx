import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Eye, EyeOff, ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await login(email, password);
      if (res.success) navigate("/dashboard");
      else setError(res.error || "Invalid credentials");
    } catch {
      setError("We couldn't connect to your workspace. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6fa] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      {/* Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
        <Link to="/" className="inline-flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-500 text-white flex items-center justify-center font-bold text-base shadow-sm">
            ⚡
          </div>
          <span className="font-extrabold text-2xl tracking-tight text-neutral-900">
            Dealinbox
          </span>
        </Link>
        <h2 className="text-2xl font-extrabold tracking-tight text-neutral-900">
          Welcome back
        </h2>
        <p className="text-sm text-neutral-500 font-medium">
          Log in to your AI Deal CRM and manage brand opportunities
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-8 shadow-sm space-y-6">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-sm font-semibold text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-bold text-neutral-700 block mb-1">
                Email address
              </label>
              <input
                type="email"
                autoComplete="email"
                aria-label="Email address"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="creator@brand.com"
                className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm font-bold text-neutral-700">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-sm font-semibold text-neutral-500 hover:text-neutral-900"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  aria-label="Password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl pl-4 pr-10 py-2.5 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#315bfa] hover:bg-black text-white text-sm font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-50 mt-2"
            >
              <span>
                {submitting ? "Signing in..." : "Sign In to Workspace"}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-neutral-100" />
            </div>
            <div className="relative flex justify-center text-sm uppercase font-bold tracking-wider">
              <span className="bg-white px-3 text-neutral-400">
                Or continue with
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <a
              href="/auth/google"
              className="flex items-center justify-center gap-2 px-4 py-2 border border-neutral-200 hover:bg-neutral-50 rounded-xl text-sm font-semibold text-neutral-700 transition"
            >
              <span>Google</span>
            </a>
            <a
              href="/auth/github"
              className="flex items-center justify-center gap-2 px-4 py-2 border border-neutral-200 hover:bg-neutral-50 rounded-xl text-sm font-semibold text-neutral-700 transition"
            >
              <span>GitHub</span>
            </a>
          </div>

          <p className="text-center text-sm text-neutral-500 font-medium">
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="font-bold text-neutral-900 hover:underline"
            >
              Create workspace
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

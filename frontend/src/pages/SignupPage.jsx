import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Eye, EyeOff, Check, X, ArrowRight, Sparkles } from "lucide-react";

export const SignupPage = () => {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!username || username.length < 3) {
      setUsernameStatus(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/check-username?u=${encodeURIComponent(username)}`,
        );
        setUsernameStatus(await res.json());
      } catch {}
    }, 400);
    return () => clearTimeout(timer);
  }, [username]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await signup({ name, username, email, password });
      if (res.success) navigate("/dashboard");
      else setError(res.error || "Failed to create workspace");
    } catch {
      setError("We couldn't create your workspace. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6fa] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      {/* Header */}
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
          Create your AI Deal CRM
        </h2>
        <p className="text-sm text-neutral-500 font-medium">
          Set up your branded intake page and negotiate with AI.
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
                Your Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Rudra Panday"
                className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm font-bold text-neutral-700">
                  Creator Username / Handle
                </label>
                {usernameStatus && (
                  <span
                    className={`text-sm font-bold ${
                      usernameStatus.available
                        ? "text-emerald-600"
                        : "text-rose-500"
                    }`}
                  >
                    {usernameStatus.available
                      ? "✓ Handle Available"
                      : "✗ Already taken"}
                  </span>
                )}
              </div>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-sm text-neutral-400">
                  @
                </span>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) =>
                    setUsername(
                      e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""),
                    )
                  }
                  placeholder="panday"
                  className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl pl-8 pr-4 py-2.5 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
                />
              </div>
              <p className="text-sm text-neutral-400 mt-1 pl-2">
                Your collab link: {window.location.origin}/@
                {username || "username"}
              </p>
            </div>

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
                placeholder="r@gmail.com"
                className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div>
              <label className="text-sm font-bold text-neutral-700 block mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  aria-label="Password"
                  autoComplete="new-password"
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
              disabled={
                submitting || (usernameStatus && !usernameStatus.available)
              }
              className="w-full bg-[#315bfa] hover:bg-black text-white text-sm font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-50 mt-2"
            >
              <span>
                {submitting ? "Creating Workspace..." : "Launch Free Workspace"}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <p className="text-center text-sm text-neutral-500 font-medium">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-bold text-neutral-900 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

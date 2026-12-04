import React, { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowRight, Lock } from "lucide-react";

export const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/reset-password/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          password,
          confirm_password: confirmPassword,
        }),
      });
      setSubmitting(false);
      navigate("/login");
    } catch (err) {
      setSubmitting(false);
      setError("Reset failed. Link may be expired.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6fa] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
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
          Create New Password
        </h2>
        <p className="text-sm text-neutral-500 font-medium">
          Choose a secure password for your DealInbox workspace.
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
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-sm font-bold text-neutral-700 block mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#315bfa] hover:bg-black text-white text-sm font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-50 mt-2"
            >
              <span>
                {submitting ? "Updating..." : "Update Password & Sign In"}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

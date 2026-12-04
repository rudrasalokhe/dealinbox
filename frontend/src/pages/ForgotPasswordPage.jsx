import React, { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ArrowLeft, Send } from "lucide-react";

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetch("/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ email }),
      });
      setSent(true);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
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
          Reset Password
        </h2>
        <p className="text-sm text-neutral-500 font-medium">
          Enter your registered email to receive a recovery link.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-8 shadow-sm space-y-6">
          {sent ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#b9eedc] text-[#176b54] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-neutral-900">
                Check Your Email
              </h3>
              <p className="text-sm text-neutral-500 leading-relaxed">
                If an account exists for <strong>{email}</strong>, we have sent
                instructions to reset your password.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#315bfa] hover:bg-black text-white text-sm font-bold rounded-xl transition shadow-sm"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-bold text-neutral-700 block mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="creator@brand.com"
                  className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#315bfa] hover:bg-black text-white text-sm font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-50 mt-2"
              >
                <span>
                  {submitting ? "Sending Link..." : "Send Recovery Link"}
                </span>
                <Send className="w-3.5 h-3.5" />
              </button>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="text-sm font-semibold text-neutral-500 hover:text-neutral-900"
                >
                  ← Back to Login
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

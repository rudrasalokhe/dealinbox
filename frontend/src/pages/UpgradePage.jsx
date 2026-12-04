import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Check,
  Zap,
  Shield,
  TrendingUp,
  Compass,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export const UpgradePage = () => {
  const { user, checkAuth } = useAuth();
  const [months, setMonths] = useState(1);
  const [upiTxn, setUpiTxn] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [rzpReady, setRzpReady] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payMsg, setPayMsg] = useState("");

  const prices = { 1: 199, 3: 499, 6: 899 };
  const selectedPrice = prices[months] || 199;

  useEffect(() => {
    loadRazorpayScript().then((ok) => setRzpReady(ok));
  }, []);

  const comparisonRows = [
    { feature: "Active deals & pipeline", free: "Up to 20", pro: "Unlimited" },
    {
      feature: "Public intake portal",
      free: "Basic page",
      pro: "Verified custom domain",
    },
    {
      feature: "Urgency heatmap matrix",
      free: "Standard",
      pro: "AI dynamic scoring",
    },
    {
      feature: "AI Deal Copilot negotiator",
      free: "Limited tips",
      pro: "Unlimited AI generation",
    },
    {
      feature: "Contract guardrail scanner",
      free: "—",
      pro: "Full detection & alerts",
    },
    {
      feature: "Deal CSV & financial export",
      free: "—",
      pro: "Instant 1-click export",
    },
    {
      feature: "Positioning CPM benchmarks",
      free: "Basic tier",
      pro: "Deep vertical benchmarks",
    },
  ];

  const handleRazorpayPay = async () => {
    if (!rzpReady) {
      setPayMsg("Razorpay SDK loading. Please retry.");
      return;
    }
    setPaying(true);
    setPayMsg("");

    try {
      const res = await fetch("/upgrade/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ months }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const options = {
        key: data.key_id,
        amount: data.amount,
        currency: data.currency,
        name: "DealInbox Pro",
        description: `${months}-Month Pro Membership`,
        order_id: data.order_id,
        handler: async (response) => {
          try {
            const verifyRes = await fetch("/upgrade/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                months,
              }),
            });
            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              setPayMsg("🎉 Payment verified! Welcome to Pro.");
              await checkAuth();
            } else {
              setPayMsg("Payment verification failed.");
            }
          } catch {
            setPayMsg("Network error verifying payment.");
          }
        },
        theme: { color: "#315bfa" },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      setPayMsg(err.message || "Payment initiation failed.");
    } finally {
      setPaying(false);
    }
  };

  const handleUpiSubmit = async (e) => {
    e.preventDefault();
    if (!upiTxn.trim()) return;
    try {
      await fetch("/upgrade/upi", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        credentials: "include",
        body: new URLSearchParams({ months, utr: upiTxn }),
      });
      setSubmitted(true);
    } catch {
      alert("Failed to submit transaction ID.");
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div className="space-y-1">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#dce3ff]/50 text-[#354b9b] rounded-xl text-sm font-bold uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Elevate Your Creator Business</span>
        </div>
        <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-neutral-900">
          Upgrade to DealInbox Pro
        </h1>
        <p className="text-sm text-neutral-500 font-medium">
          Close bigger sponsorships, protect your rights with AI guardrails, and
          track revenue seamlessly.
        </p>
      </div>

      {payMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-sm font-bold text-emerald-800">
          {payMsg}
        </div>
      )}

      {/* Duration Selector */}
      <div className="flex items-center justify-center gap-2 p-1.5 bg-white border border-neutral-200/80 rounded-xl max-w-xs mx-auto shadow-sm">
        {[
          { m: 1, label: "1 Month", tag: "" },
          { m: 3, label: "3 Months", tag: "Save 15%" },
          { m: 6, label: "6 Months", tag: "Save 25%" },
        ].map((t) => (
          <button
            key={t.m}
            onClick={() => setMonths(t.m)}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-1 ${
              months === t.m
                ? "bg-[#315bfa] text-white shadow-sm"
                : "text-neutral-600 hover:text-neutral-900"
            }`}
          >
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Free Plan Card */}
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 lg:p-8 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-wider text-neutral-400">
                Starter
              </span>
              <span className="text-sm font-bold px-3 py-1 bg-neutral-100 rounded-xl text-neutral-600">
                Current Plan
              </span>
            </div>
            <div>
              <h3 className="text-3xl font-extrabold tracking-tight text-neutral-900">
                ₹0
              </h3>
              <p className="text-sm text-neutral-400 font-medium mt-1">
                Free forever for emerging creators
              </p>
            </div>
            <ul className="space-y-2.5 text-sm text-neutral-600">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" /> Up to 20 deal
                records
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" /> Public brand
                intake page
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" /> Basic urgency
                view
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" /> Standard reply
                templates
              </li>
            </ul>
          </div>
          <div className="p-3 bg-neutral-50 rounded-2xl text-center text-sm font-semibold text-neutral-500">
            Active Workspace
          </div>
        </div>

        {/* Pro Plan Card */}
        <div className="bg-[#315bfa] text-white rounded-2xl p-6 lg:p-8 shadow-lg flex flex-col justify-between space-y-6 relative overflow-hidden">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-wider text-[#b9eedc]">
                Creator Pro
              </span>
              <span className="text-sm font-extrabold px-3 py-1 bg-[#b9eedc] text-[#176b54] rounded-xl uppercase">
                Most Popular
              </span>
            </div>
            <div>
              <div className="flex items-baseline gap-1">
                <h3 className="text-4xl font-extrabold tracking-tight">
                  ₹{selectedPrice}
                </h3>
                <span className="text-sm text-neutral-400">
                  /{months} month{months > 1 ? "s" : ""}
                </span>
              </div>
              <p className="text-sm text-neutral-400 font-medium mt-1">
                Everything you need to scale revenue
              </p>
            </div>
            <ul className="space-y-2.5 text-sm text-neutral-300">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#b9eedc]" /> Unlimited deal
                pipeline & brands
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#b9eedc]" /> 24/7 AI Deal
                Copilot & Negotiator
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#b9eedc]" /> AI Contract
                guardrail & trap scanner
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#b9eedc]" /> Priority urgency
                board with real-time alerts
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#b9eedc]" /> 1-Click CSV
                financial exports
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <button
              onClick={handleRazorpayPay}
              disabled={paying}
              className="w-full bg-[#b9eedc] hover:bg-[#68d7a4] text-neutral-950 text-sm font-extrabold py-3 rounded-xl flex items-center justify-center gap-2 transition shadow-md"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>
                {paying ? "Processing..." : `Upgrade Now · ₹${selectedPrice}`}
              </span>
            </button>

            {/* UPI manual option toggle */}
            {!submitted ? (
              <form
                onSubmit={handleUpiSubmit}
                className="pt-2 border-t border-neutral-800 space-y-2"
              >
                <span className="text-sm text-neutral-400 font-semibold block">
                  Or pay via UPI (scan QR/VPA):
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter UPI UTR / Ref No."
                    value={upiTxn}
                    onChange={(e) => setUpiTxn(e.target.value)}
                    className="flex-1 bg-white/10 border border-neutral-700 rounded-xl px-3 py-1.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-xl text-sm font-bold transition"
                  >
                    Submit
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-2.5 bg-emerald-950/60 border border-emerald-800 rounded-2xl text-sm text-emerald-300 text-center">
                ✓ UTR submitted! Pro access will activate within 15 minutes.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Feature Comparison Table */}
      <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 lg:p-8 shadow-sm space-y-4">
        <h3 className="font-extrabold text-base tracking-tight text-neutral-900">
          Feature Comparison
        </h3>
        <div className="divide-y divide-neutral-100 text-sm">
          {comparisonRows.map((row, i) => (
            <div key={i} className="py-3 flex items-center justify-between">
              <span className="font-semibold text-neutral-700">
                {row.feature}
              </span>
              <div className="flex items-center gap-8">
                <span className="text-neutral-400 w-28 text-right">
                  {row.free}
                </span>
                <span className="font-bold text-[#176b54] bg-[#b9eedc]/40 px-3 py-0.5 rounded-xl w-40 text-center">
                  {row.pro}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

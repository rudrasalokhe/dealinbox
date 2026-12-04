import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Brand } from "../components/Brand";
import {
  CheckCircle2,
  Send,
  Clock,
  DollarSign,
  Sparkles,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

export const PublicPage = ({ username }) => {
  const [creator, setCreator] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const [brandName, setBrandName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [platform, setPlatform] = useState("Instagram");
  const [budget, setBudget] = useState("₹25,000 - ₹50,000");
  const [timeline, setTimeline] = useState("2-3 Weeks");
  const [deliverables, setDeliverables] = useState("1x Dedicated Reel / Short");
  const [brief, setBrief] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setCreator(null);
    setSubmitted(null);
    setLoadError(false);
    fetch(`/api/public-creator/${encodeURIComponent(username)}`, {
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok && r.status !== 404) throw new Error();
        return r.json();
      })
      .then((d) => {
        if (d.found) setCreator(d);
        setLoading(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoadError(true);
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [username]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch(`/api/public-creator/${username}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand_name: brandName,
          contact_name: contactName,
          email,
          platform,
          budget,
          timeline,
          deliverables,
          brief,
        }),
      });
      const data = await res.json();
      setSubmitting(false);
      if (data.ok) setSubmitted(data);
      else setError(data.error || "Submission failed.");
    } catch {
      setSubmitting(false);
      setError("Connection error.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-neutral-400 space-y-3">
        <div className="spinner" />
        <p className="text-sm font-semibold">
          Loading creator collaboration portal...
        </p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="empty-state">
        <Brand />
        <h2>Let’s try that again.</h2>
        <p>
          We couldn’t load this collaboration page. Please check your connection
          and try again.
        </p>
        <button
          className="button button-primary"
          onClick={() => window.location.reload()}
        >
          Reload page
        </button>
      </div>
    );
  }

  if (!creator) {
    return (
      <div className="min-h-screen bg-[#f4f6fa] flex items-center justify-center p-6 text-center">
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-8 max-w-md shadow-sm space-y-3">
          <p className="text-sm font-bold text-rose-500">Creator not found</p>
          <p className="text-sm text-neutral-400">
            The collaboration page for @{username} does not exist or has been
            disabled.
          </p>
          <Link
            to="/"
            className="inline-block pt-2 text-sm font-bold text-neutral-900 hover:underline"
          >
            Go to DealInbox Home
          </Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#f4f6fa] flex items-center justify-center p-6 text-center">
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-8 max-w-md shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#b9eedc] text-[#176b54] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-extrabold text-neutral-900">
            Brief Submitted!
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Thank you, <strong>{contactName}</strong>! Your campaign brief has
            been delivered directly to {creator.name}'s verified DealInbox.
          </p>
          {submitted.tracking_token && (
            <div className="p-3 bg-[#f4f6fa] rounded-2xl text-sm space-y-1">
              <span className="text-sm uppercase font-bold text-neutral-400">
                Track Status Realtime
              </span>
              <p>
                <Link
                  to={`/track/${submitted.tracking_token}`}
                  className="font-bold text-neutral-900 hover:underline"
                >
                  Open Brand Portal →
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  const initial = creator.name ? creator.name[0].toUpperCase() : "C";

  return (
    <div className="min-h-screen bg-[#f4f6fa] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="public-brand-bar">
          <Brand />
        </div>
        {/* Creator Identity Header Card */}
        <div className="creator-header bg-white border border-neutral-200/80 rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#162544] text-white flex items-center justify-center font-bold text-xl shrink-0 shadow-sm">
              {initial}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-neutral-900">
                  {creator.name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-xl text-sm font-bold uppercase tracking-wider bg-[#b9eedc]/40 text-[#176b54]">
                  Creator studio
                </span>
              </div>
              <p className="text-sm text-neutral-400 font-medium">
                @{username} · {creator.niche || "Digital Creator"}
              </p>
            </div>
          </div>

          {creator.bio && (
            <p className="text-sm text-neutral-600 leading-relaxed font-medium">
              {creator.bio}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2 text-sm font-semibold text-neutral-600 border-t border-neutral-100">
            {creator.followers && (
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-xl bg-emerald-500"></span>
                <span>{creator.followers}</span>
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-neutral-400" />
              <span>Replies in ~{creator.response_time || "48 hours"}</span>
            </span>
          </div>
        </div>

        {/* Brand Brief Intake Form */}
        <div className="creator-form bg-white border border-neutral-200/80 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-neutral-900">
              Submit Collaboration Brief
            </h2>
            <p className="text-sm text-neutral-400">
              Provide campaign deliverables and budget so {creator.name} can
              review and respond promptly.
            </p>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-sm font-semibold text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-bold text-neutral-700 block mb-1">
                  Brand / Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g. Nike, Mamaearth"
                  className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-neutral-700 block mb-1">
                  Your Name / Title *
                </label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="e.g. Priya Sharma (Brand Lead)"
                  className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-neutral-700 block mb-1">
                  Work Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya@brand.com"
                  className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-neutral-700 block mb-1">
                  Primary Platform *
                </label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none"
                >
                  <option value="Instagram">Instagram</option>
                  <option value="YouTube">YouTube</option>
                  <option value="TikTok">TikTok</option>
                  <option value="LinkedIn">LinkedIn</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-neutral-700 block mb-1">
                  Target Budget Range *
                </label>
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none"
                >
                  <option value="₹10,000 - ₹25,000">₹10,000 - ₹25,000</option>
                  <option value="₹25,000 - ₹50,000">₹25,000 - ₹50,000</option>
                  <option value="₹50,000 - ₹1,00,000">
                    ₹50,000 - ₹1,00,000
                  </option>
                  <option value="₹1,00,000+">₹1,00,000+</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-neutral-700 block mb-1">
                  Target Timeline
                </label>
                <input
                  type="text"
                  value={timeline}
                  onChange={(e) => setTimeline(e.target.value)}
                  placeholder="e.g. Next 2-3 weeks"
                  className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-neutral-700 block mb-1">
                Requested Deliverables
              </label>
              <input
                type="text"
                value={deliverables}
                onChange={(e) => setDeliverables(e.target.value)}
                placeholder="e.g. 1x Dedicated 60s Reel + 2x Story with link sticker"
                className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-neutral-700 block mb-1">
                Campaign Brief & Requirements *
              </label>
              <textarea
                rows={4}
                required
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                placeholder="Describe your brand campaign, key messaging hooks, product launch goals, and any usage right requirements..."
                className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-2xl p-4 text-sm text-neutral-900 focus:outline-none resize-none leading-relaxed"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#315bfa] hover:bg-black text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition shadow-md disabled:opacity-50 text-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {submitting
                    ? "Delivering Brief..."
                    : `Send Collaboration Brief to ${creator.name}`}
                </span>
              </button>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="text-center text-sm text-neutral-400 font-medium">
          Powered by{" "}
          <Link to="/" className="text-neutral-700 font-bold hover:underline">
            Dealinbox AI Deal CRM
          </Link>
        </div>
      </div>
    </div>
  );
};

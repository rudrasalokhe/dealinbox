import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Save, Copy, ExternalLink, Check, User, Sparkles } from "lucide-react";

export const SettingsPage = () => {
  const { user, refreshUser } = useAuth();

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [niche, setNiche] = useState("");
  const [platform, setPlatform] = useState("");
  const [collabEmail, setCollabEmail] = useState("");
  const [minBudget, setMinBudget] = useState("");
  const [responseTime, setResponseTime] = useState("48 hours");
  const [instagram, setInstagram] = useState("");
  const [youtube, setYoutube] = useState("");
  const [followers, setFollowers] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setBio(user.bio || "");
    setNiche(user.niche || "");
    setPlatform(user.platform || "");
    setCollabEmail(user.collab_email || user.email || "");
    setMinBudget(user.min_budget || "");
    setResponseTime(user.response_time || "48 hours");
    setInstagram(user.instagram || "");
    setYoutube(user.youtube || "");
    setFollowers(user.followers || "");
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage("");
    try {
      await fetch("/settings", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          name,
          bio,
          niche,
          platform,
          collab_email: collabEmail,
          min_budget: minBudget,
          response_time: responseTime,
          instagram,
          youtube,
          followers,
        }),
      });
      setSubmitting(false);
      setMessage("Profile updated successfully!");
      refreshUser?.();
      setTimeout(() => setMessage(""), 3000);
    } catch {
      setSubmitting(false);
      setMessage("Failed to save profile.");
    }
  };

  const collabUrl = `${window.location.origin}/@${user?.username || "handle"}`;
  const copyLink = () => {
    navigator.clipboard.writeText(collabUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const fields = [
    name,
    bio,
    niche,
    platform,
    followers,
    instagram || youtube,
    minBudget,
    collabEmail,
  ];
  const filled = fields.filter(Boolean).length;
  const pct = Math.round((filled / fields.length) * 100);

  const budgetOpts = [
    "No minimum",
    "₹5,000+",
    "₹10,000+",
    "₹25,000+",
    "₹50,000+",
    "₹1,00,000+",
  ];
  const timeOpts = ["24 hours", "48 hours", "72 hours", "1 week", "2 weeks"];

  return (
    <div className="support-page space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-neutral-900">
          Profile & Settings
        </h1>
        <p className="text-sm text-neutral-500 font-medium mt-1">
          Customize your public collaboration page and deal intake preferences.
        </p>
      </div>

      {message && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-sm font-semibold text-emerald-800 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{message}</span>
        </div>
      )}

      {/* Public Page Share Card */}
      <div className="bg-[#315bfa] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <span className="text-sm font-bold tracking-wider uppercase text-[#b9eedc]">
            Your Public Collab Link
          </span>
          <p className="text-sm font-bold text-white tracking-tight">
            {collabUrl}
          </p>
          <p className="text-sm text-neutral-400">
            Put this link in your Instagram & YouTube bio to receive structured
            deals.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={copyLink}
            className="flex items-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-semibold transition"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#b9eedc]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? "Copied Link!" : "Copy Link"}</span>
          </button>
          <a
            href={collabUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-4 py-2 bg-white text-black hover:bg-neutral-100 rounded-xl text-sm font-bold transition shadow"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Preview</span>
          </a>
        </div>
      </div>

      {/* Profile Form Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-neutral-200/80 rounded-2xl p-6 lg:p-8 shadow-sm space-y-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
          <div>
            <h3 className="font-bold text-base tracking-tight text-neutral-900">
              Creator Details
            </h3>
            <p className="text-sm text-neutral-400">
              Information displayed on your brand intake form
            </p>
          </div>
          <span className="text-sm font-extrabold text-[#176b54] bg-[#b9eedc]/40 px-3 py-1 rounded-xl">
            {pct}% Complete
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-bold text-neutral-700 block mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rudra Panday"
              className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-2xl p-3 text-sm text-neutral-900"
            />
          </div>

          <div>
            <label className="text-sm font-bold text-neutral-700 block mb-1">
              Collab Inquiries Email
            </label>
            <input
              type="email"
              value={collabEmail}
              onChange={(e) => setCollabEmail(e.target.value)}
              placeholder="e.g. deals@rudra.com"
              className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-2xl p-3 text-sm text-neutral-900"
            />
          </div>

          <div>
            <label className="text-sm font-bold text-neutral-700 block mb-1">
              Primary Content Niche
            </label>
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="e.g. Lifestyle, Tech, Fashion"
              className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-2xl p-3 text-sm text-neutral-900"
            />
          </div>

          <div>
            <label className="text-sm font-bold text-neutral-700 block mb-1">
              Audience Reach
            </label>
            <input
              type="text"
              value={followers}
              onChange={(e) => setFollowers(e.target.value)}
              placeholder="e.g. 150k Instagram, 80k YouTube"
              className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-2xl p-3 text-sm text-neutral-900"
            />
          </div>

          <div>
            <label className="text-sm font-bold text-neutral-700 block mb-1">
              Minimum Deal Budget
            </label>
            <select
              value={minBudget}
              onChange={(e) => setMinBudget(e.target.value)}
              className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-2xl p-3 text-sm text-neutral-900"
            >
              <option value="">Select minimum budget threshold</option>
              {budgetOpts.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-bold text-neutral-700 block mb-1">
              Expected Response Time
            </label>
            <select
              value={responseTime}
              onChange={(e) => setResponseTime(e.target.value)}
              className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-2xl p-3 text-sm text-neutral-900"
            >
              {timeOpts.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-sm font-bold text-neutral-700 block mb-1">
            Bio / Media Kit Intro
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell brands what makes your audience unique and what campaign formats you excel at..."
            className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-2xl p-3.5 text-sm text-neutral-900 resize-none"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 px-6 py-2.5 bg-[#315bfa] hover:bg-black text-white text-sm font-bold rounded-xl shadow-sm transition disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{submitting ? "Saving Profile..." : "Save Changes"}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

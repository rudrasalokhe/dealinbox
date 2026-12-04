import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Mail,
  Copy,
  Send,
  Sparkles,
  Check,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

export const ResponsePage = () => {
  const { eid } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [replyType, setReplyType] = useState("counter");
  const [customRate, setCustomRate] = useState("45000");
  const [deliverables, setDeliverables] = useState({
    reel: true,
    story: true,
    usage: false,
    exclusivity: false,
  });
  const [responseText, setResponseText] = useState("");
  const [copied, setCopied] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    fetch(`/api/enquiry-detail-data/${eid}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.enquiry) {
          setData(d);
          const initialRate =
            d.enquiry.budget?.replace(/[^0-9]/g, "") || "45000";
          setCustomRate(initialRate);
          generateText("counter", d.enquiry, initialRate, {
            reel: true,
            story: true,
            usage: false,
            exclusivity: false,
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [eid]);

  const generateText = (type, enq, rate, delivs) => {
    const e = enq || data?.enquiry || {};
    const contact = e.contact_name || e.brand_name || "Rudra";
    const brand = e.brand_name || "your brand";
    const platform = e.platform || "Instagram";

    const selectedDeliverablesList = [];
    if (delivs.reel)
      selectedDeliverablesList.push("1x Dedicated Reel (30-60s)");
    if (delivs.story)
      selectedDeliverablesList.push("2x Story Frames with swipe-up/sticker");
    if (delivs.usage)
      selectedDeliverablesList.push("30-day Paid Ad Usage Rights (+30% fee)");
    if (delivs.exclusivity)
      selectedDeliverablesList.push("15-day Direct Category Exclusivity");
    const delivStr =
      selectedDeliverablesList.length > 0
        ? selectedDeliverablesList.join(", ")
        : "deliverables as requested";

    let text = "";
    if (type === "interested") {
      text = `Hi ${contact},\n\nThank you for reaching out about collaborating with ${brand}! I've reviewed your brief for ${platform} and I'm excited to partner up.\n\nThe proposed scope and budget align well. I can deliver ${delivStr} within your target timeline.\n\nPlease let me know the next steps for contracts and creative briefing!\n\nBest regards`;
    } else if (type === "counter") {
      text = `Hi ${contact},\n\nThanks for the collaboration brief for ${brand}! I'm very interested in working together on ${platform}.\n\nBased on the requested scope (${delivStr}) and current engagement metrics, my proposed rate for this package is ₹${Number(rate).toLocaleString() || rate}.\n\nThis includes full high-res production, editing, and audience engagement tracking. Let me know if this works for your team so we can finalize agreements!\n\nBest regards`;
    } else if (type === "clarify") {
      text = `Hi ${contact},\n\nThank you for reaching out regarding ${brand}! I'd love to explore this opportunity.\n\nTo help me provide an accurate package proposal, could you clarify:\n1. Exact deliverables required (${platform})\n2. Target go-live date and turnaround timeline\n3. Whether paid usage or ad rights are needed\n\nLooking forward to your response!\n\nBest regards`;
    } else if (type === "decline") {
      text = `Hi ${contact},\n\nThank you for considering me for the ${brand} campaign! I really appreciate you reaching out.\n\nUnfortunately, I'm unable to take on this project at the moment due to current campaign commitments and content scheduling. I'd love to stay connected for future opportunities that align.\n\nWish you all the best with the launch!\n\nWarmly`;
    }
    setResponseText(text);
  };

  const handleTypeChange = (type) => {
    setReplyType(type);
    generateText(type, data?.enquiry, customRate, deliverables);
  };

  const handleRateChange = (r) => {
    setCustomRate(r);
    generateText(replyType, data?.enquiry, r, deliverables);
  };

  const handleDelivToggle = (key) => {
    const updated = { ...deliverables, [key]: !deliverables[key] };
    setDeliverables(updated);
    generateText(replyType, data?.enquiry, customRate, updated);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(responseText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveToNotes = async () => {
    setSavingNote(true);
    try {
      await fetch(`/enquiries/${eid}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ text: `[Generated Response]\n${responseText}` }),
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch {
    } finally {
      setSavingNote(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-neutral-400 space-y-3">
        <div className="spinner" />
        <p className="text-sm font-semibold">Loading pitch studio...</p>
      </div>
    );
  }

  const enq = data?.enquiry || {};

  return (
    <div className="support-page space-y-6">
      {/* Back Link */}
      <Link
        to={`/enquiries/${eid}`}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-500 hover:text-neutral-900 transition"
      >
        <ArrowLeft className="w-4 h-4" /> Back to deal detail
      </Link>

      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center font-bold">
            <Sparkles className="w-4 h-4" />
          </div>
          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-neutral-900">
            Pitch & Response Studio
          </h1>
        </div>
        <p className="text-sm text-neutral-500 font-medium mt-1">
          Draft winning rate counter-offers and pitch responses for{" "}
          {enq.brand_name || "Brand"}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Controls (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Strategy Card */}
          <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-sm tracking-tight text-neutral-900">
              1. Negotiation Goal
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                {
                  key: "counter",
                  label: "💰 Counter-Offer",
                  desc: "Propose adjusted fee",
                },
                {
                  key: "interested",
                  label: "✅ Accept Brief",
                  desc: "Confirm alignment",
                },
                {
                  key: "clarify",
                  label: "❓ Clarify Scope",
                  desc: "Ask deliverables",
                },
                {
                  key: "decline",
                  label: "🚫 Polite Decline",
                  desc: "Keep relationship",
                },
              ].map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => handleTypeChange(opt.key)}
                  className={`p-3 rounded-2xl text-left transition border ${
                    replyType === opt.key
                      ? "bg-[#315bfa] text-white border-neutral-900 shadow-sm"
                      : "bg-[#f4f6fa] border-neutral-200/80 text-neutral-800 hover:bg-neutral-100"
                  }`}
                >
                  <p className="font-bold text-sm">{opt.label}</p>
                  <p
                    className={`text-sm mt-0.5 ${replyType === opt.key ? "text-neutral-300" : "text-neutral-400"}`}
                  >
                    {opt.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Rate & Deliverable Controls (for Counter) */}
          {replyType === "counter" && (
            <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm space-y-4">
              <h3 className="font-bold text-sm tracking-tight text-neutral-900">
                2. Target Rate Anchor
              </h3>
              <div>
                <label className="text-sm font-bold uppercase text-neutral-400 block mb-1">
                  Proposed Fee (INR)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-sm text-neutral-400">
                    ₹
                  </span>
                  <input
                    type="number"
                    value={customRate}
                    onChange={(e) => handleRateChange(e.target.value)}
                    className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl pl-8 pr-4 py-2 text-sm font-bold text-neutral-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <span className="text-sm font-bold uppercase text-neutral-400 block">
                  Scope Inclusions
                </span>
                {[
                  { key: "reel", label: "1x Dedicated Reel / Short" },
                  { key: "story", label: "2x Story Frames with link sticker" },
                  { key: "usage", label: "30-day Paid Ad Whitelisting (+30%)" },
                  {
                    key: "exclusivity",
                    label: "Direct Competitor Exclusivity",
                  },
                ].map((deliv) => (
                  <label
                    key={deliv.key}
                    onClick={() => handleDelivToggle(deliv.key)}
                    className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-neutral-50 cursor-pointer text-sm font-semibold text-neutral-700"
                  >
                    <input
                      type="checkbox"
                      checked={deliverables[deliv.key]}
                      onChange={() => {}}
                      className="rounded accent-black w-4 h-4 cursor-pointer"
                    />
                    <span>{deliv.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Contract Guardrails Banner */}
          <div className="bg-[#315bfa] text-white rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#b9eedc]" />
              <h4 className="font-bold text-sm uppercase tracking-wider text-[#b9eedc]">
                AI Contract Guardrails
              </h4>
            </div>
            <ul className="text-sm text-neutral-300 space-y-1.5 leading-relaxed">
              <li className="flex items-start gap-1.5">
                <span className="text-[#b9eedc] font-bold">✓</span> No perpetual
                rights — capped to 30 days
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-[#b9eedc] font-bold">✓</span> 50% advance
                retainer on brief confirmation
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-[#b9eedc] font-bold">✓</span> Two review
                rounds maximum included
              </li>
            </ul>
          </div>
        </div>

        {/* Right Column: Output Editor (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div>
                <h3 className="font-bold text-sm tracking-tight text-neutral-900">
                  Pitch Response Draft
                </h3>
                <p className="text-sm text-neutral-400">
                  Ready to copy and send to {enq.email || "brand"}
                </p>
              </div>
              <button
                onClick={copyToClipboard}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-sm font-bold rounded-xl transition"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copied ? "Copied to Clipboard!" : "Copy Email"}
              </button>
            </div>

            <textarea
              rows={14}
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-2xl p-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 leading-relaxed text-neutral-900 resize-none"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={handleSaveToNotes}
              disabled={savingNote}
              className="text-sm font-semibold text-neutral-500 hover:text-neutral-900 flex items-center gap-1 transition"
            >
              {savedSuccess ? (
                <span className="text-emerald-600 font-bold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Saved to negotiation thread
                </span>
              ) : (
                <span>Save response to deal notes</span>
              )}
            </button>

            <a
              href={`mailto:${enq.email || ""}?subject=${encodeURIComponent(`Collaboration: ${enq.brand_name || "Brand"} x Creator Proposal`)}&body=${encodeURIComponent(responseText)}`}
              className="flex items-center gap-1.5 px-5 py-2.5 bg-[#315bfa] hover:bg-black text-white text-sm font-bold rounded-xl shadow-sm transition"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send via Email Client</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Send,
  Copy,
  Link as LinkIcon,
  ExternalLink,
  Trash2,
  Sparkles,
  Check,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

const replyTemplates = [
  {
    label: "✅ Interested",
    key: "interested",
    text: (enq) =>
      `Hi ${enq.contact_name || "there"},\n\nThank you for reaching out about a collaboration with ${enq.brand_name}! I'd love to discuss this further.\n\nCould you share more details about:\n- Specific deliverables and content format\n- Campaign timeline and go-live dates\n- Usage rights and exclusivity period\n\nLooking forward to working together!\n\nBest regards`,
  },
  {
    label: "💰 Counter-offer",
    key: "counter",
    text: (enq) =>
      `Hi ${enq.contact_name || "there"},\n\nThanks for the ${enq.brand_name} collaboration brief! I'm interested in the campaign.\n\nAfter reviewing the scope and deliverables, I'd like to propose an adjusted rate of ₹45,000 which reflects:\n- Content creation and editing time\n- My audience reach and engagement rate\n- 30-day organic usage rights\n\nHappy to discuss further and find a structure that works for both sides.\n\nBest`,
  },
  {
    label: "❓ Clarify",
    key: "clarify",
    text: (enq) =>
      `Hi ${enq.contact_name || "there"},\n\nThanks for reaching out about ${enq.brand_name}!\n\nBefore I can provide my rates, could you clarify:\n- What platforms and content types are needed?\n- Is this a one-time collab or ongoing partnership?\n- What's the expected turnaround time?\n\nThis will help me put together the best proposal.\n\nThanks!`,
  },
  {
    label: "🚫 Decline",
    key: "decline",
    text: (enq) =>
      `Hi ${enq.contact_name || "there"},\n\nThank you for considering me for the ${enq.brand_name} campaign. I appreciate the opportunity!\n\nUnfortunately, I'm unable to take this on at the moment due to scheduling conflicts.\n\nI'd love to stay in touch for future opportunities that might be a better fit.\n\nBest wishes`,
  },
];

export const EnquiryDetailPage = () => {
  const { eid } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [noteText, setNoteText] = useState("");
  const [status, setStatus] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [copiedAction, setCopiedAction] = useState("");
  const [deleting, setDeleting] = useState(false);

  const loadDetail = async () => {
    try {
      const res = await fetch(`/api/enquiry-detail-data/${eid}`, {
        credentials: "include",
      });
      const d = await res.json();
      if (d.enquiry) {
        setData(d);
        setStatus(d.enquiry.status);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [eid]);

  const handleStatusUpdate = async (newStatus) => {
    setStatus(newStatus);
    await fetch(`/api/enquiry/${eid}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status: newStatus }),
    });
  };

  const handleAddNote = async (e) => {
    if (e) e.preventDefault();
    if (!noteText.trim()) return;
    await fetch(`/enquiries/${eid}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ text: noteText }),
    });
    setNoteText("");
    loadDetail();
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        `Delete this opportunity from ${data?.enquiry?.brand_name}? This action cannot be undone.`,
      )
    )
      return;
    setDeleting(true);
    await fetch(`/enquiries/${eid}/delete`, {
      method: "POST",
      credentials: "include",
    });
    navigate("/enquiries");
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopiedAction(label);
    setTimeout(() => setCopiedAction(""), 2000);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-neutral-400 space-y-3">
        <div className="spinner" />
        <p className="text-sm font-semibold">Loading deal details...</p>
      </div>
    );
  }

  if (!data?.enquiry) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-sm font-semibold text-rose-500">
          Enquiry not found.
        </p>
        <Link
          to="/enquiries"
          className="text-sm font-bold text-neutral-800 hover:underline"
        >
          Return to opportunities
        </Link>
      </div>
    );
  }

  const enq = data.enquiry;
  const trackingUrl =
    data.tracking_url ||
    `${window.location.origin}/track/${enq.tracking_token || "demo"}`;

  return (
    <div className="support-page space-y-6">
      {/* Back Link */}
      <Link
        to="/enquiries"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-500 hover:text-neutral-900 transition"
      >
        <ArrowLeft className="w-4 h-4" /> Back to opportunities
      </Link>

      {/* Brand Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#b9eedc] text-[#176b54] font-extrabold text-xl flex items-center justify-center shadow-sm">
            {enq.brand_name?.[0]?.toUpperCase() || "B"}
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-neutral-900">
              {enq.brand_name}
            </h1>
            <p className="text-sm text-neutral-500 font-medium mt-0.5">
              Contact: {enq.contact_name} ({enq.email}) · Received{" "}
              {enq.created_at_fmt}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={status}
            onChange={(e) => handleStatusUpdate(e.target.value)}
            className="bg-white border border-neutral-300 rounded-xl px-4 py-2 text-sm font-semibold text-neutral-800 shadow-sm focus:outline-none"
          >
            {data.statuses?.map((st) => (
              <option key={st.key} value={st.key}>
                {st.label}
              </option>
            ))}
          </select>
          <Link
            to={`/enquiries/${eid}/respond`}
            className="flex items-center gap-1.5 bg-[#315bfa] hover:bg-black text-white text-sm font-semibold px-4 py-2 rounded-xl transition shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Response Studio</span>
          </Link>
        </div>
      </div>

      {/* Main Working Grid: Left 2 cols, Right 1 col */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Deal Workflows */}
        <div className="lg:col-span-2 space-y-6">
          {/* Campaign Brief Card */}
          <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm space-y-2">
            <span className="text-sm font-bold tracking-wider text-neutral-400 uppercase block">
              Campaign Brief
            </span>
            <p className="text-sm font-semibold text-neutral-800 leading-relaxed whitespace-pre-line">
              {enq.campaign_brief ||
                enq.brief ||
                enq.campaign ||
                "A reel shoot."}
            </p>
            {enq.budget && (
              <div className="pt-2 flex items-center gap-2">
                <span className="text-sm text-neutral-500">
                  Proposed Budget:
                </span>
                <span className="text-sm font-bold text-[#176b54] bg-[#b9eedc]/40 px-2.5 py-0.5 rounded-xl">
                  {enq.budget}
                </span>
              </div>
            )}
          </div>

          {/* Quick Reply Templates Card */}
          <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-neutral-800" />
                <h4 className="font-bold text-sm tracking-tight text-neutral-900">
                  Quick Reply Templates
                </h4>
              </div>
              {copiedAction === "template" && (
                <span className="text-sm font-bold text-emerald-600 flex items-center gap-1">
                  <Check className="w-3 h-3" /> Copied template!
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {replyTemplates.map((tpl) => (
                <button
                  key={tpl.key}
                  onClick={() => {
                    const text = tpl.text(enq);
                    setSelectedTemplate(text);
                    copyToClipboard(text, "template");
                  }}
                  className="px-3.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 rounded-xl text-sm font-semibold text-neutral-800 transition"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
            {selectedTemplate && (
              <div className="mt-3 p-3.5 bg-[#f4f6fa] border border-neutral-200 rounded-2xl text-sm text-neutral-700 space-y-2">
                <div className="flex items-center justify-between font-bold text-sm text-neutral-500 uppercase">
                  <span>Generated Email Response</span>
                  <button
                    onClick={() =>
                      copyToClipboard(selectedTemplate, "template")
                    }
                    className="text-neutral-900 hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
                <p className="whitespace-pre-line leading-relaxed text-sm">
                  {selectedTemplate}
                </p>
              </div>
            )}
          </div>

          {/* Negotiation Notes Thread Card */}
          <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm tracking-tight text-neutral-900">
                Negotiation Notes Thread
              </h4>
              <span className="text-sm font-medium text-neutral-400">
                {enq.notes?.length || 0} notes
              </span>
            </div>

            {!enq.notes || enq.notes.length === 0 ? (
              <p className="text-sm text-neutral-400">
                No negotiation notes added yet.
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                {enq.notes.map((n, i) => (
                  <div
                    key={i}
                    className="p-3 bg-[#f4f6fa] border border-neutral-200/60 rounded-2xl text-sm flex items-start justify-between gap-2"
                  >
                    <p className="text-neutral-700 font-medium">
                      {n.text || n}
                    </p>
                    {n.created_at && (
                      <span className="text-sm text-neutral-400 shrink-0">
                        {n.created_at}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="relative">
              <textarea
                rows={3}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add counter offer, rate notes, or internal comments..."
                className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-2xl p-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 placeholder:text-neutral-400 resize-none text-neutral-900"
              />
              <button
                type="button"
                onClick={handleAddNote}
                className="absolute bottom-3 right-3 bg-[#315bfa] hover:bg-black text-white px-4 py-1.5 rounded-xl text-sm font-semibold flex items-center gap-1.5 shadow transition"
              >
                <Send className="w-3 h-3" /> Add
              </button>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Brand Actions, Timeline & Inspector */}
        <div className="space-y-6">
          {/* Brand Contact Card */}
          <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm space-y-4">
            <div>
              <h4 className="font-bold text-sm tracking-tight text-neutral-900">
                Brand Contact
              </h4>
              <div className="mt-2 space-y-0.5 text-sm text-neutral-600 font-medium">
                <p>
                  <span className="text-neutral-400">Name:</span>{" "}
                  {enq.contact_name}
                </p>
                <p>
                  <span className="text-neutral-400">Email:</span> {enq.email}
                </p>
              </div>
            </div>
            <Link
              to={`/enquiries/${eid}/respond`}
              className="w-full bg-[#315bfa] hover:bg-black text-white text-sm font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 transition shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Open Pitch & Response Studio
            </Link>
          </div>

          {/* Quick Actions Card */}
          <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm space-y-3">
            <h4 className="font-bold text-sm tracking-tight text-neutral-900">
              Quick Actions
            </h4>
            <div className="space-y-2">
              <button
                onClick={() =>
                  copyToClipboard(
                    enq.campaign_brief || enq.brief || "A reel shoot.",
                    "brief",
                  )
                }
                className="w-full border border-neutral-200 hover:bg-neutral-50 rounded-xl py-2 px-4 text-sm font-semibold text-neutral-700 flex items-center justify-center gap-2 transition"
              >
                {copiedAction === "brief" ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedAction === "brief"
                  ? "Copied brief!"
                  : "Copy campaign brief"}
              </button>
              <button
                onClick={() => copyToClipboard(trackingUrl, "link")}
                className="w-full border border-neutral-200 hover:bg-neutral-50 rounded-xl py-2 px-4 text-sm font-semibold text-neutral-700 flex items-center justify-center gap-2 transition"
              >
                {copiedAction === "link" ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <LinkIcon className="w-3.5 h-3.5" />
                )}
                {copiedAction === "link"
                  ? "Copied link!"
                  : "Copy brand status link"}
              </button>
              <a
                href={trackingUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full border border-neutral-200 hover:bg-neutral-50 rounded-xl py-2 px-4 text-sm font-semibold text-neutral-700 flex items-center justify-center gap-2 transition text-center"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Preview brand portal
              </a>
            </div>
          </div>

          {/* Deal Timeline Card */}
          <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm space-y-4">
            <h4 className="font-bold text-sm tracking-tight text-neutral-900">
              Deal Timeline
            </h4>
            <div className="border-l-2 border-neutral-200 pl-4 space-y-3 text-sm">
              <div>
                <p className="font-semibold text-neutral-800">Brief received</p>
                <p className="text-sm text-neutral-400">{enq.created_at_fmt}</p>
              </div>
              <div>
                <p className="font-semibold text-neutral-800">Under review</p>
              </div>
              {(status === "negotiating" ||
                status === "accepted" ||
                status === "closed") && (
                <div>
                  <p className="font-semibold text-[#354b9b]">
                    Negotiation active
                  </p>
                </div>
              )}
              {(status === "accepted" || status === "closed") && (
                <div>
                  <p className="font-semibold text-[#176b54]">Deal accepted</p>
                </div>
              )}
            </div>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="text-rose-500 hover:text-rose-600 text-sm font-semibold flex items-center gap-1.5 pt-2 transition disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete opportunity
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

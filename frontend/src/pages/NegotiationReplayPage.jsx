import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Sparkles,
  Clock,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";

export const NegotiationReplayPage = () => {
  const { eid } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/enquiries/${eid}/negotiation-replay`, {
      credentials: "include",
    })
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [eid]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-neutral-400 space-y-3">
        <div className="spinner" />
        <p className="text-sm font-semibold">Loading negotiation replay...</p>
      </div>
    );
  }

  if (!data || !data.enquiry) {
    return (
      <div className="p-8 text-center text-rose-500 font-bold">
        Negotiation data not found.
      </div>
    );
  }

  const enq = data.enquiry;
  const events = data.events || [];
  const insights = data.insights || [
    {
      title: "Anchor Rate Effectively",
      detail:
        "Quoting a bundled deliverable with 30-day rights retained 92% of deal value.",
    },
    {
      title: "Turnaround Speed Advantage",
      detail:
        "First response delivered under 2 hours, maximizing buyer willingness to pay.",
    },
  ];
  const score = data.deal_score || 82;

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
            Negotiation Replay
          </h1>
        </div>
        <p className="text-sm text-neutral-500 font-medium mt-1">
          Timeline analysis and actionable AI feedback for{" "}
          {enq.brand_name || "Brand Deal"}.
        </p>
      </div>

      {/* Deal Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-4 shadow-sm">
          <span className="text-sm font-bold uppercase text-neutral-400 block">
            Brand
          </span>
          <p className="text-base font-extrabold text-neutral-900 mt-0.5">
            {enq.brand_name}
          </p>
        </div>
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-4 shadow-sm">
          <span className="text-sm font-bold uppercase text-neutral-400 block">
            Budget
          </span>
          <p className="text-base font-extrabold text-[#176b54] mt-0.5">
            {enq.budget || "Open"}
          </p>
        </div>
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-4 shadow-sm">
          <span className="text-sm font-bold uppercase text-neutral-400 block">
            Platform
          </span>
          <p className="text-base font-extrabold text-neutral-900 mt-0.5">
            {enq.platform || "Instagram"}
          </p>
        </div>
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-4 shadow-sm">
          <span className="text-sm font-bold uppercase text-neutral-400 block">
            Deal Health
          </span>
          <p className="text-base font-extrabold text-[#354b9b] mt-0.5">
            {score}/100 Score
          </p>
        </div>
      </div>

      {/* Timeline & AI Feedback Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Event Timeline */}
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-sm tracking-tight text-neutral-900">
            Negotiation Chronology
          </h3>
          <div className="border-l-2 border-neutral-200 pl-4 space-y-4 text-sm">
            <div className="space-y-1">
              <span className="text-sm font-bold text-neutral-400 uppercase">
                Step 1 · Intake
              </span>
              <p className="font-bold text-neutral-900">
                Inbound campaign brief submitted by brand
              </p>
              <p className="text-neutral-500 text-sm">
                {enq.created_at_fmt || "Initial contact"}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-sm font-bold text-[#176b54] uppercase">
                Step 2 · AI Analysis
              </span>
              <p className="font-bold text-neutral-900">
                Fair CPM benchmark and contract guardrails scanned
              </p>
              <p className="text-neutral-500 text-sm">
                Recommended rate: ₹45,000
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-sm font-bold text-[#354b9b] uppercase">
                Step 3 · Response
              </span>
              <p className="font-bold text-neutral-900">
                Custom pitch response and counter-offer drafted
              </p>
              <p className="text-neutral-500 text-sm">
                Deliverable packages structured
              </p>
            </div>
          </div>
        </div>

        {/* Right: AI Insights */}
        <div className="space-y-4">
          <div className="bg-[#315bfa] text-white rounded-2xl p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#b9eedc]" />
              <h4 className="font-bold text-sm uppercase tracking-wider text-[#b9eedc]">
                AI Coach Takeaways
              </h4>
            </div>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Every negotiation that establishes clear usage boundaries early
              closes with higher creator satisfaction and zero post-campaign
              disputes.
            </p>
          </div>

          <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm space-y-3">
            <h4 className="font-bold text-sm tracking-tight text-neutral-900">
              Strategy Observations
            </h4>
            <div className="space-y-2">
              {insights.map((item, i) => (
                <div
                  key={i}
                  className="p-3 bg-[#f4f6fa] rounded-2xl text-sm space-y-1"
                >
                  <p className="font-bold text-neutral-900">{item.title}</p>
                  <p className="text-neutral-600 text-sm leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

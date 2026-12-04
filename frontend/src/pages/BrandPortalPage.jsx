import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { CheckCircle2, Clock, Mail, ExternalLink } from "lucide-react";

export const BrandPortalPage = () => {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/track-data/${token}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.found) setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-neutral-400 space-y-3">
        <div className="spinner" />
        <p className="text-sm font-semibold">Loading deal status...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#f4f6fa] flex items-center justify-center p-6 text-center">
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-8 max-w-md shadow-sm space-y-3">
          <p className="text-sm font-bold text-rose-500">
            Invalid or expired tracking link
          </p>
          <p className="text-sm text-neutral-400">
            Please request an updated link from the creator.
          </p>
        </div>
      </div>
    );
  }

  const steps = [
    { key: "submitted", title: "Brief Submitted", sub: "Received by creator" },
    {
      key: "reviewing",
      title: "Under Review",
      sub: "Reviewing scope & content fit",
    },
    {
      key: "negotiating",
      title: "In Negotiation",
      sub: "Aligning on packages & dates",
    },
    { key: "accepted", title: "Deal Confirmed", sub: "Production approved" },
    { key: "closed", title: "Fulfilled", sub: "Deliverables live" },
  ];

  return (
    <div className="min-h-screen bg-[#f4f6fa] py-10 px-4 sm:px-6 lg:px-8">
      {/* Header Bar */}
      <div className="max-w-2xl mx-auto flex items-center justify-between pb-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-rose-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
            ⚡
          </div>
          <span className="font-extrabold text-sm text-neutral-900">
            Dealinbox
          </span>
          <span className="text-sm uppercase font-bold text-neutral-400 tracking-wider">
            · Brand Tracker
          </span>
        </Link>
        <span className="px-3 py-1 bg-[#b9eedc]/40 text-[#176b54] rounded-xl text-sm font-extrabold uppercase tracking-wider">
          {data.status_label || data.status || "Active"}
        </span>
      </div>

      <div className="max-w-2xl mx-auto space-y-6">
        {/* Deal Header Card */}
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#315bfa] text-white flex items-center justify-center font-extrabold text-lg">
              {data.creator_name?.[0]?.toUpperCase() || "C"}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900">
                {data.brand_name} × {data.creator_name}
              </h1>
              <p className="text-sm text-neutral-400 font-medium mt-0.5">
                Campaign brief submitted on {data.created_at_fmt}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 bg-[#f4f6fa] rounded-2xl">
              <span className="text-sm uppercase font-bold text-neutral-400 block">
                Platform
              </span>
              <p className="text-sm font-bold text-neutral-800 mt-0.5">
                {data.platform || "Instagram"}
              </p>
            </div>
            <div className="p-3 bg-[#f4f6fa] rounded-2xl">
              <span className="text-sm uppercase font-bold text-neutral-400 block">
                Budget
              </span>
              <p className="text-sm font-bold text-[#176b54] mt-0.5">
                {data.budget || "TBD"}
              </p>
            </div>
            <div className="p-3 bg-[#f4f6fa] rounded-2xl">
              <span className="text-sm uppercase font-bold text-neutral-400 block">
                Timeline
              </span>
              <p className="text-sm font-bold text-neutral-800 mt-0.5">
                {data.timeline || "Flexible"}
              </p>
            </div>
            <div className="p-3 bg-[#f4f6fa] rounded-2xl">
              <span className="text-sm uppercase font-bold text-neutral-400 block">
                Brand Email
              </span>
              <p className="text-sm font-bold text-neutral-800 mt-0.5 truncate">
                {data.email}
              </p>
            </div>
          </div>
        </div>

        {/* Milestone Steps Card */}
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <h2 className="font-extrabold text-base tracking-tight text-neutral-900">
            Campaign Progression
          </h2>

          <div className="border-l-2 border-neutral-200 pl-4 space-y-5 text-sm">
            {steps.map((step, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-bold text-neutral-900">
                    {step.title}
                  </span>
                </div>
                <p className="text-sm text-neutral-400 pl-6">{step.sub}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Campaign Brief Summary */}
        {data.brief && (
          <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm space-y-2">
            <span className="text-sm font-bold uppercase tracking-wider text-neutral-400 block">
              Submitted Campaign Brief
            </span>
            <p className="text-sm text-neutral-700 leading-relaxed font-medium">
              {data.brief}
            </p>
          </div>
        )}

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

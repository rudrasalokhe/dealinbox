import React, { useState, useEffect } from "react";
import {
  Flame,
  ArrowRight,
  X,
  ExternalLink,
  Clock,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { Link } from "react-router-dom";

export const HeatmapPage = () => {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDeal, setSelectedDeal] = useState(null);

  useEffect(() => {
    fetch("/api/urgency-heatmap", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        setDeals(d.deals || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-neutral-400 space-y-3">
        <div className="spinner" />
        <p className="text-sm font-semibold">
          Scanning open deals for urgency signals...
        </p>
      </div>
    );
  }

  const getLevel = (d) => d?.urgency?.level || "low";
  const getScore = (d) => d?.urgency?.score || 0;

  return (
    <div className="support-page space-y-6">
      {/* Title */}
      <div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
            <Flame className="w-4 h-4" />
          </div>
          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-neutral-900">
            Urgency Board
          </h1>
        </div>
        <p className="text-sm text-neutral-500 font-medium mt-1">
          Deals scored by deadline urgency, deal size, and response delay to
          prevent money left on the table.
        </p>
      </div>

      {/* Legend */}
      <div className="bg-white border border-neutral-200/80 rounded-2xl p-4 shadow-sm flex flex-wrap items-center gap-6 text-sm font-semibold text-neutral-600">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-xl bg-rose-500"></span>
          <span>High Urgency (70–100) — Act now</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-xl bg-amber-400"></span>
          <span>Medium (40–69) — Review soon</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-xl bg-[#b9eedc]"></span>
          <span>Low (0–39) — Steady pipeline</span>
        </div>
      </div>

      {deals.length === 0 ? (
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-12 text-center text-neutral-400 space-y-2">
          <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500" />
          <p className="text-sm font-bold text-neutral-800">All caught up!</p>
          <p className="text-sm text-neutral-500">
            No overdue deals requiring urgent response right now.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {deals.map((d) => {
            const level = getLevel(d);
            const score = getScore(d);
            const badgeBg =
              level === "high"
                ? "bg-rose-100 text-rose-700"
                : level === "medium"
                  ? "bg-[#f9e4b5] text-[#713f12]"
                  : "bg-[#b9eedc]/40 text-[#176b54]";

            const fillBg =
              level === "high"
                ? "bg-rose-500"
                : level === "medium"
                  ? "bg-amber-400"
                  : "bg-[#b9eedc]";

            return (
              <div
                key={d.id}
                onClick={() =>
                  setSelectedDeal(selectedDeal?.id === d.id ? null : d)
                }
                className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm hover:shadow-md transition cursor-pointer flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-base font-bold text-neutral-900 tracking-tight">
                      {d.brand}
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-xl text-sm font-extrabold uppercase ${badgeBg}`}
                    >
                      {score}/100 · {level}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-500">
                    {d.platform} ·{" "}
                    <strong className="text-neutral-800">{d.budget}</strong>
                  </p>
                  <p className="text-sm text-neutral-400 mt-1">
                    Received {d.created}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="w-full bg-neutral-100 rounded-xl h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-xl ${fillBg}`}
                      style={{ width: `${score}%` }}
                    />
                  </div>
                  <p className="text-sm text-neutral-500 font-medium">
                    {d?.urgency?.reason || `${score}% urgency score`}
                  </p>
                </div>

                <div className="pt-2 border-t border-neutral-100 flex items-center justify-between">
                  <span className="text-sm font-semibold text-neutral-400">
                    View Action
                  </span>
                  <Link
                    to={`/enquiries/${d.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1 text-sm font-bold text-neutral-900 hover:text-black"
                  >
                    Open Deal <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Deal Inspection Drawer */}
      {selectedDeal && (
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-neutral-900">
              Urgency Breakdown: {selectedDeal.brand}
            </h3>
            <button
              onClick={() => setSelectedDeal(null)}
              className="text-neutral-400 hover:text-neutral-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="p-3 bg-[#f4f6fa] rounded-2xl">
              <span className="text-neutral-400 font-bold uppercase text-sm block">
                Contact
              </span>
              <p className="font-semibold text-neutral-800 mt-1">
                {selectedDeal.contact || "Direct inquiry"}
              </p>
            </div>
            <div className="p-3 bg-[#f4f6fa] rounded-2xl">
              <span className="text-neutral-400 font-bold uppercase text-sm block">
                Budget
              </span>
              <p className="font-semibold text-neutral-800 mt-1">
                {selectedDeal.budget || "TBD"}
              </p>
            </div>
            <div className="p-3 bg-[#f4f6fa] rounded-2xl">
              <span className="text-neutral-400 font-bold uppercase text-sm block">
                AI Action
              </span>
              <p className="font-semibold text-violet-700 mt-1">
                Send counter-offer within 24h
              </p>
            </div>
          </div>
          <Link
            to={`/enquiries/${selectedDeal.id}/respond`}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#315bfa] hover:bg-black text-white text-sm font-semibold rounded-xl shadow-sm transition"
          >
            <span>Launch Pitch Studio</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
};

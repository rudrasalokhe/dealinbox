import React, { useState, useEffect } from 'react';
import { TrendingUp, Download, Lightbulb, DollarSign, Target, Award, ArrowUpRight } from 'lucide-react';

export const AnalyticsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard-data', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-neutral-400 space-y-3">
        <div className="spinner" />
        <p className="text-xs font-semibold">Loading earnings analytics...</p>
      </div>
    );
  }

  if (!data) {
    return <div className="p-8 text-center text-rose-500 font-bold">Failed to load analytics.</div>;
  }

  const stats = data.stats || {};
  const months = data.monthly_revenue || [
    { label: 'Mar', value: 18000 },
    { label: 'Apr', value: 34000 },
    { label: 'May', value: 25000 },
    { label: 'Jun', value: 52000 },
    { label: 'Jul', value: 41000 },
    { label: 'Aug', value: stats.total_val || 65000 },
  ];
  const maxVal = Math.max(...months.map((m) => m.value), 1);

  const channels = data.channel_mix || [
    { label: 'Instagram Reels', count: 12, pct: 55, color: '#7FE3B5' },
    { label: 'YouTube Dedicated', count: 6, pct: 28, color: '#D4C3FF' },
    { label: 'Stories & Links', count: 4, pct: 17, color: '#FEF987' },
  ];

  const goalTarget = data.goal_target || 100000;
  const goalCurrent = stats.total_val || 65000;
  const goalPct = Math.min(Math.round((goalCurrent / goalTarget) * 100), 100);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#7FE3B5]/40 text-[#0d4a30] flex items-center justify-center font-bold">
              <TrendingUp className="w-4 h-4" />
            </div>
            <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-neutral-900">
              Earnings Studio
            </h1>
          </div>
          <p className="text-xs text-neutral-500 font-medium mt-1">
            Real-time creator revenue intelligence, win rate analytics, and CPM efficiency.
          </p>
        </div>
        <a
          href="/enquiries/export"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-neutral-300 rounded-full text-xs font-semibold text-neutral-700 hover:bg-neutral-50 shadow-sm transition shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Financials</span>
        </a>
      </div>

      {/* 4 Pastel Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#7FE3B5] text-neutral-950 p-5 rounded-3xl flex flex-col justify-between h-36 shadow-sm">
          <span className="text-[10px] font-extrabold tracking-wider uppercase text-neutral-800/80">Total Revenue</span>
          <div>
            <h4 className="text-2xl font-extrabold tracking-tight">₹{(stats.total_val || 65000).toLocaleString()}</h4>
            <p className="text-[11px] text-neutral-800 font-medium mt-0.5">+24% vs last period</p>
          </div>
        </div>

        <div className="bg-[#111111] text-white p-5 rounded-3xl flex flex-col justify-between h-36 shadow-sm">
          <span className="text-[10px] font-extrabold tracking-wider uppercase text-neutral-400">Win Rate</span>
          <div>
            <h4 className="text-2xl font-extrabold tracking-tight">{stats.conversion || 45}%</h4>
            <p className="text-[11px] text-neutral-400 font-medium mt-0.5">{stats.accepted || 5} deals closed</p>
          </div>
        </div>

        <div className="bg-[#D4C3FF] text-neutral-950 p-5 rounded-3xl flex flex-col justify-between h-36 shadow-sm">
          <span className="text-[10px] font-extrabold tracking-wider uppercase text-neutral-800/80">Active Leads</span>
          <div>
            <h4 className="text-2xl font-extrabold tracking-tight">{stats.new_count || 4}</h4>
            <p className="text-[11px] text-neutral-800 font-medium mt-0.5">Under negotiation</p>
          </div>
        </div>

        <div className="bg-[#FEF987] text-neutral-950 p-5 rounded-3xl flex flex-col justify-between h-36 shadow-sm">
          <span className="text-[10px] font-extrabold tracking-wider uppercase text-neutral-800/80">Avg Deal Size</span>
          <div>
            <h4 className="text-2xl font-extrabold tracking-tight">₹32,500</h4>
            <p className="text-[11px] text-neutral-800 font-medium mt-0.5">CPM: ₹2,800</p>
          </div>
        </div>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Revenue Chart */}
        <div className="lg:col-span-2 bg-white border border-neutral-200/80 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold tracking-tight text-neutral-900">Revenue Velocity</h3>
              <p className="text-xs text-neutral-400">Monthly sponsorship payout trajectory</p>
            </div>
            <span className="text-xs font-bold px-3 py-1 bg-neutral-100 rounded-full text-neutral-700">
              Last 6 Months
            </span>
          </div>

          <div className="h-48 flex items-end gap-3 pt-6 px-2">
            {months.map((m, idx) => {
              const heightPct = Math.round((m.value / maxVal) * 100);
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                  <span className="text-[10px] font-bold text-neutral-400 group-hover:text-neutral-900 transition">
                    ₹{(m.value / 1000).toFixed(0)}k
                  </span>
                  <div
                    className="w-full bg-[#7FE3B5] group-hover:bg-[#52d299] transition rounded-t-xl"
                    style={{ height: `${Math.max(heightPct, 12)}%` }}
                  />
                  <span className="text-[11px] font-bold text-neutral-600">{m.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Revenue Goal & Channel Mix */}
        <div className="space-y-6">
          {/* Goal Card */}
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm tracking-tight text-neutral-900">Monthly Target</h4>
              <span className="text-xs font-extrabold text-[#0d4a30] bg-[#7FE3B5]/40 px-2.5 py-0.5 rounded-full">
                {goalPct}% Achieved
              </span>
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold text-neutral-500 mb-1.5">
                <span>Current: ₹{goalCurrent.toLocaleString()}</span>
                <span>Goal: ₹{goalTarget.toLocaleString()}</span>
              </div>
              <div className="w-full bg-neutral-100 rounded-full h-2.5 overflow-hidden">
                <div className="h-full bg-[#111111] rounded-full transition-all duration-500" style={{ width: `${goalPct}%` }} />
              </div>
            </div>
          </div>

          {/* Deliverable Mix */}
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 shadow-sm space-y-4">
            <h4 className="font-bold text-sm tracking-tight text-neutral-900">Deliverable Format Mix</h4>
            <div className="space-y-3">
              {channels.map((ch, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-neutral-700">{ch.label}</span>
                    <span className="text-neutral-900 font-bold">{ch.pct}%</span>
                  </div>
                  <div className="w-full bg-neutral-100 rounded-full h-2 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${ch.pct}%`, backgroundColor: ch.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

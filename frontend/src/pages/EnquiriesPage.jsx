import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Filter,
  Star,
  Search,
  Download,
  ChevronRight,
  Briefcase,
  Sparkles,
} from "lucide-react";

export const EnquiriesPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(
    () => new URLSearchParams(window.location.search).get("status") || "",
  );
  const [search, setSearch] = useState("");

  const loadData = async (status = "") => {
    setLoading(true);
    try {
      const res = await fetch(`/api/enquiries-data?status=${status}`, {
        credentials: "include",
      });
      const d = await res.json();
      setData(d);
    } catch (err) {
      console.error("Enquiries fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(statusFilter);
  }, [statusFilter]);

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-neutral-400 space-y-3">
        <div className="spinner" />
        <p className="text-sm font-semibold">Loading brand opportunities...</p>
      </div>
    );
  }

  const filteredEnquiries = (data?.enquiries || []).filter((e) =>
    search
      ? (
          e.brand_name +
          " " +
          e.contact_name +
          " " +
          e.email +
          " " +
          (e.brief || "")
        )
          .toLowerCase()
          .includes(search.toLowerCase())
      : true,
  );

  return (
    <div className="support-page space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-neutral-900">
            Brand Opportunities
          </h1>
          <p className="text-sm text-neutral-500 font-medium mt-1">
            Track, negotiate, and organize incoming sponsorship inquiries with
            AI.
          </p>
        </div>
        <a
          href="/enquiries/export"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-neutral-300 rounded-xl text-sm font-semibold text-neutral-700 hover:bg-neutral-50 shadow-sm transition shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </a>
      </div>

      {/* Filter Tabs & Search Card */}
      <div className="bg-white border border-neutral-200/80 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 custom-scrollbar">
          <button
            onClick={() => setStatusFilter("")}
            className={`px-4 py-1.5 rounded-xl text-sm font-semibold transition shrink-0 ${
              statusFilter === ""
                ? "bg-[#315bfa] text-white shadow-sm"
                : "bg-neutral-100 hover:bg-neutral-200 text-neutral-700"
            }`}
          >
            All ({data?.counts?.all || 0})
          </button>
          {data?.statuses?.map((st) => (
            <button
              key={st.key}
              onClick={() => setStatusFilter(st.key)}
              className={`px-4 py-1.5 rounded-xl text-sm font-semibold transition shrink-0 ${
                statusFilter === st.key
                  ? "bg-[#315bfa] text-white shadow-sm"
                  : "bg-neutral-100 hover:bg-neutral-200 text-neutral-700"
              }`}
            >
              {st.label} ({data?.counts?.[st.key] || 0})
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64 shrink-0">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Search deals..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl pl-9 pr-4 py-1.5 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 placeholder:text-neutral-400"
          />
        </div>
      </div>

      {/* Opportunities List */}
      <div className="space-y-3">
        {filteredEnquiries.length === 0 ? (
          <div className="bg-white border border-neutral-200/80 rounded-2xl p-12 text-center text-neutral-400 space-y-2">
            <Briefcase className="w-8 h-8 mx-auto text-neutral-300" />
            <p className="text-sm font-semibold text-neutral-700">
              No brand opportunities found in this view.
            </p>
            <p className="text-sm text-neutral-400">
              Share your public collab link to start receiving inbound deals!
            </p>
          </div>
        ) : (
          filteredEnquiries.map((enq) => (
            <div
              key={enq.id}
              className="bg-white border border-neutral-200/80 rounded-2xl p-5 shadow-sm hover:shadow-md transition flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-[#b9eedc]/40 text-[#176b54] font-extrabold text-base flex items-center justify-center shrink-0">
                  {enq.brand_name ? enq.brand_name[0].toUpperCase() : "B"}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-neutral-900">
                      {enq.brand_name}
                    </h3>
                    {enq.starred && (
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    )}
                    <span className="px-2.5 py-0.5 rounded-xl text-sm font-bold uppercase tracking-wider bg-neutral-100 text-neutral-600">
                      {enq.platform || "Instagram"}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-500 font-medium mt-1">
                    {enq.contact_name} ({enq.email}) · Budget:{" "}
                    <span className="font-extrabold text-[#176b54] bg-[#b9eedc]/40 px-2 py-0.5 rounded-xl text-sm ml-1">
                      {enq.budget || "TBD"}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 self-end md:self-center">
                <span className="text-sm font-semibold px-3 py-1 rounded-xl bg-neutral-100 text-neutral-700 capitalize">
                  {enq.status ? enq.status.replace("_", " ") : "New"}
                </span>
                <Link
                  to={`/enquiries/${enq.id}`}
                  className="flex items-center gap-1.5 px-4 py-2 bg-[#315bfa] hover:bg-black text-white text-sm font-semibold rounded-xl transition shadow-sm"
                >
                  <span>Open Deal</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

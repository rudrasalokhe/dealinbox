import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Film, Tv, Sparkles, Repeat, ArrowRight, Send, Copy, Link as LinkIcon, 
  ExternalLink, Trash2, Check, Clock, TrendingUp, DollarSign, Briefcase
} from 'lucide-react';

export const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [copiedAction, setCopiedAction] = useState('');

  useEffect(() => {
    fetch('/api/dashboard-data', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        if (d?.recent?.[0]?.notes) {
          setNotes(d.recent[0].notes);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleAddNote = () => {
    if (!newNote.trim()) return;
    const noteObj = {
      text: newNote,
      created_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setNotes((prev) => [...prev, noteObj]);
    setNewNote('');
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopiedAction(label);
    setTimeout(() => setCopiedAction(''), 2000);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-neutral-400 space-y-3">
        <div className="spinner" />
        <p className="text-xs font-semibold">Loading your deal workspace...</p>
      </div>
    );
  }

  // Active or top enquiry for working card
  const topEnquiry = data?.recent?.[0] || {
    id: 'demo-1',
    brand: 'Rudra Brand Collab',
    contact_name: user?.name || 'Rudra',
    email: user?.email || 'r@gmail.com',
    campaign: 'A reel shoot.',
    brief: 'A reel shoot. 30-45s Reel showcasing daily lifestyle routine with organic product placement in first 3 seconds.',
    status: 'under_review',
    created_at_fmt: 'Oct 27, 2026 · 06:47 AM'
  };

  const templates = [
    {
      label: '✅ Interested',
      text: `Hi ${topEnquiry.contact_name || 'there'},\n\nThank you for reaching out about collaborating with ${topEnquiry.brand || 'your brand'}! I'd love to review the brief and align on deliverables, timeline, and usage rights.`
    },
    {
      label: '💰 Counter-offer',
      text: `Hi ${topEnquiry.contact_name || 'there'},\n\nThanks for sharing the campaign brief! Based on the requested deliverables and organic reach benchmarks, my rate for this package is ₹45,000 (inclusive of 30 days organic usage). Let me know if this aligns with your budget!`
    },
    {
      label: '❓ Clarify',
      text: `Hi ${topEnquiry.contact_name || 'there'},\n\nBefore confirming my quote, could you clarify:\n1. Will this involve paid ad whitelisting / Meta boost?\n2. What is the expected go-live date?\n3. Any category exclusivity required?`
    },
    {
      label: '🚫 Decline',
      text: `Hi ${topEnquiry.contact_name || 'there'},\n\nThank you for considering me for this campaign! Currently, I am fully booked for this month and unable to take on new deliverables, but I would love to connect for future campaigns.`
    }
  ];

  return (
    <div className="space-y-8">
      {/* Page Title Header */}
      <div className="space-y-1">
        <h1 className="text-4xl lg:text-[42px] font-extrabold tracking-tight text-neutral-900 leading-[1.1]">
          Never Leave Money on the Table.<br />Negotiate with AI.
        </h1>
        <p className="text-sm text-neutral-500 font-medium">
          Your next brand deal, closed faster with AI.
        </p>
      </div>

      {/* Black Hero Feature Banner */}
      <div className="bg-[#111111] text-white rounded-3xl p-6 lg:p-8 flex items-center justify-between shadow-sm relative overflow-hidden">
        <div className="max-w-xl space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-[10px] font-bold uppercase tracking-wider text-[#7FE3B5]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#7FE3B5] animate-pulse"></span>
            Care that fits your workflow · AI Copilot
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Your next brand deal, closed faster with AI.</h2>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Automated brief parsing, contract guardrails, and fair CPM benchmarks for modern creators.
          </p>
        </div>
        <Link
          to={topEnquiry?.id ? `/enquiries/${topEnquiry.id}/respond` : '/enquiries'}
          className="w-12 h-12 rounded-full bg-white text-black hover:scale-105 active:scale-95 flex items-center justify-center transition shadow-lg shrink-0"
        >
          <ArrowRight className="w-5 h-5 stroke-[2.5]" />
        </Link>
      </div>

      {/* KPI Overview Pills */}
      {data?.stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border border-neutral-200/80 rounded-2xl p-4 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">Total Pipeline</span>
            <p className="text-xl font-extrabold text-neutral-900 mt-0.5">₹{(data.stats.total_val || 0).toLocaleString()}</p>
            <p className="text-[11px] text-neutral-500 mt-0.5">Active & closed deals</p>
          </div>
          <div className="bg-white border border-neutral-200/80 rounded-2xl p-4 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">New Enquiries</span>
            <p className="text-xl font-extrabold text-[#0d4a30] mt-0.5">{data.stats.new_count || 0}</p>
            <p className="text-[11px] text-neutral-500 mt-0.5">Awaiting review</p>
          </div>
          <div className="bg-white border border-neutral-200/80 rounded-2xl p-4 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">Win Rate</span>
            <p className="text-xl font-extrabold text-[#3d1c82] mt-0.5">{data.stats.conversion || 0}%</p>
            <p className="text-[11px] text-neutral-500 mt-0.5">{data.stats.accepted || 0} accepted</p>
          </div>
          <div className="bg-white border border-neutral-200/80 rounded-2xl p-4 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">Profile Optimization</span>
            <p className="text-xl font-extrabold text-neutral-900 mt-0.5">{data.stats.profile_completion_pct || 0}%</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Collab page active</p>
          </div>
        </div>
      )}

      {/* Campaign Formats Pastel Cards (Lyf/Dstudio inspired) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold tracking-tight text-neutral-900">Campaign formats</h3>
          <Link
            to="/enquiries"
            className="text-xs font-semibold text-neutral-500 hover:text-neutral-900 transition flex items-center gap-1"
          >
            Explore All <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Mint Card */}
          <div
            onClick={() => navigate('/positioning')}
            className="bg-[#7FE3B5] text-neutral-950 p-5 rounded-3xl flex flex-col justify-between h-44 transition hover:-translate-y-0.5 shadow-sm cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center">
              <Film className="w-4 h-4 text-neutral-900" />
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[10px] font-extrabold tracking-wider uppercase text-neutral-800/80">Strategy</p>
                <h4 className="font-bold text-base tracking-tight leading-tight">Reels & Shorts</h4>
                <p className="text-[11px] text-neutral-850 mt-1 opacity-75">Fast turnaround</p>
              </div>
              <div className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Jet Black Card */}
          <div
            onClick={() => navigate('/positioning')}
            className="bg-[#111111] text-white p-5 rounded-3xl flex flex-col justify-between h-44 transition hover:-translate-y-0.5 shadow-sm cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
              <Tv className="w-4 h-4 text-white" />
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[10px] font-extrabold tracking-wider uppercase text-neutral-400">Plans</p>
                <h4 className="font-bold text-base tracking-tight leading-tight">Dedicated Video</h4>
                <p className="text-[11px] text-neutral-400 mt-1">High CPM value</p>
              </div>
              <div className="w-7 h-7 rounded-full bg-white text-black flex items-center justify-center shrink-0">
                <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </div>
            </div>
          </div>

          {/* Lavender Card */}
          <div
            onClick={() => navigate('/positioning')}
            className="bg-[#D4C3FF] text-neutral-950 p-5 rounded-3xl flex flex-col justify-between h-44 transition hover:-translate-y-0.5 shadow-sm cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-neutral-900" />
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[10px] font-extrabold tracking-wider uppercase text-neutral-800/80">Strategy</p>
                <h4 className="font-bold text-base tracking-tight leading-tight">Stories & Links</h4>
                <p className="text-[11px] text-neutral-850 mt-1 opacity-75">24h quick burst</p>
              </div>
              <div className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Pale Yellow Card */}
          <div
            onClick={() => navigate('/positioning')}
            className="bg-[#FEF987] text-neutral-950 p-5 rounded-3xl flex flex-col justify-between h-44 transition hover:-translate-y-0.5 shadow-sm cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center">
              <Repeat className="w-4 h-4 text-neutral-900" />
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[10px] font-extrabold tracking-wider uppercase text-neutral-800/80">Plans</p>
                <h4 className="font-bold text-base tracking-tight leading-tight">Brand Retainers</h4>
                <p className="text-[11px] text-neutral-850 mt-1 opacity-75">Predictable MRR</p>
              </div>
              <div className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Working Grid: Briefs, Notes, Actions & Sidebar Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Deal Workflows */}
        <div className="lg:col-span-2 space-y-6">
          {/* Campaign Brief Card */}
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold tracking-wider text-neutral-400 uppercase block">
                Campaign Brief · {topEnquiry.brand || 'Brand Deal'}
              </span>
              {topEnquiry.id && (
                <Link
                  to={`/enquiries/${topEnquiry.id}`}
                  className="text-xs font-semibold text-neutral-500 hover:text-neutral-900 transition flex items-center gap-1"
                >
                  View Details <ArrowRight className="w-3 h-3" />
                </Link>
              )}
            </div>
            <p className="text-sm font-semibold text-neutral-800">
              {topEnquiry.brief || topEnquiry.campaign || 'A reel shoot.'}
            </p>
          </div>

          {/* Quick Reply Templates Card */}
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-neutral-800" />
                <h4 className="font-bold text-sm tracking-tight text-neutral-900">Quick Reply Templates</h4>
              </div>
              {copiedAction === 'template' && (
                <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                  <Check className="w-3 h-3" /> Copied template to clipboard!
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {templates.map((tpl, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setSelectedTemplate(tpl);
                    copyToClipboard(tpl.text, 'template');
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    selectedTemplate?.label === tpl.label
                      ? 'bg-[#111111] text-white shadow'
                      : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800'
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
            {selectedTemplate && (
              <div className="mt-3 p-3.5 bg-[#F8F8FA] border border-neutral-200 rounded-2xl text-xs text-neutral-700 space-y-2">
                <div className="flex items-center justify-between font-bold text-[11px] text-neutral-500 uppercase">
                  <span>Draft Preview</span>
                  <button
                    onClick={() => copyToClipboard(selectedTemplate.text, 'template')}
                    className="text-neutral-900 hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
                <p className="whitespace-pre-line leading-relaxed text-[11px]">
                  {selectedTemplate.text}
                </p>
              </div>
            )}
          </div>

          {/* Negotiation Notes Thread Card */}
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm tracking-tight text-neutral-900">Negotiation Notes Thread</h4>
              <span className="text-[11px] font-medium text-neutral-400">{notes.length} notes</span>
            </div>

            {notes.length === 0 ? (
              <p className="text-xs text-neutral-400">No negotiation notes added yet.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-1">
                {notes.map((n, i) => (
                  <div key={i} className="p-3 bg-[#F8F8FA] border border-neutral-200/60 rounded-2xl text-xs flex items-start justify-between gap-2">
                    <p className="text-neutral-700 font-medium">{n.text || n}</p>
                    {n.created_at && (
                      <span className="text-[10px] text-neutral-400 shrink-0">{n.created_at}</span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="relative">
              <textarea
                rows={3}
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Add counter offer, rate notes, or internal comments..."
                className="w-full bg-[#F8F8FA] border border-neutral-200 rounded-2xl p-4 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 placeholder:text-neutral-400 resize-none text-neutral-900"
              />
              <button
                type="button"
                onClick={handleAddNote}
                className="absolute bottom-3 right-3 bg-[#111111] hover:bg-black text-white px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow transition"
              >
                <Send className="w-3 h-3" /> Add
              </button>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Brand Actions, Timeline & Inspector */}
        <div className="space-y-6">
          {/* Brand Contact Card */}
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 shadow-sm space-y-4">
            <div>
              <h4 className="font-bold text-sm tracking-tight text-neutral-900">Brand Contact</h4>
              <div className="mt-2 space-y-0.5 text-xs text-neutral-600 font-medium">
                <p>
                  <span className="text-neutral-400">Name:</span> {topEnquiry.contact_name || 'Rudra'}
                </p>
                <p>
                  <span className="text-neutral-400">Email:</span> {topEnquiry.email || 'r@gmail.com'}
                </p>
              </div>
            </div>
            <Link
              to={topEnquiry?.id ? `/enquiries/${topEnquiry.id}/respond` : '/enquiries'}
              className="w-full bg-[#111111] hover:bg-black text-white text-xs font-semibold py-2.5 rounded-full flex items-center justify-center gap-2 transition shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Open Pitch & Response Studio
            </Link>
          </div>

          {/* Quick Actions Card */}
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 shadow-sm space-y-3">
            <h4 className="font-bold text-sm tracking-tight text-neutral-900">Quick Actions</h4>
            <div className="space-y-2">
              <button
                onClick={() => copyToClipboard(topEnquiry.brief || topEnquiry.campaign || 'A reel shoot.', 'brief')}
                className="w-full border border-neutral-200 hover:bg-neutral-50 rounded-full py-2 px-4 text-xs font-semibold text-neutral-700 flex items-center justify-center gap-2 transition"
              >
                {copiedAction === 'brief' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedAction === 'brief' ? 'Copied brief!' : 'Copy campaign brief'}
              </button>
              <button
                onClick={() => copyToClipboard(`${window.location.origin}/track/${topEnquiry.tracking_token || 'demo'}`, 'link')}
                className="w-full border border-neutral-200 hover:bg-neutral-50 rounded-full py-2 px-4 text-xs font-semibold text-neutral-700 flex items-center justify-center gap-2 transition"
              >
                {copiedAction === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <LinkIcon className="w-3.5 h-3.5" />}
                {copiedAction === 'link' ? 'Copied link!' : 'Copy brand status link'}
              </button>
              <a
                href={`/@${user?.username || 'panday'}`}
                target="_blank"
                rel="noreferrer"
                className="w-full border border-neutral-200 hover:bg-neutral-50 rounded-full py-2 px-4 text-xs font-semibold text-neutral-700 flex items-center justify-center gap-2 transition text-center"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Preview brand portal
              </a>
            </div>
          </div>

          {/* Deal Timeline Card */}
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 shadow-sm space-y-4">
            <h4 className="font-bold text-sm tracking-tight text-neutral-900">Deal Timeline</h4>
            <div className="border-l-2 border-neutral-200 pl-4 space-y-3 text-xs">
              <div>
                <p className="font-semibold text-neutral-800">Brief received</p>
                <p className="text-[11px] text-neutral-400">{topEnquiry.created_at_fmt || 'Oct 27, 2026 · 06:47 AM'}</p>
              </div>
              <div>
                <p className="font-semibold text-neutral-800">Under review</p>
              </div>
            </div>
            <button
              onClick={() => {
                if (topEnquiry?.id && window.confirm('Delete this opportunity?')) {
                  fetch(`/enquiries/${topEnquiry.id}/delete`, { method: 'POST', credentials: 'include' })
                    .then(() => window.location.reload());
                }
              }}
              className="text-rose-500 hover:text-rose-600 text-xs font-semibold flex items-center gap-1.5 pt-2 transition"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete opportunity
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

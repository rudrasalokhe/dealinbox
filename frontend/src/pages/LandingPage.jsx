import React from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowRight, Sparkles, Film, Tv, Repeat, CheckCircle2, ShieldCheck, 
  TrendingUp, Users, ExternalLink 
} from 'lucide-react';

export const LandingPage = () => {
  return (
    <div className="min-h-screen bg-[#F8F8FA] text-neutral-900 font-sans selection:bg-[#7FE3B5]">
      {/* Navigation */}
      <header className="sticky top-0 z-40 bg-[#F8F8FA]/80 backdrop-blur-md border-b border-neutral-200/60 px-6 lg:px-12 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-rose-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
            ⚡
          </div>
          <div>
            <span className="font-extrabold text-base tracking-tight block leading-tight text-neutral-900">Dealinbox</span>
            <span className="text-[10px] text-neutral-400 font-semibold tracking-wider uppercase">AI Deal CRM</span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-xs font-semibold text-neutral-600">
          <a href="#features" className="hover:text-neutral-900 transition">Features</a>
          <a href="#formats" className="hover:text-neutral-900 transition">Campaign Formats</a>
          <a href="#copilot" className="hover:text-neutral-900 transition">AI Deal Copilot</a>
          <a href="#pricing" className="hover:text-neutral-900 transition">Pricing</a>
        </nav>

        <div className="flex items-center gap-3">
          <Link to="/login" className="px-4 py-2 text-xs font-semibold text-neutral-700 hover:text-neutral-900 transition">
            Log in
          </Link>
          <Link
            to="/signup"
            className="flex items-center gap-1.5 bg-[#111111] hover:bg-black text-white text-xs font-semibold px-4 py-2 rounded-full transition shadow-sm"
          >
            <span>Launch Free</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="px-6 lg:px-12 pt-16 pb-20 max-w-6xl mx-auto text-center space-y-8">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white border border-neutral-200/80 rounded-full text-xs font-bold text-neutral-700 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
          <span>Never Leave Money on the Table · Negotiate with AI</span>
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-[68px] font-extrabold tracking-tight text-neutral-900 leading-[1.05]">
          Your next brand deal,<br />
          closed faster with AI.
        </h1>

        <p className="max-w-2xl mx-auto text-base sm:text-lg text-neutral-600 font-medium leading-relaxed">
          The creator OS for sponsorships. Automated brief parsing, rate counter-offers, contract guardrails, and fair CPM benchmarks for modern creators.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/signup"
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 bg-[#111111] hover:bg-black text-white text-sm font-bold rounded-full shadow-lg transition active:scale-95"
          >
            <span>Create Your Free Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/login"
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 bg-white border border-neutral-300 text-neutral-800 text-sm font-semibold rounded-full hover:bg-neutral-50 shadow-sm transition"
          >
            <span>Live Workspace Demo</span>
          </Link>
        </div>

        {/* Campaign Formats Showcase (Lyf / Dstudio pastel grid) */}
        <div id="formats" className="pt-16 text-left space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-extrabold tracking-tight text-neutral-900">Campaign Formats Built for Creators</h3>
            <span className="text-xs font-semibold text-neutral-400">Structured deliverables · Zero DM chaos</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#7FE3B5] text-neutral-950 p-6 rounded-3xl flex flex-col justify-between h-48 shadow-sm">
              <div className="w-9 h-9 rounded-full bg-black/10 flex items-center justify-center">
                <Film className="w-4 h-4 text-neutral-900" />
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[10px] font-extrabold tracking-wider uppercase text-neutral-800/80">Strategy</p>
                  <h4 className="font-bold text-lg tracking-tight leading-tight">Reels & Shorts</h4>
                  <p className="text-xs text-neutral-850 mt-1 opacity-75">Fast turnaround</p>
                </div>
                <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </div>

            <div className="bg-[#111111] text-white p-6 rounded-3xl flex flex-col justify-between h-48 shadow-sm">
              <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center">
                <Tv className="w-4 h-4 text-white" />
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[10px] font-extrabold tracking-wider uppercase text-neutral-400">Plans</p>
                  <h4 className="font-bold text-lg tracking-tight leading-tight">Dedicated Video</h4>
                  <p className="text-xs text-neutral-400 mt-1">High CPM value</p>
                </div>
                <div className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </div>
              </div>
            </div>

            <div className="bg-[#D4C3FF] text-neutral-950 p-6 rounded-3xl flex flex-col justify-between h-48 shadow-sm">
              <div className="w-9 h-9 rounded-full bg-black/10 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-neutral-900" />
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[10px] font-extrabold tracking-wider uppercase text-neutral-800/80">Strategy</p>
                  <h4 className="font-bold text-lg tracking-tight leading-tight">Stories & Links</h4>
                  <p className="text-xs text-neutral-850 mt-1 opacity-75">24h quick burst</p>
                </div>
                <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </div>

            <div className="bg-[#FEF987] text-neutral-950 p-6 rounded-3xl flex flex-col justify-between h-48 shadow-sm">
              <div className="w-9 h-9 rounded-full bg-black/10 flex items-center justify-center">
                <Repeat className="w-4 h-4 text-neutral-900" />
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[10px] font-extrabold tracking-wider uppercase text-neutral-800/80">Plans</p>
                  <h4 className="font-bold text-lg tracking-tight leading-tight">Brand Retainers</h4>
                  <p className="text-xs text-neutral-850 mt-1 opacity-75">Predictable MRR</p>
                </div>
                <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Black Feature Banner: AI Copilot */}
      <section id="copilot" className="px-6 lg:px-12 py-12 max-w-6xl mx-auto">
        <div className="bg-[#111111] text-white rounded-3xl p-8 lg:p-12 shadow-xl flex flex-col lg:flex-row items-center justify-between gap-8 relative overflow-hidden">
          <div className="space-y-4 max-w-xl text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-xs font-bold uppercase tracking-wider text-[#7FE3B5]">
              <span className="w-2 h-2 rounded-full bg-[#7FE3B5] animate-pulse"></span>
              <span>Care that fits your workflow · AI Deal Copilot</span>
            </div>
            <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
              AI Negotiator that scans contract traps & counters lowballs.
            </h2>
            <p className="text-sm text-neutral-400 leading-relaxed">
              Never get locked into perpetual ad rights or uncompensated exclusivity. Dealinbox drafts respectful, high-converting counter proposals that raise creator deal sizes by 35%.
            </p>
            <div className="flex items-center gap-4 pt-2">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#7FE3B5] text-neutral-950 font-bold text-xs rounded-full shadow transition hover:bg-[#6bd6a2]"
              >
                <span>Try Deal Copilot Free</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="w-full lg:w-96 bg-[#161C24] border border-neutral-800 rounded-3xl p-5 space-y-3 text-left shadow-2xl">
            <div className="flex items-center gap-2.5 pb-2 border-b border-neutral-800">
              <div className="w-7 h-7 rounded-full bg-violet-600 text-white flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div>
                <h5 className="text-xs font-bold">Deal Copilot</h5>
                <p className="text-[10px] text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Online
                </p>
              </div>
            </div>
            <div className="p-3 bg-[#1F2633] rounded-2xl text-xs space-y-1">
              <p className="font-bold text-white text-xs">⚠️ Contract Guardrail Alert</p>
              <p className="text-[11px] text-neutral-300">
                Brand requested "Worldwide perpetuity ad usage". We recommend countering with 30-day Meta boost rights at +30% fee.
              </p>
            </div>
            <div className="p-2.5 bg-neutral-900 rounded-2xl text-[11px] text-[#7FE3B5] font-semibold text-center">
              ✓ Counter-offer template ready to copy
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Teaser */}
      <section id="pricing" className="px-6 lg:px-12 py-16 max-w-6xl mx-auto text-center space-y-8">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-neutral-900">
            Simple, transparent creator pricing
          </h2>
          <p className="text-xs text-neutral-500 font-medium mt-1">
            Free forever to start. Upgrade to Pro when you're booking 3+ deals a month.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto text-left">
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-8 shadow-sm space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">Starter</span>
            <h3 className="text-3xl font-extrabold text-neutral-900">₹0 <span className="text-xs font-normal text-neutral-500">/ forever</span></h3>
            <p className="text-xs text-neutral-600">Perfect for creators organizing incoming brand inquiries.</p>
            <ul className="space-y-2 text-xs text-neutral-700 pt-2">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Public intake portal</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Up to 20 active deals</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Standard reply templates</li>
            </ul>
            <Link to="/signup" className="block text-center w-full py-2.5 rounded-full border border-neutral-300 font-bold text-xs text-neutral-800 hover:bg-neutral-50 transition">
              Get Started Free
            </Link>
          </div>

          <div className="bg-[#111111] text-white rounded-3xl p-8 shadow-lg space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7FE3B5]">Creator Pro</span>
            <h3 className="text-3xl font-extrabold text-white">₹199 <span className="text-xs font-normal text-neutral-400">/ month</span></h3>
            <p className="text-xs text-neutral-300">For active creators scaling their sponsorship revenue.</p>
            <ul className="space-y-2 text-xs text-neutral-300 pt-2">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#7FE3B5]" /> Unlimited deal pipeline</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#7FE3B5]" /> 24/7 AI Deal Copilot Negotiator</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#7FE3B5]" /> Contract trap & guardrail scanner</li>
            </ul>
            <Link to="/signup" className="block text-center w-full py-2.5 rounded-full bg-[#7FE3B5] text-neutral-950 font-bold text-xs hover:bg-[#6fd5a3] transition">
              Launch Pro Workspace
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-neutral-200/80 px-6 lg:px-12 py-8 max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-400">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center font-bold text-[10px]">
            ⚡
          </div>
          <span className="font-bold text-neutral-800">Dealinbox</span>
          <span>© 2026 DealInbox Inc. All rights reserved.</span>
        </div>
        <div className="flex items-center gap-6 font-medium">
          <Link to="/login" className="hover:text-neutral-700">Sign in</Link>
          <Link to="/signup" className="hover:text-neutral-700">Create workspace</Link>
          <a href="#copilot" className="hover:text-neutral-700">AI Deal Copilot</a>
        </div>
      </footer>
    </div>
  );
};

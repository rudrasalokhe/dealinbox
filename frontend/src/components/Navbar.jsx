import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Search, Sparkles, ArrowRight, X, FileText, CheckCircle2 } from 'lucide-react';

export const Navbar = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showAnalyzer, setShowAnalyzer] = useState(false);
  const [briefText, setBriefText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);

  const handleSearch = async (q) => {
    setSearchQuery(q);
    if (!q || q.length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { credentials: 'include' });
      const data = await res.json();
      setSearchResults(data.results || []);
    } catch (err) {
      console.error('Search error:', err);
    }
  };

  const handleAnalyzeBrief = async () => {
    if (!briefText.trim()) return;
    setAnalyzing(true);
    setAnalysisResult(null);
    try {
      // Simulate or call AI brief analyzer
      setTimeout(() => {
        setAnalysisResult({
          deliverables: '1x Dedicated Instagram Reel (30-60s) + 2x Stories with link sticker',
          suggestedRate: '₹45,000 - ₹65,000',
          fairCPM: '₹2,500 - ₹3,200',
          guardrails: [
            'Usage rights standard: 30 days organic, paid boost requires +30% fee',
            'Exclusivity warning: Limit to direct competitors for 15 days maximum',
            'Payment terms: Request 50% advance before shooting'
          ]
        });
        setAnalyzing(false);
      }, 800);
    } catch {
      setAnalyzing(false);
    }
  };

  if (!user) {
    return (
      <header className="flex items-center justify-between gap-4 py-4 px-8 bg-white border-b border-neutral-200/80">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-rose-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
            ⚡
          </div>
          <span className="font-extrabold text-base tracking-tight text-neutral-900">Dealinbox</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link to="/login" className="px-4 py-2 text-xs font-semibold text-neutral-700 hover:text-neutral-900 transition">
            Log in
          </Link>
          <Link to="/signup" className="flex items-center gap-1.5 bg-[#111111] hover:bg-black text-white text-xs font-semibold px-4 py-2 rounded-full transition shadow-sm">
            <span>Get Started Free</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>
    );
  }

  const isPro = user.plan === 'pro';

  return (
    <>
      <header className="flex items-center justify-between gap-4 w-full">
        <div className="flex items-center gap-3 flex-1 max-w-lg relative">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              placeholder="Search opportunities, brands..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full bg-white border border-neutral-300 rounded-full pl-10 pr-4 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 placeholder:text-neutral-400 shadow-sm"
            />
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-neutral-200 rounded-2xl shadow-xl overflow-hidden z-50 p-2 space-y-1">
                {searchResults.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      navigate(`/enquiries/${item.id}`);
                      setSearchResults([]);
                      setSearchQuery('');
                    }}
                    className="p-2.5 rounded-xl hover:bg-neutral-50 cursor-pointer flex items-center justify-between transition"
                  >
                    <div>
                      <p className="text-xs font-bold text-neutral-900">{item.brand}</p>
                      <p className="text-[10px] text-neutral-400">{item.campaign || 'Brand Collaboration'}</p>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600">
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => setShowAnalyzer(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-white border border-neutral-300 rounded-full text-xs font-semibold text-neutral-700 hover:bg-neutral-50 shadow-sm shrink-0 transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-neutral-600" />
            AI Brief Analyzer
          </button>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="px-3.5 py-1.5 bg-neutral-100 border border-neutral-200 rounded-full text-[11px] font-bold tracking-wider text-neutral-700 uppercase">
            {isPro ? 'Pro Plan' : 'Free Plan'}
          </span>
          {!isPro ? (
            <Link
              to="/upgrade"
              className="flex items-center gap-1.5 bg-[#111111] hover:bg-black text-white text-xs font-semibold px-4 py-2 rounded-full transition shadow-sm"
            >
              <span>Upgrade to Pro</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <Link
              to="/settings"
              className="flex items-center gap-1.5 bg-[#7FE3B5]/30 text-[#0d4a30] text-xs font-semibold px-4 py-2 rounded-full transition shadow-sm hover:bg-[#7FE3B5]/50"
            >
              <span>Manage Pro</span>
            </Link>
          )}
        </div>
      </header>

      {/* AI Brief Analyzer Modal */}
      {showAnalyzer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setShowAnalyzer(false)}>
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-neutral-200 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-neutral-900">AI Brief Analyzer</h4>
                  <p className="text-[11px] text-neutral-400">Paste brand brief to detect deliverables, fair CPM & contract red flags</p>
                </div>
              </div>
              <button onClick={() => setShowAnalyzer(false)} className="text-neutral-400 hover:text-neutral-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              rows={4}
              placeholder="Paste email or message from brand (e.g. 'Hey, we'd love 1 reel for our summer campaign...')"
              value={briefText}
              onChange={(e) => setBriefText(e.target.value)}
              className="w-full bg-[#F8F8FA] border border-neutral-200 rounded-2xl p-4 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 resize-none text-neutral-800"
            />

            <button
              onClick={handleAnalyzeBrief}
              disabled={analyzing || !briefText.trim()}
              className="w-full bg-[#111111] hover:bg-black text-white text-xs font-semibold py-2.5 rounded-full flex items-center justify-center gap-2 transition disabled:opacity-50 shadow-sm"
            >
              {analyzing ? <span className="spinner w-4 h-4" /> : <Sparkles className="w-3.5 h-3.5" />}
              {analyzing ? 'Analyzing Brief...' : 'Extract Deliverables & Guardrails'}
            </button>

            {analysisResult && (
              <div className="bg-[#F8F8FA] border border-neutral-200 rounded-2xl p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-neutral-900">Recommended Fee:</span>
                  <span className="font-extrabold text-[#0d4a30] bg-[#7FE3B5]/40 px-2.5 py-0.5 rounded-full text-xs">
                    {analysisResult.suggestedRate}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-neutral-500 text-[10px] uppercase block">Deliverables</span>
                  <p className="text-neutral-800 font-medium">{analysisResult.deliverables}</p>
                </div>
                <div className="space-y-1">
                  <span className="font-semibold text-neutral-500 text-[10px] uppercase block">Contract Guardrails</span>
                  {analysisResult.guardrails.map((g, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-neutral-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                      <span>{g}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

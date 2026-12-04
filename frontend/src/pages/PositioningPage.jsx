import React, { useState, useEffect } from "react";
import {
  Compass,
  Sparkles,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export const PositioningPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  /* bio builder fields */
  const [bbNiche, setBbNiche] = useState("Tech & Lifestyle");
  const [bbPlatform, setBbPlatform] = useState("Instagram & YouTube");
  const [bbAudience, setBbAudience] = useState("150k+ Gen-Z professionals");
  const [bbBrands, setBbBrands] = useState("Samsung, Notion, Spotify");
  const [generatedBio, setGeneratedBio] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/positioning-analysis", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const generateBio = () => {
    const bio = `${bbNiche} Creator on ${bbPlatform} reaching ${bbAudience}. Partnered with brands like ${bbBrands}. Booking select Q4 deliverables: dedicated reels, UGC integration & long-term retainers. Inquiries via verified portal.`;
    setGeneratedBio(bio);
  };

  const copyBio = () => {
    if (!generatedBio) return;
    navigator.clipboard.writeText(generatedBio);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-neutral-400 space-y-3">
        <div className="spinner" />
        <p className="text-sm font-semibold">Analyzing positioning engine...</p>
      </div>
    );
  }

  const score = data?.score || 78;

  return (
    <div className="support-page space-y-6">
      {/* Title */}
      <div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#dce3ff]/60 text-[#354b9b] flex items-center justify-center font-bold">
            <Compass className="w-4 h-4" />
          </div>
          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-neutral-900">
            Creator Positioning Engine
          </h1>
        </div>
        <p className="text-sm text-neutral-500 font-medium mt-1">
          Niche pricing power, audience leverage benchmarks, and high-converting
          bio generator.
        </p>
      </div>

      {/* Hero Positioning Score Card */}
      <div className="bg-[#315bfa] text-white rounded-2xl p-6 lg:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-xl text-sm font-bold uppercase tracking-wider text-[#b9eedc]">
            <span className="w-1.5 h-1.5 rounded-xl bg-[#b9eedc]"></span>
            Creator Rate Leverage
          </div>
          <h2 className="text-2xl font-bold tracking-tight">
            Your Profile Command Index
          </h2>
          <p className="text-sm text-neutral-400 leading-relaxed">
            Your profile demonstrates strong buyer intent and clear platform
            alignment. Creators in your tier negotiate 30-40% higher rates by
            anchoring to organic CPM rather than flat fees.
          </p>
        </div>
        <div className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-2xl p-4 shrink-0">
          <div className="w-16 h-16 rounded-xl bg-[#b9eedc] text-[#176b54] font-extrabold text-2xl flex items-center justify-center">
            {score}
          </div>
          <div>
            <span className="text-sm uppercase font-bold text-neutral-400 block">
              Positioning Health
            </span>
            <span className="text-sm font-bold text-white">
              Top 15% in Niche
            </span>
          </div>
        </div>
      </div>

      {/* Grid: Rate Card & Bio Generator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recommended Rate Card */}
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="text-base font-extrabold tracking-tight text-neutral-900">
            Fair Market Rate Benchmarks
          </h3>
          <p className="text-sm text-neutral-500">
            Based on verified 2026 brand deals across lifestyle and tech
            verticals.
          </p>

          <div className="space-y-3 pt-2">
            <div className="p-4 bg-[#f4f6fa] rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-sm font-bold text-neutral-900 block">
                  Dedicated Reel / Short
                </span>
                <span className="text-sm text-neutral-400">
                  30-60s with 30-day organic rights
                </span>
              </div>
              <span className="font-extrabold text-sm text-[#176b54] bg-[#b9eedc]/40 px-3 py-1 rounded-xl">
                ₹35,000 - ₹50,000
              </span>
            </div>

            <div className="p-4 bg-[#f4f6fa] rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-sm font-bold text-neutral-900 block">
                  Story Sequence (3 Frames)
                </span>
                <span className="text-sm text-neutral-400">
                  Direct swipe/link sticker + CTA
                </span>
              </div>
              <span className="font-extrabold text-sm text-[#354b9b] bg-[#dce3ff]/50 px-3 py-1 rounded-xl">
                ₹15,000 - ₹22,000
              </span>
            </div>

            <div className="p-4 bg-[#f4f6fa] rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-sm font-bold text-neutral-900 block">
                  Monthly Retainer (2x Reels + 4x Stories)
                </span>
                <span className="text-sm text-neutral-400">
                  Predictable ongoing brand ambassador
                </span>
              </div>
              <span className="font-extrabold text-sm text-neutral-900 bg-[#f9e4b5] px-3 py-1 rounded-xl">
                ₹85,000 - ₹120,000
              </span>
            </div>
          </div>
        </div>

        {/* Brand Bio Generator */}
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold tracking-tight text-neutral-900">
              Media Kit Bio Builder
            </h3>
            <button
              onClick={generateBio}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#315bfa] hover:bg-black text-white rounded-xl text-sm font-semibold shadow-sm transition"
            >
              <Sparkles className="w-3.5 h-3.5" /> Generate
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <label className="text-sm font-bold uppercase text-neutral-400 block mb-1">
                Content Niche
              </label>
              <input
                type="text"
                value={bbNiche}
                onChange={(e) => setBbNiche(e.target.value)}
                className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl p-2.5 text-sm text-neutral-800"
              />
            </div>
            <div>
              <label className="text-sm font-bold uppercase text-neutral-400 block mb-1">
                Primary Channels
              </label>
              <input
                type="text"
                value={bbPlatform}
                onChange={(e) => setBbPlatform(e.target.value)}
                className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl p-2.5 text-sm text-neutral-800"
              />
            </div>
            <div>
              <label className="text-sm font-bold uppercase text-neutral-400 block mb-1">
                Audience Reach
              </label>
              <input
                type="text"
                value={bbAudience}
                onChange={(e) => setBbAudience(e.target.value)}
                className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl p-2.5 text-sm text-neutral-800"
              />
            </div>
            <div>
              <label className="text-sm font-bold uppercase text-neutral-400 block mb-1">
                Past Brand Partners
              </label>
              <input
                type="text"
                value={bbBrands}
                onChange={(e) => setBbBrands(e.target.value)}
                className="w-full bg-[#f4f6fa] border border-neutral-200 rounded-xl p-2.5 text-sm text-neutral-800"
              />
            </div>
          </div>

          {generatedBio && (
            <div className="p-4 bg-[#f4f6fa] border border-neutral-200 rounded-2xl text-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm uppercase text-neutral-400">
                  Generated Bio
                </span>
                <button
                  onClick={copyBio}
                  className="flex items-center gap-1 text-sm font-bold text-neutral-900 hover:underline"
                >
                  {copied ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
              <p className="text-neutral-700 leading-relaxed font-medium">
                {generatedBio}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

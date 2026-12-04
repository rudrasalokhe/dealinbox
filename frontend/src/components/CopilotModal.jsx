import React, { useState } from "react";
import { Sparkles, X, Copy, Send, Check } from "lucide-react";

export const CopilotModal = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: "ai",
      title: "👋 Hi Creator! I'm your AI Deal Copilot.",
      text: "I help you negotiate higher rates, spot predatory contract terms (like perpetual ad rights), and draft winning pitch responses. What deal are you working on today?",
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [copiedIndex, setCopiedIndex] = useState(null);

  const handleCopy = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleSend = (textToSend) => {
    const text = textToSend || inputText;
    if (!text.trim()) return;

    const userMsg = { sender: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setInputText("");

    setTimeout(() => {
      let reply = "";
      if (
        text.toLowerCase().includes("counter") ||
        text.toLowerCase().includes("lowball")
      ) {
        reply =
          "💡 Counter-Offer Strategy: Propose an adjusted package at 1.4x the initial offer, anchoring to your verified 30-day view baseline. Add 1 bonus story to sweeten the value exchange without extra shoot days.";
      } else if (
        text.toLowerCase().includes("trap") ||
        text.toLowerCase().includes("contract") ||
        text.toLowerCase().includes("scan")
      ) {
        reply =
          '🚨 Contract Red Flag Alert: Watch out for "perpetual worldwide ad usage" or "exclusivity in all beauty/lifestyle". Insist on 30-day paid boost rights maximum, and competitor exclusivity restricted to direct product category only.';
      } else if (
        text.toLowerCase().includes("50%") ||
        text.toLowerCase().includes("advance") ||
        text.toLowerCase().includes("payment")
      ) {
        reply =
          '⚡ Payment Protection: "Our standard creator onboarding requires a 50% production retainer prior to filming, with the remaining 50% due within 7 days of raw draft approval."';
      } else {
        reply = `🤝 AI Advice on "${text}": For this deal, ensure you decouple deliverable production from brand ad usage rights. Whitelisting / Meta Dark Posting should always command an additional 25-40% licensing fee.`;
      }
      setMessages((prev) => [...prev, { sender: "ai", text: reply }]);
    }, 500);
  };

  const handleChipClick = (chipText) => {
    handleSend(chipText);
  };

  return (
    <div className="fixed bottom-6 right-8 z-50 flex flex-col items-end gap-3 pointer-events-auto">
      {/* Copilot Modal Window */}
      {open && (
        <div
          id="copilotModal"
          className="w-96 bg-[#161C24] text-white rounded-3xl p-5 shadow-2xl border border-neutral-800 space-y-4 animate-in fade-in zoom-in-95 duration-200"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-violet-600 text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div>
                <h5 className="text-xs font-bold leading-tight">
                  Deal Copilot
                </h5>
                <p className="text-xs text-emerald-400 font-medium flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>{" "}
                  AI Negotiator Online
                </p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="text-neutral-400 hover:text-white transition p-1 rounded-full hover:bg-neutral-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Chat Messages */}
          <div className="max-h-72 overflow-y-auto space-y-3 custom-scrollbar pr-1">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-2xl text-xs space-y-2 border ${
                  m.sender === "ai"
                    ? "bg-[#1F2633] border-neutral-800/80 text-neutral-200"
                    : "bg-violet-700/80 border-violet-600 text-white ml-6"
                }`}
              >
                {m.title && (
                  <p className="font-bold text-white text-xs">{m.title}</p>
                )}
                <p className="text-xs leading-relaxed">{m.text}</p>
                {m.sender === "ai" && (
                  <button
                    onClick={() => handleCopy(m.text, idx)}
                    className="text-xs font-semibold text-neutral-400 hover:text-neutral-200 flex items-center gap-1 transition pt-1"
                  >
                    {copiedIndex === idx ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy advice</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Quick Action Pills Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar text-xs">
            <button
              onClick={() => handleChipClick("💰 Counter lowball offer")}
              className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 rounded-full font-medium whitespace-nowrap shrink-0 transition"
            >
              💰 Counter lowball offer
            </button>
            <button
              onClick={() => handleChipClick("🚨 Scan contract traps")}
              className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 rounded-full font-medium whitespace-nowrap shrink-0 transition"
            >
              🚨 Scan contract traps
            </button>
            <button
              onClick={() => handleChipClick("⚡ 50% Advance terms")}
              className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 rounded-full font-medium whitespace-nowrap shrink-0 transition"
            >
              ⚡ 50% Advance
            </button>
          </div>

          {/* Chat Input Field */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="relative"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask about rates, counter-offers, red flags..."
              className="w-full bg-[#1F2633] border border-neutral-700 rounded-full pl-4 pr-10 py-2.5 text-xs text-white placeholder:text-neutral-400 focus:outline-none focus:border-violet-500 transition"
            />
            <button
              type="submit"
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 text-white transition"
            >
              <Send className="w-3 h-3" />
            </button>
          </form>
        </div>
      )}

      {/* Toggle Button */}
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 px-5 py-2.5 bg-[#315bfa] hover:bg-[#2347ce] text-white rounded-full font-bold text-xs shadow-lg transition active:scale-95"
      >
        <Sparkles className="w-4 h-4" />
        <span>AI Deal Copilot</span>
      </button>
    </div>
  );
};

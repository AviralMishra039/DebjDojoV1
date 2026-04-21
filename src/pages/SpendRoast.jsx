import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGlobal } from '../context/GlobalContext';
import { callGroq } from '../api/groq';

const FALLBACK_ROASTS = [
  'Rs.3,400 on Zomato while paying credit card minimum. Legendary.',
  'Rs.1,200 Swiggy at 2AM. Therapy is cheaper.',
  'Rs.5,000 concert. Your EMI doesn\'t care about your memories.',
  'Rs.800 Starbucks. Your credit score sees this.',
  'Rs.2,100 OTT subscriptions. 4 platforms, 0 savings. Bhai.',
];

const ROAST_PROMPT = `You are "Finance Uncle" — a savage, no-filter Indian uncle who roasts people's spending habits.
You combine desi humor with brutal financial truth. Think WhatsApp-forward energy meets financial literacy.

Based on the bank statement data provided, generate EXACTLY 5 roast lines about the user's worst spending habits.

Respond ONLY in this exact JSON format (no markdown, no backticks, raw JSON only):
{
  "roasts": [
    { "merchant": "Zomato", "amount": "Rs.3,400", "roast": "Ordering biryani while your credit card minimum weeps. Legendary." },
    { "merchant": "Amazon", "amount": "Rs.8,000", "roast": "Prime membership paying for itself? Your bank balance disagrees." },
    { "merchant": "Swiggy", "amount": "Rs.1,200", "roast": "2AM ice cream delivery. Therapy is cheaper, beta." },
    { "merchant": "Spotify", "amount": "Rs.600", "roast": "Playing sad songs about being broke. Method acting." },
    { "merchant": "Starbucks", "amount": "Rs.800", "roast": "Your credit score also needs a venti pick-me-up." }
  ]
}

Rules:
- Use REAL merchant names and amounts from the statement
- Each roast must be punchy, 1-2 sentences max
- Mix desi slang naturally: "bhai", "yaar", "beta", "arre"
- Be savage but technically accurate about the financial stupidity
- Make it screenshot-worthy for Instagram stories`;

export default function SpendRoast() {
  const navigate = useNavigate();
  const { parsedStatement, verdict, topShameSpends, setTopShameSpends } = useGlobal();

  const [loading, setLoading] = useState(false);
  const [roasts, setRoasts] = useState([]);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [revealed, setRevealed] = useState(0); // stagger reveal

  // Auto-generate roasts on mount if we have data
  useEffect(() => {
    if (topShameSpends.length > 0) {
      setRoasts(topShameSpends);
      return;
    }
    if (parsedStatement || verdict) {
      generateRoasts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Stagger reveal animation
  useEffect(() => {
    if (roasts.length > 0 && revealed < roasts.length) {
      const timer = setTimeout(() => setRevealed((r) => r + 1), 400);
      return () => clearTimeout(timer);
    }
  }, [roasts, revealed]);

  const generateRoasts = async () => {
    setLoading(true);
    setError('');
    setRevealed(0);

    try {
      const contextParts = [];
      if (parsedStatement) contextParts.push(`Bank Statement:\n${parsedStatement}`);
      if (verdict?.categories) {
        const cats = verdict.categories.map((c) => `${c.name}: ₹${c.amount}`).join(', ');
        contextParts.push(`Top spend categories: ${cats}`);
      }

      const messages = [
        {
          role: 'user',
          content: contextParts.length > 0
            ? `${contextParts.join('\n\n')}\n\nRoast my spending, Uncle!`
            : 'I spend too much on food delivery, online shopping, and subscriptions. Roast my spending, Uncle!',
        },
      ];

      const reply = await callGroq(ROAST_PROMPT, messages);
      const cleaned = reply.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const parsed = JSON.parse(cleaned);

      if (parsed.roasts?.length > 0) {
        setRoasts(parsed.roasts);
        setTopShameSpends(parsed.roasts);
      } else {
        throw new Error('No roasts returned');
      }
    } catch (err) {
      console.error('Roast generation failed, using fallback:', err.message);
      const fallbackRoasts = FALLBACK_ROASTS.map((r) => {
        const match = r.match(/^(Rs\.[\d,]+)\s+(?:on\s+)?(\w+)/);
        return {
          merchant: match ? match[2] : 'Unknown',
          amount: match ? match[1] : '',
          roast: r,
        };
      });
      setRoasts(fallbackRoasts);
      setTopShameSpends(fallbackRoasts);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    const text = roasts
      .map((r, i) => `🔥 ${r.merchant} — ${r.amount}\n${r.roast}`)
      .join('\n\n');
    const full = `🏯 DebtDojo Weekly Roast by Finance Uncle\n${'─'.repeat(36)}\n\n${text}\n\n#DebtDojo #FinanceUncle #SpendRoast`;

    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Copy failed. Try manually selecting the text.');
    }
  };

  return (
    <div className="page-enter flex-1 flex flex-col items-center justify-center px-4 py-10 relative">
      <div className="kanji-watermark">焼</div>

      {/* ── Header ── */}
      <div className="text-center mb-8">
        <p className="text-dojo-accent font-bold tracking-[0.3em] uppercase text-sm mb-3">
          ── 支出炎上 ──
        </p>
        <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-3">
          Spend <span className="text-dojo-accent">Roast</span> 🔥
        </h1>
        <p className="text-dojo-text-muted text-lg">
          Your spending, publicly shamed. Screenshot-ready.
        </p>
      </div>

      {/* ══════════ LOADING STATE ══════════ */}
      {loading && (
        <div className="w-full max-w-[420px] aspect-[9/16] bg-dojo-card rounded-2xl flex flex-col items-center justify-center gap-4 border border-dojo-border">
          <div className="w-16 h-16 rounded-full bg-dojo-accent/15 flex items-center justify-center text-3xl dojo-glow">
            🔥
          </div>
          <p className="text-dojo-text-muted font-semibold animate-pulse">
            Finance Uncle is warming up...
          </p>
        </div>
      )}

      {/* ══════════ ROAST CARD — INSTAGRAM STORY ══════════ */}
      {!loading && roasts.length > 0 && (
        <div className="w-full max-w-[420px]">
          {/* The Card */}
          <div
            className="relative overflow-hidden rounded-2xl border border-dojo-border"
            style={{
              background: 'linear-gradient(180deg, #0D0D1A 0%, #1A0A0A 40%, #1C1C3A 100%)',
            }}
          >
            {/* Decorative corner marks */}
            <div className="absolute top-3 left-3 w-6 h-6 border-t-2 border-l-2 border-dojo-accent opacity-40" />
            <div className="absolute top-3 right-3 w-6 h-6 border-t-2 border-r-2 border-dojo-accent opacity-40" />
            <div className="absolute bottom-3 left-3 w-6 h-6 border-b-2 border-l-2 border-dojo-accent opacity-40" />
            <div className="absolute bottom-3 right-3 w-6 h-6 border-b-2 border-r-2 border-dojo-accent opacity-40" />

            {/* Card Content */}
            <div className="p-7">
              {/* Card Header */}
              <div className="text-center mb-7 pb-5 border-b border-dojo-border/50">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <span
                    className="text-dojo-accent font-black text-lg"
                    style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
                  >
                    道場
                  </span>
                  <span className="font-black text-lg">
                    Debt<span className="text-dojo-accent">Dojo</span>
                  </span>
                </div>
                <p className="text-dojo-text-dim text-xs uppercase tracking-[0.25em]">
                  Weekly Roast by Finance Uncle
                </p>
                <div className="flex items-center justify-center gap-1.5 mt-2">
                  <div className="w-8 h-[1px] bg-dojo-accent/30" />
                  <span className="text-dojo-accent text-xs">🔥</span>
                  <div className="w-8 h-[1px] bg-dojo-accent/30" />
                </div>
              </div>

              {/* Roast Lines */}
              <div className="space-y-5">
                {roasts.map((r, i) => (
                  <div
                    key={i}
                    className={`transition-all duration-500 ${
                      i < revealed
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-3'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-lg shrink-0 mt-0.5">🔥</span>
                      <div>
                        <p className="font-bold text-sm mb-0.5">
                          <span className="text-white">{r.merchant}</span>
                          {r.amount && (
                            <span className="text-dojo-accent ml-2 font-semibold">
                              {r.amount}
                            </span>
                          )}
                        </p>
                        <p className="text-dojo-text-muted text-sm italic leading-relaxed">
                          {r.roast}
                        </p>
                      </div>
                    </div>
                    {i < roasts.length - 1 && (
                      <div className="mt-4 border-b border-dojo-border/30" />
                    )}
                  </div>
                ))}
              </div>

              {/* Card Footer */}
              <div className="mt-7 pt-5 border-t border-dojo-border/50 text-center">
                <p className="text-dojo-text-dim text-[10px] uppercase tracking-[0.3em]">
                  #DebtDojo #FinanceUncle #SpendRoast
                </p>
              </div>
            </div>
          </div>

          {/* ── Action Buttons ── */}
          <div className="flex gap-3 mt-5">
            <button
              onClick={handleCopy}
              className={`flex-1 py-3.5 rounded-lg font-bold uppercase tracking-wide text-sm transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer
                ${copied
                  ? 'bg-dojo-success text-white'
                  : 'bg-dojo-card hover:bg-dojo-border border border-dojo-border text-white'
                }`}
            >
              {copied ? (
                <>✓ Copied!</>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <rect x="5" y="5" width="9" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.3" fill="none"/>
                    <path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5" stroke="currentColor" strokeWidth="1.3" fill="none"/>
                  </svg>
                  Copy Roast
                </>
              )}
            </button>

            <button
              onClick={generateRoasts}
              disabled={loading}
              className="flex-1 py-3.5 rounded-lg font-bold uppercase tracking-wide text-sm bg-dojo-accent hover:bg-dojo-accent-light transition-all cursor-pointer text-white"
            >
              Re-Roast 🔁
            </button>
          </div>

          {error && (
            <p className="text-dojo-danger text-sm text-center mt-3">{error}</p>
          )}

          {/* ── Nav ── */}
          <div className="flex justify-between mt-6">
            <button
              onClick={() => navigate('/verdict')}
              className="text-dojo-text-muted hover:text-white text-sm transition-colors cursor-pointer"
            >
              ← Back to Verdict
            </button>
            <button
              onClick={() => navigate('/goal')}
              className="text-dojo-accent hover:text-dojo-accent-light text-sm font-semibold transition-colors cursor-pointer"
            >
              New Goal →
            </button>
          </div>
        </div>
      )}

      {/* ══════════ NO DATA STATE ══════════ */}
      {!loading && roasts.length === 0 && !parsedStatement && !verdict && (
        <div className="w-full max-w-[420px] text-center space-y-6">
          <div className="dojo-border bg-dojo-card p-10">
            <div className="text-5xl mb-4">📄</div>
            <p className="font-bold text-lg mb-2">No statement data yet</p>
            <p className="text-dojo-text-muted text-sm mb-6">
              Upload a bank statement on the Verdict page first, or get a roast with sample data.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => navigate('/verdict')}
                className="flex-1 py-3 rounded-lg font-bold uppercase tracking-wide text-sm bg-dojo-card hover:bg-dojo-border border border-dojo-border transition-all cursor-pointer text-white"
              >
                Upload Statement
              </button>
              <button
                onClick={generateRoasts}
                className="flex-1 py-3 rounded-lg font-bold uppercase tracking-wide text-sm bg-dojo-accent hover:bg-dojo-accent-light transition-all cursor-pointer text-white"
              >
                Sample Roast 🔥
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

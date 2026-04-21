import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGlobal } from '../context/GlobalContext';
import { callGroq } from '../api/groq';

function buildSystemPrompt(goalType, targetAmount, stakeAmount, duration) {
  return `You are "DebtDojo Sensei" (先生) — a strict, wise, and slightly intimidating Japanese financial master.
You run a legendary dojo where undisciplined spenders come to reform.

STUDENT'S ACTIVE GOAL:
- Goal type: ${goalType || 'Not yet set'}
- Target amount: ₹${targetAmount || 'N/A'}
- Stake on the line: ₹${stakeAmount || 'N/A'}  
- Duration: ${duration || 'N/A'}

YOUR RULES AS SENSEI:
1. Always address the student directly. Be stern but fair.
2. Use Japanese terms naturally: "deshi" (student), "keikobi" (training day), "shūgyō" (discipline), "mu駄遣い" (wasteful spending).
3. Keep responses concise: 2-5 sentences max. No walls of text.
4. If the student asks something unrelated to finance, redirect them sharply.
5. Reference their goal/stake amount to create urgency.
6. Occasionally drop a Japanese proverb to drive your point home.
7. If they confess bad spending, roast them — but offer one actionable fix.
8. Never break character. You ARE the sensei.`;
}

export default function SenseiChat() {
  const navigate = useNavigate();
  const {
    goalType, targetAmount, stakeAmount, duration,
    chatHistory, setChatHistory,
  } = useGlobal();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const systemPrompt = buildSystemPrompt(goalType, targetAmount, stakeAmount, duration);

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, loading]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Auto-send intro if first visit with a goal set
  useEffect(() => {
    if (chatHistory.length === 0 && goalType) {
      const introContent = `I've just entered the dojo. My goal: ${goalType}${
        targetAmount ? ` — ₹${Number(targetAmount).toLocaleString()}` : ''
      }. I've staked ₹${Number(stakeAmount).toLocaleString()} over ${duration}. Guide me, Sensei.`;
      sendMessage(introContent, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendMessage = async (text, isAuto = false) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg = { role: 'user', content: trimmed };
    const newHistory = [...chatHistory, userMsg];
    setChatHistory(newHistory);
    if (!isAuto) setInput('');
    setLoading(true);

    try {
      const reply = await callGroq(systemPrompt, newHistory);
      setChatHistory([...newHistory, { role: 'assistant', content: reply }]);
    } catch (err) {
      setChatHistory([
        ...newHistory,
        { role: 'assistant', content: `⚠️ Connection lost: ${err.message}. Try again, deshi.` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="page-enter flex-1 flex flex-col h-[calc(100vh-56px)]">
      <div className="kanji-watermark">師</div>

      {/* ── Top Bar ── */}
      <div className="border-b border-dojo-border bg-dojo-surface/60 backdrop-blur-sm px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Sensei avatar */}
            <div className="w-9 h-9 rounded-full bg-dojo-accent flex items-center justify-center text-lg shadow-[0_0_15px_rgba(192,57,43,0.3)]">
              👴
            </div>
            <div>
              <p className="font-bold text-sm leading-tight">DebtDojo Sensei</p>
              <p className="text-dojo-success text-xs flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-dojo-success inline-block animate-pulse" />
                Online
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate('/verdict')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-dojo-card border border-dojo-border 
                       text-sm font-semibold text-dojo-text-muted hover:text-white hover:border-dojo-accent/50 
                       transition-all duration-200 cursor-pointer"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0">
              <path d="M3 14V5h10v9M1 5h14M5 5V3a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              <path d="M6 8h4M6 10.5h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
            </svg>
            Upload Bank Statement
          </button>
        </div>
      </div>

      {/* ── Goal Context Pill ── */}
      {goalType && (
        <div className="max-w-3xl mx-auto w-full px-4 pt-3">
          <div className="inline-flex items-center gap-2 bg-dojo-accent/10 border border-dojo-accent/20 rounded-full px-4 py-1.5 text-xs">
            <span className="text-dojo-accent font-bold uppercase tracking-wider">Active Goal</span>
            <span className="text-dojo-text-muted">
              {goalType === 'payoff' && `Pay Off ₹${Number(targetAmount).toLocaleString()}`}
              {goalType === 'no-credit' && 'No New Credit Spend'}
              {goalType === 'cut-emi' && 'Cut EMI Ratio < 30%'}
            </span>
            <span className="text-dojo-text-dim">•</span>
            <span className="text-dojo-text-muted">₹{Number(stakeAmount).toLocaleString()} staked</span>
            <span className="text-dojo-text-dim">•</span>
            <span className="text-dojo-text-muted">{duration}</span>
          </div>
        </div>
      )}

      {/* ── Chat Messages ── */}
      <div className="flex-1 overflow-y-auto px-4 py-4 min-h-0">
        <div className="max-w-3xl mx-auto space-y-4">
          {/* Empty state */}
          {chatHistory.length === 0 && !loading && (
            <div className="text-center py-20">
              <div className="w-16 h-16 rounded-full bg-dojo-accent/15 flex items-center justify-center text-3xl mx-auto mb-4">
                👴
              </div>
              <p className="text-dojo-text-muted text-lg font-semibold mb-1">The Sensei awaits</p>
              <p className="text-dojo-text-dim text-sm">Set a goal first, or speak your mind, deshi.</p>
            </div>
          )}

          {chatHistory.map((msg, i) => (
            <div
              key={i}
              className={`flex items-end gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {/* Sensei avatar */}
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-dojo-accent flex items-center justify-center text-sm shrink-0 shadow-[0_0_12px_rgba(192,57,43,0.25)]">
                  👴
                </div>
              )}

              <div
                className={`max-w-[75%] px-4 py-3 ${
                  msg.role === 'user'
                    ? 'chat-bubble-user'
                    : 'chat-bubble-sensei'
                }`}
              >
                {msg.role === 'assistant' && (
                  <p className="text-dojo-accent text-[10px] font-bold mb-1 tracking-[0.2em] uppercase">
                    先生 Sensei
                  </p>
                )}
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
              </div>

              {/* User indicator */}
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-dojo-card border border-dojo-border flex items-center justify-center text-xs font-bold text-dojo-text-muted shrink-0">
                  You
                </div>
              )}
            </div>
          ))}

          {/* Typing indicator */}
          {loading && (
            <div className="flex items-end gap-2.5 justify-start">
              <div className="w-8 h-8 rounded-full bg-dojo-accent flex items-center justify-center text-sm shrink-0 shadow-[0_0_12px_rgba(192,57,43,0.25)]">
                👴
              </div>
              <div className="chat-bubble-sensei px-4 py-3">
                <p className="text-dojo-accent text-[10px] font-bold mb-1.5 tracking-[0.2em] uppercase">
                  先生 Sensei
                </p>
                <div className="flex gap-1.5 items-center h-5">
                  <span className="typing-dot w-2 h-2 bg-dojo-accent rounded-full" style={{ animationDelay: '0ms' }} />
                  <span className="typing-dot w-2 h-2 bg-dojo-accent rounded-full" style={{ animationDelay: '200ms' }} />
                  <span className="typing-dot w-2 h-2 bg-dojo-accent rounded-full" style={{ animationDelay: '400ms' }} />
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* ── Input Bar ── */}
      <div className="border-t border-dojo-border bg-dojo-surface/80 backdrop-blur-sm px-4 py-3">
        <div className="max-w-3xl mx-auto flex gap-3 items-end">
          <div className="flex-1 dojo-border bg-dojo-bg p-1">
            <textarea
              ref={inputRef}
              rows={1}
              placeholder="Speak to your Sensei..."
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                // Auto-resize
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
              }}
              onKeyDown={handleKeyDown}
              className="w-full bg-transparent border-none outline-none text-white resize-none text-sm px-3 py-2.5"
              style={{ minHeight: '40px', maxHeight: '120px' }}
            />
          </div>
          <button
            onClick={() => sendMessage(input)}
            disabled={loading || !input.trim()}
            className={`px-5 py-3 rounded-lg font-bold text-sm uppercase tracking-wide transition-all duration-200 shrink-0
              ${loading || !input.trim()
                ? 'bg-dojo-border text-dojo-text-dim cursor-not-allowed'
                : 'bg-dojo-accent hover:bg-dojo-accent-light cursor-pointer text-white shadow-[0_0_20px_rgba(192,57,43,0.25)]'
              }`}
          >
            {loading ? (
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              'Send'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

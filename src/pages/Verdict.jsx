import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGlobal } from '../context/GlobalContext';
import { parsePDF } from '../api/llamaparse';
import { callGroq } from '../api/groq';

/* ── Phase constants ── */
const PHASE_UPLOAD = 'upload';
const PHASE_PARSING = 'parsing';
const PHASE_ANALYSIS = 'analysis';
const PHASE_DRAMATIC = 'dramatic';   // 2-second dramatic pause
const PHASE_RESULT = 'result';

/* ── Sensei parsing quotes ── */
const PARSING_QUOTES = [
  'Sensei is reading your receipts...',
  'Examining every transaction with discipline...',
  'Your spending habits cannot hide, deshi...',
  'The numbers do not lie...',
  'Analyzing patterns of waste and wisdom...',
  'Almost there... patience is a warrior\'s virtue...',
];

const VERDICT_PROMPT = `You are "DebtDojo Sensei" — the final judge of a financial accountability dojo.
Analyze the parsed bank statement below and deliver a structured verdict.

IMPORTANT: Check for anomalies — if totals don't match line items, if dates are inconsistent, or balances seem fabricated, set tamperSuspected to true.

Respond ONLY in this exact JSON format (no markdown, no backticks, raw JSON only):
{
  "passed": true or false,
  "grade": "S" or "A" or "B" or "C" or "D" or "F",
  "tamperSuspected": true or false,
  "summary": "One sharp sentence verdict in stern sensei tone",
  "details": "2-3 paragraph assessment covering: spending discipline, worst categories, best habits, and one actionable improvement. Use Japanese terms occasionally. Be brutally honest.",
  "categories": [
    { "name": "Food & Dining", "amount": 12500, "percentage": 35 },
    { "name": "Shopping", "amount": 8200, "percentage": 23 },
    { "name": "Transportation", "amount": 5000, "percentage": 14 },
    { "name": "Entertainment", "amount": 4000, "percentage": 11 },
    { "name": "Bills & Utilities", "amount": 6000, "percentage": 17 }
  ],
  "totalSpend": 35700,
  "wastePercentage": 45
}

Use realistic category names and amounts from the actual statement. The categories array should have 4-7 items, sorted by amount descending. Percentages must sum to ~100.`;

export default function Verdict() {
  const navigate = useNavigate();
  const {
    goalType, targetAmount, stakeAmount, duration,
    chatHistory, parsedStatement, setParsedStatement,
    verdict, setVerdict,
  } = useGlobal();

  const [phase, setPhase] = useState(
    verdict ? PHASE_RESULT : parsedStatement ? PHASE_ANALYSIS : PHASE_UPLOAD
  );
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [dramaticCount, setDramaticCount] = useState(3);
  const progressRef = useRef(null);
  const quoteRef = useRef(null);

  /* ── Progress bar + quote cycling during parsing ── */
  useEffect(() => {
    if (phase !== PHASE_PARSING) return;
    progressRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) { clearInterval(progressRef.current); return 90; }
        return prev + (90 - prev) * 0.04;
      });
    }, 200);
    quoteRef.current = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % PARSING_QUOTES.length);
    }, 2500);
    return () => { clearInterval(progressRef.current); clearInterval(quoteRef.current); };
  }, [phase]);

  /* ── Dramatic countdown ── */
  useEffect(() => {
    if (phase !== PHASE_DRAMATIC) return;
    if (dramaticCount <= 0) {
      setPhase(PHASE_RESULT);
      return;
    }
    const timer = setTimeout(() => setDramaticCount((c) => c - 1), 700);
    return () => clearTimeout(timer);
  }, [phase, dramaticCount]);

  /* ── File handling ── */
  const handleFile = (f) => {
    if (f && f.type === 'application/pdf') {
      setFile(f);
      setError('');
    } else {
      setError('Only PDF files are accepted, warrior.');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    handleFile(e.dataTransfer.files[0]);
  };

  /* ── Parse PDF ── */
  const handleParse = async () => {
    if (!file) return;
    setPhase(PHASE_PARSING);
    setProgress(0);
    setQuoteIdx(0);
    setError('');
    try {
      const md = await parsePDF(file);
      setParsedStatement(md);
      setProgress(100);
      setTimeout(() => setPhase(PHASE_ANALYSIS), 800);
    } catch (err) {
      setError(`Parse failed: ${err.message}`);
      setPhase(PHASE_UPLOAD);
    }
  };

  /* ── Groq Analysis ── */
  const handleAnalyze = async () => {
    setAnalysisLoading(true);
    setError('');
    try {
      const contextLines = [
        `Student Goal: ${goalType || 'Not set'}`,
        targetAmount ? `Target Amount: ₹${targetAmount}` : '',
        stakeAmount ? `Stake: ₹${stakeAmount}` : '',
        duration ? `Duration: ${duration}` : '',
      ].filter(Boolean).join(' | ');

      const messages = [
        ...chatHistory.slice(-6),
        {
          role: 'user',
          content: `${contextLines}\n\nParsed bank statement:\n\n${parsedStatement}\n\nDeliver your verdict, Sensei.`,
        },
      ];

      const reply = await callGroq(VERDICT_PROMPT, messages);
      // Strip markdown code fences if Groq wraps them
      const cleaned = reply.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const parsed = JSON.parse(cleaned);
      setVerdict(parsed);
      setDramaticCount(3);
      setPhase(PHASE_DRAMATIC);
    } catch (err) {
      setError(`Analysis failed: ${err.message}`);
    } finally {
      setAnalysisLoading(false);
    }
  };

  /* ── Category bar color by rank ── */
  const barColor = (idx) => {
    const colors = [
      'bg-dojo-accent',        // #1 worst
      'bg-dojo-accent-light',  // #2
      'bg-dojo-gold',          // #3
      'bg-dojo-gold-light',    // #4
      'bg-dojo-text-dim',      // rest
    ];
    return colors[idx] || colors[4];
  };

  const stakeDisplay = stakeAmount ? `₹${Number(stakeAmount).toLocaleString()}` : '₹0';

  return (
    <div className="page-enter flex-1 flex items-center justify-center px-4 py-10 relative">
      <div className="kanji-watermark">判</div>

      {/* ══════════ DRAMATIC PAUSE OVERLAY ══════════ */}
      {phase === PHASE_DRAMATIC && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-dojo-bg/95 backdrop-blur-md">
          <div className="text-center dramatic-entrance">
            <div className="w-24 h-24 rounded-full bg-dojo-accent/15 flex items-center justify-center text-5xl mx-auto mb-8 dojo-glow">
              👴
            </div>
            <p className="text-dojo-text-muted text-lg uppercase tracking-[0.5em] mb-6">
              The Sensei has deliberated
            </p>
            {dramaticCount > 0 ? (
              <div className="text-7xl font-black text-dojo-accent dramatic-count" key={dramaticCount}>
                {dramaticCount}
              </div>
            ) : (
              <div className="text-dojo-text-muted tracking-widest uppercase">
                Revealing...
              </div>
            )}
          </div>
        </div>
      )}

      <div className="w-full max-w-2xl">
        {/* ── Header ── */}
        <div className="text-center mb-10">
          <p className="text-dojo-accent font-bold tracking-[0.3em] uppercase text-sm mb-3">
            ── 審判 ──
          </p>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-3">
            The <span className="text-dojo-accent">Verdict</span>
          </h1>
          <p className="text-dojo-text-muted text-lg">
            {phase === PHASE_UPLOAD && 'Upload your bank statement. The Sensei will judge.'}
            {phase === PHASE_PARSING && 'Patience, deshi...'}
            {phase === PHASE_ANALYSIS && 'Statement parsed. Ready for judgment.'}
            {phase === PHASE_RESULT && 'The Sensei has spoken.'}
          </p>
        </div>

        {/* ── Error ── */}
        {error && (
          <div className="dojo-border bg-dojo-danger/10 border-dojo-danger p-4 text-dojo-danger text-sm mb-6">
            {error}
          </div>
        )}

        {/* ══════════ PHASE: UPLOAD ══════════ */}
        {phase === PHASE_UPLOAD && (
          <div className="space-y-5">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => document.getElementById('pdf-upload').click()}
              className={`dojo-border p-14 text-center transition-all duration-300 cursor-pointer group
                ${dragActive
                  ? 'bg-dojo-accent/10 border-dojo-accent shadow-[0_0_40px_rgba(192,57,43,0.15)]'
                  : 'bg-dojo-card hover:bg-dojo-card/80 hover:border-dojo-text-dim'
                }`}
            >
              <input
                id="pdf-upload"
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => handleFile(e.target.files[0])}
              />
              <div className={`mx-auto mb-5 w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300
                ${dragActive ? 'bg-dojo-accent/20' : 'bg-dojo-surface group-hover:bg-dojo-accent/10'}`}>
                <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className={`transition-transform duration-300 ${dragActive ? 'scale-110' : 'group-hover:-translate-y-1'}`}>
                  <path d="M16 22V8M16 8l-5 5M16 8l5 5" stroke="#C0392B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M6 20v4a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-4" stroke="#555577" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </div>
              {file ? (
                <>
                  <p className="font-bold text-lg mb-1 text-dojo-accent">{file.name}</p>
                  <p className="text-dojo-text-muted text-sm">{(file.size / 1024).toFixed(1)} KB — Ready to parse</p>
                </>
              ) : (
                <>
                  <p className="font-bold text-lg mb-1">Drop your PDF statement here</p>
                  <p className="text-dojo-text-muted text-sm">or click to browse • Bank statements, credit card bills</p>
                </>
              )}
            </div>

            <button
              onClick={handleParse}
              disabled={!file}
              className={`w-full py-4 rounded-lg font-bold text-lg uppercase tracking-wide transition-all duration-300 flex items-center justify-center gap-3
                ${!file ? 'bg-dojo-border text-dojo-text-dim cursor-not-allowed' : 'bg-dojo-accent hover:bg-dojo-accent-light dojo-glow cursor-pointer text-white'}`}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <rect x="3" y="2" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
                <path d="M7 6h6M7 9h6M7 12h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              </svg>
              Parse Statement
            </button>
          </div>
        )}

        {/* ══════════ PHASE: PARSING ══════════ */}
        {phase === PHASE_PARSING && (
          <div className="dojo-border bg-dojo-card p-10 text-center space-y-6">
            <div className="flex justify-center">
              <div className="w-20 h-20 rounded-full bg-dojo-accent/15 flex items-center justify-center text-4xl dojo-glow">
                👴
              </div>
            </div>
            <p className="text-lg font-semibold text-dojo-text-muted h-7 transition-opacity duration-500" key={quoteIdx}>
              {PARSING_QUOTES[quoteIdx]}
            </p>
            <div className="w-full bg-dojo-surface rounded-full h-3 overflow-hidden border border-dojo-border">
              <div
                className="h-full rounded-full transition-all duration-300 ease-out"
                style={{
                  width: `${progress}%`,
                  background: `linear-gradient(90deg, #C0392B 0%, #E74C3C ${progress}%)`,
                  boxShadow: '0 0 12px rgba(192, 57, 43, 0.5)',
                }}
              />
            </div>
            <p className="text-dojo-text-dim text-sm">{Math.round(progress)}% — Extracting transactions...</p>
          </div>
        )}

        {/* ══════════ PHASE: ANALYSIS ══════════ */}
        {phase === PHASE_ANALYSIS && (
          <div className="space-y-6">
            <div className="dojo-border bg-dojo-surface p-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full bg-dojo-success" />
                <h3 className="text-dojo-success font-bold uppercase tracking-widest text-sm">Statement Parsed</h3>
              </div>
              <div className="bg-dojo-bg rounded-lg p-4 max-h-40 overflow-y-auto">
                <p className="text-dojo-text-dim text-xs font-mono leading-relaxed whitespace-pre-wrap">
                  {parsedStatement?.slice(0, 500)}{parsedStatement?.length > 500 && '...'}
                </p>
              </div>
              <p className="text-dojo-text-dim text-xs mt-2">{parsedStatement?.length?.toLocaleString()} characters extracted</p>
            </div>

            <button
              onClick={handleAnalyze}
              disabled={analysisLoading}
              className={`w-full py-4 rounded-lg font-bold text-lg uppercase tracking-wide transition-all duration-300 flex items-center justify-center gap-3
                ${analysisLoading ? 'bg-dojo-border text-dojo-text-dim cursor-not-allowed' : 'bg-dojo-accent hover:bg-dojo-accent-light dojo-glow cursor-pointer text-white'}`}
            >
              {analysisLoading ? (
                <>
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Sensei is analyzing...
                </>
              ) : (
                <>⚔️ Deliver the Verdict</>
              )}
            </button>
          </div>
        )}

        {/* ══════════ PHASE: RESULT ══════════ */}
        {phase === PHASE_RESULT && verdict && (
          <div className="space-y-6 page-enter">

            {/* ── Tamper Warning Banner ── */}
            {verdict.tamperSuspected && (
              <div className="border-2 border-yellow-500/60 bg-yellow-500/10 rounded-lg p-4 flex items-start gap-3">
                <span className="text-2xl shrink-0">⚠️</span>
                <div>
                  <p className="font-bold text-yellow-400 text-sm mb-1">Statement Anomaly Detected</p>
                  <p className="text-yellow-300/80 text-sm leading-relaxed">
                    Some balances don't add up. Sensei is not impressed. The verdict is still rendered based on what was parsed.
                  </p>
                </div>
              </div>
            )}

            {/* ── PASS / FAIL Hero ── */}
            <div className={`dojo-border p-8 text-center transition-all duration-700 ${
              verdict.passed
                ? 'bg-dojo-success/10 border-dojo-success shadow-[0_0_60px_rgba(39,174,96,0.15)]'
                : 'bg-dojo-danger/10 border-dojo-danger shadow-[0_0_60px_rgba(231,76,60,0.15)]'
            }`}>
              {/* Grade */}
              <div className={`text-9xl font-black mb-2 leading-none ${verdict.passed ? 'text-dojo-success' : 'text-dojo-danger'}`}>
                {verdict.grade}
              </div>
              <div className={`text-2xl font-black mb-5 uppercase tracking-widest ${verdict.passed ? 'text-dojo-success' : 'text-dojo-danger'}`}>
                {verdict.passed ? '✅ PASSED' : '❌ FAILED'}
              </div>

              {/* Stake outcome message */}
              <div className={`rounded-lg px-6 py-4 mx-auto max-w-lg ${
                verdict.passed ? 'bg-dojo-success/15' : 'bg-dojo-danger/15'
              }`}>
                <p className={`font-bold text-lg ${verdict.passed ? 'text-dojo-success' : 'text-dojo-danger'}`}>
                  {verdict.passed
                    ? `Your ${stakeDisplay} is returned. Jai ho. Sensei is proud.`
                    : `${stakeDisplay} goes to charity. Your friends have been notified. No excuses.`
                  }
                </p>
              </div>

              {/* Summary */}
              <p className="text-dojo-text-muted text-base italic mt-5">
                "{verdict.summary}"
              </p>
            </div>

            {/* ── Spend Categories (Horizontal Bars) ── */}
            {verdict.categories?.length > 0 && (
              <div className="dojo-border bg-dojo-surface p-6">
                <h3 className="text-dojo-accent font-bold uppercase tracking-widest text-sm mb-5">
                  Spending Breakdown
                </h3>

                {/* Total */}
                {verdict.totalSpend && (
                  <div className="flex items-baseline justify-between mb-5 pb-4 border-b border-dojo-border">
                    <span className="text-dojo-text-muted text-sm uppercase tracking-wide">Total Spend</span>
                    <span className="text-2xl font-black">₹{verdict.totalSpend.toLocaleString()}</span>
                  </div>
                )}

                <div className="space-y-4">
                  {verdict.categories.map((cat, i) => (
                    <div key={i}>
                      <div className="flex items-baseline justify-between mb-1.5">
                        <span className="text-sm font-semibold">{cat.name}</span>
                        <span className="text-sm text-dojo-text-muted">
                          ₹{cat.amount?.toLocaleString()}
                          <span className="text-dojo-text-dim ml-1.5">({cat.percentage}%)</span>
                        </span>
                      </div>
                      <div className="w-full bg-dojo-bg rounded-full h-2.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColor(i)} category-bar`}
                          style={{
                            width: `${cat.percentage}%`,
                            animationDelay: `${i * 150}ms`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Waste meter */}
                {verdict.wastePercentage != null && (
                  <div className="mt-6 pt-4 border-t border-dojo-border">
                    <div className="flex items-baseline justify-between mb-2">
                      <span className="text-dojo-text-dim text-xs uppercase tracking-widest">Waste Index</span>
                      <span className={`text-lg font-black ${verdict.wastePercentage > 50 ? 'text-dojo-danger' : 'text-dojo-success'}`}>
                        {verdict.wastePercentage}%
                      </span>
                    </div>
                    <div className="w-full bg-dojo-bg rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full rounded-full category-bar"
                        style={{
                          width: `${verdict.wastePercentage}%`,
                          background: verdict.wastePercentage > 50
                            ? 'linear-gradient(90deg, #E74C3C, #C0392B)'
                            : 'linear-gradient(90deg, #27AE60, #2ECC71)',
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── Detailed Assessment ── */}
            <div className="dojo-border bg-dojo-card p-6">
              <h3 className="text-dojo-accent font-bold uppercase tracking-widest text-sm mb-4">
                Sensei's Full Assessment
              </h3>
              <p className="text-sm leading-relaxed text-dojo-text-muted whitespace-pre-wrap">
                {verdict.details}
              </p>
            </div>

            {/* ── Actions ── */}
            <div className="flex gap-4">
              <button
                onClick={() => navigate('/roast')}
                className="flex-1 py-4 rounded-lg font-bold text-lg uppercase tracking-wide bg-dojo-accent hover:bg-dojo-accent-light transition-all cursor-pointer text-white dojo-glow"
              >
                Get Roasted 🔥
              </button>
              <button
                onClick={() => {
                  setVerdict(null);
                  setParsedStatement('');
                  setFile(null);
                  setPhase(PHASE_UPLOAD);
                }}
                className="flex-1 py-4 rounded-lg font-bold uppercase tracking-wide bg-dojo-card hover:bg-dojo-border border border-dojo-border transition-all cursor-pointer text-white"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* ── Back Nav ── */}
        {phase !== PHASE_DRAMATIC && (
          <div className="text-center mt-6">
            <button
              onClick={() => navigate('/chat')}
              className="text-dojo-text-muted hover:text-white text-sm transition-colors cursor-pointer"
            >
              ← Back to Sensei Chat
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

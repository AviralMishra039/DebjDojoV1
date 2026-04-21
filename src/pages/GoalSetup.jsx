import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGlobal } from '../context/GlobalContext';

const GOALS = [
  {
    id: 'payoff',
    label: 'Pay Off ₹X',
    kanji: '返済',
    desc: 'Set a target debt amount to crush',
    hasAmount: true,
  },
  {
    id: 'no-credit',
    label: 'No New Credit Spend',
    kanji: '禁止',
    desc: 'Zero credit card usage this month',
    hasAmount: false,
  },
  {
    id: 'cut-emi',
    label: 'Cut EMI Ratio < 30%',
    kanji: '削減',
    desc: 'Bring your EMI-to-income ratio under control',
    hasAmount: false,
  },
];

const STAKES = [200, 500, 1000, 2000];
const DURATIONS = [7, 14, 30];

export default function GoalSetup() {
  const navigate = useNavigate();
  const { setGoalType, setTargetAmount, setStakeAmount, setDuration } = useGlobal();

  const [selectedGoal, setSelectedGoal] = useState('');
  const [amount, setAmount] = useState('');
  const [stake, setStake] = useState(null);
  const [dur, setDur] = useState(null);
  const [locking, setLocking] = useState(false);

  const needsAmount = GOALS.find((g) => g.id === selectedGoal)?.hasAmount;
  const isValid =
    selectedGoal &&
    stake !== null &&
    dur !== null &&
    (!needsAmount || (needsAmount && amount && Number(amount) > 0));

  const handleConfirm = () => {
    if (!isValid) return;

    // Save to context
    setGoalType(selectedGoal);
    setTargetAmount(needsAmount ? amount : '');
    setStakeAmount(String(stake));
    setDuration(`${dur} days`);

    // Trigger padlock animation
    setLocking(true);

    // Navigate after animation
    setTimeout(() => {
      navigate('/chat');
    }, 1500);
  };

  return (
    <div className="page-enter flex-1 flex items-center justify-center px-4 py-10 relative">
      <div className="kanji-watermark">道</div>

      {/* ── Padlock Overlay ── */}
      {locking && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-dojo-bg/90 backdrop-blur-sm">
          <div className="padlock-anim flex flex-col items-center">
            {/* Lock body */}
            <svg
              width="80"
              height="80"
              viewBox="0 0 80 80"
              fill="none"
              className="drop-shadow-[0_0_30px_rgba(192,57,43,0.5)]"
            >
              {/* Shackle */}
              <path
                className="shackle-close"
                d="M24 34 V24 A16 16 0 0 1 56 24 V34"
                stroke="#C0392B"
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
              />
              {/* Body */}
              <rect x="18" y="34" width="44" height="34" rx="4" fill="#C0392B" />
              {/* Keyhole */}
              <circle cx="40" cy="48" r="5" fill="#0D0D1A" />
              <rect x="38" y="52" width="4" height="8" rx="2" fill="#0D0D1A" />
            </svg>
            <p className="mt-6 text-dojo-accent font-bold text-lg tracking-[0.25em] uppercase padlock-text">
              Goal Locked In
            </p>
            <p className="mt-1 text-dojo-text-muted text-sm">Entering the dojo...</p>
          </div>
        </div>
      )}

      <div className="w-full max-w-2xl">
        {/* ── Header ── */}
        <div className="text-center mb-10">
          <p className="text-dojo-accent font-bold tracking-[0.3em] uppercase text-sm mb-3">
            ── 目標設定 ──
          </p>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-3">
            Set Your <span className="text-dojo-accent">Dojo Goal</span>
          </h1>
          <p className="text-dojo-text-muted text-lg">
            Choose your path. Stake your honor. Begin.
          </p>
        </div>

        {/* ── Goal Cards ── */}
        <div className="space-y-3 mb-8">
          {GOALS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setSelectedGoal(g.id);
                if (!g.hasAmount) setAmount('');
              }}
              className={`dojo-border w-full p-5 text-left transition-all duration-300 cursor-pointer flex items-center gap-5
                ${
                  selectedGoal === g.id
                    ? 'bg-dojo-accent/15 border-dojo-accent shadow-[0_0_30px_rgba(192,57,43,0.2)]'
                    : 'bg-dojo-card hover:bg-dojo-card/80 hover:border-dojo-text-dim'
                }`}
            >
              <span
                className={`text-3xl font-black shrink-0 transition-colors duration-300 ${
                  selectedGoal === g.id ? 'text-dojo-accent' : 'text-dojo-text-dim'
                }`}
                style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
              >
                {g.kanji}
              </span>
              <div>
                <p className="font-bold text-lg mb-0.5">{g.label}</p>
                <p className="text-dojo-text-muted text-sm">{g.desc}</p>
              </div>
              {/* Radio indicator */}
              <div className="ml-auto shrink-0">
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all duration-300
                    ${
                      selectedGoal === g.id
                        ? 'border-dojo-accent'
                        : 'border-dojo-text-dim'
                    }`}
                >
                  {selectedGoal === g.id && (
                    <div className="w-2.5 h-2.5 rounded-full bg-dojo-accent" />
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* ── Amount Input (conditional) ── */}
        {needsAmount && (
          <div className="mb-8 page-enter">
            <label className="block text-sm font-semibold text-dojo-text-muted tracking-wide uppercase mb-2">
              Target Payoff Amount
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-dojo-text-muted font-bold text-lg">
                ₹
              </span>
              <input
                type="number"
                placeholder="e.g. 25000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-10 text-lg"
                min="1"
              />
            </div>
          </div>
        )}

        {/* ── Stake Selector ── */}
        <div className="mb-8">
          <label className="block text-sm font-semibold text-dojo-text-muted tracking-wide uppercase mb-3">
            Stake Your Honor — ₹
          </label>
          <div className="grid grid-cols-4 gap-3">
            {STAKES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStake(s)}
                className={`py-3.5 rounded-lg font-bold text-lg transition-all duration-200 cursor-pointer border
                  ${
                    stake === s
                      ? 'bg-dojo-accent text-white border-dojo-accent shadow-[0_0_20px_rgba(192,57,43,0.3)]'
                      : 'bg-dojo-card text-dojo-text-muted border-dojo-border hover:border-dojo-accent/50 hover:text-white'
                  }`}
              >
                ₹{s.toLocaleString()}
              </button>
            ))}
          </div>
        </div>

        {/* ── Duration Toggle ── */}
        <div className="mb-10">
          <label className="block text-sm font-semibold text-dojo-text-muted tracking-wide uppercase mb-3">
            Duration
          </label>
          <div className="inline-flex rounded-lg overflow-hidden border border-dojo-border">
            {DURATIONS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDur(d)}
                className={`px-8 py-3 font-bold text-sm uppercase tracking-wide transition-all duration-200 cursor-pointer
                  ${
                    dur === d
                      ? 'bg-dojo-accent text-white'
                      : 'bg-dojo-surface text-dojo-text-muted hover:text-white hover:bg-dojo-card'
                  }`}
              >
                {d} Days
              </button>
            ))}
          </div>
        </div>

        {/* ── Confirm Button ── */}
        <button
          type="button"
          onClick={handleConfirm}
          disabled={!isValid}
          className={`w-full py-4 rounded-lg font-bold text-lg tracking-wide uppercase transition-all duration-300 flex items-center justify-center gap-3
            ${
              isValid
                ? 'bg-dojo-accent hover:bg-dojo-accent-light dojo-glow cursor-pointer text-white'
                : 'bg-dojo-border text-dojo-text-dim cursor-not-allowed'
            }`}
        >
          {/* Inline padlock icon */}
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="shrink-0">
            <path d="M6 9V7a4 4 0 1 1 8 0v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            <rect x="4" y="9" width="12" height="9" rx="2" fill="currentColor" />
          </svg>
          Lock In Goal
        </button>
      </div>
    </div>
  );
}

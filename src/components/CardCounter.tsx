import { getTrueCount, getCountAdvice } from '../gameLogic';

interface CardCounterProps {
  runningCount: number;
  cardsDealt: number;
  decksUsed: number;
  visible: boolean;
  onToggle: () => void;
  bankrollHistory: number[];
}

function Sparkline({ data }: { data: number[] }) {
  if (data.length < 2) return null;
  const w = 200;
  const h = 40;
  const min = Math.min(...data) * 0.95;
  const max = Math.max(...data) * 1.05;
  const range = max - min || 1;

  const points = data.map((v, i) => ({
    x: (i / (data.length - 1)) * w,
    y: h - ((v - min) / range) * h,
  }));

  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const area = `${line} L${w},${h} L0,${h} Z`;
  const lastPoint = points[points.length - 1];
  const isUp = data[data.length - 1] >= data[0];

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-10 mt-2">
      <defs>
        <linearGradient id="sparkGrad" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={isUp ? '#22c55e' : '#ef4444'} stopOpacity="0.3" />
          <stop offset="100%" stopColor={isUp ? '#22c55e' : '#ef4444'} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sparkStroke" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor={isUp ? '#22c55e' : '#ef4444'} stopOpacity="0.4" />
          <stop offset="100%" stopColor={isUp ? '#22c55e' : '#ef4444'} stopOpacity="1" />
        </linearGradient>
      </defs>
      <path d={area} className="sparkline-area" />
      <path d={line} className="sparkline-line" />
      <circle cx={lastPoint.x} cy={lastPoint.y} r="3" fill={isUp ? '#22c55e' : '#ef4444'} />
    </svg>
  );
}

export function CardCounter({ runningCount, cardsDealt, decksUsed, visible, onToggle, bankrollHistory }: CardCounterProps) {
  const totalCards = decksUsed * 52;
  const remaining = totalCards - cardsDealt;
  const decksLeft = remaining / 52;
  const trueCount = getTrueCount(runningCount, decksLeft);
  const advice = getCountAdvice(trueCount);
  const penetration = ((cardsDealt / totalCards) * 100).toFixed(1);

  const countColor = (c: number) =>
    c >= 3 ? 'text-emerald-400' : c >= 1 ? 'text-emerald-300' : c >= -1 ? 'text-amber-300' : c >= -3 ? 'text-orange-400' : 'text-rose-400';

  const countBg = (c: number) =>
    c >= 3 ? 'bg-emerald-500/10 ring-emerald-500/15' : c >= 1 ? 'bg-emerald-500/5 ring-emerald-500/10' :
    c >= -1 ? 'bg-amber-500/5 ring-amber-500/10' : c >= -3 ? 'bg-orange-500/5 ring-orange-500/10' : 'bg-rose-500/5 ring-rose-500/10';

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col items-end">
      <button
        onClick={onToggle}
        className={`mb-2 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200
          ${visible
            ? 'bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/25 hover:bg-indigo-500/25'
            : 'bg-white/[0.04] text-slate-400 ring-1 ring-white/[0.08] hover:bg-white/[0.08] hover:text-slate-300'
          }`}
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        {visible ? 'Hide' : 'Count'}
      </button>

      {visible && (
        <div className="counter-panel rounded-2xl p-4 shadow-2xl shadow-black/60 w-60 animate-slide-right">
          <h3 className="text-[10px] font-semibold text-slate-500 uppercase tracking-[0.2em] mb-3">Hi-Lo Count</h3>

          <div className="grid grid-cols-2 gap-2 mb-3">
            <div className={`rounded-xl p-3 ring-1 ${countBg(runningCount)}`}>
              <div className="text-[10px] text-slate-500 font-medium mb-0.5">Running</div>
              <div className={`text-xl font-bold font-mono ${countColor(runningCount)}`}>
                {runningCount > 0 ? '+' : ''}{runningCount}
              </div>
            </div>
            <div className={`rounded-xl p-3 ring-1 ${countBg(trueCount)}`}>
              <div className="text-[10px] text-slate-500 font-medium mb-0.5">True</div>
              <div className={`text-xl font-bold font-mono ${countColor(trueCount)}`}>
                {trueCount > 0 ? '+' : ''}{trueCount}
              </div>
            </div>
          </div>

          <div className="space-y-2 mb-3">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-500">Cards dealt</span>
              <span className="text-slate-300 font-mono">{cardsDealt}/{totalCards}</span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-500">Decks left</span>
              <span className="text-slate-300 font-mono">{decksLeft.toFixed(1)}</span>
            </div>
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-slate-500">Penetration</span>
                <span className="text-slate-300 font-mono">{penetration}%</span>
              </div>
              <div className="w-full bg-white/[0.04] rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${penetration}%`,
                    background: `linear-gradient(90deg, #6366f1, ${parseFloat(penetration) > 65 ? '#f59e0b' : '#8b5cf6'}, ${parseFloat(penetration) > 80 ? '#ef4444' : '#a78bfa'})`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.02] p-2.5 ring-1 ring-white/[0.04] mb-3">
            <div className="text-[9px] text-slate-500 font-medium mb-0.5">Recommendation</div>
            <p className={`text-[11px] font-medium leading-relaxed ${countColor(trueCount)}`}>{advice}</p>
          </div>

          {/* Bankroll Sparkline */}
          {bankrollHistory.length > 1 && (
            <div className="rounded-xl bg-white/[0.02] p-2.5 ring-1 ring-white/[0.04] mb-3">
              <div className="text-[9px] text-slate-500 font-medium">Bankroll Trend</div>
              <Sparkline data={bankrollHistory} />
            </div>
          )}

          <div className="text-[9px] text-slate-600 leading-relaxed flex items-center gap-1.5 justify-center">
            <span className="text-emerald-500/70">2-6 → +1</span>
            <span className="text-slate-700">·</span>
            <span className="text-amber-500/70">7-9 → 0</span>
            <span className="text-slate-700">·</span>
            <span className="text-rose-500/70">10-A → −1</span>
          </div>
        </div>
      )}
    </div>
  );
}

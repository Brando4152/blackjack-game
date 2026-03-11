import { sounds } from '../utils/sounds';

interface ChipSelectorProps {
  balance: number;
  currentBet: number;
  onBet: (amount: number) => void;
  onClearBet: () => void;
  onDeal: () => void;
}

const CHIPS = [
  { value: 5, bg: 'from-rose-500 to-rose-700', glow: 'shadow-rose-500/25' },
  { value: 10, bg: 'from-sky-500 to-sky-700', glow: 'shadow-sky-500/25' },
  { value: 25, bg: 'from-emerald-500 to-emerald-700', glow: 'shadow-emerald-500/25' },
  { value: 50, bg: 'from-violet-500 to-violet-700', glow: 'shadow-violet-500/25' },
  { value: 100, bg: 'from-slate-500 to-slate-700', glow: 'shadow-slate-500/25' },
  { value: 500, bg: 'from-amber-400 to-amber-600', glow: 'shadow-amber-500/25' },
];

function getChipForAmount(amount: number) {
  const sorted = [...CHIPS].sort((a, b) => b.value - a.value);
  const result: typeof CHIPS = [];
  let remaining = amount;
  for (const chip of sorted) {
    while (remaining >= chip.value) {
      result.push(chip);
      remaining -= chip.value;
    }
  }
  return result.slice(0, 8); // max 8 chips to show
}

export function ChipSelector({ balance, currentBet, onBet, onClearBet, onDeal }: ChipSelectorProps) {
  const betChips = getChipForAmount(currentBet);

  return (
    <div className="animate-fade-in">
      {/* Chip Stack Visualization */}
      {currentBet > 0 && (
        <div className="flex justify-center mb-5">
          <div className="chip-stack">
            {betChips.map((chip, i) => (
              <div
                key={i}
                className={`chip-stacked w-12 h-12 bg-gradient-to-br ${chip.bg} flex items-center justify-center`}
                style={{
                  zIndex: i,
                  animationDelay: `${i * 40}ms`,
                }}
              >
                <div className="chip-edge" />
                <span className="text-[9px] font-bold text-white/80 font-mono relative z-10">{chip.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chips */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 mb-5">
        {CHIPS.map((chip) => (
          <button
            key={chip.value}
            onClick={() => {
              sounds.chipPlace();
              onBet(chip.value);
            }}
            disabled={balance < chip.value}
            className={`chip bg-gradient-to-br ${chip.bg} w-[52px] h-[52px] sm:w-[60px] sm:h-[60px] rounded-full 
              flex items-center justify-center text-white font-bold text-xs sm:text-sm 
              shadow-lg ${chip.glow} relative
              disabled:opacity-15 disabled:cursor-not-allowed disabled:hover:transform-none`}
          >
            <div className="chip-edge" />
            <div className="chip-shine" />
            <span className="relative z-10 drop-shadow-sm font-mono font-bold">{chip.value}</span>
          </button>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-center gap-2.5">
        <button
          onClick={() => { sounds.chipClear(); onClearBet(); }}
          disabled={currentBet === 0}
          className="btn-modern px-5 py-2.5 bg-white/[0.04] hover:bg-white/[0.08] text-slate-400 hover:text-slate-200 
            rounded-xl text-sm font-medium ring-1 ring-white/[0.08] hover:ring-white/[0.15]
            disabled:opacity-15 disabled:cursor-not-allowed transition-all"
        >
          Clear
        </button>

        <div className="px-5 py-2.5 rounded-xl bg-white/[0.02] ring-1 ring-white/[0.06] min-w-[120px] text-center">
          <span className="text-slate-500 text-xs">Bet </span>
          <span className="text-white font-bold text-lg font-mono">${currentBet}</span>
        </div>

        <button
          onClick={() => { sounds.buttonClick(); onDeal(); }}
          disabled={currentBet === 0}
          className="btn-modern group px-7 py-2.5 bg-gradient-to-r from-indigo-500 to-violet-500 
            hover:from-indigo-400 hover:to-violet-400 text-white rounded-xl text-sm font-bold uppercase tracking-wider
            disabled:opacity-15 disabled:cursor-not-allowed transition-all
            shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/35
            ring-1 ring-indigo-400/20 flex items-center gap-2"
        >
          Deal
          <kbd className="kbd-hint hidden sm:inline">⏎</kbd>
        </button>
      </div>
    </div>
  );
}

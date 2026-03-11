import { Card } from '../types';
import { PlayingCard } from './PlayingCard';
import { calculateHandValue, calculateAllCardsValue } from '../gameLogic';

interface HandProps {
  cards: Card[];
  label: string;
  showAllValues?: boolean;
  isActive?: boolean;
  dealDelay?: number;
  flipIndex?: number;
}

export function Hand({
  cards,
  label,
  showAllValues = false,
  isActive = false,
  dealDelay = 0,
  flipIndex = -1,
}: HandProps) {
  const displayValue = showAllValues ? calculateAllCardsValue(cards) : calculateHandValue(cards);
  const hasBJ = cards.length === 2 && calculateAllCardsValue(cards) === 21 && cards.every(c => c.faceUp);
  const isBust = displayValue > 21;

  return (
    <div className={`hand-area ${isActive ? 'hand-active' : ''}`}>
      {/* Label + Value */}
      <div className="flex items-center gap-2.5 mb-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">{label}</span>
        {cards.length > 0 && (
          <span className={`value-badge px-3 py-1 rounded-full text-xs font-bold transition-all duration-300 ${
            hasBJ
              ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-900 shadow-lg shadow-amber-500/30 animate-bounce-in'
              : isBust
                ? 'bg-red-500/15 text-red-400 ring-1 ring-red-500/25'
                : isActive
                  ? 'bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/25'
                  : 'bg-white/[0.04] text-slate-300 ring-1 ring-white/[0.08]'
          }`}>
            {hasBJ ? '★ BLACKJACK' : isBust ? `${displayValue} BUST` : displayValue}
          </span>
        )}
      </div>

      {/* Cards */}
      <div className="flex items-center justify-center min-h-[100px] sm:min-h-[135px] py-1">
        {cards.map((card, i) => (
          <PlayingCard
            key={card.id}
            card={card}
            index={i}
            totalCards={cards.length}
            animationDelay={dealDelay + i * 180}
            isNew={true}
            isFlipping={i === flipIndex}
          />
        ))}
        {cards.length === 0 && (
          <div className="flex items-center gap-3 opacity-25">
            <div className="w-[58px] h-[84px] sm:w-[76px] sm:h-[110px] rounded-xl border-[1.5px] border-dashed border-slate-600/50 flex items-center justify-center">
              <span className="text-xl text-slate-500">♠</span>
            </div>
            <div className="w-[58px] h-[84px] sm:w-[76px] sm:h-[110px] rounded-xl border-[1.5px] border-dashed border-slate-600/50 flex items-center justify-center">
              <span className="text-xl text-slate-500">♣</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

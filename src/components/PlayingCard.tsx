import { Card } from '../types';

interface PlayingCardProps {
  card: Card;
  index: number;
  animationDelay?: number;
  isNew?: boolean;
  isFlipping?: boolean;
  totalCards?: number;
}

export function PlayingCard({ card, index, animationDelay = 0, isNew = false, isFlipping = false, totalCards = 1 }: PlayingCardProps) {
  const isRed = card.suit === '♥' || card.suit === '♦';
  const color = isRed ? 'text-red-500' : 'text-slate-800';
  const overlap = index > 0 ? (window.innerWidth < 640 ? -36 : -44) : 0;
  const isFace = ['J', 'Q', 'K'].includes(card.rank);
  const faceSymbol = card.rank === 'J' ? '♞' : card.rank === 'Q' ? '♛' : '♚';

  // Slight fan rotation
  const mid = (totalCards - 1) / 2;
  const rot = totalCards > 1 ? (index - mid) * 2.5 : 0;

  const cardContent = (
    <div className={`relative w-full h-full ${color}`}>
      <div className={`card-corner card-corner-tl`}>
        <span className="card-rank">{card.rank}</span>
        <span className="card-suit-sm">{card.suit}</span>
      </div>
      <div className="card-center">
        {isFace ? (
          <>
            <span className="card-suit-lg opacity-80">{faceSymbol}</span>
            <span className="text-[8px] sm:text-[9px] font-bold opacity-25 uppercase tracking-[0.2em] mt-0.5 text-slate-600">
              {card.rank === 'J' ? 'Jack' : card.rank === 'Q' ? 'Queen' : 'King'}
            </span>
          </>
        ) : card.rank === 'A' ? (
          <>
            <span className="card-suit-lg">{card.suit}</span>
            <span className="text-[8px] font-bold opacity-20 uppercase tracking-[0.2em] -mt-0.5 text-slate-600">Ace</span>
          </>
        ) : (
          <span className="card-suit-lg">{card.suit}</span>
        )}
      </div>
      <div className={`card-corner card-corner-br`}>
        <span className="card-rank">{card.rank}</span>
        <span className="card-suit-sm">{card.suit}</span>
      </div>
    </div>
  );

  const backContent = (
    <div className="card-back-inner">
      <div className="card-back-logo">
        <span className="text-indigo-400/50 text-lg font-bold">♠</span>
      </div>
    </div>
  );

  // If this card needs a 3D flip (dealer reveal)
  if (isFlipping) {
    return (
      <div
        className={`playing-card ${isNew ? 'card-deal' : ''}`}
        style={{
          marginLeft: `${overlap}px`,
          animationDelay: `${animationDelay}ms`,
          zIndex: index,
          transform: `rotate(${rot}deg)`,
        }}
      >
        <div className={`card-flipper ${card.faceUp ? 'is-flipped' : ''}`}>
          {/* Back face (shown initially) */}
          <div className="card-face card-back">
            {backContent}
          </div>
          {/* Front face (shown after flip) */}
          <div className="card-face card-front">
            {cardContent}
          </div>
        </div>
      </div>
    );
  }

  // Static card (no flip needed)
  return (
    <div
      className={`playing-card ${isNew ? 'card-deal' : 'card-appear'}`}
      style={{
        marginLeft: `${overlap}px`,
        animationDelay: `${animationDelay}ms`,
        zIndex: index,
        transform: `rotate(${rot}deg)`,
      }}
    >
      <div className={`card-static ${card.faceUp ? 'face-up' : 'face-down'}`}>
        {card.faceUp ? cardContent : backContent}
      </div>
    </div>
  );
}

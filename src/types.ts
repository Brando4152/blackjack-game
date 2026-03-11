export type Suit = '♠' | '♥' | '♦' | '♣';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface Card {
  suit: Suit;
  rank: Rank;
  faceUp: boolean;
  id: string;
}

export type GamePhase = 'betting' | 'dealing' | 'playerTurn' | 'dealerTurn' | 'result';

export interface GameState {
  deck: Card[];
  playerHand: Card[];
  dealerHand: Card[];
  balance: number;
  currentBet: number;
  phase: GamePhase;
  message: string;
  runningCount: number;
  cardsDealt: number;
  decksUsed: number;
  hasDoubledDown: boolean;
  hasSplit: boolean;
  splitHand: Card[];
  activeSplitHand: boolean;
  insurance: number;
  handResults: string[];
}

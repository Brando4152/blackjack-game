import { Card, Suit, Rank } from './types';

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export function createDeck(numDecks: number = 6): Card[] {
  const deck: Card[] = [];
  for (let d = 0; d < numDecks; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        deck.push({
          suit,
          rank,
          faceUp: true,
          id: `${rank}${suit}-${d}-${Math.random().toString(36).substr(2, 9)}`,
        });
      }
    }
  }
  return shuffleDeck(deck);
}

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function getCardValue(card: Card): number[] {
  if (card.rank === 'A') return [1, 11];
  if (['K', 'Q', 'J'].includes(card.rank)) return [10];
  return [parseInt(card.rank)];
}

export function calculateHandValue(hand: Card[]): number {
  const faceUpCards = hand.filter(c => c.faceUp);
  let total = 0;
  let aces = 0;

  for (const card of faceUpCards) {
    if (card.rank === 'A') {
      aces++;
      total += 11;
    } else if (['K', 'Q', 'J'].includes(card.rank)) {
      total += 10;
    } else {
      total += parseInt(card.rank);
    }
  }

  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }

  return total;
}

export function calculateAllCardsValue(hand: Card[]): number {
  let total = 0;
  let aces = 0;

  for (const card of hand) {
    if (card.rank === 'A') {
      aces++;
      total += 11;
    } else if (['K', 'Q', 'J'].includes(card.rank)) {
      total += 10;
    } else {
      total += parseInt(card.rank);
    }
  }

  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }

  return total;
}

export function isBlackjack(hand: Card[]): boolean {
  return hand.length === 2 && calculateAllCardsValue(hand) === 21;
}

export function isBusted(hand: Card[]): boolean {
  return calculateAllCardsValue(hand) > 21;
}

export function isSoft17(hand: Card[]): boolean {
  const hasAce = hand.some(c => c.rank === 'A');
  if (!hasAce) return false;
  
  let total = 0;
  let aces = 0;
  for (const card of hand) {
    if (card.rank === 'A') {
      aces++;
      total += 11;
    } else if (['K', 'Q', 'J'].includes(card.rank)) {
      total += 10;
    } else {
      total += parseInt(card.rank);
    }
  }
  
  // Check if we have exactly 17 with an ace counted as 11
  let acesReduced = 0;
  while (total > 21 && acesReduced < aces) {
    total -= 10;
    acesReduced++;
  }
  
  return total === 17 && acesReduced < aces;
}

// Hi-Lo card counting system
export function getHiLoValue(card: Card): number {
  if (['2', '3', '4', '5', '6'].includes(card.rank)) return 1;
  if (['7', '8', '9'].includes(card.rank)) return 0;
  return -1; // 10, J, Q, K, A
}

export function getTrueCount(runningCount: number, decksRemaining: number): number {
  if (decksRemaining <= 0) return runningCount;
  return Math.round((runningCount / decksRemaining) * 10) / 10;
}

export function getCountAdvice(trueCount: number): string {
  if (trueCount >= 5) return 'Very favorable — increase bets significantly';
  if (trueCount >= 3) return 'Favorable — increase bets';
  if (trueCount >= 1) return 'Slightly favorable — bet normally';
  if (trueCount >= -1) return 'Neutral — bet minimum';
  if (trueCount >= -3) return 'Unfavorable — bet minimum';
  return 'Very unfavorable — consider minimum bet';
}

export function getSuitColor(suit: Suit): string {
  return suit === '♥' || suit === '♦' ? 'text-red-600' : 'text-gray-900';
}

import { useState, useCallback, useEffect, useRef } from 'react';
import { Card, GamePhase } from './types';
import { createDeck, calculateAllCardsValue, isBlackjack, isBusted, isSoft17, getHiLoValue } from './gameLogic';
import { Hand } from './components/Hand';
import { ChipSelector } from './components/ChipSelector';
import { CardCounter } from './components/CardCounter';
import { Confetti } from './components/Confetti';
import { sounds } from './utils/sounds';

const INITIAL_BALANCE = 1000;
const NUM_DECKS = 6;
const RESHUFFLE_THRESHOLD = 0.25;

interface Toast {
  id: string;
  message: string;
  type: 'win' | 'lose' | 'push' | 'blackjack' | 'info';
  amount?: number;
}

export function App() {
  const [deck, setDeck] = useState<Card[]>(() => createDeck(NUM_DECKS));
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [dealerHand, setDealerHand] = useState<Card[]>([]);
  const [balance, setBalance] = useState(INITIAL_BALANCE);
  const [displayBalance, setDisplayBalance] = useState(INITIAL_BALANCE);
  const [currentBet, setCurrentBet] = useState(0);
  const [phase, setPhase] = useState<GamePhase>('betting');
  const [message, setMessage] = useState('Place your bet to begin');
  const [runningCount, setRunningCount] = useState(0);
  const [cardsDealt, setCardsDealt] = useState(0);
  const [showCounter, setShowCounter] = useState(false);
  const [lastWin, setLastWin] = useState<number | null>(null);
  const [stats, setStats] = useState({ wins: 0, losses: 0, pushes: 0, blackjacks: 0 });
  const [bankrollHistory, setBankrollHistory] = useState<number[]>([INITIAL_BALANCE]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confettiKey, setConfettiKey] = useState(0);
  const [confettiType, setConfettiType] = useState<'win' | 'blackjack'>('win');
  const [showConfetti, setShowConfetti] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [dealerFlipIndex, setDealerFlipIndex] = useState(-1);

  // Refs
  const deckRef = useRef(deck);
  const playerHandRef = useRef(playerHand);
  const dealerHandRef = useRef(dealerHand);
  const currentBetRef = useRef(currentBet);
  const phaseRef = useRef(phase);
  const balanceRef = useRef(balance);

  useEffect(() => { deckRef.current = deck; }, [deck]);
  useEffect(() => { playerHandRef.current = playerHand; }, [playerHand]);
  useEffect(() => { dealerHandRef.current = dealerHand; }, [dealerHand]);
  useEffect(() => { currentBetRef.current = currentBet; }, [currentBet]);
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { balanceRef.current = balance; }, [balance]);

  // Animated balance counter
  useEffect(() => {
    const diff = balance - displayBalance;
    if (diff === 0) return;
    const step = Math.ceil(Math.abs(diff) / 15);
    const timer = setInterval(() => {
      setDisplayBalance(prev => {
        const next = diff > 0 ? Math.min(prev + step, balance) : Math.max(prev - step, balance);
        return next;
      });
    }, 20);
    return () => clearInterval(timer);
  }, [balance, displayBalance]);

  // Toast management
  const addToast = useCallback((msg: string, type: Toast['type'], amount?: number) => {
    const id = Date.now().toString() + Math.random();
    setToasts(prev => [...prev, { id, message: msg, type, amount }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);

  // Confetti trigger
  const fireConfetti = useCallback((type: 'win' | 'blackjack') => {
    setConfettiType(type);
    setShowConfetti(false);
    setTimeout(() => {
      setConfettiKey(k => k + 1);
      setShowConfetti(true);
    }, 50);
    setTimeout(() => setShowConfetti(false), 4000);
  }, []);

  const drawCardFromDeck = useCallback((currentDeck: Card[], faceUp = true): [Card, Card[]] => {
    const newDeck = [...currentDeck];
    const card = { ...newDeck.pop()!, faceUp };
    if (faceUp) {
      setRunningCount(prev => prev + getHiLoValue(card));
    }
    setCardsDealt(prev => prev + 1);
    sounds.dealCard();
    return [card, newDeck];
  }, []);

  const resolveGame = useCallback((pHand: Card[], dHand: Card[], bet: number) => {
    const pVal = calculateAllCardsValue(pHand);
    const dVal = calculateAllCardsValue(dHand);

    if (isBusted(dHand)) {
      setMessage(`Dealer busts with ${dVal}! You win!`);
      setBalance(prev => prev + bet * 2);
      setLastWin(bet);
      setStats(prev => ({ ...prev, wins: prev.wins + 1 }));
      setBankrollHistory(prev => [...prev, balanceRef.current + bet * 2]);
      addToast(`Dealer busts! +$${bet}`, 'win', bet);
      sounds.win();
      fireConfetti('win');
    } else if (pVal > dVal) {
      setMessage(`${pVal} beats ${dVal}. You win!`);
      setBalance(prev => prev + bet * 2);
      setLastWin(bet);
      setStats(prev => ({ ...prev, wins: prev.wins + 1 }));
      setBankrollHistory(prev => [...prev, balanceRef.current + bet * 2]);
      addToast(`You win! +$${bet}`, 'win', bet);
      sounds.win();
      fireConfetti('win');
    } else if (pVal < dVal) {
      setMessage(`Dealer wins with ${dVal}`);
      setLastWin(-bet);
      setStats(prev => ({ ...prev, losses: prev.losses + 1 }));
      setBankrollHistory(prev => [...prev, balanceRef.current]);
      addToast(`Dealer wins -$${bet}`, 'lose', -bet);
      sounds.lose();
    } else {
      setMessage('Push — bet returned');
      setBalance(prev => prev + bet);
      setLastWin(0);
      setStats(prev => ({ ...prev, pushes: prev.pushes + 1 }));
      setBankrollHistory(prev => [...prev, balanceRef.current + bet]);
      addToast('Push — bet returned', 'push');
      sounds.push();
    }
    setPhase('result');
  }, [addToast, fireConfetti]);

  const startDealerTurn = useCallback((pHand: Card[], dHand: Card[], currentDeck: Card[], bet: number) => {
    // Reveal dealer's hidden card with 3D flip
    const revealed = dHand.map(c => ({ ...c, faceUp: true }));
    const hiddenCard = dHand.find(c => !c.faceUp);
    if (hiddenCard) {
      setRunningCount(prev => prev + getHiLoValue(hiddenCard));
      sounds.flip();
    }
    setDealerFlipIndex(1); // flip the second card
    setDealerHand(revealed);
    setPhase('dealerTurn');
    setMessage("Dealer's turn...");

    const dealerPlay = (hand: Card[], dk: Card[]) => {
      const value = calculateAllCardsValue(hand);
      if (value < 17 || isSoft17(hand)) {
        setTimeout(() => {
          const [newCard, newDk] = drawCardFromDeck(dk);
          const newHand = [...hand, newCard];
          setDealerHand(newHand);
          setDeck(newDk);
          dealerPlay(newHand, newDk);
        }, 750);
      } else {
        setTimeout(() => {
          setDealerFlipIndex(-1);
          resolveGame(pHand, hand, bet);
        }, 500);
      }
    };

    setTimeout(() => {
      setDealerFlipIndex(-1);
      dealerPlay(revealed, currentDeck);
    }, 700);
  }, [drawCardFromDeck, resolveGame]);

  const addBet = useCallback((amount: number) => {
    if (phaseRef.current !== 'betting') return;
    setCurrentBet(prev => prev + amount);
    setBalance(prev => prev - amount);
  }, []);

  const clearBet = useCallback(() => {
    if (phaseRef.current !== 'betting') return;
    setBalance(prev => prev + currentBetRef.current);
    setCurrentBet(0);
  }, []);

  const deal = useCallback(() => {
    const bet = currentBetRef.current;
    if (bet === 0 || phaseRef.current !== 'betting') return;

    let currentDeck = deckRef.current;
    const totalCards = NUM_DECKS * 52;
    if (currentDeck.length < totalCards * RESHUFFLE_THRESHOLD) {
      currentDeck = createDeck(NUM_DECKS);
      setRunningCount(0);
      setCardsDealt(0);
      addToast('Deck reshuffled', 'info');
    }

    setLastWin(null);
    setDealerFlipIndex(-1);

    const [pc1, d1] = drawCardFromDeck(currentDeck);
    const [dc1, d2] = drawCardFromDeck(d1);
    const [pc2, d3] = drawCardFromDeck(d2);
    const [dc2, d4] = drawCardFromDeck(d3, false);

    const newPH = [pc1, pc2];
    const newDH = [dc1, dc2];

    setDeck(d4);
    setPlayerHand(newPH);
    setDealerHand(newDH);
    setPhase('dealing');

    setTimeout(() => {
      if (isBlackjack(newPH)) {
        const revDealer = newDH.map(c => ({ ...c, faceUp: true }));
        const hidden = newDH.find(c => !c.faceUp);
        if (hidden) setRunningCount(prev => prev + getHiLoValue(hidden));
        setDealerFlipIndex(1);
        setDealerHand(revDealer);

        setTimeout(() => {
          setDealerFlipIndex(-1);
          if (isBlackjack(revDealer)) {
            setMessage('Both Blackjack — Push');
            setBalance(prev => prev + bet);
            setLastWin(0);
            setStats(prev => ({ ...prev, pushes: prev.pushes + 1 }));
            setBankrollHistory(prev => [...prev, balanceRef.current + bet]);
            addToast('Both Blackjack! Push', 'push');
            sounds.push();
          } else {
            const winAmt = Math.floor(bet * 1.5);
            setMessage(`Blackjack! You win $${winAmt}!`);
            setBalance(prev => prev + bet + winAmt);
            setLastWin(winAmt);
            setStats(prev => ({ ...prev, wins: prev.wins + 1, blackjacks: prev.blackjacks + 1 }));
            setBankrollHistory(prev => [...prev, balanceRef.current + bet + winAmt]);
            addToast(`BLACKJACK! +$${winAmt}`, 'blackjack', winAmt);
            sounds.blackjack();
            fireConfetti('blackjack');
          }
          setPhase('result');
        }, 600);
      } else {
        setPhase('playerTurn');
        setMessage('Hit or Stand?');
      }
    }, 1100);
  }, [drawCardFromDeck, addToast, fireConfetti]);

  const hit = useCallback(() => {
    if (phaseRef.current !== 'playerTurn') return;
    sounds.buttonClick();

    const dk = deckRef.current;
    const pHand = playerHandRef.current;
    const dHand = dealerHandRef.current;
    const bet = currentBetRef.current;

    const [newCard, newDeck] = drawCardFromDeck(dk);
    const newHand = [...pHand, newCard];
    setDeck(newDeck);
    setPlayerHand(newHand);

    if (isBusted(newHand)) {
      const revDealer = dHand.map(c => ({ ...c, faceUp: true }));
      const hidden = dHand.find(c => !c.faceUp);
      if (hidden) setRunningCount(prev => prev + getHiLoValue(hidden));
      setDealerFlipIndex(1);
      setDealerHand(revDealer);
      setMessage('Bust!');
      setLastWin(-bet);
      setStats(prev => ({ ...prev, losses: prev.losses + 1 }));
      setBankrollHistory(prev => [...prev, balanceRef.current]);
      setPhase('result');
      addToast(`Bust! -$${bet}`, 'lose', -bet);
      sounds.bust();
      setTimeout(() => setDealerFlipIndex(-1), 700);
    } else if (calculateAllCardsValue(newHand) === 21) {
      setTimeout(() => {
        startDealerTurn(newHand, dHand, newDeck, bet);
      }, 400);
    }
  }, [drawCardFromDeck, startDealerTurn, addToast]);

  const doubleDown = useCallback(() => {
    if (phaseRef.current !== 'playerTurn') return;
    sounds.buttonClick();

    const pHand = playerHandRef.current;
    const dHand = dealerHandRef.current;
    const bet = currentBetRef.current;
    const dk = deckRef.current;

    if (pHand.length !== 2) return;

    setBalance(prev => prev - bet);
    const newBet = bet * 2;
    setCurrentBet(newBet);

    const [newCard, newDeck] = drawCardFromDeck(dk);
    const newHand = [...pHand, newCard];
    setDeck(newDeck);
    setPlayerHand(newHand);

    if (isBusted(newHand)) {
      const revDealer = dHand.map(c => ({ ...c, faceUp: true }));
      const hidden = dHand.find(c => !c.faceUp);
      if (hidden) setRunningCount(prev => prev + getHiLoValue(hidden));
      setDealerFlipIndex(1);
      setDealerHand(revDealer);
      setMessage('Bust!');
      setLastWin(-newBet);
      setStats(prev => ({ ...prev, losses: prev.losses + 1 }));
      setBankrollHistory(prev => [...prev, balanceRef.current - bet]);
      setPhase('result');
      addToast(`Double down bust! -$${newBet}`, 'lose', -newBet);
      sounds.bust();
      setTimeout(() => setDealerFlipIndex(-1), 700);
    } else {
      setTimeout(() => {
        startDealerTurn(newHand, dHand, newDeck, newBet);
      }, 500);
    }
  }, [drawCardFromDeck, startDealerTurn, addToast]);

  const stand = useCallback(() => {
    if (phaseRef.current !== 'playerTurn') return;
    sounds.buttonClick();
    const pHand = playerHandRef.current;
    const dHand = dealerHandRef.current;
    const dk = deckRef.current;
    const bet = currentBetRef.current;
    startDealerTurn(pHand, dHand, dk, bet);
  }, [startDealerTurn]);

  const newRound = useCallback(() => {
    setPlayerHand([]);
    setDealerHand([]);
    setCurrentBet(0);
    setMessage('Place your bet to begin');
    setPhase('betting');
    setDealerFlipIndex(-1);
  }, []);

  const resetGame = useCallback(() => {
    setDeck(createDeck(NUM_DECKS));
    setPlayerHand([]);
    setDealerHand([]);
    setBalance(INITIAL_BALANCE);
    setDisplayBalance(INITIAL_BALANCE);
    setCurrentBet(0);
    setPhase('betting');
    setMessage('Place your bet to begin');
    setRunningCount(0);
    setCardsDealt(0);
    setLastWin(null);
    setStats({ wins: 0, losses: 0, pushes: 0, blackjacks: 0 });
    setBankrollHistory([INITIAL_BALANCE]);
    setDealerFlipIndex(-1);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement) return;
      const p = phaseRef.current;
      if (p === 'playerTurn') {
        if (e.key === 'h' || e.key === 'H') hit();
        if (e.key === 's' || e.key === 'S') stand();
        if (e.key === 'd' || e.key === 'D') doubleDown();
      }
      if (p === 'betting' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        deal();
      }
      if (p === 'result' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        newRound();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [hit, stand, doubleDown, deal, newRound]);

  // Out of chips check
  useEffect(() => {
    if (balance === 0 && currentBet === 0 && phase === 'betting') {
      setMessage('Out of chips! Reset to play again.');
    }
  }, [balance, currentBet, phase]);

  const canDouble = phase === 'playerTurn' && playerHand.length === 2 && balance >= currentBet;
  const totalGames = stats.wins + stats.losses + stats.pushes;

  return (
    <div className="min-h-screen bg-[#060810] relative overflow-hidden select-none">
      {/* Background */}
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />
      <div className="bg-orb bg-orb-3" />
      <div className="noise-overlay" />

      {/* Confetti */}
      <Confetti key={confettiKey} active={showConfetti} type={confettiType} />

      {/* Toasts */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] flex flex-col items-center gap-2 pointer-events-none">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`toast-enter pointer-events-auto px-5 py-3 rounded-2xl text-sm font-bold 
              backdrop-blur-xl shadow-2xl flex items-center gap-2 ${
              t.type === 'win' ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/25' :
              t.type === 'blackjack' ? 'bg-gradient-to-r from-amber-500/15 to-purple-500/15 text-amber-300 ring-1 ring-amber-500/25' :
              t.type === 'lose' ? 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/25' :
              t.type === 'push' ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/25' :
              'bg-white/10 text-slate-300 ring-1 ring-white/15'
            }`}
          >
            <span>{t.type === 'win' || t.type === 'blackjack' ? '🎉' : t.type === 'lose' ? '💔' : t.type === 'push' ? '🤝' : 'ℹ️'}</span>
            {t.message}
          </div>
        ))}
      </div>

      {/* Counter */}
      <CardCounter
        runningCount={runningCount}
        cardsDealt={cardsDealt}
        decksUsed={NUM_DECKS}
        visible={showCounter}
        onToggle={() => setShowCounter(p => !p)}
        bankrollHistory={bankrollHistory}
      />

      {/* Header */}
      <header className="relative z-10 border-b border-white/[0.03]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent" />
              <span className="text-white text-sm font-bold relative z-10">♠</span>
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight" style={{ fontFamily: 'Outfit, sans-serif' }}>
                Blackjack
              </h1>
              <p className="text-[10px] text-slate-500/80 font-medium hidden sm:block">
                {NUM_DECKS}-deck · Dealer hits soft 17 · 3:2 payout
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Stats */}
            {totalGames > 0 && (
              <div className="hidden sm:flex items-center gap-1">
                <span className="px-2 py-1 rounded-lg bg-emerald-500/8 text-emerald-400 text-[10px] font-bold ring-1 ring-emerald-500/15">
                  {stats.wins}W
                </span>
                <span className="px-2 py-1 rounded-lg bg-rose-500/8 text-rose-400 text-[10px] font-bold ring-1 ring-rose-500/15">
                  {stats.losses}L
                </span>
                <span className="px-2 py-1 rounded-lg bg-amber-500/8 text-amber-400 text-[10px] font-bold ring-1 ring-amber-500/15">
                  {stats.pushes}P
                </span>
                {stats.blackjacks > 0 && (
                  <span className="px-2 py-1 rounded-lg bg-violet-500/8 text-violet-400 text-[10px] font-bold ring-1 ring-violet-500/15">
                    {stats.blackjacks}BJ
                  </span>
                )}
              </div>
            )}

            {/* Sound toggle */}
            <button
              onClick={() => { const on = sounds.toggle(); setSoundEnabled(on); }}
              className="p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] text-slate-400 hover:text-slate-200 
                ring-1 ring-white/[0.06] transition-all"
              title={soundEnabled ? 'Mute' : 'Unmute'}
            >
              {soundEnabled ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                </svg>
              )}
            </button>

            <button
              onClick={resetGame}
              className="px-3 py-2 bg-white/[0.03] hover:bg-white/[0.07] text-slate-400 hover:text-slate-200 
                rounded-xl text-xs font-medium ring-1 ring-white/[0.06] hover:ring-white/[0.12] transition-all"
            >
              Reset
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 max-w-3xl mx-auto px-3 sm:px-4 pt-3 sm:pt-4 pb-8">
        {/* Dealer */}
        <Hand
          cards={dealerHand}
          label="Dealer"
          showAllValues={phase === 'dealerTurn' || phase === 'result'}
          isActive={phase === 'dealerTurn'}
          dealDelay={180}
          flipIndex={dealerFlipIndex}
        />

        {/* Center Message */}
        <div className="flex items-center gap-3 my-2 sm:my-3">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/[0.05] to-transparent" />
          <div className={`px-4 sm:px-5 py-2 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-500 ${
            phase === 'result'
              ? lastWin !== null && lastWin > 0
                ? 'bg-emerald-500/8 text-emerald-300 ring-1 ring-emerald-500/15 shadow-lg shadow-emerald-500/5'
                : lastWin !== null && lastWin < 0
                  ? 'bg-rose-500/8 text-rose-300 ring-1 ring-rose-500/15'
                  : 'bg-amber-500/8 text-amber-300 ring-1 ring-amber-500/15'
              : phase === 'playerTurn'
                ? 'bg-indigo-500/8 text-indigo-300 ring-1 ring-indigo-500/15'
                : phase === 'dealerTurn'
                  ? 'bg-violet-500/8 text-violet-300 ring-1 ring-violet-500/15 animate-pulse-soft'
                  : 'bg-white/[0.02] text-slate-400 ring-1 ring-white/[0.05]'
          }`}>
            {message}
          </div>
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/[0.05] to-transparent" />
        </div>

        {/* Player */}
        <Hand
          cards={playerHand}
          label="Your Hand"
          showAllValues={true}
          isActive={phase === 'playerTurn'}
          dealDelay={0}
        />

        {/* Action Buttons */}
        {phase === 'playerTurn' && (
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 mb-5 mt-1 animate-slide-up">
            <button onClick={hit}
              className="btn-modern group flex items-center gap-2 px-6 sm:px-8 py-3 bg-gradient-to-b from-indigo-500 to-indigo-600
                hover:from-indigo-400 hover:to-indigo-500 text-white rounded-2xl font-bold text-sm
                shadow-lg shadow-indigo-500/20 ring-1 ring-indigo-400/15"
            >
              <svg className="w-4 h-4 transition-transform group-hover:-translate-y-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m0-16l-4 4m4-4l4 4" />
              </svg>
              Hit
              <kbd className="kbd-hint hidden sm:inline">H</kbd>
            </button>
            <button onClick={stand}
              className="btn-modern group flex items-center gap-2 px-6 sm:px-8 py-3 bg-gradient-to-b from-amber-500 to-amber-600
                hover:from-amber-400 hover:to-amber-500 text-white rounded-2xl font-bold text-sm
                shadow-lg shadow-amber-500/20 ring-1 ring-amber-400/15"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 12h14" />
              </svg>
              Stand
              <kbd className="kbd-hint hidden sm:inline">S</kbd>
            </button>
            {canDouble && (
              <button onClick={doubleDown}
                className="btn-modern group flex items-center gap-2 px-5 sm:px-7 py-3 bg-gradient-to-b from-violet-500 to-violet-600
                  hover:from-violet-400 hover:to-violet-500 text-white rounded-2xl font-bold text-sm
                  shadow-lg shadow-violet-500/20 ring-1 ring-violet-400/15"
              >
                <svg className="w-4 h-4 transition-transform group-hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                </svg>
                Double
                <kbd className="kbd-hint hidden sm:inline">D</kbd>
              </button>
            )}
          </div>
        )}

        {/* New Round */}
        {phase === 'result' && (
          <div className="flex items-center justify-center mb-5 mt-1 animate-slide-up">
            <button onClick={newRound}
              className="btn-modern group flex items-center gap-2 px-8 sm:px-10 py-3 
                bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500
                hover:from-indigo-400 hover:via-violet-400 hover:to-purple-400
                text-white rounded-2xl font-bold text-sm uppercase tracking-wider
                shadow-lg shadow-violet-500/20 ring-1 ring-violet-400/15"
            >
              <svg className="w-4 h-4 transition-transform group-hover:rotate-180 duration-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              New Hand
              <kbd className="kbd-hint hidden sm:inline">⏎</kbd>
            </button>
          </div>
        )}

        {/* Balance & Betting */}
        <div className="glass rounded-3xl p-4 sm:p-6">
          <div className="flex items-center justify-center gap-6 sm:gap-8 mb-4 sm:mb-5">
            {/* Balance */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/15 to-emerald-600/15 ring-1 ring-emerald-500/15 flex items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent" />
                <span className="text-emerald-400 text-lg relative z-10">$</span>
              </div>
              <div>
                <div className="text-[9px] text-slate-500/80 font-semibold uppercase tracking-[0.15em]">Balance</div>
                <div className="text-xl sm:text-2xl font-extrabold text-white font-mono tracking-tight" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  ${displayBalance.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Current bet */}
            {currentBet > 0 && (
              <div className="flex items-center gap-3 animate-pop">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/15 to-amber-600/15 ring-1 ring-amber-500/15 flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent" />
                  <span className="text-amber-400 text-lg relative z-10">⬡</span>
                </div>
                <div>
                  <div className="text-[9px] text-slate-500/80 font-semibold uppercase tracking-[0.15em]">Bet</div>
                  <div className="text-xl sm:text-2xl font-extrabold text-amber-300 font-mono tracking-tight" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${currentBet.toLocaleString()}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Chip Selector */}
          {phase === 'betting' && (
            <ChipSelector
              balance={balance}
              currentBet={currentBet}
              onBet={addBet}
              onClearBet={clearBet}
              onDeal={deal}
            />
          )}
        </div>

        {/* Mobile Stats */}
        {totalGames > 0 && (
          <div className="sm:hidden flex items-center justify-center gap-1.5 mt-3">
            <span className="px-2 py-1 rounded-lg bg-emerald-500/8 text-emerald-400 text-[9px] font-bold">{stats.wins}W</span>
            <span className="px-2 py-1 rounded-lg bg-rose-500/8 text-rose-400 text-[9px] font-bold">{stats.losses}L</span>
            <span className="px-2 py-1 rounded-lg bg-amber-500/8 text-amber-400 text-[9px] font-bold">{stats.pushes}P</span>
            {stats.blackjacks > 0 && (
              <span className="px-2 py-1 rounded-lg bg-violet-500/8 text-violet-400 text-[9px] font-bold">{stats.blackjacks}BJ</span>
            )}
          </div>
        )}

        {/* Keyboard Hint */}
        {phase === 'betting' && currentBet === 0 && (
          <p className="text-center text-slate-600/50 text-[10px] mt-4 hidden sm:block">
            Use keyboard shortcuts: <kbd className="kbd-hint">H</kbd> Hit · <kbd className="kbd-hint">S</kbd> Stand · <kbd className="kbd-hint">D</kbd> Double · <kbd className="kbd-hint">⏎</kbd> Deal/Next
          </p>
        )}
      </main>
    </div>
  );
}

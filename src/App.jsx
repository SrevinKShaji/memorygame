import React, { useEffect, useMemo, useState, useRef } from "react";
import Card from "./Card";

/* Utility: shuffle array (Fisher–Yates) */
function shuffle(array) {
  const a = array.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const EMOJI_SET = ["🐶","🐱","🦊","🐼","🐵","🦁","🐸","🐙"];

export default function App() {
  const [cards, setCards] = useState([]);
  const [first, setFirst] = useState(null);
  const [second, setSecond] = useState(null);
  const [disabled, setDisabled] = useState(false);
  const [moves, setMoves] = useState(0);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(
    () => Number(localStorage.getItem("mm_best")) || 0
  );
  const [startTime, setStartTime] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef(null);

  // sound: simple click tone using WebAudio
  const audioCtxRef = useRef(null);
  function playTone(frequency = 440, duration = 0.06) {
    if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = audioCtxRef.current;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type = "sine";
    o.frequency.value = frequency;
    g.gain.value = 0.02;
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    o.stop(ctx.currentTime + duration);
  }

  // init / reset
  const setupGame = () => {
    const pairData = EMOJI_SET.slice(0,8).flatMap((emoji, id) => [
      { id: `${id}-a`, emoji, pairId: id },
      { id: `${id}-b`, emoji, pairId: id }
    ]);
    const shuffled = shuffle(pairData);
    setCards(shuffled.map(c => ({ ...c, matched: false })));
    setFirst(null); setSecond(null);
    setDisabled(false);
    setMoves(0);
    setScore(0);
    setStartTime(Date.now());
    setElapsed(0);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - (startTime || Date.now()))/1000)), 1000);
  };

  // On mount start game
  useEffect(() => {
    setupGame();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // update timer when startTime changes
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (startTime) {
      timerRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - startTime)/1000)), 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [startTime]);

  // derived: matched count
  const matchedCount = useMemo(() => cards.filter(c => c.matched).length, [cards]);

  // card click handler
  const handleCardClick = (card) => {
    if (disabled) return;
    if (first && first.id === card.id) return; // clicking same
    playTone(600, 0.04);
    if (!first) {
      setFirst(card);
    } else if (!second) {
      setSecond(card);
      setDisabled(true);
      setMoves(m => m + 1);
      // compare after small delay to show flip
      setTimeout(() => {
        if (first.pairId === card.pairId) {
          // match
          setCards(prev => prev.map(c => c.pairId === card.pairId ? {...c, matched: true} : c));
          setScore(s => s + 10);
          playTone(900, 0.08);
        } else {
          setScore(s => Math.max(0, s - 1));
          playTone(300, 0.12);
        }
        setFirst(null);
        setSecond(null);
        setDisabled(false);
      }, 700);
    }
  };

  // when all matched -> finish
  useEffect(() => {
    if (cards.length > 0 && matchedCount === cards.length) {
      // finished
      const total = score + Math.max(0, 100 - moves*2) + Math.max(0, 60 - elapsed);
      const finalScore = Math.max(0, Math.round(total));
      setScore(finalScore);
      playTone(1200, 0.18);
      if (finalScore > best) {
        setBest(finalScore);
        localStorage.setItem("mm_best", finalScore);
      }
      if (timerRef.current) clearInterval(timerRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchedCount]);

  const isFlipped = (c) => {
    if (c.matched) return true;
    if (first && first.id === c.id) return true;
    if (second && second.id === c.id) return true;
    return false;
  };

  return (
    <div className="app">
      <header>
        <h1>Memory Match</h1>
        <p className="subtitle">Match pairs, beat your moves. Built with React Hooks.</p>
      </header>

      <section className="controls">
        <div className="stats">
          <div>Moves: <strong>{moves}</strong></div>
          <div>Score: <strong>{score}</strong></div>
          <div>Best: <strong>{best}</strong></div>
          <div>Time: <strong>{elapsed}s</strong></div>
        </div>

        <div className="buttons">
          <button onClick={setupGame} className="btn">Reset Game</button>
          <button onClick={() => {
            // reveal all briefly then shuffle
            setCards(prev => prev.map(c => ({...c, matched: true})));
            setTimeout(() => setupGame(), 800);
          }} className="btn secondary">Peek & Restart</button>
        </div>
      </section>

      <main>
        <div className="grid" role="list">
          {cards.map(card => (
            <Card
              key={card.id}
              card={card}
              onClick={handleCardClick}
              isFlipped={isFlipped(card)}
              isMatched={card.matched}
              disabled={disabled}
            />
          ))}
        </div>
      </main>

      <footer className="footer">
        <div>
          <small>Tip: Try to memorize positions before flipping.</small>
        </div>
      
      </footer>
    </div>
  );
}

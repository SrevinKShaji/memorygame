import React from "react";

export default function Card({ card, onClick, isFlipped, isMatched, disabled }) {
  /* Each card is a button for accessibility */
  return (
    <button
      className={`card ${isFlipped || isMatched ? "flipped" : ""} ${isMatched ? "matched" : ""}`}
      onClick={() => !disabled && onClick(card)}
      aria-pressed={isFlipped || isMatched}
      disabled={disabled}
    >
      <div className="card-inner">
        <div className="card-front">?</div>
        <div className="card-back">{card.emoji}</div>
      </div>
    </button>
  );
}

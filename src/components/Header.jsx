import { useState, useEffect, useCallback, useMemo } from "react";
import { languages } from "../../languages";
import clsx from "clsx";

function getRandomWord() {
  return languages[
    Math.floor(Math.random() * languages.length)
  ].name.toUpperCase();
}

const CONFETTI_COLORS = [
  "#FFD700",
  "#FF6B6B",
  "#4ECDC4",
  "#45B7D1",
  "#96CEB4",
  "#FFEAA7",
  "#DDA0DD",
  "#98FB98",
  "#FF9FF3",
];

function Confetti() {
  const particles = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 1.8,
        duration: 1.6 + Math.random() * 1.4,
        color:
          CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        size: 6 + Math.random() * 9,
        rotation: Math.random() * 360,
        isRect: Math.random() > 0.5,
      })),
    [],
  );

  return (
    <div className="confetti-container" aria-hidden="true">
      {particles.map((p) => (
        <div
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            backgroundColor: p.color,
            width: p.size,
            height: p.isRect ? p.size * 0.5 : p.size,
            borderRadius: p.isRect ? "2px" : "50%",
            transform: `rotate(${p.rotation}deg)`,
          }}
        />
      ))}
    </div>
  );
}

const MAX_WRONG = 8;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#.".split("");

export default function Header() {
  const [currentWord, setCurrentWord] = useState(getRandomWord);
  const [userGuess, setUserGuess] = useState([]);
  const [shake, setShake] = useState(false);
  const [wins, setWins] = useState(0);
  const [losses, setLosses] = useState(0);
  const [resultTracked, setResultTracked] = useState(false);
  const [hintPenalty, setHintPenalty] = useState(0);
  const [popLetters, setPopLetters] = useState(new Set());
  const [hintUsed, setHintUsed] = useState(false);

  // DERIVED VALUES
  const wrongGuessCount =
    useMemo(
      () => userGuess.filter((l) => !currentWord.includes(l)).length,
      [userGuess, currentWord],
    ) + hintPenalty;

  const remainingLives = MAX_WRONG - wrongGuessCount;
  const isGameWon = currentWord.split("").every((l) => userGuess.includes(l));
  const isGameLost = wrongGuessCount >= MAX_WRONG;
  const isGameOver = isGameWon || isGameLost;

  // Track wins / losses once per game
  useEffect(() => {
    if (isGameOver && !resultTracked) {
      if (isGameWon) setWins((w) => w + 1);
      else setLosses((l) => l + 1);
      setResultTracked(true);
    }
  }, [isGameOver, isGameWon, resultTracked]);

  // HANDLE A LETTER GUESS
  const handleClick = useCallback(
    (letter) => {
      if (isGameOver || userGuess.includes(letter)) return;

      if (!currentWord.includes(letter)) {
        setShake(true);
        setTimeout(() => setShake(false), 600);
      } else {
        setPopLetters((prev) => new Set([...prev, letter]));
        setTimeout(() => {
          setPopLetters((prev) => {
            const next = new Set(prev);
            next.delete(letter);
            return next;
          });
        }, 400);
      }

      setUserGuess((prev) => [...prev, letter]);
    },
    [isGameOver, userGuess, currentWord],
  );

  // PHYSICAL KEYBOARD SUPPORT
  useEffect(() => {
    const VALID = new Set(ALPHABET);
    function handleKeyDown(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toUpperCase();
      if (VALID.has(key)) handleClick(key);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleClick]);

  // HINT — reveal a random unguessed correct letter, costs 1 life
  function handleHint() {
    if (isGameOver || remainingLives <= 1 || hintUsed) return;
    const unguessed = currentWord
      .split("")
      .filter((l) => !userGuess.includes(l));
    if (unguessed.length === 0) return;
    const hint = unguessed[Math.floor(Math.random() * unguessed.length)];
    setUserGuess((prev) => [...prev, hint]);
    setHintPenalty((p) => p + 1);
    setHintUsed(true);
  }

  // NEW GAME
  function newGame() {
    setCurrentWord(getRandomWord());
    setUserGuess([]);
    setShake(false);
    setResultTracked(false);
    setHintPenalty(0);
    setPopLetters(new Set());
    setHintUsed(false);
  }

  // STATUS CONTENT
  const statusContent = (() => {
    if (isGameWon)
      return {
        title: "🎉 You nailed it!",
        body: `"${currentWord}" — excellent work!`,
      };
    if (isGameLost)
      return { title: "💀 Game Over", body: `The word was "${currentWord}"` };
    if (remainingLives <= 2)
      return {
        title: "⚠️ Danger zone!",
        body: `Only ${remainingLives} life${remainingLives === 1 ? "" : "s"} left`,
      };
    return {
      title: "Guess the language!",
      body: `${remainingLives} lives remaining`,
    };
  })();

  // KEYBOARD BUTTONS
  const keyboardButtons = ALPHABET.map((letter) => {
    const isGuessed = userGuess.includes(letter);
    const isCorrect = isGuessed && currentWord.includes(letter);
    const isWrong = isGuessed && !currentWord.includes(letter);
    return (
      <button
        key={letter}
        disabled={isGameOver || isGuessed}
        aria-label={`Guess letter ${letter}`}
        className={clsx("btn3d", { correct: isCorrect, wrong: isWrong })}
        onClick={() => handleClick(letter)}
      >
        {letter}
      </button>
    );
  });

  // WORD DISPLAY
  const wordDisplay = currentWord.split("").map((letter, i) => (
    <span
      key={i}
      className={clsx({
        revealed: userGuess.includes(letter),
        pop: popLetters.has(letter),
        "lost-reveal": isGameLost && !userGuess.includes(letter),
      })}
    >
      {userGuess.includes(letter) || isGameLost ? letter : ""}
    </span>
  ));

  // LANGUAGE CHIPS
  const languageChips = languages.map((lang, i) => (
    <span
      key={lang.name}
      className={clsx("chip", { lost: i < wrongGuessCount })}
      style={{ backgroundColor: lang.backgroundColor, color: lang.color }}
    >
      {lang.name}
    </span>
  ));

  return (
    <>
      {isGameWon && <Confetti />}

      <header>
        <h1>LangGuesser</h1>
        <p>One word. 8 attempts. Save the world from Assembly.</p>

        {/* SCOREBOARD */}
        <div className="scoreboard">
          <span className="score-item win">🏆 {wins} wins</span>
          <span className="score-divider">·</span>
          <span className="score-item loss">💀 {losses} losses</span>
        </div>

        {/* STATUS */}
        <section
          className={clsx("status-section", {
            won: isGameWon,
            lost: isGameLost,
            danger: !isGameOver && remainingLives <= 2,
          })}
        >
          <h2>{statusContent.title}</h2>
          <p>{statusContent.body}</p>
        </section>

        {/* LANGUAGE CHIPS */}
        <section className="languages-section">{languageChips}</section>

        {/* LIVES BAR */}
        <div
          className="lives-bar"
          role="status"
          aria-label={`${remainingLives} lives remaining`}
        >
          {Array.from({ length: MAX_WRONG }, (_, i) => (
            <div
              key={i}
              className={clsx("life-pip", { dead: i >= remainingLives })}
            />
          ))}
        </div>

        {/* WORD */}
        <section className={clsx("misteryWord-section", { shake })}>
          {wordDisplay}
        </section>

        {/* CONTROLS */}
        <div className="controls-row">
          <button
            className="btn-hint"
            onClick={handleHint}
            disabled={isGameOver || remainingLives <= 1 || hintUsed}
            title="Reveal a random letter — costs 1 life"
          >
            {hintUsed ? "✓ Hint used" : "💡 Hint (−1 life)"}
          </button>
          <button className="btn-3d" onClick={newGame}>
            {isGameOver ? "New Game" : "↺ Restart"}
          </button>
        </div>

        {/* KEYBOARD */}
        <section className="keyboard-section">{keyboardButtons}</section>

        <p className="keyboard-tip">⌨️ You can also type on your keyboard</p>
      </header>
    </>
  );
}

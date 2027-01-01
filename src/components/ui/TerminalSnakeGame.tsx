import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, X } from 'lucide-react';

interface TerminalSnakeGameProps {
  onExit: (finalScore: number, highScore: number) => void;
}

type Pt = { x: number; y: number };
type Dir = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

const COLS = 20;
const ROWS = 11;
const HI_KEY = 'sceptix-snake-hi-v1';

function loadHighScore(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const val = Number(window.localStorage.getItem(HI_KEY) || '0');
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(score: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HI_KEY, String(score));
  } catch {
    // Ignore storage restrictions
  }
}

function randomFood(snake: Pt[]): Pt {
  const occupied = new Set(snake.map((p) => `${p.x},${p.y}`));
  const candidates: Pt[] = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!occupied.has(`${x},${y}`)) candidates.push({ x, y });
    }
  }
  if (candidates.length === 0) return { x: 0, y: 0 };
  return candidates[Math.floor(Math.random() * candidates.length)];
}

/**
 * Playable retro FOSS-green Snake mini-game embedded directly inside SCEPTIX-SH.
 * Supports Arrow keys, WASD, and touch controls on mobile viewports.
 */
export const TerminalSnakeGame: React.FC<TerminalSnakeGameProps> = ({ onExit }) => {
  const [snake, setSnake] = useState<Pt[]>([
    { x: 5, y: 5 },
    { x: 4, y: 5 },
    { x: 3, y: 5 },
  ]);
  const [food, setFood] = useState<Pt>({ x: 13, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => loadHighScore());
  const [gameOver, setGameOver] = useState(false);

  const dirRef = useRef<Dir>('RIGHT');
  const nextDirRef = useRef<Dir>('RIGHT');
  const scoreRef = useRef(0);
  const hiRef = useRef(highScore);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);
  useEffect(() => {
    hiRef.current = highScore;
  }, [highScore]);

  const queueDirection = useCallback((next: Dir) => {
    const cur = dirRef.current;
    if (
      (cur === 'UP' && next === 'DOWN') ||
      (cur === 'DOWN' && next === 'UP') ||
      (cur === 'LEFT' && next === 'RIGHT') ||
      (cur === 'RIGHT' && next === 'LEFT')
    ) {
      return;
    }
    nextDirRef.current = next;
  }, []);

  const restart = useCallback(() => {
    const initial = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 3, y: 5 },
    ];
    dirRef.current = 'RIGHT';
    nextDirRef.current = 'RIGHT';
    setSnake(initial);
    setFood(randomFood(initial));
    setScore(0);
    setGameOver(false);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'q') {
        e.preventDefault();
        onExit(scoreRef.current, hiRef.current);
        return;
      }
      if (k === 'r' && gameOver) {
        e.preventDefault();
        restart();
        return;
      }
      if (k === 'arrowup' || k === 'w') {
        e.preventDefault();
        queueDirection('UP');
      } else if (k === 'arrowdown' || k === 's') {
        e.preventDefault();
        queueDirection('DOWN');
      } else if (k === 'arrowleft' || k === 'a') {
        e.preventDefault();
        queueDirection('LEFT');
      } else if (k === 'arrowright' || k === 'd') {
        e.preventDefault();
        queueDirection('RIGHT');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameOver, onExit, queueDirection, restart]);

  useEffect(() => {
    if (gameOver) return;
    const id = window.setInterval(() => {
      setSnake((prev) => {
        const dir = nextDirRef.current;
        dirRef.current = dir;
        const head = prev[0];
        const nextHead: Pt = {
          x: (head.x + (dir === 'RIGHT' ? 1 : dir === 'LEFT' ? -1 : 0) + COLS) % COLS,
          y: (head.y + (dir === 'DOWN' ? 1 : dir === 'UP' ? -1 : 0) + ROWS) % ROWS,
        };

        if (prev.some((seg) => seg.x === nextHead.x && seg.y === nextHead.y)) {
          setGameOver(true);
          return prev;
        }

        const ate = nextHead.x === food.x && nextHead.y === food.y;
        const nextSnake = ate ? [nextHead, ...prev] : [nextHead, ...prev.slice(0, -1)];
        if (ate) {
          setFood(randomFood(nextSnake));
          setScore((s) => {
            const updated = s + 10;
            if (updated > hiRef.current) {
              setHighScore(updated);
              saveHighScore(updated);
            }
            return updated;
          });
        }
        return nextSnake;
      });
    }, 135);
    return () => window.clearInterval(id);
  }, [food, gameOver]);

  const snakeSet = new Set(snake.map((p) => `${p.x},${p.y}`));
  const headKey = `${snake[0].x},${snake[0].y}`;

  return (
    <div
      data-testid="terminal-snake-game"
      className="flex flex-col gap-3 p-4 sm:p-5 bg-[#050806] border border-[#39d353]/40 text-[#e7f0e9]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[11px]">
        <div className="flex items-center gap-3">
          <span className="text-[#39d353] font-semibold">SCEPTIX-SNAKE</span>
          <span>SCORE: {String(score).padStart(3, '0')}</span>
          <span className="text-white/60">BEST: {String(highScore).padStart(3, '0')}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {gameOver && (
            <button
              type="button"
              onClick={restart}
              className="px-2 py-1 border border-[#39d353] text-[#39d353] hover:bg-[#39d353] hover:text-black inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Retry
            </button>
          )}
          <button
            type="button"
            onClick={() => onExit(score, highScore)}
            className="px-2 py-1 border border-white/25 text-white/80 hover:border-[#39d353] hover:text-[#39d353] inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <X className="w-3 h-3" aria-hidden="true" />
            Quit
          </button>
        </div>
      </div>

      {/* Crisp ASCII-styled grid */}
      <div
        className="mx-auto border border-[#39d353]/35 bg-black/60 p-1.5 font-mono-tech select-none"
        aria-label="Snake game board"
      >
        <div
          className="grid gap-[2px]"
          style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: ROWS * COLS }).map((_, idx) => {
            const x = idx % COLS;
            const y = Math.floor(idx / COLS);
            const key = `${x},${y}`;
            const isHead = key === headKey;
            const isBody = !isHead && snakeSet.has(key);
            const isFood = x === food.x && y === food.y;
            return (
              <span
                key={key}
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 flex items-center justify-center text-[10px] leading-none ${
                  isHead
                    ? 'bg-[#39d353] text-black font-bold'
                    : isBody
                      ? 'bg-[#39d353]/65'
                      : isFood
                        ? 'text-[#f2c97d] font-bold'
                        : 'bg-white/[0.03]'
                }`}
              >
                {isFood ? '◆' : isHead ? '■' : ''}
              </span>
            );
          })}
        </div>
      </div>

      {gameOver ? (
        <p className="text-center font-mono-tech text-xs text-[#f2c97d]">
          Collision! Press R or click Retry to run again, or Q to return to shell.
        </p>
      ) : (
        <p className="text-center font-mono-tech text-[10.5px] text-white/55">
          Arrow keys / WASD to steer (wraps edges) · Q to return to sceptix-sh
        </p>
      )}

      {/* Touch D-pad for mobile */}
      <div className="flex sm:hidden items-center justify-center gap-2 pt-1">
        <button
          type="button"
          aria-label="Move left"
          onClick={() => queueDirection('LEFT')}
          className="w-10 h-10 border border-white/25 inline-flex items-center justify-center"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-label="Move up"
            onClick={() => queueDirection('UP')}
            className="w-10 h-10 border border-white/25 inline-flex items-center justify-center"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Move down"
            onClick={() => queueDirection('DOWN')}
            className="w-10 h-10 border border-white/25 inline-flex items-center justify-center"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
        </div>
        <button
          type="button"
          aria-label="Move right"
          onClick={() => queueDirection('RIGHT')}
          className="w-10 h-10 border border-white/25 inline-flex items-center justify-center"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

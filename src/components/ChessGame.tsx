"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Chess } from "chess.js";
import type { Color, Move, PieceSymbol, Square } from "chess.js";
import { Chessboard } from "react-chessboard";
import type { ChessboardOptions } from "react-chessboard";
import {
  ChevronLeft,
  Clock,
  Home,
  ListOrdered,
  RotateCcw,
  Scale,
  Trophy,
  X,
} from "lucide-react";
import {
  GLYPHS,
  INITIAL_TIME_MS,
  PIECE_VALUES,
  PROMOTION_CHOICES,
  formatClock,
} from "@/lib/chess-utils";

type GameResult = {
  winner: Color | null;
  title: string;
  subtitle: string;
};

type PromotionPending = {
  from: Square;
  to: Square;
  color: Color;
};

const PLAYER_NAMES: Record<Color, string> = {
  w: "Oq o’yinchi",
  b: "Qora o’yinchi",
};

function timeoutResult(loser: Color): GameResult {
  const winner: Color = loser === "w" ? "b" : "w";
  return {
    winner,
    title: `${PLAYER_NAMES[winner]} g’olib bo’ldi!`,
    subtitle: `Vaqt tugadi — ${PLAYER_NAMES[loser]} mag’lub bo’ldi`,
  };
}

function sortCaptured(pieces: PieceSymbol[]): PieceSymbol[] {
  return [...pieces].sort(
    (a, b) => PIECE_VALUES[b] - PIECE_VALUES[a]
  );
}

export default function ChessGame({ onExitHome }: { onExitHome: () => void }) {
  const [chess, setChess] = useState<Chess>(() => new Chess());

  const [gameId, setGameId] = useState(0);
  const [fen, setFen] = useState(() => chess.fen());
  const [turn, setTurn] = useState<Color>("w");
  const [moves, setMoves] = useState<Move[]>([]);
  const [clocks, setClocks] = useState<Record<Color, number>>({
    w: INITIAL_TIME_MS,
    b: INITIAL_TIME_MS,
  });
  const [result, setResult] = useState<GameResult | null>(null);
  const [selected, setSelected] = useState<Square | null>(null);
  const [legalTargets, setLegalTargets] = useState<Square[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(
    null
  );
  const [checkSquare, setCheckSquare] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<PromotionPending | null>(null);

  // ---- Clock refs (refs so re-renders never distort time) ----
  const clocksRef = useRef<Record<Color, number>>({
    w: INITIAL_TIME_MS,
    b: INITIAL_TIME_MS,
  });
  const activeRef = useRef<Color>("w");
  const endedRef = useRef(false);
  const lastTickRef = useRef(0);
  const processingRef = useRef(false);
  const movesListRef = useRef<HTMLDivElement | null>(null);

  const flushClock = useCallback((): number => {
    const now = Date.now();
    if (lastTickRef.current === 0) {
      lastTickRef.current = now;
      return clocksRef.current[activeRef.current];
    }
    const elapsed = now - lastTickRef.current;
    lastTickRef.current = now;
    if (elapsed <= 0 || endedRef.current)
      return clocksRef.current[activeRef.current];
    const key = activeRef.current;
    clocksRef.current = {
      ...clocksRef.current,
      [key]: Math.max(0, clocksRef.current[key] - elapsed),
    };
    return clocksRef.current[key];
  }, []);

  // Tick every 100ms based on real elapsed time (Date.now deltas).
  useEffect(() => {
    lastTickRef.current = Date.now();
    const id = window.setInterval(() => {
      if (endedRef.current) return;
      const remaining = flushClock();
      setClocks({ ...clocksRef.current });
      if (remaining <= 0) {
        endedRef.current = true;
        setResult(timeoutResult(activeRef.current));
        setSelected(null);
        setLegalTargets([]);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [flushClock]);

  // Keep move list scrolled to the latest move.
  useEffect(() => {
    const el = movesListRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [moves.length]);

  const resetGame = useCallback(() => {
    processingRef.current = false;
    const freshChess = new Chess();
    setChess(freshChess);
    endedRef.current = false;
    activeRef.current = "w";
    clocksRef.current = { w: INITIAL_TIME_MS, b: INITIAL_TIME_MS };
    lastTickRef.current = Date.now();

    setFen(freshChess.fen());
    setTurn("w");
    setMoves([]);
    setClocks({ w: INITIAL_TIME_MS, b: INITIAL_TIME_MS });
    setResult(null);
    setSelected(null);
    setLegalTargets([]);
    setLastMove(null);
    setCheckSquare(null);
    setPromotion(null);
    setGameId((id) => id + 1);
  }, []);

  const selectSquare = useCallback(
    (square: Square) => {
      const piece = chess.get(square);
      if (!piece || piece.color !== chess.turn()) {
        setSelected(null);
        setLegalTargets([]);
        return;
      }
      const targets = chess
        .moves({ square, verbose: true })
        .map((m) => m.to as Square);
      setSelected(square);
      setLegalTargets(targets);
    },
    [chess]
  );

  const tryMove = useCallback(
    (fromStr: string, toStr: string, promotionType?: PieceSymbol): boolean => {
      if (endedRef.current || processingRef.current) return false;
      if (promotion && !promotionType) return false;
      if (chess.isGameOver()) return false;

      const from = fromStr as Square;
      const to = toStr as Square;
      const piece = chess.get(from);
      if (!piece || piece.color !== chess.turn()) return false;

      const isPromotionMove =
        piece.type === "p" &&
        ((piece.color === "w" && toStr.charAt(1) === "8") ||
          (piece.color === "b" && toStr.charAt(1) === "1"));

      if (isPromotionMove && !promotionType) {
        setPromotion({ from, to, color: piece.color });
        setSelected(null);
        setLegalTargets([]);
        return false;
      }

      processingRef.current = true;
      try {
        // Settle the mover’s clock first; if it hit zero, the move is too late.
        const remaining = flushClock();
        if (remaining <= 0) {
          endedRef.current = true;
          setClocks({ ...clocksRef.current });
          setResult(timeoutResult(activeRef.current));
          setSelected(null);
          setLegalTargets([]);
          return false;
        }

        const move = chess.move({ from, to, promotion: promotionType });
        if (!move) return false;

        activeRef.current = move.color === "w" ? "b" : "w";
        lastTickRef.current = Date.now();

        setClocks({ ...clocksRef.current });
        setFen(chess.fen());
        setTurn(chess.turn());
        setMoves(chess.history({ verbose: true }));
        setLastMove({ from: move.from, to: move.to });
        setSelected(null);
        setLegalTargets([]);
        setPromotion(null);
        setCheckSquare(
          chess.isCheck()
            ? (chess.findPiece({ type: "k", color: chess.turn() })[0] ?? null)
            : null
        );

        const endResult: GameResult | null = chess.isCheckmate()
          ? {
              winner: move.color,
              title: `${PLAYER_NAMES[move.color]} g’olib bo’ldi!`,
              subtitle: "Shoh mot — o’yin tugadi",
            }
          : chess.isStalemate()
            ? {
                winner: null,
                title: "O’yin durang!",
                subtitle: "Pat — yurish imkoni qolmadi",
              }
            : chess.isInsufficientMaterial()
              ? {
                  winner: null,
                  title: "O’yin durang!",
                  subtitle: "Durang — yetarli material yo’q",
                }
              : chess.isThreefoldRepetition()
                ? {
                    winner: null,
                    title: "O’yin durang!",
                    subtitle: "Durang — uch marta takrorlanish",
                  }
                : chess.isDrawByFiftyMoves()
                  ? {
                      winner: null,
                      title: "O’yin durang!",
                      subtitle: "Durang — 50 yurish qoidasi",
                    }
                  : chess.isDraw()
                    ? {
                        winner: null,
                        title: "O’yin durang!",
                        subtitle: "Durang — o’yin tugadi",
                      }
                    : null;

        if (endResult) {
          endedRef.current = true;
          setResult(endResult);
        }
        return true;
      } catch {
        return false;
      } finally {
        processingRef.current = false;
      }
    },
    [flushClock, promotion, chess]
  );

  const squareStyles = useMemo<Record<string, CSSProperties>>(() => {
    const styles: Record<string, CSSProperties> = {};

    if (lastMove) {
      const highlight = {
        boxShadow: "inset 0 0 0 1000px rgba(217,164,65,0.38)",
      };
      styles[lastMove.from] = highlight;
      styles[lastMove.to] = highlight;
    }

    if (selected && !result) {
      legalTargets.forEach((sq) => {
        const target = chess.get(sq);
        styles[sq] = target
          ? {
              boxShadow:
                "inset 0 0 0 4px rgba(190,30,45,0.8), inset 0 0 0 1000px rgba(220,38,38,0.15)",
            }
          : {
              backgroundImage:
                "radial-gradient(circle, rgba(24,20,14,0.32) 0 17%, transparent 18%)",
            };
      });
      styles[selected] = {
        boxShadow:
          "inset 0 0 0 1000px rgba(217,164,65,0.55), inset 0 0 0 3px rgba(110,75,8,0.85)",
      };
    }

    if (checkSquare) {
      styles[checkSquare] = {
        backgroundImage:
          "radial-gradient(circle, rgba(220,38,38,0.9) 0%, rgba(220,38,38,0.45) 62%, transparent 78%)",
      };
    }

    return styles;
  }, [lastMove, legalTargets, selected, checkSquare, result, chess]);

  const boardOptions: ChessboardOptions = {
    id: "main-board",
    position: fen,
    boardOrientation: "white",
    allowDragging: !result && !promotion,
    allowDrawingArrows: false,
    animationDurationInMs: 220,
    lightSquareStyle: { backgroundColor: "#EDD6B0" },
    darkSquareStyle: { backgroundColor: "#B07D4F" },
    squareStyles,
    canDragPiece: ({ square }) => {
      if (endedRef.current || promotion) return false;
      if (!square) return false;
      const piece = chess.get(square as Square);
      return !!piece && piece.color === chess.turn();
    },
    onPieceDrop: ({ sourceSquare, targetSquare }) => {
      if (!targetSquare) return false;
      return tryMove(sourceSquare, targetSquare);
    },
    onSquareClick: ({ square }) => {
      if (endedRef.current || promotion) return;
      const sq = square as Square;
      if (selected && legalTargets.includes(sq)) {
        tryMove(selected, sq);
        return;
      }
      selectSquare(sq);
    },
  };

  // ---- Derived display data ----
  const capturedByWhite = sortCaptured(
    moves
      .filter((m) => m.color === "w" && m.captured)
      .map((m) => m.captured as PieceSymbol)
  );
  const capturedByBlack = sortCaptured(
    moves
      .filter((m) => m.color === "b" && m.captured)
      .map((m) => m.captured as PieceSymbol)
  );

  const materialDiff = (() => {
    const board = chess.board();
    let score = 0;
    for (const row of board)
      for (const sq of row) {
        if (!sq) continue;
        const value = PIECE_VALUES[sq.type];
        score += sq.color === "w" ? value : -value;
      }
    return score;
  })();

  const inCheckNow = chess.isCheck();

  const movePairs: { n: number; white?: string; black?: string }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    movePairs.push({
      n: i / 2 + 1,
      white: moves[i]?.san,
      black: moves[i + 1]?.san,
    });
  }

  const renderPlayerBar = (color: Color) => {
    const isTurn = turn === color && !result;
    const ms = clocks[color];
    const danger = ms <= 30_000;
    const critical = ms <= 10_000;
    const captured =
      color === "w" ? capturedByWhite : capturedByBlack;
    const lead =
      color === "w"
        ? materialDiff > 0
          ? materialDiff
          : null
        : materialDiff < 0
          ? -materialDiff
          : null;

    return (
      <div
        className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 transition-all duration-300 sm:px-4 ${
          isTurn
            ? "border-amber-400/50 bg-amber-400/[0.08] shadow-[0_0_24px_rgba(217,164,65,0.12)]"
            : "border-white/8 bg-white/[0.04]"
        }`}
      >
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[22px] leading-none ${
            color === "w"
              ? "bg-stone-100 text-stone-900"
              : "bg-stone-800 text-stone-100 ring-1 ring-white/20"
          }`}
        >
          {color === "w" ? "♔" : "♚"}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-bold text-stone-100">
              {PLAYER_NAMES[color]}
            </p>
            {isTurn && (
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400" />
              </span>
            )}
            {lead !== null && (
              <span className="text-xs font-bold text-emerald-400">
                +{lead}
              </span>
            )}
          </div>
          <p
            className={`truncate text-base leading-tight ${
              color === "w" ? "text-stone-100" : "text-stone-400"
            }`}
            aria-label={`Yutilgan donalar: ${captured.length}`}
          >
            {captured.length > 0
              ? captured
                  .map((p) => GLYPHS[color === "w" ? "b" : "w"][p])
                  .join(" ")
              : "—"}
          </p>
        </div>

        <div
          className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-base font-bold tabular-nums sm:text-lg ${
            danger
              ? "bg-red-500/15 text-red-400 ring-1 ring-red-500/40"
              : isTurn
                ? "bg-black/50 text-amber-300 ring-1 ring-amber-400/40"
                : "bg-black/40 text-stone-300 ring-1 ring-white/10"
          } ${critical && !result ? "animate-clock-danger" : ""}`}
        >
          <Clock className="h-4 w-4" />
          {formatClock(ms)}
        </div>
      </div>
    );
  };

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#131110]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(900px 500px at 15% -10%, rgba(217,164,65,0.12), transparent 60%), radial-gradient(800px 500px at 90% 110%, rgba(120,160,80,0.08), transparent 60%)",
        }}
      />

      <div className="relative mx-auto w-full max-w-6xl px-4 pb-10 pt-4 sm:px-6 sm:pt-6">
        {/* Header */}
        <header className="flex items-center justify-between gap-3">
          <button
            onClick={onExitHome}
            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 py-2 pl-2.5 pr-4 text-sm font-semibold text-stone-200 transition hover:bg-white/10 active:scale-95"
          >
            <ChevronLeft className="h-4.5 w-4.5" />
            Bosh sahifa
          </button>

          <h1 className="hidden text-base font-bold tracking-tight text-stone-100 sm:block">
            Shaxmat · 10 daqiqalik o’yin
          </h1>

          <button
            onClick={resetGame}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-stone-200 transition hover:bg-white/10 active:scale-95"
          >
            <RotateCcw className="h-4 w-4 text-amber-400" />
            Yangi o’yin
          </button>
        </header>

        <main className="mt-4 flex flex-col items-center gap-5 lg:flex-row lg:items-start lg:justify-center">
          {/* Board column */}
          <section className="flex w-full max-w-[640px] flex-col gap-3">
            {renderPlayerBar("b")}

            <div className="relative">
              <div
                aria-hidden
                className="absolute -inset-4 rounded-[36px] bg-amber-500/8 blur-2xl"
              />
              <div className="relative aspect-square w-full overflow-hidden rounded-2xl shadow-2xl shadow-black/70 ring-1 ring-black/60">
                <Chessboard key={gameId} options={boardOptions} />
              </div>
            </div>

            {renderPlayerBar("w")}

            {/* Status line */}
            <div className="flex items-center justify-center gap-2 pt-1 text-center">
              {result ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-1.5 text-sm font-semibold text-amber-300">
                  {result.winner ? (
                    <Trophy className="h-4 w-4" />
                  ) : (
                    <Scale className="h-4 w-4" />
                  )}
                  {result.title}
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium ${
                    inCheckNow
                      ? "border-red-400/40 bg-red-500/10 text-red-300"
                      : "border-white/10 bg-white/5 text-stone-300"
                  }`}
                >
                  {turn === "w" ? "♔ Oq" : "♚ Qora"} o’yinchi yurmoqda
                  {inCheckNow && " · Shoh berildi!"}
                </span>
              )}
            </div>
          </section>

          {/* Move list panel */}
          <aside className="flex w-full max-w-[640px] flex-col overflow-hidden rounded-3xl border border-white/8 bg-white/[0.04] lg:sticky lg:top-6 lg:h-[680px] lg:w-80 lg:max-w-none">
            <div className="flex items-center gap-2.5 border-b border-white/8 px-5 py-4">
              <ListOrdered className="h-4.5 w-4.5 text-amber-400" />
              <h2 className="text-sm font-bold text-stone-100">
                Yurishlar tarixi
              </h2>
              <span className="ml-auto rounded-full bg-white/8 px-2.5 py-0.5 font-mono text-xs font-semibold text-stone-300">
                {moves.length}
              </span>
            </div>

            <div
              ref={movesListRef}
              className="move-scroll min-h-[120px] flex-1 overflow-y-auto px-3 py-3 lg:min-h-0"
            >
              {movePairs.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-2 px-4 py-8 text-center">
                  <span className="text-4xl text-stone-600">♟</span>
                  <p className="text-sm font-medium text-stone-300">
                    Hali yurish qilinmadi
                  </p>
                  <p className="max-w-[220px] text-xs leading-relaxed text-stone-500">
                    Oq o’yinchi birinchi yurishni boshlaydi — donani torting
                    yoki ketma-ket ikki katakni bosing.
                  </p>
                </div>
              ) : (
                <ol className="space-y-1">
                  {movePairs.map((pair) => (
                    <li
                      key={pair.n}
                      className="grid grid-cols-[2.2rem_1fr_1fr] items-center gap-1 rounded-xl px-2 py-1.5 text-sm odd:bg-white/[0.04]"
                    >
                      <span className="font-mono font-semibold text-stone-500">
                        {pair.n}.
                      </span>
                      <span className="font-mono font-semibold text-stone-100">
                        {pair.white ?? ""}
                      </span>
                      <span className="font-mono font-semibold text-stone-400">
                        {pair.black ?? ""}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="border-t border-white/8 px-5 py-3.5">
              <p className="text-center text-xs leading-relaxed text-stone-500">
                Har bir o’yinchiga 10:00. Yurishdan keyin vaqt raqibga o’tadi.
                Vaqt tugagan o’yinchi mag’lub bo’ladi.
              </p>
            </div>
          </aside>
        </main>
      </div>

      {/* Promotion picker */}
      {promotion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="animate-pop-in w-full max-w-sm rounded-3xl border border-white/12 bg-[#1d1a17] p-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-stone-50">
                  Piyodani tanlang
                </h2>
                <p className="mt-0.5 text-sm text-stone-400">
                  {PLAYER_NAMES[promotion.color]} farzin va undan kuchli
                  donalarga aylantirishi mumkin
                </p>
              </div>
              <button
                onClick={() => setPromotion(null)}
                aria-label="Bekor qilish"
                className="rounded-full bg-white/8 p-2 text-stone-300 transition hover:bg-white/15 active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-4 gap-2.5">
              {PROMOTION_CHOICES.map((choice) => (
                <button
                  key={choice.type}
                  onClick={() =>
                    tryMove(promotion.from, promotion.to, choice.type)
                  }
                  className="flex flex-col items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.05] px-2 py-3.5 transition hover:border-amber-400/50 hover:bg-amber-400/10 active:scale-95"
                >
                  <span
                    className={`text-5xl leading-none ${
                      promotion.color === "w"
                        ? "text-stone-50"
                        : "text-stone-300"
                    }`}
                  >
                    {GLYPHS[promotion.color][choice.type]}
                  </span>
                  <span className="text-[11px] font-semibold text-stone-400">
                    {choice.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Game over modal */}
      {result && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="animate-pop-in w-full max-w-sm rounded-[28px] border border-white/12 bg-[#1d1a17] p-7 text-center shadow-2xl">
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
                result.winner
                  ? "bg-gradient-to-br from-amber-300 to-amber-600 text-[#1a1409] shadow-lg shadow-amber-900/40"
                  : "bg-white/10 text-stone-200"
              }`}
            >
              {result.winner ? (
                <Trophy className="h-8 w-8" />
              ) : (
                <Scale className="h-8 w-8" />
              )}
            </div>

            <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-stone-50">
              {result.title}
            </h2>
            <p className="mt-1.5 text-sm text-stone-400">{result.subtitle}</p>

            <div className="mt-4 flex items-center justify-center gap-2 font-mono text-sm text-stone-300">
              <span className="rounded-lg bg-white/6 px-3 py-1.5 ring-1 ring-white/10">
                ♔ {formatClock(clocks.w)}
              </span>
              <span className="text-stone-600">·</span>
              <span className="rounded-lg bg-white/6 px-3 py-1.5 ring-1 ring-white/10">
                ♚ {formatClock(clocks.b)}
              </span>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                onClick={resetGame}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 px-6 py-3.5 text-base font-bold text-[#1a1409] shadow-lg shadow-amber-950/50 transition hover:brightness-110 active:scale-[0.97]"
              >
                <RotateCcw className="h-5 w-5" />
                Qayta o’ynash
              </button>
              <button
                onClick={onExitHome}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/5 px-6 py-3.5 text-base font-semibold text-stone-100 transition hover:bg-white/10 active:scale-[0.97]"
              >
                <Home className="h-5 w-5" />
                Bosh sahifaga qaytish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

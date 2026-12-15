import type { Color, PieceSymbol } from "chess.js";

export const INITIAL_TIME_MS = 10 * 60 * 1000;

export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export const GLYPHS: Record<Color, Record<PieceSymbol, string>> = {
  w: { k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
  b: { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" },
};

export const PROMOTION_CHOICES: { type: PieceSymbol; label: string }[] = [
  { type: "q", label: "Farzin" },
  { type: "r", label: "Rux" },
  { type: "b", label: "Fil" },
  { type: "n", label: "Ot" },
];

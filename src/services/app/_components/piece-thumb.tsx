"use client";
import type { CSSProperties } from "react";
import type { Piece } from "@/lib/ring";
import { PiecePhoto } from "./piece";

/** 네모 안에 가득 차게 놓은 참 하나. 줄마다 크기를 견줄 필요가 없는 작은 자리에 쓴다. */
export const PieceThumb = ({
  piece,
  mark,
}: {
  piece: Piece;
  mark?: string;
}) => (
  <span
    className="sk-piece-thumb"
    style={{ "--mm": `calc(100cqw / ${piece.hang.side})` } as CSSProperties}
  >
    <PiecePhoto piece={piece} mark={mark} thumb />
  </span>
);

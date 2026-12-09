"use client";
import { motion, useReducedMotion } from "motion/react";

/**
 * Chamfered block-letter wordmark on a 6-unit grid (geometry ported from the
 * "Figure" wordmark in Ashwin's motion library). Letters rise one by one.
 */
const GLYPHS: Record<string, [number, number[][]]> = {
  A: [4, [[0, 1.2, 1.2, 0, 1.9, 0, 1.9, 6, 0, 6], [2.1, 0, 2.8, 0, 4, 1.2, 4, 6, 2.1, 6]]],
  G: [4, [[0, 1.2, 1.2, 0, 1.9, 0, 1.9, 6, 1.2, 6, 0, 4.8], [2.1, 0, 2.8, 0, 4, 1.2, 4, 2, 2.1, 2], [2.1, 3, 4, 3, 4, 4.8, 2.8, 6, 2.1, 6]]],
  E: [4, [[0, 1.2, 1.2, 0, 1.6, 0, 1.6, 6, 1.2, 6, 0, 4.8], [1.8, 0, 4, 0, 4, 1.4, 1.8, 1.4], [1.8, 2.3, 3.4, 2.3, 3.4, 3.7, 1.8, 3.7], [1.8, 4.6, 4, 4.6, 4, 6, 1.8, 6]]],
  N: [4, [[0, 1.2, 1.2, 0, 1.6, 0, 1.6, 6, 0, 6], [1.8, 0, 2.6, 0, 4, 2.6, 4, 6, 3.2, 6, 1.8, 3.4]]],
  T: [4, [[0, 0, 1.9, 0, 1.9, 6, 1, 6, 1, 1.6, 0, 1.6], [2.1, 0, 4, 0, 4, 1.6, 3, 1.6, 3, 6, 2.1, 6]]],
  R: [4, [[0, 0, 1.6, 0, 1.6, 6, 0, 6], [1.8, 0, 2.8, 0, 4, 1.2, 4, 3, 1.8, 3], [1.8, 3.2, 2.4, 3.2, 4, 5.4, 4, 6, 1.8, 6]]],
  I: [1.6, [[0, 0, 1.6, 0, 1.6, 6, 0, 6]]],
  O: [4, [[0, 1.2, 1.2, 0, 1.9, 0, 1.9, 6, 1.2, 6, 0, 4.8], [2.1, 0, 2.8, 0, 4, 1.2, 4, 4.8, 2.8, 6, 2.1, 6]]],
  " ": [1.4, []],
};

const GAP = 0.22;

export function layoutWord(word: string): { width: number; letters: Array<{ x: number; polys: string[] }> } {
  let x = 0;
  const letters: Array<{ x: number; polys: string[] }> = [];
  for (const ch of word.toUpperCase()) {
    const [w, polys] = GLYPHS[ch] ?? GLYPHS[" "]!;
    letters.push({
      x,
      polys: polys.map((pts) => pts.reduce<string[]>((acc, v, i) => (i % 2 ? [...acc.slice(0, -1), `${acc.at(-1)},${v}`] : [...acc, String(v)]), []).join(" ")),
    });
    x += w + GAP;
  }
  return { width: x - GAP, letters };
}

export function BlockWord({ word, className, label }: { word: string; className?: string; label: string }) {
  const reduce = useReducedMotion();
  const { width, letters } = layoutWord(word);
  return (
    <svg className={className} viewBox={`0 0 ${width} 6`} preserveAspectRatio="none" role="img" aria-label={label}>
      {letters.map((l, i) => (
        <motion.g
          key={i}
          initial={reduce ? false : { y: 7 }}
          animate={{ y: 0 }}
          transition={{ delay: reduce ? 0 : 0.08 * i, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        >
          <g transform={`translate(${l.x} 0)`}>
            {l.polys.map((p, j) => (
              <polygon key={j} points={p} />
            ))}
          </g>
        </motion.g>
      ))}
    </svg>
  );
}

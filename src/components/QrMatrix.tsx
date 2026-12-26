import { useMemo } from 'react';

interface QrMatrixProps {
  value: string;
  size?: number;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildMatrix(value: string, modules = 25): boolean[][] {
  const grid: boolean[][] = Array.from({ length: modules }, () => Array(modules).fill(false));
  const reserved: boolean[][] = Array.from({ length: modules }, () => Array(modules).fill(false));

  const placeFinder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || cc < 0 || rr >= modules || cc >= modules) continue;
        reserved[rr][cc] = true;
        const inOuter = r === 0 || r === 6 || c === 0 || c === 6;
        const inInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        const isBorder = r === -1 || r === 7 || c === -1 || c === 7;
        grid[rr][cc] = !isBorder && (inOuter || inInner);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, modules - 7);
  placeFinder(modules - 7, 0);

  for (let i = 8; i < modules - 8; i++) {
    reserved[6][i] = true;
    grid[6][i] = i % 2 === 0;
    reserved[i][6] = true;
    grid[i][6] = i % 2 === 0;
  }

  // Alignment pattern near bottom-right
  const ar = modules - 9;
  const ac = modules - 9;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const rr = ar + r;
      const cc = ac + c;
      reserved[rr][cc] = true;
      grid[rr][cc] = r === 0 || r === 4 || c === 0 || c === 4 || (r === 2 && c === 2);
    }
  }

  let seed = hashString(value);
  const nextBit = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return ((seed >>> 0) & 1) === 1;
  };

  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (!reserved[r][c]) {
        grid[r][c] = nextBit();
      }
    }
  }

  return grid;
}

export function QrMatrix({ value, size = 188 }: QrMatrixProps) {
  const modules = 25;
  const grid = useMemo(() => buildMatrix(value, modules), [value]);

  return (
    <div
      className="mx-auto inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-white p-3.5"
      aria-label={`QR Code for ${value}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${modules} ${modules}`}
        shapeRendering="crispEdges"
        role="img"
        aria-label={value}
      >
        <rect width={modules} height={modules} fill="#ffffff" />
        {grid.map((row, r) =>
          row.map((cell, c) =>
            cell ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" /> : null,
          ),
        )}
      </svg>
    </div>
  );
}

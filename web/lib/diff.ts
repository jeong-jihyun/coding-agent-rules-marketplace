/* 두 글을 줄 단위로 비교한다. 같은 앞뒤를 먼저 떼어 내고 가운데만 견준다 */
export type Row = { k: ' ' | '-' | '+'; t: string; a?: number; b?: number };
export function diff(from: string, to: string): Row[] {
  const A = from.split('\n'), B = to.split('\n'); let s = 0, e = 0; const m = Math.min(A.length, B.length);
  while (s < m && A[s] === B[s]) s++; while (e < m - s && A[A.length - 1 - e] === B[B.length - 1 - e]) e++;
  const x = A.slice(s, A.length - e), y = B.slice(s, B.length - e), n = x.length, w = y.length + 1, out: Row[] = [];
  for (let i = 0; i < s; i++) out.push({ k: ' ', t: A[i], a: i + 1, b: i + 1 });
  if (n * w > 9e6) { x.forEach((t, i) => out.push({ k: '-', t, a: s + i + 1 })); y.forEach((t, j) => out.push({ k: '+', t, b: s + j + 1 })); }
  else {
    const T = new Uint16Array((n + 1) * w); for (let i = n - 1; i >= 0; i--) for (let j = w - 2; j >= 0; j--) T[i * w + j] = x[i] === y[j] ? T[(i + 1) * w + j + 1] + 1 : Math.max(T[(i + 1) * w + j], T[i * w + j + 1]);
    let i = 0, j = 0; while (i < n || j < w - 1) {
      if (i < n && j < w - 1 && x[i] === y[j]) { out.push({ k: ' ', t: x[i], a: s + i + 1, b: s + j + 1 }); i++; j++; }
      else if (i < n && (j === w - 1 || T[(i + 1) * w + j] >= T[i * w + j + 1])) { out.push({ k: '-', t: x[i], a: s + i + 1 }); i++; }
      else { out.push({ k: '+', t: y[j], b: s + j + 1 }); j++; }
    }
  }
  for (let i = e; i > 0; i--) out.push({ k: ' ', t: A[A.length - i], a: A.length - i + 1, b: B.length - i + 1 });
  return out;
}
/* 달라진 줄과 그 앞뒤 2줄만 남긴다. null은 건너뛴 자리 */
export function hunks(R: Row[], near = 2): (Row | null)[] {
  const keep = new Set<number>(); R.forEach((r, i) => { if (r.k !== ' ') for (let d = -near; d <= near; d++) keep.add(i + d); });
  const out: (Row | null)[] = []; R.forEach((r, i) => { if (keep.has(i)) out.push(r); else if (out.length && out.at(-1) !== null) out.push(null); }); if (out.at(-1) === null) out.pop(); return out;
}

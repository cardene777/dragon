/** 計算式を左から順に計算した時と、かけ算と割り算を先にした時の答えを比べ、かっこの要る所を決める */
import { readAmount } from "./amount";
import type { NumericTile } from "./block";

const UNITS: Record<string, number> = { "%": 0.01, 千: 1e3, 万: 1e4, 億: 1e8, 兆: 1e12 };

/** 「1,200万円」のような値を数にする */
function amount(text: string): number {
  const said = readAmount(text);
  return said ? said.value * (UNITS[said.unit.trim()[0] ?? ""] ?? 1) : 0;
}

const isProduct = (op: NumericTile["op"]) => op === "×" || op === "÷";

/** 途中の答えに、次の項目を足すか引くか掛けるか割る */
export function apply(a: number, op: NumericTile["op"], b: number): number {
  if (op === "×") return a * b;
  if (op === "÷") return a / b;
  return op === "−" || op === "-" ? a - b : a + b;
}

function productsFirst(terms: readonly NumericTile[]): number {
  let sum = 0;
  let sign: NumericTile["op"] = "+";
  let run = amount(terms[0]!.value);
  for (const term of terms.slice(1)) {
    if (isProduct(term.op)) run = apply(run, term.op, amount(term.value));
    else {
      sum = apply(sum, sign, run);
      sign = term.op;
      run = amount(term.value);
    }
  }
  return apply(sum, sign, run);
}

/** かっこを閉じる項目の番号。開くのはいつも式の初め。`rounded` は端数の丸めとみなす違いの割合 */
export function closings(terms: readonly NumericTile[], rounded: number): number[] {
  const end = terms.findIndex(({ op }) => op === "=");
  const own = terms.slice(0, Math.max(0, end));
  if (own.length < 3) return [];
  const answer = amount(terms[end]!.value);
  const near = (value: number) => Math.abs(value - answer) <= Math.abs(answer) * rounded;
  const inOrder = own.reduce(
    (sum, term, i) => (i ? apply(sum, term.op, amount(term.value)) : amount(term.value)),
    0,
  );
  if (near(productsFirst(own)) || !near(inOrder)) return [];
  return own.flatMap((term, i) =>
    i > 0 && !isProduct(term.op) && isProduct(own[i + 1]?.op) ? [i] : [],
  );
}

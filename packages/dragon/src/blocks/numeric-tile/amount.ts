/** 値の形。符号、お金の記号、数、単位の順に書く (`728万円`、`+12%`、`$72,800`) */
const SHAPE = /^([+−-]?)([$€£¥₩₿]?)(\d[\d,.]*)(.*)$/u;

/** 値を数と前後の字に分ける。値の形でない時は `undefined` */
export function readAmount(
  text: string,
): { value: number; symbol: string; unit: string; group: boolean } | undefined {
  const [, sign = "", symbol = "", digits, unit = ""] = SHAPE.exec(text) ?? [];
  if (digits === undefined) return undefined;
  const value = Number(digits.replaceAll(",", "")) * (sign === "" || sign === "+" ? 1 : -1);
  return { value, symbol, unit, group: digits.includes(",") };
}

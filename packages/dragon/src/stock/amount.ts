/**
 * 物の集まりの図 (`stock`、#4178) の金額の足し引き。
 *
 * 金額は数と単位の字 (`0.5 BTC`、`1,200 個`) で、数は小数の桁のまま整数に直して足し引きし、`0.6 + 0.19` を `0.79` と書く。
 * 書く桁は足し引きした金額のうち最も多い小数の桁に揃える。単位の換算はしない (課題の対象外) ので、単位の違う金額は単位ごとに分けて書く
 */

/** 読んだ金額。`units` は数を 10 の `places` 乗した整数、`unit` は単位 */
export interface Money {
  units: bigint;
  places: number;
  unit: string;
}

/** 金額の字。3 桁ごとの `,` と小数を書ける数と、空白を挟んだ単位 */
const MONEY = /^(-?)(\d+(?:,\d{3})*)(?:\.(\d+))?(?:\s*(\S.*))?$/u;

/** 金額の字を読む。形に合わない字は `undefined` */
export function moneyOf(text: string | undefined): Money | undefined {
  const found = MONEY.exec((text ?? "").trim());
  if (!found) return undefined;
  const whole = (found[2] ?? "0").replaceAll(",", "");
  const part = found[3] ?? "";
  const units = BigInt(`${whole}${part}`) * (found[1] === "-" ? -1n : 1n);
  return { units, places: part.length, unit: (found[4] ?? "").trim() };
}

/** 整数 `units` を小数の桁 `places` の数の字にする */
function digits(units: bigint, places: number): string {
  const negative = units < 0n;
  const text = (negative ? -units : units).toString().padStart(places + 1, "0");
  const whole = text.slice(0, text.length - places);
  const part = text.slice(text.length - places);
  return `${negative ? "-" : ""}${whole}${places > 0 ? `.${part}` : ""}`;
}

/** 桁を `places` に揃えた整数 */
const scaled = (money: Money, places: number): bigint =>
  money.units * 10n ** BigInt(places - money.places);

/** 金額の合計。単位ごとに足し、単位の出た順に並べる */
export function sumOf(list: readonly Money[]): Money[] {
  const units: string[] = [];
  for (const money of list) if (!units.includes(money.unit)) units.push(money.unit);
  return units.map((unit) => {
    const same = list.filter((money) => money.unit === unit);
    const places = Math.max(0, ...same.map((money) => money.places));
    return {
      units: same.reduce((total, money) => total + scaled(money, places), 0n),
      places,
      unit,
    };
  });
}

/** 数だけの字。単位を書かない */
export const numberText = (money: Money): string => digits(money.units, money.places);

/** 金額の字。数と単位を空白で挟む */
export const moneyText = (money: Money): string =>
  money.unit === "" ? numberText(money) : `${numberText(money)} ${money.unit}`;

/** 単位ごとの合計を ` + ` で並べた字。合計が無ければ 0 */
export const totalText = (list: readonly Money[]): string => {
  const sums = sumOf(list);
  return sums.length === 0 ? "0" : sums.map(moneyText).join(" + ");
};

/**
 * 差の式。入力が指す物の金額の合計 `given` から作った物の金額の合計 `made` を引き、`0.8 − 0.79 = 0.01 BTC` の形で単位を最後にだけ書く。
 * 引く印は U+2212。単位の違う金額は、`given` の最初の単位の分だけを引く
 */
export function diffText(given: readonly Money[], made: readonly Money[]): string {
  const unit = given[0]?.unit ?? made[0]?.unit ?? "";
  const left = sumOf(given.filter((money) => money.unit === unit))[0] ?? {
    units: 0n,
    places: 0,
    unit,
  };
  const right = sumOf(made.filter((money) => money.unit === unit))[0] ?? {
    units: 0n,
    places: 0,
    unit,
  };
  const places = Math.max(left.places, right.places);
  const rest: Money = { units: scaled(left, places) - scaled(right, places), places, unit };
  const tail = unit === "" ? "" : ` ${unit}`;
  return `${numberText(left)} − ${numberText(right)} = ${numberText(rest)}${tail}`;
}

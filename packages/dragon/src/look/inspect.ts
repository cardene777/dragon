/**
 * 舞台の検査の場面 (#3597) の3つの見た目に固有の色と字。
 *
 * 検査の場面の配置と描画だけが読む後からの塊なので、最初に読む `values.ts` には入れない。
 * 書類は表示の明暗に依らず紙の色で描く。
 */
import type { TextStyle } from "./values";

const text = (size: number, weight: number, family: TextStyle["family"] = "sans"): TextStyle => ({
  size,
  weight,
  family,
});

/** 回路の印、書類の判、立体の箱に付く判定の札の字。 */
export const INSPECT_TYPE = {
  glyph: text(15, 800, "mono"),
  hanko: text(20, 800),
  tag: text(10.5, 800, "mono"),
} as const;

export const INSPECT_LOOK = {
  shade: "#000",
  paper: {
    sheet: "#f4ecdc",
    ink: "#2a2418",
    mute: "#776b56",
    rule: "#d6c9ae",
    hanko: "#c43e2c",
    ok: "#2f8f57",
    env: "#efe3c9",
    flap: "#e2d3b2",
    fail: "rgba(196,62,44,.12)",
    lock: "#1b1030",
  },
  iso: {
    tag: "#2a1a03",
    ng: "#7a4a08",
    ok: "#145c35",
    lock: "#24163f",
  },
} as const;

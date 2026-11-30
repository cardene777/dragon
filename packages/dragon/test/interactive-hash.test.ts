// @vitest-environment jsdom
/**
 * 試す図の木の部品 (`hash`、#3536)。
 *
 * `hash` の行に続く `node <親> of <子>, <子>` の行で木を組み、葉は同じ名札のチップ (`item`) の 2 つ目の欄の値を中身に持つ。
 * 葉の hash は中身の SHA-256、親の hash は子の hash を書いた順につないだ SHA-256 で、入力の帯が送ったチップの名前の葉の中身を書き換える。
 * 書き換えた葉から根までの hash だけが変わり、根が最初の根と食い違うと `into` の記録の列に記録を足す。
 * 図は bitsumi の Canton の図解の「root hashで同じ木だと確かめる」で、日本語と英語の記法を `packages/dragon/examples/` に置く。
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { api } from "./diagram-support";
import { draw } from "./render-support";
import { askStrip, mountTry, releaseTry, sendButton, sessionOf } from "./try-support";

afterEach(releaseTry);

const DIR = join(process.cwd(), "packages/dragon/examples");
const notation = (file: string): string => readFileSync(join(DIR, file), "utf8");
const sha = (text: string): string => createHash("sha256").update(text, "utf8").digest("hex");

interface TreeState {
  trees?: Record<string, { values: Record<string, string>; hashes: Record<string, string>; root: string; first: string }>;
  logs?: Record<string, { items: string[]; node?: string; edited?: true }[]>;
}

const statesOf = (diagram: unknown): TreeState[] =>
  (draw("renderDiagram")(diagram).layout as unknown as { states: TreeState[] }).states;

/** 2 つの時点の hash を比べ、変わった箱の名札を返す */
const changedIds = (a: Record<string, string>, b: Record<string, string>): string[] =>
  Object.keys(a)
    .filter((id) => a[id] !== b[id])
    .sort();

/** 入力の帯の選ぶ欄 (select) で値を選んで送る。欄か候補が無ければ落とす */
function choose(host: HTMLElement, values: Record<string, string>): void {
  for (const [field, value] of Object.entries(values)) {
    const select = askStrip(host)?.querySelector(`select[data-field="${field}"]`);
    const options = select instanceof HTMLSelectElement ? [...select.options].map((o) => o.value) : [];
    expect(options, `選ぶ欄 ${field} に候補 ${value} が無い`).toContain(value);
    if (!(select instanceof HTMLSelectElement)) continue;
    select.value = value;
    select.dispatchEvent(new Event("input", { bubbles: true }));
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
  sendButton(host)?.click();
}

/** 3 段の木。根 R の下に P と Q、P の下に a と b、Q の下に c と d の葉を置く */
const DEEP = `try 3段の木

hash 木 [into: 記録]
node R of P, Q
node P of a, b
node Q of c, d
log 記録
ask 葉, 中身 [into: 木]
choose 葉: a, b, c, d
choose 中身: 1, 2, 3, 4, 9

item a [中身: 1]
item b [中身: 2]
item c [中身: 3]
item d [中身: 4]

step 葉から根のhashを出す
  say 葉の中身から根までのhashを出す。

step 葉bを書き換える
  say 葉bの中身を書き換える。
  ask b, 9
`;

/** 描き直した木の部品の置き方 (#3536) のうち、検査が読む所 */
interface TreePlaced {
  match: boolean[];
  unchanged: Record<string, boolean[]>;
  pills: Record<string, { text: string }>;
  firstRoot: string;
  hashes: Record<string, string[]>;
}

describe("試す図の木の部品", () => {
  it("try-hash-round-trip", () => {
    for (const [text, lang] of [
      [notation("canton-root-hash.dragon"), "ja"],
      [notation("canton-root-hash.en.dragon"), "en"],
      [DEEP, "ja"],
    ] as const) {
      const parsed = api("parseNotation")(text, { lang });
      expect(parsed.ok, JSON.stringify(parsed.ok ? [] : parsed.errors)).toBe(true);
      if (!parsed.ok) continue;
      // 見本の最初の説明の行は注釈で、原本に残らない
      expect(api("printNotation")(parsed.diagram)).toBe(text.replace(/^\/\/.*\n/u, ""));
      expect(api("validateDiagram")(parsed.diagram).ok).toBe(true);
    }
  });

  it("try-hash-leaf-and-parent-hashes-are-sha256", () => {
    const parsed = api("parseNotation")(notation("canton-root-hash.dragon"), { lang: "ja" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const tree = statesOf(parsed.diagram)[0]?.trees?.トランザクションの木;
    const archive = sha("Aliceの資産");
    const create = sha("ownerはBob");
    expect(tree?.hashes.archiveのView).toBe(archive);
    expect(tree?.hashes.作成のView).toBe(create);
    expect(tree?.hashes.根のhash).toBe(sha(archive + create));
    expect(tree?.first).toBe(sha(archive + create));
  });

  it("try-hash-edit-changes-only-the-path-to-the-root", () => {
    const parsed = api("parseNotation")(DEEP, { lang: "ja" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const states = statesOf(parsed.diagram);
    const before = states[0]?.trees?.木?.hashes ?? {};
    const after = states.at(-1)?.trees?.木?.hashes ?? {};
    expect(Object.keys(before).sort()).toEqual(["P", "Q", "R", "a", "b", "c", "d"]);
    // 葉 b から根 R までの道 (b、P、R) だけが変わり、隣の葉 a と別の枝 (Q、c、d) は変わらない
    expect(changedIds(before, after)).toEqual(["P", "R", "b"]);
    const log = states.at(-1)?.logs?.記録 ?? [];
    expect(log.map((r) => [r.items, r.edited])).toEqual([[["b"], true]]);
  });

  it("try-hash-reader-edit-adds-one-record-and-restoring-matches", () => {
    const parsed = api("parseNotation")(notation("canton-root-hash.dragon"), { lang: "ja" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const { host, player } = mountTry(parsed.diagram, 390, { lang: "ja" });
    const last = (): TreeState | undefined => statesOf(sessionOf(player)).at(-1);
    const tree = () => last()?.trees?.トランザクションの木;
    const records = (): number => (last()?.logs?.食い違いの記録 ?? []).length;
    const first = tree()?.hashes ?? {};
    expect(records()).toBe(0);
    // archiveのView を書き換えると、archiveのView と根の hash だけが変わり、根が最初と食い違って記録が 1 件増える
    choose(host, { View: "archiveのView", 中身: "ownerはAlice" });
    expect(changedIds(first, tree()?.hashes ?? {})).toEqual(["archiveのView", "根のhash"]);
    expect(tree()?.hashes.根のhash).not.toBe(tree()?.first);
    expect(records()).toBe(1);
    // 元の中身に戻すと根は最初の根と同じになり、記録は増えない
    choose(host, { View: "archiveのView", 中身: "Aliceの資産" });
    expect(tree()?.hashes.根のhash).toBe(tree()?.first);
    expect(records()).toBe(1);
  });

  // 描き直した形 (#3536)。木の上で今の根と最初の根を比べ、食い違う間は hash が変わらない枝に札を付ける。hash は頭の 8 字を 4 字ずつ空けて書く
  it("try-hash-redesign-compare-and-unchanged-branch", () => {
    const parsed = api("parseNotation")(notation("canton-root-hash.dragon"), { lang: "ja" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const rendered = draw("renderDiagram")(parsed.diagram, { lang: "ja" });
    const tree = (rendered.layout as unknown as { trees?: TreePlaced[] }).trees?.[0];
    // 時点は最初と、段 2 で作成のView を書き換えて食い違った時と、段 3 で戻して合った時
    expect(tree?.match).toEqual([true, false, true]);
    expect(tree?.unchanged.archiveのView).toEqual([false, true, false]);
    expect(tree?.unchanged.作成のView).toEqual([false, false, false]);
    expect(Object.keys(tree?.pills ?? {})).toEqual(["archiveのView"]);
    expect(tree?.pills.archiveのView?.text).toBe("変わらない");
    const archive = sha("Aliceの資産");
    const root = sha(archive + sha("ownerはBob"));
    expect(tree?.firstRoot).toBe(`${root.slice(0, 4)} ${root.slice(4, 8)}…`);
    expect(tree?.hashes.archiveのView?.[0]).toBe(`${archive.slice(0, 4)} ${archive.slice(4, 8)}`);
    expect(rendered.svg).toContain('data-tree-eq="other"');
    expect(rendered.svg).toContain('data-tree-unchanged-tag="archiveのView"');
  });

  it("try-hash-refuses-a-leaf-without-item", () => {
    const parsed = api("parseNotation")(DEEP.replace("item d [中身: 4]\n", ""), { lang: "ja" });
    expect(parsed.ok).toBe(false);
    if (parsed.ok) return;
    expect(parsed.errors[0]?.message).toContain("葉 d");
  });
});

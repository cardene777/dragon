#!/usr/bin/env node
/**
 * 原本の形を、骨組みとブロックの形の欠片から束ねて書き出し、検査の関数を JS の file に前もって書き出す (#2995、#3346、#3348)。
 *
 * 骨組み (`src/schemas/base.schema.json`) は、根の欄 (版、種類、題、見せ方、`blocks`、段) と、どのブロックにも属さない共通の形と、
 * 図の種類ごとの決まりを持つ。ブロックは置き場の `shape.ts` の `shape` に、原本の `blocks` の中の自分の欄の形 (`field`)、
 * `definitions` の欠片、段の中で起きることの枝 (`events`) を持つ。ここで両方を束ねて `src/schemas/diagram.schema.json` を書き出す。
 * ブロックの欄と欠片はブロックの並び (`rank`) の順に、骨組みの同じ所の前に置く。同じ鍵を 2 か所が持つ時は止める。
 *
 * ajv は schema を読んだ時に検査の関数を組み立て、`new Function` で動かす。
 * 頁の CSP は `eval` も `new Function` も許さないため、頁で schema を組み立てると読み込みの時点で止まる。
 * 組み立てを build の前にここで済ませ、出来た関数を `src/schemas/validate-diagram.js` に置く。
 *
 * ブロックの定義は TypeScript なので、script は Node の型を外す読み込みで読む。
 * 拡張子の無い import は `scripts/ts-resolve.mjs` の hook が解くので、`node --import ./scripts/ts-resolve.mjs scripts/build-validator.mjs` で回す。
 * package の build は最初にこれを回す。書き出した file が骨組みとブロックの形と食い違うと `format-v2.test.ts` の検査が落ちる。
 *
 * 段の中で起きることの種類ごとに、その形の枝を持つブロックの名前の表 (`src/blocks/event-owners.ts` の `EVENT_OWNERS`) も書き出す (#3349)。
 * 軽い入口は原本から書いた図が使うブロックを引く時にこの表を読み、出来事を書き戻すブロックの読み方を読む。形の欠片は入口に入れないので、表だけを書き出す。
 *
 * 束ねた原本の形から、HTMLの形の要素と属性の名前の表 (`src/html-form/vocabulary.ts`) も書き出す (#3908)。
 * 記法に語を足すと原本の形に欄が増え、次のbuildで表にも同じ名前が増えるので、HTMLの形の名前を手で足さない。
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";
import standaloneCode from "ajv/dist/standalone/index.js";
import { BLOCKS } from "../src/blocks/index.ts";
import { SHAPES } from "../src/blocks/shapes.ts";
import { vocabularySource } from "../src/html-form/vocabulary-build.ts";
import { vocabularySource as notationVocabularySource } from "./notation-json.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const schemas = join(here, "../src/schemas");
/** HTMLの形の名前の表を書き出す先 (#3908) */
const VOCABULARY_FILE = join(here, "../src/html-form/vocabulary.ts");
/** 出来事の種類ごとの持ち主のブロックの表を書き出す先 */
const EVENT_OWNERS_FILE = join(here, "../src/blocks/event-owners.ts");
/** 骨組みの形 */
export const BASE = join(schemas, "base.schema.json");
/** 束ねて書き出す原本の形 */
export const SCHEMA = join(schemas, "diagram.schema.json");
/** 書き出す検査の関数 */
export const OUT = join(schemas, "validate-diagram.js");

/**
 * 字の数を code point で数える関数。ajv は書き出した file から自分の部品を `require` で読むが、
 * ESM の file では `require` が無いため、同じ数え方をする関数を file の中に置く。
 */
const UCS2LENGTH = `function ucs2length(str) {
  let length = 0;
  for (const _ of str) length++;
  return length;
}`;
const REQUIRE_UCS2LENGTH = 'require("ajv/dist/runtime/ucs2length").default';

/** 鍵を足す。同じ鍵が既に在れば、2 か所が同じ形を持つので止める */
function put(table, key, value, owner) {
  if (Object.hasOwn(table, key)) throw new Error(`原本の形の ${key} を 2 か所が持つ (${owner})`);
  table[key] = value;
}

/**
 * 骨組みとブロックの形の欠片を束ねた原本の形。`shapes` は形の欠片の一覧 (鍵はブロックの名前)。
 * ブロックの欄と欠片は、ブロックの並び (`rank`) の順に骨組みの前に置く
 */
export function compose(shapes = SHAPES) {
  const base = JSON.parse(readFileSync(BASE, "utf8"));
  const shaped = Object.entries(shapes)
    .map(([name, shape]) => ({ name, shape, rank: BLOCKS[name]?.rank ?? Number.POSITIVE_INFINITY }))
    .sort((a, b) => a.rank - b.rank)
    .filter(({ shape }) => !("none" in shape));
  const fields = {};
  const definitions = {};
  const events = [];
  for (const { name, shape } of shaped) {
    if (shape.field !== undefined) put(fields, name, shape.field, name);
    for (const [key, value] of Object.entries(shape.definitions ?? {})) put(definitions, key, value, name);
    events.push(...Object.values(shape.events ?? {}));
  }
  const blocksField = base.properties.blocks;
  for (const key of Object.keys(blocksField.properties)) put(fields, key, blocksField.properties[key], "骨組み");
  for (const key of Object.keys(base.definitions)) if (Object.hasOwn(definitions, key)) throw new Error(`原本の形の ${key} を 2 か所が持つ (骨組み)`);
  return {
    ...base,
    properties: { ...base.properties, blocks: { ...blocksField, properties: fields } },
    definitions: {
      ...base.definitions,
      event: { ...base.definitions.event, oneOf: [...events, ...base.definitions.event.oneOf] },
      ...definitions,
    },
  };
}

/** 出来事の種類ごとの、その形の枝を持つブロックの名前の表の file の中身。同じ種類の枝を 2 つのブロックが持つ時は止める */
export function eventOwners(shapes = SHAPES) {
  const owners = new Map();
  for (const [name, shape] of Object.entries(shapes)) {
    if ("none" in shape) continue;
    for (const type of Object.keys(shape.events ?? {})) {
      if (owners.has(type)) throw new Error(`出来事 ${type} の形の枝を ${owners.get(type)} と ${name} の 2 つのブロックが持つ`);
      owners.set(type, name);
    }
  }
  const rows = [...owners].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([type, name]) => `  ${JSON.stringify(type)}: ${JSON.stringify(name)},`);
  return [
    "// packages/dragon/scripts/build-validator.mjs がブロックの形の欠片から書き出した。手で直さない",
    "",
    "/** 段の中で起きることの種類ごとの、その形の枝を持つブロックの名前 (#3349)。軽い入口が原本から書いた図が使うブロックを引く時に読む */",
    `export const EVENT_OWNERS: Readonly<Record<string, string>> = {\n${rows.join("\n")}\n};`,
    "",
  ].join("\n");
}

/** 書き出す3つのfileの中身。骨組みとブロックの形とajvの版が同じなら毎回同じ字の並びになる */
export function generate(shapes = SHAPES) {
  const schema = compose(shapes);
  // 設定は検査の結果を変えるため、src/schema.ts の説明と同じにする。
  // 誤りの文は field-messages.ts が決まりごとに持ち、ajv の英語の文は使わないので書き出さない (`messages: false`)。
  // 文を書き出すと、script の 1 行の入口が最初に読む量の上限を配管の図 (#3389) で超えた
  const ajv = new Ajv({ allErrors: true, discriminator: true, strictTypes: false, messages: false, code: { source: true, esm: true } });
  const code = standaloneCode(ajv, ajv.compile(schema));
  const requires = code.match(/require\(/gu) ?? [];
  if (requires.length !== code.split(REQUIRE_UCS2LENGTH).length - 1) {
    throw new Error("書き出した検査が ucs2length のほかに ajv の部品を require している。build-validator.mjs で置き換えを足す");
  }
  const validator = [
    "/* eslint-disable */",
    "// packages/dragon/scripts/build-validator.mjs が base.schema.json とブロックの形から書き出した。手で直さない",
    UCS2LENGTH,
    // ESM の file は初めから strict なので、file の途中に残る "use strict" は要らない
    code.replace(/^"use strict";/u, "").replaceAll(REQUIRE_UCS2LENGTH, "ucs2length"),
    "",
  ].join("\n");
  return { schema: `${JSON.stringify(schema, null, 2)}\n`, validator, vocabulary: vocabularySource(schema) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const written = generate();
  for (const [path, text] of [
    [SCHEMA, written.schema],
    [OUT, written.validator],
    [EVENT_OWNERS_FILE, eventOwners()],
    [VOCABULARY_FILE, written.vocabulary],
    [
      join(here, "../src/notation-json-vocabulary.ts"),
      notationVocabularySource(JSON.parse(written.schema)),
    ],
  ]) {
    let before = "";
    try {
      before = readFileSync(path, "utf8");
    } catch {
      // 初めて書き出す
    }
    if (before !== text) writeFileSync(path, text);
  }
  console.log(`[build-validator] ${SCHEMA} と ${OUT} と ${EVENT_OWNERS_FILE} と ${VOCABULARY_FILE} を書き出した`);
}

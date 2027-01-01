import original from "./schemas/diagram.schema.json";
import words from "./notation-json-vocabulary";
import { plural } from "./notation-json-names";
import { KIND_FOLDERS } from "./kinds";
import { checkoutWords, records, sectionKeys, settingKeys } from "./notation-json-form";

type Shape = Record<string, unknown>;
const described = (description: string, example: unknown, shape: Shape = {}) => ({
  description,
  examples: [example],
  ...shape,
});
const string = (description: string, example: string) =>
  described(description, example, { type: "string" });
const identifier = string("行から指すID。", "shop");
const size = described("箱の幅と高さ。", [200, 110], {
  anyOf: [
    { type: "array", items: { type: "number", exclusiveMinimum: 0 }, minItems: 2, maxItems: 2 },
    { type: "string", pattern: "^\\s*\\d+(?:\\.\\d+)?\\s*[xX]\\s*\\d+(?:\\.\\d+)?\\s*$" },
  ],
});
const move = described(
  "元の場所からずらす向きと距離。",
  { right: 40 },
  {
    anyOf: [
      { type: "string" },
      {
        type: "object",
        properties: Object.fromEntries(
          ["right", "left", "up", "down"].map((k) => [
            k,
            described("この向きにずらす距離。", 40, { type: "number", minimum: 0 }),
          ]),
        ),
        additionalProperties: false,
      },
    ],
  },
);
const box = {
  type: "object",
  anyOf: [{ required: ["id"] }, { required: ["name"] }],
  properties: {
    id: identifier,
    name: string("図に表示する名前。", "注文"),
    note: string("箱の名前に添える一言。", "注文を受ける"),
    icon: string("箱に入れるアイコン。", "cart"),
    about: string("押した時に出す説明。", "注文を保存する。"),
    info: described("押した時に出す項目と値。", { 技術: "Node.js" }, { type: "object" }),
    size,
    move,
  },
};
const table = {
  ...box,
  properties: {
    id: identifier,
    name: string("図に出す表の名前。", "注文"),
    color: string("表の色。", "blue"),
    icon: string("表の名前の左に置くアイコン。", "cart"),
    about: string("表の説明。", "注文を1件ずつ持つ。"),
    size,
    move,
    fields: described("表の項目を上から順に並べる。", [{ name: "id", value: "7", key: true }], {
      type: "array",
      items: {
        type: "object",
        required: ["name", "value"],
        properties: {
          name: string("項目の名前。", "id"),
          value: { type: ["string", "number", "boolean"] },
          key: { const: true },
          ref: string("この項目が指す表と項目。", "customer.id"),
          about: string("項目を押した時に出す説明。", "買った人が分かる。"),
        },
      },
    }),
  },
};
const line = {
  type: "object",
  properties: {
    from: identifier,
    to: described("受け手のIDか、終点を表す値。", "shop", { type: ["string", "number"] }),
    text: described("線に添える言葉か量。", "注文する", { type: ["string", "number"] }),
    tag: string("線の上を運ぶラベルの文字。", "注文"),
    reply: described("返事の破線にする。", true, { const: true }),
    send: described("送る実線にする。", true, { const: true }),
    side: described("線の言葉を置く側。", "above", { enum: ["above", "below", "left", "right"] }),
    along: described("線の始まりからの割合。", "50%", {
      anyOf: [
        { type: "number", minimum: 0, maximum: 100 },
        { type: "string", pattern: "^[0-9]+(?:\\.[0-9]+)?%$" },
      ],
    }),
    via: string("箱のどちら側を通るか。", "left stock"),
    out: described("線が出る辺か、処理から出る値。", "bottom", {
      type: ["string", "number", "object", "array"],
    }),
    in: described("線が着く辺か、置く場所。", "top", {
      type: ["string", "number", "object", "array"],
    }),
    about: string("線を押した時の説明。", "注文の番号を渡す。"),
    set: string("値を更新する項目。", "状態"),
    value: described("その項目の値。", "済", { type: ["string", "number", "boolean"] }),
  },
};
const lines = described(
  "ステップの中の行を、記法と同じ順で並べる。",
  [{ from: "client", to: "shop", text: "注文する" }],
  { type: "array", items: line },
);
const step = {
  type: "object",
  required: ["title"],
  properties: {
    title: string("ステップの名前。", "注文する"),
    say: string("ステップの説明。", "注文が届く。"),
    lines: { $ref: "#/definitions/lines" },
  },
};

const named = { anyOf: [{ type: "string" }, { $ref: "#/definitions/box" }] };
const namedList = { type: "array", items: named };
const map = {
  type: "object",
  additionalProperties: { type: ["string", "number", "boolean", "object", "array"] },
};
const groups = {
  type: "array",
  items: {
    ...box,
    properties: {
      ...box.properties,
      boxes: namedList,
      groups: { $ref: "#/definitions/groups" },
      pad: { type: "number", minimum: 0 },
    },
  },
};
const declarations: Readonly<Record<string, readonly string[]>> = {
  architecture: ["boxes", "groups", "strip", "carry"],
  sequence: ["boxes", "groups", "strip", "carry"],
  state: ["boxes", "strip", "carry"],
  flow: ["boxes", "choices", "strip", "gauges", "layout"],
  cycle: ["boxes", "strip", "gauges", "carry"],
  git: ["branches"],
  time: ["boxes", "rows", "tasks", "points", "scale", "period", "zoom", "strip", "carry"],
  plan: ["tasks", "points", "scale", "strip"],
  er: ["tables", "carry"],
  pipe: ["boxes", "hold", "layout", "numbers", "routes", "carry"],
  lineup: ["boxes", "items", "roles", "strip", "gauges"],
  cards: ["boxes", "groups", "items"],
  try: ["parts", "items", "stage", "checks"],
  steps: ["boxes", "strip", "gauges", "carry"],
  net: ["boxes", "groups"],
  match: ["groups", "boxes"],
  layers: ["boxes"],
  nest: ["boxes"],
  sankey: ["boxes"],
  parts: ["code"],
  matrix: ["boxes"],
  tree: ["strip", "carry"],
};
const section = (name: string): Shape => {
  if (["set", "line", "note", "formula", "use", "make"].includes(name)) return map;
  if (name === "rows")
    return {
      type: "array",
      items: {
        type: "object",
        required: ["name", "values"],
        properties: {
          name: string("行の名前。", "Tracking"),
          values: { type: "array", items: { type: ["number", "string", "boolean"] } },
        },
      },
    };
  if (["now", "pick", "seal", "open", "press", "none"].includes(name))
    return { type: ["number", "string"] };
  return { type: "array", items: { type: ["string", "object"] } };
};

export function notationJsonSchema(kind: string) {
  if (!words.kinds.some((k) => k === kind)) throw new Error(`Unknown diagram kind ${kind}`);
  const definition = KIND_FOLDERS[kind as keyof typeof KIND_FOLDERS];
  const parts = definition.notation?.placement;
  const inside = Object.fromEntries(sectionKeys(kind).map((name) => [name, section(name)]));
  const properties: Record<string, Shape> = {
    kind: described("図の種類。", kind, { const: kind }),
    title: string("図のタイトル。", "靴の店"),
    steps: described("図のステップを起きる順に並べる。", [{ title: "注文する", lines: [] }], {
      type: "array",
      items: {
        ...step,
        properties: {
          ...step.properties,
          ...inside,
          code: { type: "string" },
          gist: { type: "string" },
          sources: { type: "array" },
        },
      },
    }),
    lines: { $ref: "#/definitions/lines" },
  };
  Object.assign(properties, inside);
  for (const key of [...(declarations[kind] ?? []), ...(records[kind] ?? [])]) {
    properties[key] =
      key === "groups"
        ? groups
        : key === "tables"
          ? { type: "array", items: { $ref: "#/definitions/table" } }
          : key === "range"
            ? { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 }
            : key === "hold"
              ? map
              : ["code", "layout", "carry", "numbers"].includes(key)
                ? { type: "string" }
                : ["scale", "period", "zoom", "stage", "strip"].includes(key)
                  ? { type: "object" }
                  : namedList;
  }
  if (kind === "heat")
    properties.rows = {
      type: "array",
      items: {
        ...box,
        properties: {
          ...box.properties,
          values: { type: "array", items: { type: "number" } },
        },
      },
    };
  if (kind === "chart") {
    properties.items = {
      type: "array",
      items: {
        anyOf: [
          { type: "string" },
          {
            ...box,
            properties: {
              ...box.properties,
              value: { type: ["number", "string"] },
              pattern: original.definitions.fillPattern,
            },
          },
        ],
      },
    };
    properties.shape = original.definitions.chartShape;
    properties.axis = original.definitions.chart.properties.axis;
    properties.unitLabel = {
      type: "string",
      description: "Unit suffix for dots. Use a numeric unit for the count each dot represents.",
    };
  }
  if (kind === "checkout") for (const word of checkoutWords) properties[plural(word)] = namedList;
  for (const key of settingKeys(kind))
    properties[key] ??= { type: key === "unit" ? ["string", "number"] : "string" };
  for (const key of ["about", "info"]) properties[key] = { type: "array" };
  properties.menu = { enum: ["auto", "inside", "below", "right"] };
  properties.define = { type: "object" };
  properties.scenes = { type: "object" };
  if (parts) {
    properties.rows = described("箱を行に並べる。空きはハイフン。", [["client", "shop", "-"]], {
      type: "array",
      items: { type: "array", items: { type: "string" } },
    });
    properties.gap = described(
      "箱どうしの横と縦の間隔。",
      { down: 84 },
      {
        type: "object",
        properties: {
          across: described("列と列の間隔。", 130, { type: "number", minimum: 0 }),
          down: described("行と行の間隔。", 84, { type: "number", minimum: 0 }),
        },
        additionalProperties: false,
      },
    );
  }
  const kindShapes = definition.notation?.shapes;
  if (kindShapes?.length)
    properties.shape = described("図の並び方を選ぶ。", kindShapes[0], { enum: kindShapes });
  return {
    $schema: "http://json-schema.org/draft-07/schema#",
    title: `Dragon ${kind}`,
    type: "object",
    required: ["kind", "title"],
    properties,
    definitions: { box, table, lines, groups },
  };
}

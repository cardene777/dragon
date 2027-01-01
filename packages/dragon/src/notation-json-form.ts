import { dateAt, days } from "./blocks/scale/calendar";
import { plural } from "./notation-json-names";

export type FormObject = Record<string, unknown>;
export const isRecord = (value: unknown): value is FormObject =>
  !!value && typeof value === "object" && !Array.isArray(value);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const scalarText = (value: unknown): unknown => (typeof value === "number" ? String(value) : value);
const rename = (object: FormObject, from: string, to: string) => {
  if (Object.hasOwn(object, from)) {
    object[to] = object[from];
    delete object[from];
  }
};
const publicId = (name: string) => name.trim().replace(/[\s[\]「」=:]+/gu, "-");
const named = (value: unknown, name = true): unknown => {
  const row = typeof value === "string" ? { name: value } : value;
  if (!isRecord(row)) return row;
  const result: FormObject = {
    ...row,
    ...(row.id === undefined && typeof row.name === "string" ? { id: publicId(row.name) } : {}),
  };
  if (!name && result.id !== undefined && result.name === result.id) delete result.name;
  if (name && result.name === undefined && typeof result.id === "string") result.name = result.id;
  return result;
};
const escape = (key: string) => key.replaceAll("~", "~0").replaceAll("/", "~1");

/** The names shared by the authoring reader, writer and schema. */
export const records: Readonly<Record<string, readonly string[]>> = {
  chart: ["items"],
  matrix: ["axes", "items"],
  judge: ["rules", "cases"],
  stock: ["rules", "pools", "items", "events"],
  pairs: ["sides", "parts"],
  venn: ["items"],
  table: ["columns"],
  compare: ["columns"],
  heat: ["columns", "rows"],
  scale: ["bands", "range"],
};
export const checkoutWords = [
  "party",
  "product",
  "delivery",
  "option",
  "budget",
  "total",
  "approval",
  "payment",
  "order",
  "scenario",
  "flow",
] as const;
const settings: Readonly<Record<string, readonly string[]>> = {
  chart: ["shape", "unit", "curve", "tag", "back", "align", "pattern", "axis", "mark", "form"],
  matrix: ["shape", "table"],
  venn: ["shape", "unit"],
  cycle: ["shape", "turn", "unit"],
  architecture: ["shape"],
  compare: ["shape"],
  sankey: ["shape", "unit", "pattern"],
  sequence: ["shape"],
  lineup: ["shape", "unit"],
  try: ["shape", "unit"],
  stock: ["look", "shape", "queue", "table"],
  pairs: ["look"],
  judge: ["pass", "block", "case-label", "result-label"],
  checkout: ["id", "note"],
};
const optionNames: Readonly<Record<string, string>> = {
  "case-label": "caseLabel",
  "result-label": "resultLabel",
};
const declared = [
  "axes",
  "boxes",
  "choices",
  "groups",
  "branches",
  "columns",
  "tables",
  "tasks",
  "points",
  "items",
  "pools",
  "events",
  "rules",
  "cases",
  "sides",
  "bands",
  "paths",
];
const stepWords: Readonly<Record<string, readonly string[]>> = {
  chart: ["set"],
  scale: ["now"],
  heat: ["set"],
  sum: ["terms"],
  stat: ["metrics"],
  compare: ["rows"],
  table: ["rows"],
  parts: ["parts"],
  lineup: ["line", "pick", "seal", "open", "stamp"],
  try: ["line", "ask", "press"],
  matrix: ["line"],
  er: ["pick", "set", "note", "formula"],
  time: ["now", "spans", "note", "marks"],
  plan: ["now", "spans", "note", "marks"],
  tree: ["leaves", "nodes"],
  mind: ["ideas"],
  venn: ["set", "none"],
  stock: ["use", "make"],
  pairs: ["pairs"],
  cards: ["items"],
};
export const sectionKeys = (kind: string) => stepWords[kind] ?? [];
export const settingKeys = (kind: string) => settings[kind] ?? [];

type Issue = { pointer: string; message: string; fix?: string };
type Paths = Map<string, string>;
export function resolveFormPath(pointer: string, paths: Paths): string {
  for (let prefix = pointer; prefix; prefix = prefix.slice(0, prefix.lastIndexOf("/"))) {
    const authored = paths.get(prefix);
    if (authored !== undefined) return authored + pointer.slice(prefix.length);
  }
  return pointer;
}

function leafRecords(value: unknown, parent?: unknown): unknown[] {
  return list(value).flatMap((raw) => {
    const source = named(raw);
    if (!isRecord(source)) return [source];
    const { children, ...item } = source;
    return [
      {
        ...item,
        ...(item.of === undefined && item.in === undefined && parent !== undefined
          ? { of: parent }
          : {}),
      },
      ...leafRecords(children, item.id),
    ];
  });
}

export function readForm(root: FormObject, lang: "ja" | "en") {
  const kind = String(root.kind);
  const paths: Paths = new Map();
  const issues: Issue[] = [];
  const out: FormObject = { ...root };
  const old: Record<string, string> = {
    chart: "items",
    matrix: "axes",
    judge: "rules",
    stock: "pools",
    pairs: "sides",
    comparisons: "columns",
    circles: "items",
    densities: "columns",
    cards: "items",
    annotation: "code",
    "value-scale": "range",
    unitLabel: "unit",
    holds: "hold",
    operationShape: "shape",
    flowLayout: "layout",
  };
  if (kind === "flow" || kind === "state") old.paths = "lines";
  if (kind === "chart" && root.shape === "dots") delete old.unitLabel;
  if (settings[kind]?.length && !Object.hasOwn(old, kind)) old[kind] = settings[kind][0]!;
  for (const key of Object.keys(root)) {
    if (!Object.hasOwn(old, key) && !key.startsWith("purchase-")) continue;
    const fix = old[key] ?? key.slice("purchase-".length);
    issues.push({
      pointer: "/" + key,
      fix,
      message:
        lang === "ja" ? `知らない鍵 ${key}。${fix} を使う` : `Unknown key ${key}. Use ${fix}`,
    });
  }
  const reveal = (from: string, to: string, value: unknown) => {
    delete out[from];
    if (value !== undefined) {
      out[to] = value;
      paths.set("/" + to, "/" + from);
    }
  };
  const recordsOf = (key: string, withName = true): unknown =>
    Array.isArray(root[key]) ? root[key].map((value) => named(value, withName)) : root[key];
  for (const key of declared) {
    if (Array.isArray(root[key]) && !(key === "rows" || key === "paths"))
      out[key] = recordsOf(
        key,
        !["branches", "points"].includes(key) &&
          !(key === "items" && ["lineup", "try"].includes(kind)),
      );
  }
  const cfg: FormObject = {};
  for (const key of settings[kind] ?? []) {
    if (!Object.hasOwn(root, key)) continue;
    const name =
      key === "unit" && kind === "chart" && typeof root.unit !== "number"
        ? "unitLabel"
        : (optionNames[key] ?? key);
    cfg[name] = root[key];
    delete out[key];
    paths.set(`/${kind}/${name}`, "/" + key);
  }
  if (kind === "chart" && root.shape === "dots" && Object.hasOwn(root, "unitLabel")) {
    cfg.unitLabel = root.unitLabel;
    delete out.unitLabel;
    paths.set("/chart/unitLabel", "/unitLabel");
  }
  for (const key of records[kind] ?? []) {
    if (!Object.hasOwn(root, key) || !["chart", "matrix", "judge", "stock", "pairs"].includes(kind))
      continue;
    const name = key === "pools" ? "pool" : key;
    let value = ["axes", "cases", "parts"].includes(key) ? root[key] : recordsOf(key);
    if (key === "pools" && Array.isArray(value)) {
      if (value.length > 1)
        issues.push({
          pointer: "/pools/1",
          message: lang === "ja" ? "プールは1つだけ書ける" : "Write only one pool",
        });
      value = value[0];
    }
    if (key === "cases" && Array.isArray(value))
      value = value.map((raw) => {
        if (!isRecord(raw)) return raw;
        const { fail, ...item } = raw;
        if (isRecord(fail))
          item.fails = Object.entries(fail).map(([rule, given]) =>
            isRecord(given)
              ? { rule, value: scalarText(given.text), ...(given.stop ? { stop: true } : {}) }
              : { rule, value: scalarText(given) },
          );
        return item;
      });
    if (key === "sides" && Array.isArray(value)) {
      const parts = [...list(root.parts)];
      value = value.map((raw) => {
        if (!isRecord(raw)) return raw;
        const { parts: nested, ...side } = raw;
        parts.push(
          ...list(nested).map((item) => {
            const part = named(item);
            return isRecord(part) ? { ...part, side: side.id } : part;
          }),
        );
        return side;
      });
      if (parts.length) cfg.parts = parts;
    }
    cfg[name] = value;
    delete out[key];
    paths.set(`/${kind}/${name}`, "/" + key + (key === "pools" ? "/0" : ""));
  }
  if (kind === "checkout") {
    let ordinal = 2;
    for (const word of checkoutWords) {
      const key = plural(word);
      if (!Array.isArray(root[key])) continue;
      const built = root[key].map((raw) => {
        const item = named(raw);
        if (!isRecord(item)) return item;
        const { id, name, sourceLine, ...options } = item;
        return {
          kind: word,
          id,
          name,
          options: Object.fromEntries(
            Object.entries(options).map(([key, v]) => [key, scalarText(v)]),
          ),
          line: sourceLine ?? ordinal++,
        };
      });
      reveal(key, "purchase-" + key, built);
    }
    Object.assign(cfg, { format: 1, kind, title: root.title, id: cfg.id ?? "checkout" });
  }
  const initialLines: FormObject[] = [];
  if (kind === "chart" && Array.isArray(cfg.items)) {
    cfg.items = cfg.items.map((raw) => {
      if (!isRecord(raw)) return raw;
      const { value, ...item } = raw;
      if (value !== undefined) initialLines.push({ set: item.id, value });
      return item;
    });
  }
  if (Object.keys(cfg).length) out[kind] = cfg;
  if (kind === "flow") reveal("layout", "flowLayout", root.layout);
  if (root.shape === "legacy") reveal("shape", "operationShape", root.shape);
  if (kind === "scale" && Array.isArray(root.range)) {
    out["value-scale"] = {
      min: root.range[0],
      max: root.range[1],
      unit: root.unit,
      bands: root.bands,
    };
    for (const key of ["range", "unit", "bands"]) delete out[key];
    paths.set("/value-scale/min", "/range/0");
    paths.set("/value-scale/max", "/range/1");
    paths.set("/value-scale/bands", "/bands");
  }
  if (kind === "parts") reveal("code", "annotation", root.code);
  if (isRecord(root.scale)) {
    const scale = { ...root.scale };
    if (kind === "plan" && typeof scale.from === "string" && typeof scale.to === "string") {
      out.scale = {
        unit: "day",
        length: "1d",
        calendar: scale.from,
        count: days(scale.to) - days(scale.from) + 1,
      };
    } else {
      rename(scale, "each", "length");
      out.scale = scale;
      paths.set("/scale/length", "/scale/each");
    }
  }
  const scale = isRecord(out.scale) ? out.scale : {};
  const date = (value: unknown) =>
    typeof scale.calendar === "string" && typeof value === "string"
      ? days(value) - days(scale.calendar)
      : value;
  for (const [key, fields] of [
    ["tasks", ["from", "to"]],
    ["points", ["at"]],
  ] as const) {
    if (!Array.isArray(out[key])) continue;
    out[key] = out[key].map((raw) => {
      if (!isRecord(raw)) return raw;
      const value = { ...raw };
      for (const field of fields)
        if (Object.hasOwn(value, field)) value[field] = date(value[field]);
      return value;
    });
  }
  if (kind === "compare" || kind === "table")
    reveal(
      "columns",
      "comparisons",
      list(out.columns).map((raw) => {
        if (!isRecord(raw)) return raw;
        const col = { ...raw };
        rename(col, "note", "sub");
        return col;
      }),
    );
  if (kind === "heat") {
    out.densities = [
      ...list(out.columns).map((x) => (isRecord(x) ? { ...x, side: "column" } : x)),
      ...list(root.rows).map((x) => {
        const row = named(x);
        if (!isRecord(row)) return row;
        const { values: _, ...rest } = row;
        return { ...rest, side: "row" };
      }),
    ];
    delete out.columns;
    delete out.rows;
    list(root.rows).forEach((raw) => {
      const row = named(raw);
      if (!isRecord(raw) || !isRecord(row)) return;
      list(raw.values).forEach((value, column) => {
        const col = (out.densities as unknown[])[column];
        initialLines.push({
          "density-value": row.id,
          column: isRecord(col) ? col.id : undefined,
          value,
        });
      });
    });
  }
  if (kind === "venn") reveal("items", "circles", out.items);
  if (kind === "cards")
    reveal(
      "items",
      "cards",
      list(out.items).map((raw) => {
        if (!isRecord(raw)) return raw;
        return { ...raw, in: typeof raw.in === "string" ? [raw.in] : raw.in };
      }),
    );
  if (kind === "nest" && Array.isArray(out.boxes))
    out.boxes = out.boxes.map((raw) => {
      if (!isRecord(raw)) return raw;
      const box = { ...raw };
      rename(box, "in", "parent");
      box.amount = scalarText(box.amount);
      if (box.amount === undefined) delete box.amount;
      return box;
    });
  if (kind === "pipe" && isRecord(root.hold)) {
    reveal(
      "hold",
      "holds",
      Object.entries(root.hold).flatMap(([box, values]) => {
        return (Array.isArray(values) ? values : [values]).map((v) => {
          if (isRecord(v)) return { box, ...v };
          const match = /^([\d.]+)\s+([^\s]+)(?:\s+#(\d+))?$/u.exec(String(v));
          return match
            ? { box, amount: match[1], token: match[2], ...(match[3] ? { tokenId: match[3] } : {}) }
            : { box, amount: v };
        });
      }),
    );
  }
  if (
    (kind === "flow" || kind === "state") &&
    root.steps !== undefined &&
    Array.isArray(root.lines)
  ) {
    reveal(
      "lines",
      "paths",
      root.lines.map((raw) => {
        if (!isRecord(raw)) return raw;
        const edge = { ...raw };
        rename(edge, "text", "label");
        return edge;
      }),
    );
  }
  const position = (raw: unknown, at: string, after: { end: number }) => {
    if (!isRecord(raw)) return raw;
    const { text, value, ...rest } = raw;
    if (typeof text === "string" && typeof root.code === "string") {
      const chars = [...root.code];
      const index = chars.slice(after.end).join("").indexOf(text);
      if (index < 0 || !text.length) {
        issues.push({
          pointer: at + "/text",
          message:
            lang === "ja"
              ? `${text} が ${root.code} の中にない`
              : `“${text}” is not in “${root.code}” after the previous part`,
        });
        return rest;
      }
      const from = after.end + [...chars.slice(after.end).join("").slice(0, index)].length + 1;
      rest.from = from;
      rest.to = from + [...text].length - 1;
    }
    if (typeof rest.to === "number") after.end = rest.to;
    return {
      annotation: rest.from,
      to: rest.to,
      name: rest.name,
      note: scalarText(value ?? rest.note),
      ...Object.fromEntries(
        Object.entries(rest).filter(([k]) => !["from", "to", "name", "note"].includes(k)),
      ),
    };
  };
  const line = (raw: unknown): unknown => {
    if (!isRecord(raw)) return raw;
    const pair = Object.entries(flatEvents).find(
      ([model, word]) =>
        model.startsWith(kind === "cards" ? "card-" : kind + "-") &&
        Object.hasOwn(raw, word) &&
        (kind !== "cards" || word !== "item" || Object.hasOwn(raw, "in")),
    );
    if (pair) {
      const [model, word] = pair;
      const { [word]: value, ...rest } = raw;
      return { [model]: value, ...rest };
    }
    if (kind === "pipe") {
      if ("move" in raw) return { ...raw, move: raw.move, amount: scalarText(raw.amount) };
      if (
        "from" in raw &&
        "to" in raw &&
        !["call", "type", "span", "move"].some((k) => Object.hasOwn(raw, k))
      )
        return { call: true, ...raw };
    }
    if (kind === "git" && "commit" in raw && "on" in raw) {
      const { on, ...rest } = raw;
      return { ...rest, branch: on };
    }
    if (kind === "er" && typeof raw.pick === "string") return { lookup: raw.pick };
    if ("area" in raw) return { line: raw.items, box: raw.area };
    if (typeof raw.text === "number") return { ...raw, text: String(raw.text) };
    return raw;
  };
  const fill = (v: FormObject, where: string, to: string, shorthand = false) => {
    const result = { ...v };
    const lines: unknown[] = [];
    const append = (obj: unknown, path: string) => {
      paths.set(`${to}/lines/${lines.length}`, path);
      lines.push(line(obj));
    };
    if (shorthand) for (const x of initialLines) append(x, kind === "heat" ? "/rows" : "/items");
    if (Array.isArray(v.lines)) v.lines.forEach((raw, i) => append(raw, `${where}/lines/${i}`));
    for (const name of new Set([...sectionKeys(kind), ...(root.strip ? ["set"] : [])])) {
      if (!Object.hasOwn(v, name)) continue;
      const values = v[name];
      const at = where + "/" + name;
      const rows = list(values);
      if (name === "set" && isRecord(values)) {
        for (const [id, value] of Object.entries(values)) {
          const key = `${at}/${escape(id)}`;
          if (kind === "venn") append({ count: id.split(/\s*&\s*/u), value }, key);
          else if (kind === "heat") {
            const [row, column] = id.split(".");
            append({ "density-value": row, column, value }, key);
          } else if (kind === "er") append({ cell: id, value: scalarText(value) }, key);
          else if (isRecord(value) && root.strip) append({ set: id, ...value }, key);
          else append({ set: id, value }, key);
          paths.set(`${to}/lines/${lines.length - 1}/value`, key);
        }
      } else if (name === "line" && isRecord(values)) {
        for (const [id, items] of Object.entries(values))
          append({ line: items, [kind === "try" ? "part" : "box"]: id }, `${at}/${escape(id)}`);
      } else if (name === "rows") {
        rows.forEach((raw, i) => {
          const row = isRecord(raw) ? raw : {};
          append(
            {
              "grid-row": row.name,
              cells: Array.isArray(row.values)
                ? row.values.map((value) =>
                    typeof value === "boolean" ? (value ? "Yes" : "No") : scalarText(value),
                  )
                : row.values,
            },
            `${at}/${i}`,
          );
          paths.set(`${to}/lines/${lines.length - 1}/cells`, `${at}/${i}/values`);
        });
      } else if (name === "now") {
        append(kind === "scale" ? { "scale-reading": values } : { now: date(values) }, at);
      } else if (name === "terms" || name === "metrics") {
        rows.forEach((raw, i) => {
          const item = named(raw);
          if (!isRecord(item)) return append(item, `${at}/${i}`);
          const { id, ...bits } = item;
          append({ "numeric-tile": id, ...bits, value: scalarText(bits.value) }, `${at}/${i}`);
        });
      } else if (name === "parts") {
        const after = { end: 0 };
        rows.forEach((raw, i) => append(position(raw, `${at}/${i}`, after), `${at}/${i}`));
      } else if (name === "ideas" || name === "nodes" || name === "leaves") {
        const word = name === "ideas" ? "idea" : name === "nodes" ? "node" : "leaf";
        const usesOf = name === "nodes" && rows.some((r) => isRecord(r) && Array.isArray(r.of));
        const entries =
          word === "leaf" || usesOf ? rows.map((raw) => named(raw, false)) : leafRecords(rows);
        entries.forEach((raw, i) => {
          if (!isRecord(raw)) return append(raw, `${at}/${i}`);
          const { id, name, of, ...fields } = raw;
          const parent = word === "node" ? fields.in : undefined;
          if (word === "node") delete fields.in;
          const display = name !== id ? name : undefined;
          if (word === "node" && parent !== undefined && of !== undefined)
            issues.push({
              pointer: `${at}/${i}/in`,
              message:
                lang === "ja" ? "inとofは同じノードに書けない" : "Use either in or of on a node",
              fix: "in",
            });
          const eventAt = `${to}/lines/${lines.length}`;
          append(
            {
              [word]: id,
              ...fields,
              ...(display !== undefined ? { name: display } : {}),
              ...(word === "idea" && of === undefined && display === undefined ? { name: id } : {}),
              ...(word === "idea" && of !== undefined ? { parent: of, name: name ?? id } : {}),
              ...(word === "node" && Array.isArray(of) ? { children: of } : {}),
              ...(word === "node" && (parent !== undefined || typeof of === "string")
                ? { parent: parent ?? of }
                : {}),
            },
            `${at}/${i}`,
          );
          if (word === "node" && parent !== undefined)
            paths.set(eventAt + "/parent", `${at}/${i}/in`);
        });
      } else if (name === "use" || name === "make") {
        if (isRecord(values))
          for (const [id, item] of Object.entries(values)) {
            const path = at + "/" + escape(id);
            if (name === "use") append({ "stock-use": id, items: item }, path);
            else
              list(item).forEach((made, i) =>
                append({ "stock-make": id, ...(isRecord(made) ? made : {}) }, path + "/" + i),
              );
          }
      } else if (name === "items" && kind === "cards") {
        rows.forEach((raw, i) => {
          if (isRecord(raw))
            append(
              { "card-move": raw.id, in: typeof raw.in === "string" ? [raw.in] : raw.in },
              `${at}/${i}`,
            );
        });
      } else if (name === "pairs") {
        rows.forEach((raw, i) => {
          if (isRecord(raw))
            append(
              { "pairs-pair": raw.left, right: raw.right, text: scalarText(raw.text) },
              `${at}/${i}`,
            );
        });
      } else if (name === "spans" || name === "marks") {
        rows.forEach((raw, i) => {
          if (!isRecord(raw)) return append(raw, `${at}/${i}`);
          const { from, to, ...rest } = raw;
          append(
            name === "spans"
              ? { span: date(from), to: date(to), ...rest }
              : { mark: rest.row, from: date(from), to: date(to), ...rest },
            `${at}/${i}`,
          );
        });
      } else if (name === "note" && isRecord(values)) {
        for (const [id, value] of Object.entries(values))
          append(
            { swap: id, ...(isRecord(value) ? value : { text: scalarText(value) }) },
            at + "/" + escape(id),
          );
      } else if (name === "pick" && kind === "er") append({ lookup: values }, at);
      else if (name === "formula" && isRecord(values))
        for (const [id, value] of Object.entries(values))
          append({ formula: id, text: scalarText(value) }, at + "/" + escape(id));
      else append({ [name]: values }, at);
      delete result[name];
    }
    if (lines.length || Array.isArray(v.lines)) result.lines = lines;
    return result;
  };
  const explicit = root.steps !== undefined;
  if (Array.isArray(root.steps))
    out.steps = root.steps.map((v, i) => (isRecord(v) ? fill(v, `/steps/${i}`, `/steps/${i}`) : v));
  if (isRecord(root.scenes) && Array.isArray(root.scenes.list)) {
    out.scenes = {
      ...root.scenes,
      list: root.scenes.list.map((scene, i) => {
        if (!isRecord(scene) || !Array.isArray(scene.steps)) return scene;
        return {
          ...scene,
          steps: scene.steps.map((raw, j) => {
            const at = `/scenes/list/${i}/steps/${j}`;
            return isRecord(raw) ? fill(raw, at, at) : raw;
          }),
        };
      }),
    };
  }
  if (!explicit) {
    const one: FormObject = { title: root.title };
    const sections = [...new Set([...sectionKeys(kind), ...(root.strip ? ["set"] : [])])].filter(
      (k) =>
        Object.hasOwn(root, k) &&
        !(kind === "heat" && k === "rows") &&
        !(kind === "cards" && k === "items") &&
        !(kind === "pairs" && k === "pairs"),
    );
    for (const key of sections) {
      one[key] = root[key];
      delete out[key];
    }
    if (Array.isArray(root.lines)) one.lines = root.lines;
    if (sections.length || initialLines.length || Array.isArray(one.lines)) {
      const authored = fill(one, "", "/steps/0", true);
      out.steps = [authored];
      delete out.lines;
    } else if (kind === "judge" && Array.isArray(cfg.rules)) {
      out.steps = [
        ...cfg.rules.map((rule) => (isRecord(rule) ? { title: rule.name, say: rule.value } : rule)),
        { title: root.title, say: root.title },
      ];
    }
  }
  return { data: out, issues, paths };
}

const flatEvents: Readonly<Record<string, string>> = {
  "stock-input": "input",
  "stock-point": "point",
  "stock-unlock": "unlock",
  "stock-use": "use",
  "stock-make": "make",
  "stock-check": "check",
  "stock-fail": "fail",
  "stock-refuse": "refuse",
  "stock-line": "line",
  "stock-pick": "pick",
  "stock-diff": "diff",
  "stock-set": "set",
  "stock-note": "note",
  "pairs-pair": "pair",
  "pairs-example": "example",
  "pairs-differ": "differ",
  "card-move": "item",
  "card-delete": "delete",
};
export function writeForm(root: FormObject): FormObject {
  const out = { ...root };
  const kind = String(root.kind);
  rename(out, "flowLayout", "layout");
  rename(out, "operationShape", "shape");
  const cfg = isRecord(root[kind]) ? root[kind] : undefined;
  if (cfg) {
    for (const key of [...settingKeys(kind), ...(records[kind] ?? [])]) {
      const model = key === "pools" ? "pool" : (optionNames[key] ?? key);
      const value =
        key === "unit" && kind === "chart" && cfg.shape !== "dots"
          ? (cfg.unitLabel ?? cfg.unit)
          : cfg[model];
      if (value === undefined) continue;
      out[key] = key === "pools" ? [value] : value;
    }
    if (kind === "chart" && cfg.shape === "dots" && cfg.unitLabel !== undefined)
      out.unitLabel = cfg.unitLabel;
    if (kind === "judge")
      out.cases = list(cfg.cases).map((raw) => {
        if (!isRecord(raw)) return raw;
        const { fails, ...item } = raw;
        if (Array.isArray(fails))
          item.fail = Object.fromEntries(
            fails.flatMap((f) =>
              isRecord(f) ? [[f.rule, f.stop ? { text: f.value, stop: true } : f.value]] : [],
            ),
          );
        return item;
      });
    delete out[kind];
  }
  if (kind === "checkout") {
    for (const word of checkoutWords) {
      const key = plural(word);
      const internal = "purchase-" + key;
      if (!Array.isArray(out[internal])) continue;
      out[key] = out[internal].map((raw) => {
        if (!isRecord(raw)) return raw;
        return {
          id: raw.id,
          name: raw.name,
          ...(isRecord(raw.options) ? raw.options : {}),
          sourceLine: raw.line,
        };
      });
      delete out[internal];
    }
  }
  const scale = isRecord(out.scale) ? out.scale : undefined;
  const date = (value: unknown) =>
    typeof scale?.calendar === "string" && typeof value === "number"
      ? dateAt(scale.calendar, value)
      : value;
  if (scale) {
    if (typeof scale.calendar === "string") {
      out.scale = { from: scale.calendar, to: date(Number(scale.count) - 1) };
      for (const [key, fields] of [
        ["tasks", ["from", "to"]],
        ["points", ["at"]],
      ] as const) {
        if (!Array.isArray(out[key])) continue;
        out[key] = out[key].map((raw) => {
          if (!isRecord(raw)) return raw;
          const row = { ...raw };
          for (const field of fields) if (Object.hasOwn(row, field)) row[field] = date(row[field]);
          return row;
        });
      }
    } else {
      const { length, ...rest } = scale;
      out.scale = { ...rest, each: length };
    }
  }
  if (kind === "parts") rename(out, "annotation", "code");
  if (kind === "scale" && isRecord(out["value-scale"])) {
    const value = out["value-scale"];
    out.range = [value.min, value.max];
    if (value.unit !== undefined) out.unit = value.unit;
    if (value.bands !== undefined) out.bands = value.bands;
    delete out["value-scale"];
  }
  if (kind === "table" || kind === "compare") {
    rename(out, "comparisons", "columns");
    out.columns = list(out.columns).map((raw) => {
      if (!isRecord(raw)) return raw;
      const copy = { ...raw };
      rename(copy, "sub", "note");
      return copy;
    });
  }
  if (kind === "heat") {
    for (const side of ["column", "row"])
      out[plural(side)] = list(out.densities).flatMap((raw) => {
        if (!isRecord(raw) || raw.side !== side) return [];
        const { side: _, ...row } = raw;
        return [row];
      });
    delete out.densities;
  }
  if (kind === "venn") rename(out, "circles", "items");
  if (kind === "cards") rename(out, "cards", "items");
  if (kind === "nest" && Array.isArray(out.boxes))
    out.boxes = out.boxes.map((raw) => {
      if (!isRecord(raw)) return raw;
      const copy = { ...raw };
      rename(copy, "parent", "in");
      return copy;
    });
  if (kind === "pipe" && Array.isArray(out.holds)) {
    const holds: FormObject = Object.create(null);
    for (const raw of out.holds) {
      if (!isRecord(raw)) continue;
      const { box, ...hold } = raw;
      const key = String(box);
      const { amount, token, tokenId } = hold;
      const value =
        (typeof amount === "number" || typeof amount === "string") &&
        typeof token === "string" &&
        (tokenId === undefined || typeof tokenId === "number" || typeof tokenId === "string")
          ? `${amount} ${token}${tokenId === undefined ? "" : ` #${tokenId}`}`
          : hold;
      holds[key] =
        holds[key] === undefined
          ? value
          : [...(Array.isArray(holds[key]) ? list(holds[key]) : [holds[key]]), value];
    }
    out.hold = holds;
    delete out.holds;
  }
  if ((kind === "flow" || kind === "state") && Array.isArray(out.paths)) {
    out.lines = out.paths.map((raw) => {
      if (!isRecord(raw)) return raw;
      const copy = { ...raw };
      rename(copy, "label", "text");
      return copy;
    });
    delete out.paths;
  }
  const writeStep = (raw: unknown) => {
    if (!isRecord(raw) || !Array.isArray(raw.lines)) return raw;
    const step = { ...raw };
    const lines = raw.lines;
    const every = (key: string) =>
      lines.length > 0 && lines.every((l) => isRecord(l) && Object.hasOwn(l, key));
    const matching = lines.filter(isRecord);
    const dictionary = (
      name: string,
      key: (o: FormObject) => string,
      value: (o: FormObject) => unknown,
    ) => {
      const keys = matching.map(key);
      // Repeated assignments and array-index ids need the original order.
      if (new Set(keys).size !== keys.length || keys.some((k) => /^(?:0|[1-9]\d*)$/u.test(k)))
        return;
      step[name] = Object.fromEntries(matching.map((o) => [key(o), value(o)]));
      delete step.lines;
    };
    if (every("set") && (kind === "chart" || root.strip))
      dictionary(
        "set",
        (o) => String(o.set),
        (o) => (o.tag === undefined ? o.value : { value: o.value, tag: o.tag }),
      );
    else if (every("count") && kind === "venn")
      dictionary(
        "set",
        (o) => list(o.count).join(" & "),
        (o) => o.value,
      );
    else if (every("density-value") && kind === "heat")
      dictionary(
        "set",
        (o) => [o["density-value"], o.column].join("."),
        (o) => o.value,
      );
    else if (
      every("line") &&
      ["lineup", "matrix", "try"].includes(kind) &&
      matching.every((o) => typeof (o.box ?? o.part) === "string")
    )
      dictionary(
        "line",
        (o) => String(o.box ?? o.part),
        (o) => o.line,
      );
    else if (every("grid-row")) {
      step.rows = matching.map((o) => ({ name: o["grid-row"], values: o.cells }));
      delete step.lines;
    } else if (every("numeric-tile")) {
      step[kind === "sum" ? "terms" : "metrics"] = matching.map(
        ({ "numeric-tile": id, ...term }) => ({ id, ...term }),
      );
      delete step.lines;
    } else if (every("annotation")) {
      step.parts = matching.map(({ annotation: from, note: value, ...part }) => ({
        from,
        ...part,
        value,
      }));
      delete step.lines;
    } else if (every("idea")) {
      step.ideas = matching.map(({ idea: id, parent, ...idea }) => ({
        id,
        ...idea,
        ...(parent === undefined ? {} : { of: parent }),
      }));
      delete step.lines;
    } else if (every("leaf") || every("node")) {
      const word = every("leaf") ? "leaf" : "node";
      step[word === "leaf" ? "leaves" : "nodes"] = matching.map(
        ({ [word]: id, children, parent, ...rest }) => ({
          id,
          ...rest,
          ...(children === undefined ? {} : { of: children }),
          ...(parent === undefined ? {} : { in: parent }),
        }),
      );
      delete step.lines;
    } else if (lines.length === 1 && (every("now") || every("scale-reading"))) {
      step.now = date(matching[0]?.now ?? matching[0]?.["scale-reading"]);
      delete step.lines;
    } else if (lines.length === 0) delete step.lines;
    if (Array.isArray(step.lines))
      step.lines = step.lines.map((e) => {
        if (!isRecord(e)) return e;
        const [word, value] = Object.entries(e)[0] ?? [];
        if (word && flatEvents[word]) {
          const { [word]: _, ...rest } = e;
          return { [flatEvents[word]]: value, ...rest };
        }
        if (kind === "git" && "commit" in e) {
          const { branch: on, ...rest } = e;
          return { ...rest, on };
        }
        if (kind === "pipe" && e.call === true) {
          const { call: _, ...rest } = e;
          return rest;
        }
        if ("lookup" in e) return { pick: e.lookup };
        if ("node" in e && "parent" in e) {
          const { parent, ...node } = e;
          return { ...node, in: parent };
        }
        if ("now" in e) return { ...e, now: date(e.now) };
        return e;
      });
    return step;
  };
  out.steps = list(root.steps).map(writeStep);
  if (isRecord(root.scenes))
    out.scenes = {
      ...root.scenes,
      list: list(root.scenes.list).map((scene) =>
        isRecord(scene) ? { ...scene, steps: list(scene.steps).map(writeStep) } : scene,
      ),
    };
  const steps = list(out.steps).filter(isRecord);
  if (
    steps.length === 1 &&
    steps[0]!.title === out.title &&
    steps[0]!.say === out.title &&
    steps[0]!.lines === undefined &&
    Object.keys(steps[0]!).length === 2
  )
    delete out.steps;
  return out;
}

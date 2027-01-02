import words from "./notation-json-vocabulary";
import { eventNames, fieldNames, plural } from "./notation-json-names";
import { nearestUnique } from "./nearest";
import { KIND_FOLDERS } from "./kinds";
import type { Kind } from "./kinds/kind";
import type { Diagram, DiagramEvent, FieldError } from "./schema";
import type { NotationLang } from "./words";
import { derivedBody } from "./short-form";

type Obj = Record<string, unknown>;
const object = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const items = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const segment = (key: string) => key.replaceAll("~", "~0").replaceAll("/", "~1");
const pairs = Object.entries(words.blocks).map(
  ([key, many]) => [many ? plural(key) : key, key] as const,
);
const shapes = new Map<string, { fields: readonly string[]; required: readonly string[] }>(
  Object.entries(words.events),
);
const rootNames = new Set<string>(words.root);
const kinds = new Set<string>(words.kinds);
const lineName = (type: string) =>
  eventNames[type] ?? ([type, shapes.get(type)?.required[0]] as const);
const types = [...shapes.keys()].filter((key) => key !== "edge");
const carry = (v: unknown) =>
  typeof v !== "string"
    ? v
    : ["none", "coin", "from", "envelope"].includes(v)
      ? { kind: v }
      : { kind: "icon", name: v };
function movement(v: unknown): unknown {
  const p =
    typeof v === "string"
      ? Object.fromEntries(
          [...v.matchAll(/(left|right|up|down)\s+(\d+(?:\.\d+)?)/gu)].map((m) => [
            m[1],
            Number(m[2]),
          ]),
        )
      : v;
  if (!object(p) || ("x" in p && "y" in p)) return p;
  if (
    !Object.keys(p).length ||
    Object.entries(p).some(
      ([k, n]) => !["left", "right", "up", "down"].includes(k) || typeof n !== "number",
    )
  )
    return v;
  return {
    x: Number(p.right ?? 0) - Number(p.left ?? 0),
    y: Number(p.down ?? 0) - Number(p.up ?? 0),
  };
}

export { isNotationJson } from "./notation-json-shape";

export function authoredPath(pointer: string): string {
  return pointer
    .split("/")
    .slice(1)
    .map((key) => key.replaceAll("~1", "/").replaceAll("~0", "~"))
    .map((key, i) => (/^\d+$/u.test(key) ? `[${key}]` : i ? `.${key}` : key))
    .join("");
}

export function notationJsonInput(root: Obj, lang: NotationLang) {
  const errors: FieldError[] = [];
  const paths = new Map<string, string>();
  const ja = lang === "ja";
  const report = (pointer: string, message: string, fix?: string) =>
    errors.push({ pointer, message, ...(fix ? { fix } : {}) });
  const unknown = (path: string, key: string, keys: readonly string[]) =>
    report(
      path + "/" + segment(key),
      ja ? `知らない鍵 ${key}` : `Unknown key ${key}`,
      nearestUnique(key, keys) ?? (ja ? `${key} を外す` : `Remove ${key}`),
    );
  const missing = (path: string, key: string) =>
    report(path + "/" + key, ja ? `鍵 ${key} が必要` : `Missing key ${key}`);
  const meta: Obj = Object.create(null);
  const d: Obj = { version: 2, kind: root.kind, title: root.title, blocks: meta };
  let blocked = false;
  const array = (value: unknown, at: string) => {
    if (value === undefined || Array.isArray(value)) return items(value);
    blocked = true;
    report(at, ja ? "並び（配列）にする" : "Expected an array");
    return [];
  };
  if (typeof root.kind !== "string" || !kinds.has(root.kind)) {
    if (root.kind === undefined) missing("", "kind");
    else {
      const name = typeof root.kind === "string" ? root.kind : JSON.stringify(root.kind);
      report(
        "/kind",
        ja ? `知らない図の種類 ${name}` : `Unknown diagram kind ${name}`,
        typeof root.kind === "string" ? nearestUnique(root.kind, words.kinds) : undefined,
      );
    }
    return { diagram: d, errors, blocked: true, path: (pointer: string) => pointer };
  }
  const about = array(root.about, "/about").slice(),
    info = array(root.info, "/info").slice();
  const ids = new Set<string>(),
    declared = new Set<string>();
  const links: { id: string; at: string }[] = [];
  const kind = root.kind;
  const spec = KIND_FOLDERS[kind as keyof typeof KIND_FOLDERS] as Kind | undefined;
  const placement = spec?.notation?.placement;
  if (root.title === undefined) missing("", "title");
  const describe = (v: Obj, id: unknown, at: string) => {
    if (typeof id !== "string") return;
    if (typeof v.about === "string") {
      paths.set(`/about/${about.length}/id`, at + "/about");
      paths.set(`/about/${about.length}/text`, at + "/about");
      about.push({ id, text: v.about });
    }
    if (object(v.info))
      for (const [title, text] of Object.entries(v.info)) {
        paths.set(`/info/${info.length}`, at + "/info/" + segment(title));
        for (const key of ["id", "title", "text"]) {
          paths.set(`/info/${info.length}/${key}`, at + "/info/" + segment(title));
        }
        info.push({ id, title, text });
      }
  };
  const add = (key: string, value: unknown, at: string, parent?: string) => {
    const group = (meta[key] ??= []) as unknown[];
    const model = `/blocks/${key}/${group.length}`;
    paths.set(model, at);
    if (!object(value)) {
      group.push(value);
      return;
    }
    const { about: _, info: _i, boxes, groups, hold, ...entry } = value;
    if (["box", "group", "choice", "table"].includes(key)) {
      if (typeof entry.id === "string") {
        if (ids.has(entry.id))
          report(at + "/id", ja ? `ID ${entry.id} が重複している` : `Duplicate id ${entry.id}`);
        ids.add(entry.id);
        if (key !== "group") declared.add(entry.id);
        entry.name ??= entry.id;
      } else if (entry.id === undefined) missing(at, "id");
      describe(value, entry.id, at);
    }
    if (key === "box" || key === "choice") {
      if ("note" in entry) {
        entry.sub = entry.note;
        delete entry.note;
        paths.set(model + "/sub", at + "/note");
      }
      if (parent || entry.group) {
        entry.region = parent ?? entry.group;
        delete entry.group;
      }
    }
    if (key === "group" && parent) entry.parent = parent;
    if (key === "table" && Array.isArray(entry.fields)) {
      entry.fields = entry.fields.map((field, i) => {
        if (!object(field) || typeof entry.id !== "string" || typeof field.name !== "string")
          return field;
        const { about: text, ...data } = field;
        const fieldPath = at + "/fields/" + i;
        if (text !== undefined && typeof text !== "string")
          report(fieldPath + "/about", ja ? "説明は文字列にする" : "Expected text for about");
        describe(field, `${entry.id}.${field.name}`, fieldPath);
        return data;
      });
    }
    if (entry.size !== undefined) {
      const compact =
        typeof entry.size === "string" &&
        /^\s*(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*$/iu.exec(entry.size);
      const dimensions = compact
        ? [Number(compact[1]), Number(compact[2])]
        : Array.isArray(entry.size)
          ? entry.size
          : object(entry.size)
            ? [entry.size.width, entry.size.height]
            : [];
      if (
        dimensions.length !== 2 ||
        dimensions.some((n) => typeof n !== "number" || !Number.isFinite(n) || n <= 0)
      )
        report(
          at + "/size",
          ja
            ? '大きさは [200, 110] または "200x110" の形で書く'
            : 'Write size as [200, 110] or "200x110"',
        );
      else if (!object(entry.size)) entry.size = { width: dimensions[0], height: dimensions[1] };
    }
    if ("move" in entry) entry.move = movement(entry.move);
    group.push(entry);
    if (key === "group") {
      array(boxes, at + "/boxes").forEach((b, i) =>
        add("box", b, at + "/boxes/" + i, String(entry.id)),
      );
      array(groups, at + "/groups").forEach((b, i) =>
        add("group", b, at + "/groups/" + i, String(entry.id)),
      );
    }
    if (key === "box")
      array(hold, at + "/hold").forEach((v, i) =>
        add("hold", object(v) ? { ...v, box: entry.id } : v, at + "/hold/" + i),
      );
  };
  const event = (v: unknown, at: string, to: string): unknown => {
    paths.set(to, at);
    if (!object(v)) return v;
    const first = Object.keys(v).find((key) => types.some((type) => lineName(type)[0] === key));
    const matches = types.filter((t) => lineName(t)[0] === first);
    const type =
      typeof v.type === "string"
        ? v.type
        : matches.includes("strip") && matches.includes("set")
          ? root.strip
            ? "strip"
            : "set"
          : (matches[0] ?? ("from" in v || "to" in v ? "edge" : ""));
    const shape = shapes.get(type);
    if (!shape) {
      const key = Object.keys(v)[0];
      if (key) unknown(at, key, ["from", "to", ...types.map((t) => lineName(t)[0])]);
      else missing(at, "from");
      return v;
    }
    const [word, subject] = lineName(type);
    const names = new Map(shape.fields.map((k) => [fieldNames[k] ?? k, k]));
    const out: Obj = { type };
    for (const [key, val] of Object.entries(v)) {
      if (["type", "about", "info"].includes(key)) continue;
      if (type === "edge" && key === "tag") {
        out.carry = { kind: "tag", text: val };
        continue;
      }
      if (key === word && !subject && val === true) continue;
      const field =
        key === word && subject
          ? subject
          : (names.get(key) ??
            (shape.fields.includes(key) ? key : undefined) ??
            (type === "node" && key === "in" ? "parent" : undefined) ??
            (type === "node" && key === "of" ? "children" : undefined) ??
            (type === "move" && key === "text" ? "amount" : undefined));
      if (!field) {
        unknown(at, key, [...names.keys(), word]);
        continue;
      }
      paths.set(to + "/" + field, at + "/" + segment(key));
      out[field] =
        field === "carry"
          ? carry(val)
          : field === "along" && typeof val === "string" && /^\d+(?:\.\d+)?%$/u.test(val)
            ? Number(val.slice(0, -1))
            : field === "via" && typeof val === "string"
              ? {
                  side: val.trim().split(/\s+/u)[0],
                  box: val.trim().split(/\s+/u).slice(1).join(" "),
                }
              : field === "via" && object(val) && Object.keys(val).length === 1 && !("side" in val)
                ? { side: Object.keys(val)[0], box: Object.values(val)[0] }
                : (field === "label" || field === "amount") && typeof val === "number"
                  ? String(val)
                  : val;
    }
    if (type === "edge") {
      out.carry ??= { kind: "envelope" };
      const sides = ["above", "below", "left", "right"];
      const side = typeof out.labelSide === "string" ? out.labelSide : "";
      if (out.labelSide !== undefined && !sides.includes(side))
        report(
          paths.get(to + "/labelSide") ?? at + "/side",
          ja ? `側は ${sides.join("、")} のどれか` : `Side must be one of ${sides.join(", ")}`,
          out.labelSide === "top"
            ? "above"
            : out.labelSide === "bottom"
              ? "below"
              : nearestUnique(side, sides),
        );
      for (const key of ["from", "to"])
        if (typeof out[key] === "string") links.push({ id: out[key], at: at + "/" + key });
      if (typeof out.from === "string" && typeof out.to === "string")
        describe(v, `${out.from}->${out.to}`, at);
    }
    if (type === "move" && out.box === undefined && out.from !== undefined) out.box = out.from;
    for (const key of shape.required)
      if (!Object.hasOwn(out, key)) missing(at, key === subject ? word : (fieldNames[key] ?? key));
    return out;
  };
  const steps = (raw: unknown, from = "/steps", shorthand = false) =>
    array(raw, from).map((v, s) => {
      if (!object(v)) return v;
      const at = `${from}/${s}`;
      const { say, lines, ...rest } = v;
      if (rest.title === undefined) missing(at, "title");
      for (const key of Object.keys(rest))
        if (!["title", "code", "sources", "gist", "body", "events"].includes(key))
          unknown(at, key, ["title", "say", "lines", "code", "sources", "gist"]);
      paths.set(at + "/body", at + "/say");
      const linePath = shorthand
        ? "/lines"
        : lines === undefined && rest.events !== undefined
          ? at + "/events"
          : at + "/lines";
      paths.set(at + "/events", linePath);
      const events = array(lines !== undefined ? lines : rest.events, linePath).map((line, e) =>
        event(line, `${linePath}/${e}`, `${at}/events/${e}`),
      );
      const name = (id: string) => {
        const box = [...items(meta.box), ...items(meta.choice)].find(
          (box) => object(box) && box.id === id,
        );
        return object(box) && typeof box.name === "string" ? box.name : id;
      };
      const said = derivedBody(events.filter(object) as DiagramEvent[], name)?.join("\n");
      return {
        ...rest,
        body: say ?? rest.body ?? said ?? rest.title,
        events,
      };
    });
  for (const [key, value] of Object.entries(root)) {
    if (["kind", "title", "steps", "about", "info", "lines"].includes(key)) continue;
    if ((key === "rows" && placement) || key === "gap") {
      const p = (d.placement ??= {}) as Obj;
      if (key === "rows") {
        p.rows = array(value, "/rows").map((row, i) => {
          const at = `/rows/${i}`;
          paths.set(`/placement/rows/${i}/cells`, at);
          return { cells: array(row, at) };
        });
        paths.set("/placement/rows", "/rows");
      } else {
        p.gap = value;
        paths.set("/placement/gap", "/gap");
      }
      continue;
    }
    if (key === "scenes" && object(value)) {
      d.scenes = {
        ...value,
        list: array(value.list, "/scenes/list").map((raw, i) =>
          object(raw) ? { ...raw, steps: steps(raw.steps, `/scenes/list/${i}/steps`) } : raw,
        ),
      };
      continue;
    }
    const named = pairs.find(([shown]) => shown === key);
    if (named) {
      const k = named[1];
      if ((words.blocks as Record<string, boolean>)[k]) {
        array(value, "/" + key).forEach((v, i) => add(k, v, `/${key}/${i}`));
      } else {
        meta[k] = value;
        paths.set("/blocks/" + k, "/" + key);
      }
      continue;
    }
    if (key === "shape" && rootNames.has(kind)) {
      d[kind] = { shape: value };
      paths.set("/" + kind, "/shape");
      continue;
    }
    if (rootNames.has(key) && key !== "blocks") {
      d[key] = key === "carry" ? carry(value) : value;
      continue;
    }
    unknown("", key, [
      ...words.root.filter((k) => !["version", "blocks"].includes(k)),
      ...pairs.map(([label]) => label),
      "rows",
      "gap",
      "shape",
      "columns",
      "axes",
      "items",
      "rules",
      "cases",
      "bands",
      "range",
      "code",
    ]);
  }
  d.steps =
    root.steps === undefined
      ? steps(
          [{ title: root.title, lines: root.lines === undefined ? [] : root.lines }],
          "/steps",
          true,
        )
      : steps(root.steps);
  // Nested declarations have two arrays. Their first occupied cell anchors each
  // declaration run when the author has supplied both free boxes and groups.
  if (
    Array.isArray(root.rows) &&
    items(root.groups).some((g) => object(g) && items(g.boxes).length) &&
    items(root.boxes).length
  ) {
    const cells = root.rows.flatMap((row) => items(row));
    const order = (id: unknown) => {
      const at = cells.indexOf(id);
      return at < 0 ? Infinity : at;
    };
    const boxes = items(meta.box);
    const first = new Map<unknown, number>();
    for (const box of boxes) {
      if (!object(box)) continue;
      const key = box.region ?? box.id;
      first.set(key, Math.min(first.get(key) ?? Infinity, order(box.id)));
    }
    const rank = (box: unknown) =>
      object(box) ? (first.get(box.region ?? box.id) ?? Infinity) : Infinity;
    const ordered = boxes
      .map((box, index) => ({ box, index }))
      .sort((a, b) => rank(a.box) - rank(b.box));
    const boxPaths = [...paths].filter(([pointer]) => pointer.startsWith("/blocks/box/"));
    for (const [pointer] of boxPaths) paths.delete(pointer);
    const positions = new Map(ordered.map(({ index }, position) => [index, position]));
    for (const [pointer, at] of boxPaths) {
      const match = /^\/blocks\/box\/(\d+)(.*)$/u.exec(pointer)!;
      paths.set(`/blocks/box/${positions.get(Number(match[1]))}${match[2]}`, at);
    }
    meta.box = ordered.map(({ box }) => box);
  }
  const implicit = !declared.size && spec?.short;
  for (const { id, at } of blocked ? [] : links) {
    if (declared.has(id) || declared.has(id.split(".")[0]!) || placement?.endpoints?.includes(id))
      continue;
    if (implicit) {
      add("box", { id }, at);
      declared.add(id);
    } else if (declared.size && (placement || spec?.short) && kind !== "git") {
      // グループは宣言済みの名札だが線の端にならない。無い名札と言うと、綴りを直す読み手が迷う (#4223)
      if (ids.has(id))
        report(
          at,
          ja
            ? `${id} はグループで、線は箱にだけつながる。${id} の中の箱のIDを書く`
            : `${id} is a group, and lines join boxes only. Use the id of a box inside ${id}`,
        );
      else report(at, ja ? `ID ${id} がない` : `Unknown id ${id}`, nearestUnique(id, [...declared]));
    }
  }
  if (!blocked && placement && Array.isArray(root.rows)) {
    const names = [...declared, ...(placement.endpoints ?? [])];
    const ids = new Set(names);
    root.rows.forEach((row, r) =>
      items(row).forEach((id, c) => {
        if (typeof id !== "string" || id === "-" || ids.has(id)) return;
        const fix = nearestUnique(id, names);
        report(
          `/rows/${r}/${c}`,
          ja
            ? fix
              ? `${id} は ${fix} のことか`
              : `ID ${id} がない`
            : fix
              ? `Unknown id ${id}. Did you mean ${fix}?`
              : `Unknown id ${id}`,
          fix,
        );
      }),
    );
  }
  if (about.length) d.about = about;
  if (info.length) d.info = info;
  return {
    diagram: d,
    errors,
    blocked,
    path(pointer: string) {
      const match = [...paths]
        .filter(([k]) => k === pointer || pointer.startsWith(k + "/"))
        .sort((a, b) => b[0].length - a[0].length)[0];
      if (match) return match[1] + pointer.slice(match[0].length);
      const block = /^\/blocks\/([^/]+)(.*)$/u.exec(pointer);
      if (block) {
        const name = pairs.find(([, key]) => key === block[1])?.[0];
        return name ? "/" + name + block[2] : "";
      }
      return pointer === "/blocks" ? "" : pointer;
    },
  };
}

function shownStep(step: Diagram["steps"][number]): Obj {
  const { title, body, events, ...rest } = step;
  return {
    title,
    say: body,
    ...rest,
    lines: events.map((line) => {
      const { type, ...fields } = line;
      const out: Obj = {};
      const [word, subject] = lineName(type);
      if (type !== "edge") out[word] = subject ? ((fields as Obj)[subject] ?? true) : true;
      for (const [key, value] of Object.entries(fields)) {
        if (key === subject && type !== "edge") continue;
        if (key === "carry" && object(value)) {
          if (value.kind === "tag") out.tag = value.text;
          else if (value.kind !== "envelope")
            out.carry = value.kind === "icon" ? value.name : value.kind;
        } else if (key === "along" && typeof value === "number") out.along = `${value}%`;
        else if (
          key === "via" &&
          object(value) &&
          typeof value.side === "string" &&
          typeof value.box === "string"
        )
          out.via = `${value.side} ${value.box}`;
        else out[fieldNames[key] ?? key] = value;
      }
      return out;
    }),
  };
}

export function notationJsonOutput(diagram: Diagram): Obj {
  const { version: _, blocks, steps, placement, ...root } = diagram;
  const d: Obj = {
    ...root,
    ...(placement?.rows ? { rows: placement.rows.map((row) => row.cells) } : {}),
    ...(placement?.gap ? { gap: placement.gap } : {}),
  };
  if (diagram.scenes)
    d.scenes = {
      ...diagram.scenes,
      list: diagram.scenes.list.map((scene) => ({ ...scene, steps: scene.steps.map(shownStep) })),
    };
  for (const [shown, key] of pairs) {
    const value = (blocks as Obj)[key];
    if (value === undefined) continue;
    if (!Array.isArray(value)) {
      d[shown] = value;
      continue;
    }
    d[shown] = value.map((raw) => {
      if (!object(raw)) return raw;
      const entry = { ...raw };
      if (entry.name === entry.id && ["box", "group", "table", "choice"].includes(key))
        delete entry.name;
      if ((key === "box" || key === "choice") && "sub" in entry) {
        entry.note = entry.sub;
        delete entry.sub;
      }
      if (key === "box" && "region" in entry) {
        entry.group = entry.region;
        delete entry.region;
      }
      if (object(entry.size)) entry.size = [entry.size.width, entry.size.height];
      if (object(entry.move) && "x" in entry.move && "y" in entry.move) {
        const { x, y } = entry.move;
        entry.move = {
          ...(Number(x) < 0 ? { left: -Number(x) } : x || !y ? { right: x } : {}),
          ...(Number(y) < 0 ? { up: -Number(y) } : y ? { down: y } : {}),
        };
      }
      if (key === "table" && Array.isArray(entry.fields))
        entry.fields = entry.fields.map((field) => (object(field) ? { ...field } : field));
      return entry;
    });
  }
  const groups = items(d.groups).filter(object),
    boxes = items(d.boxes).filter(object);
  const free = boxes.filter((b) => b.group === undefined);
  const nested = groups.flatMap((g) => boxes.filter((b) => b.group === g.id));
  const cells = placement?.rows?.flatMap((row) => row.cells);
  const position = (id: unknown) => {
    const i = cells?.indexOf(String(id)) ?? -1;
    return i < 0 ? Number.MAX_SAFE_INTEGER : i;
  };
  const firstGroup = Math.min(...nested.map((box) => position(box.id)));
  if (
    groups.length &&
    (!cells || free.every((box) => position(box.id) < firstGroup)) &&
    !groups.some((g) => g.parent) &&
    free.length + nested.length === boxes.length &&
    [...free, ...nested].every((b, i) => b === boxes[i])
  ) {
    for (const g of groups) {
      const members = nested.filter((b) => b.group === g.id);
      if (members.length) g.boxes = members.map(({ group: _, ...box }) => box);
    }
    if (free.length) d.boxes = free;
    else delete d.boxes;
    if (free.length) {
      delete d.groups;
      d.groups = groups;
    }
  }
  d.steps = steps.map(shownStep);
  const targets: [string, Obj][] = [];
  const fieldTargets = new Set<string>();
  const visit = (raw: unknown) => {
    if (!object(raw)) return;
    if (typeof raw.id === "string") targets.push([raw.id, raw]);
    if (typeof raw.from === "string" && typeof raw.to === "string")
      targets.push([`${raw.from}->${raw.to}`, raw]);
    if (typeof raw.id === "string") {
      for (const field of items(raw.fields).filter(object)) {
        if (typeof field.name !== "string") continue;
        const id = `${raw.id}.${field.name}`;
        fieldTargets.add(id);
        targets.push([id, field]);
      }
    }
    for (const key of ["boxes", "groups", "choices", "lines", "steps"])
      items(raw[key]).forEach(visit);
  };
  for (const [key, value] of Object.entries(d))
    if (["boxes", "groups", "choices", "tables", "steps"].includes(key))
      items(value).forEach(visit);
  const order = (id: string) => targets.findIndex(([key]) => key === id);
  const embeddable = (rows: readonly { id: string }[]) =>
    rows.every((row, i) => order(row.id) >= 0 && (!i || order(rows[i - 1]!.id) <= order(row.id)));
  if (diagram.about?.length) {
    let start = 0;
    if (!embeddable(diagram.about)) {
      start = diagram.about.length;
      while (
        start > 0 &&
        fieldTargets.has(diagram.about[start - 1]!.id) &&
        embeddable(diagram.about.slice(start - 1))
      )
        start--;
    }
    for (const { id, text } of diagram.about.slice(start)) targets[order(id)]![1].about = text;
    if (start) d.about = diagram.about.slice(0, start);
    else delete d.about;
  }
  if (diagram.info?.length && embeddable(diagram.info)) {
    for (const { id, title, text } of diagram.info) {
      const target = targets[order(id)]![1];
      target.info = { ...(object(target.info) ? target.info : {}), [title]: text };
    }
    delete d.info;
  }
  return d;
}

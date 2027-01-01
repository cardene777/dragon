import { operationWire, type OperationLink } from "../../blocks/box/operation";
import { type PanelItem, panel, panelRoom } from "../../blocks/box/panel";
import {
  iconAt,
  linesAt,
  measured,
  picture,
  pictureTop,
  px,
  rowsOf,
  type PaperWord,
  type PicturePart,
} from "../../blocks/box/picture";
import type { Point, Rect } from "../scene";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { ColorKey } from "../../look/values";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import type { LineupLayout } from "../../kinds/lineup/layout";

/** 線の上の駅。名前と数を線の上に、丸を線に置き、駅に居る物を下の白い帯に並べる */
function station(
  item: PanelItem,
  rect: Rect,
  head: number,
  role: ColorKey | undefined,
  count: NonNullable<PaperWord["replayValues"]>,
): PicturePart[] {
  const look = READER_LOOK.board;
  const cx = rect.x + rect.w / 2;
  const y = rect.y + head;
  const gap = px(READER_LOOK.panel.iconGap);
  const side = item.side ?? "";
  const wide = measured(item.name, "name") + gap + measured(side, "note");
  const cy = y - px(look.stop + look.stationName);
  const below = y + px(look.stop + look.stationGap);
  return [
    {
      id: item.id,
      beat: 0,
      box: { ...rect, y: below, h: rect.y + rect.h - below },
      touch: rect,
      tone: "paper",
      weight: 0,
      radius: READER_LOOK.panel.radius,
      words: [
        ...linesAt([item.name], cx - wide / 2, cy, "name"),
        ...linesAt([side], cx + wide / 2, cy, "note", "end").map((word) => ({ ...word, replayValues: count })),
      ],
    },
    {
      id: `${item.id}-stop`,
      detailId: item.id,
      beat: 0,
      ...(role ? { role } : {}),
      dot: { x: cx, y, r: px(look.stop), ring: "ink" },
    },
  ];
}

/** 列と、列に並ぶ物。段が1つの担当表も、段で物が移るカンバンも、最後の段の並びを描く */
export function readerBoard(diagram: DiagramModel, layout: LineupLayout, lang: NotationLang) {
  const look = READER_LOOK.panel;
  const board = READER_LOOK.board;
  const pad = px(READER_LOOK.padding);
  const gap = px(READER_LOOK.gap);
  const inset = px(look.inset);
  const head = px(look.head);
  const unit = diagram.lineup?.unit ?? (lang === "ja" ? "件" : "");
  const source = new Map((diagram.lineup?.items ?? []).map((item) => [item.id, item]));
  const nameOf = (id: string) => source.get(id)?.label ?? id;
  const icons = new Map(diagram.boxes.map((box) => [box.id, box.icon]));
  const history = layout.chips.filter((chip) => !chip.trace);
  const active = (step: number, lane: string, chips = history) =>
    chips
      .filter(
        (chip) =>
          chip.lane === lane && chip.step <= step && (!chip.until || chip.until.step > step),
      )
      .sort((a, b) => a.index - b.index);
  const steps = diagram.steps.length;
  // 先の列へ移った物の控えも、最後の並びに含める
  const ends = layout.lanes.map((lane) => active(steps - 1, lane.id, layout.chips));
  const stations = layout.shape === "stations";
  /** 列に最後に書いた値、封、判 */
  const values = new Map(
    [...layout.values].sort((a, b) => a.step - b.step).map((value) => [value.lane, value.text.text]),
  );
  const stamps = new Map(layout.stamps.map((stamp) => [stamp.lane, stamp]));
  const sealed = new Set(layout.seals.filter((seal) => !seal.until).map((seal) => seal.lane));
  const picked = layout.picks.at(-1);
  const suffix = (lane: (typeof layout.lanes)[number]) =>
    (lane.limit === undefined ? "" : " / " + lane.limit) + unit;

  // 色を1つも書かない図は、列ごとの色を書いた順に配る
  const palette = READER_LOOK.mind.branches;
  const colored = diagram.boxes.some((box) => box.color);
  const roles = new Map(
    diagram.boxes.map((box, i) => [
      box.id,
      colored ? paintColorOf(box.color) : palette[i % palette.length],
    ]),
  );

  const titles = layout.lanes.map((lane, i) => ({
    id: lane.id,
    name: lane.name,
    side: ends[i]!.length + suffix(lane),
    icon: icons.get(lane.id),
  }));
  const room = px(READER_LOOK.width) - 2 * pad;
  const count = layout.lanes.length;
  const laneW = Math.max(
    (room - gap * (count - 1)) / count,
    ...titles.map(panelRoom),
    Math.min(
      px(board.widest),
      Math.max(0, ...history.map((chip) => measured(nameOf(chip.id), "name"))) + inset * 4,
    ),
  );
  const width = Math.max(px(READER_LOOK.width), count * laneW + gap * (count - 1) + 2 * pad);
  const laneX = new Map(layout.lanes.map((lane, i) => [lane.id, pad + i * (laneW + gap)]));

  const lettering = (id: string) => rowsOf(nameOf(id), "name", laneW - inset * 4);
  const line = px(READER_LOOK.type.name * 1.36);
  /** 短い名前が長く続く列は、横にも並べる */
  const across = layout.lanes.map((lane, i) => {
    const seats = ends[i]!;
    const widest = Math.max(0, ...seats.map((chip) => measured(nameOf(chip.id), "name")));
    const inner = laneW - inset * 2 + px(look.rowGap);
    let columns = 1;
    while (
      seats.length > columns * board.longest &&
      inner / (columns + 1) - px(look.rowGap) >= widest + inset * 2
    )
      columns += 1;
    return columns;
  });
  const deepest = Math.max(1, ...history.map((chip) => lettering(chip.id).length));
  const row = px(look.row) + (deepest - 1) * line;
  const pitch = row + px(look.rowGap);

  // 同じ列どうしの間を戻る線は1本にまとめ、違う組は段を分ける
  const returns = new Map<string, { from: string; to: string; step: number; ids: string[] }>();
  for (const back of layout.backs) {
    const key = back.from + ">" + back.to;
    const found = returns.get(key);
    if (found) {
      if (!found.ids.includes(back.id)) found.ids.push(back.id);
    } else returns.set(key, { from: back.from, to: back.to, step: back.step, ids: [back.id] });
  }
  const parts: PicturePart[] = [];
  const first = pictureTop();
  const roleCards = diagram.lineup?.roles ?? [];
  const roleRoom = roleCards.length ? px(board.role) + gap : 0;
  const top = first + roleRoom + returns.size * px(board.back) + (picked ? px(board.pill) : 0);
  /** 見出しの下から、物を並べ始めるまで */
  const under = stations ? px(board.stop + board.stationGap) : 0;
  const lead = under + px(look.foot) + (values.size ? px(board.value) + px(look.rowGap) : 0);
  const lower =
    top +
    head +
    lead +
    Math.max(1, ...ends.map((seats, i) => (sealed.has(layout.lanes[i]!.id) ? 1 : Math.ceil(seats.length / across[i]!)))) *
      pitch -
    px(look.rowGap) +
    px(look.foot) +
    (stamps.size ? px(board.stamp) : 0);

  if (roleCards.length) {
    const wide = (width - 2 * pad - gap * (roleCards.length - 1)) / roleCards.length;
    roleCards.forEach((role, i) => {
      const x = pad + i * (wide + gap);
      const cy = first + px(board.role / 2);
      const text = x + inset + px(READER_LOOK.parts.box.icon + look.iconGap);
      parts.push({
        id: role.id,
        beat: 0,
        box: { x, y: first, w: wide, h: px(board.role) },
        tone: "paper",
        weight: 0,
        radius: look.radius,
        glyph: iconAt({ icon: "user" }, x + inset + px(READER_LOOK.parts.box.icon / 2), cy),
        words: [
          ...linesAt([role.id], text, cy, "name"),
          ...(role.note
            ? linesAt([role.note], text + measured(role.id, "name") + px(look.sideGap), cy, "note")
            : []),
        ],
      });
    });
  }

  const seat = (lane: string, slot: number, columns = 1): Rect => {
    const w = (laneW - 2 * inset - px(look.rowGap) * (columns - 1)) / columns;
    return {
      x: laneX.get(lane)! + inset + (slot % columns) * (w + px(look.rowGap)),
      y: top + head + lead + Math.floor(slot / columns) * pitch,
      w,
      h: row,
    };
  };
  const tile = (id: string, lane: string, frame: Rect, gone = false): PicturePart => {
    if (gone)
      return {
        id: `${id}-${lane}-gone`,
        detailId: id,
        beat: 0,
        box: frame,
        touch: frame,
        tone: "outline",
        weight: board.gone,
        dashed: true,
        radius: look.radius,
        words: linesAt(lettering(id), frame.x + frame.w / 2, frame.y + frame.h / 2, "note", "middle"),
      };
    const own = paintColorOf(source.get(id)?.color);
    const shade = roles.get(lane);
    return {
      id,
      beat: 0,
      box: frame,
      touch: frame,
      ...(own
        ? { role: own, tone: "role" as const }
        : shade
          ? { face: `var(--face-${shade})`, tone: "paper" as const }
          : { tone: "sand" as const }),
      weight: 0,
      radius: look.radius,
      words: linesAt(lettering(id), frame.x + frame.w / 2, frame.y + frame.h / 2, "name", "middle"),
    };
  };
  /** 列の縁か見出しの下に置く、短い言葉の札 */
  const pill = (
    id: string,
    lane: string,
    text: string,
    [cx, cy]: Point,
    options: Partial<PicturePart> = {},
  ): PicturePart => {
    const h = px(board.pill);
    const w = measured(text, "note") + px(board.pillPad) * 2;
    return {
      id: `${lane}-${id}`,
      detailId: lane,
      beat: 0,
      box: { x: cx - w / 2, y: cy - h / 2, w, h },
      tone: "paper",
      weight: READER_LOOK.parts.wire.stroke,
      radius: board.pill / 2,
      words: linesAt([text], cx, cy, "note", "middle"),
      ...options,
    };
  };
  layout.lanes.forEach((lane, i) => {
    const frame = { x: laneX.get(lane.id)!, y: top, w: laneW, h: lower - top };
    const cx = frame.x + laneW / 2;
    const count = diagram.steps.map((_, step) => ({
      step: step || -1,
      text: active(step, lane.id, layout.chips).length + suffix(lane),
    }));
    parts.push(
      ...(stations
        ? station(titles[i]!, frame, head, roles.get(lane.id), count)
        : panel(titles[i]!, frame, { role: roles.get(lane.id), side: { replayValues: count } })),
    );
    const value = values.get(lane.id);
    if (value !== undefined)
      parts.push(pill("value", lane.id, value, [cx, top + head + under + px(look.foot + board.value / 2)]));
    if (sealed.has(lane.id)) {
      const cover = seat(lane.id, 0);
      const middle = (cover.y + frame.y + frame.h - px(look.foot)) / 2;
      parts.push({
        id: `${lane.id}-seal`,
        detailId: lane.id,
        beat: 0,
        box: { ...cover, h: frame.y + frame.h - px(look.foot) - cover.y },
        tone: "sand",
        weight: 0,
        radius: look.radius,
        pattern: "stripes",
        glyph: iconAt({ icon: "lock" }, cx, middle - px(board.lock)),
        words: linesAt([layout.sealWord], cx, middle + px(board.lock), "name", "middle"),
      });
    } else
      parts.push(
        ...ends[i]!.map((chip, slot): PicturePart => ({
          ...tile(chip.id, lane.id, seat(lane.id, slot, across[i]), chip.trace),
          ...(steps > 1 ? { overviewOnly: true as const } : {}),
        })),
      );
    if (picked?.lane === lane.id)
      parts.push(
        pill("pick", lane.id, lang === "ja" ? "選ばれた" : "Picked", [cx, top - px(board.pill / 2 + board.pillGap)], {
          role: "blue",
          tone: "role",
          replay: { step: picked.step },
        }),
      );
    const stamp = stamps.get(lane.id);
    if (stamp)
      parts.push(
        pill("stamp", lane.id, stamp.text, [cx, lower], {
          role: "green",
          tone: "role",
          replay: { step: stamp.step },
        }),
      );
  });
  if (stations) {
    const y = top + head;
    const [from, to] = [laneX.get(layout.lanes[0]!.id)!, laneX.get(layout.lanes.at(-1)!.id)! + laneW];
    parts.unshift({
      id: "track",
      beat: 0,
      wire: { points: [[from, y], [to, y]], ink: true, arrow: true, width: board.track },
    });
  }

  // 段で物が移る図を再生する時の、段ごとの席
  const positions = new Map<string, Rect>();
  if (steps > 1)
    for (const step of diagram.steps.keys())
      for (const lane of layout.lanes) {
        const chips = active(step, lane.id);
        const space = lower - (top + head + lead);
        const distance = Math.min(pitch, space / Math.max(1, chips.length));
        chips.forEach((chip, slot) => {
          const frame = {
            ...seat(lane.id, 0),
            y: top + head + lead + slot * distance,
            h: Math.min(row, distance - px(look.rowGap / 2)),
          };
          const prior = positions.get(chip.id);
          positions.set(chip.id, frame);
          parts.push({
            ...tile(chip.id, lane.id, frame),
            id: chip.id + "-live-" + step,
            detailId: chip.id,
            beat: step,
            replayOnly: true,
            replay: {
              step,
              until: step === steps - 1 ? undefined : step + 1,
              from: prior && [prior.x, prior.y],
            },
          });
        });
      }

  const links: OperationLink[] = [];
  [...returns.values()].forEach((back, i) => {
    const a = laneX.get(back.from);
    const b = laneX.get(back.to);
    if (a === undefined || b === undefined) return;
    const y = top - px(board.back) * (i + 0.5);
    const port = px(board.backPort) * (i - (returns.size - 1) / 2) * 2;
    const points: Point[] = [
      [a + laneW / 2 + port, top],
      [a + laneW / 2 + port, y],
      [b + laneW / 2 + port, y],
      [b + laneW / 2 + port, top - px(READER_LOOK.parts.wire.tipGap)],
    ];
    const names = back.ids.map(nameOf).join(lang === "ja" ? "、" : ", ");
    const link = {
      from: back.from,
      to: back.to,
      step: back.step,
      event: i,
      points,
      label: lang === "ja" ? names + "を戻す" : names + " goes back",
      items: back.ids,
    };
    links.push(link);
    parts.unshift({
      ...operationWire(link, 0, { dashed: true, stopped: true }),
      replay: { step: back.step },
    });
  });

  // 色を付けた物が何かを、図の右上に出す
  const marks = new Map(
    (diagram.lineup?.items ?? []).flatMap((item) => {
      const color = paintColorOf(item.color);
      return color && item.note ? [[color, item.note.split(/\s*[(（]/u)[0]!] as const] : [];
    }),
  );
  return {
    ...picture(diagram, width, lower + pad + (stamps.size ? px(board.pill / 2) : 0), parts, 1),
    links,
    ...(marks.size ? { wireLegend: [...marks].map(([swatch, label]) => ({ label, swatch })) } : {}),
  };
}

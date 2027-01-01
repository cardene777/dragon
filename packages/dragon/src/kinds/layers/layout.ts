import {
  iconAt,
  measured,
  picture,
  pictureTop,
  prominent,
  px,
  roleOf,
  type PicturePart,
} from "../../blocks/box/picture";
import {
  drawnLogo,
  infoTechnologyNames,
  isTechnologyInfo,
  technologyLogoNames,
} from "../../blocks/pop/info-logos";
import { LAYER_PAGE as PAGE, PICTURE } from "../../look/picture";
import { READER_LOOK, typography } from "../../look/typography";
import type { DiagramModel } from "../../schema";

/** 頁で見る時の層。絵、名前、説明の列をそろえ、`info`の技術を右に札で並べる */
function pageLayout(diagram: DiagramModel) {
  const margin = px(READER_LOOK.padding);
  const w = px(READER_LOOK.width) - 2 * margin;
  const pad = px(PAGE.pad);
  const icon = diagram.boxes.some((box) => box.icon) ? px(PAGE.icon) : 0;
  const names = Math.max(...diagram.boxes.map((box) => measured(box.name, "name")));
  const notes = Math.max(0, ...diagram.boxes.map((box) => measured(box.sub, "edge")));
  const tech = new Map(
    diagram.boxes.map((box) => {
      const text = diagram.info?.find((i) => i.id === box.id && isTechnologyInfo(i))?.text;
      const list = (text ? infoTechnologyNames(text) : []).map((name) => {
        const logo = technologyLogoNames(name) ? drawnLogo(name) : undefined;
        const lead = logo ? px(PAGE.logo + PAGE.logoGap) : 0;
        return { name, logo, lead, w: measured(name, "edge") + lead + 2 * px(PAGE.chipPad) };
      });
      return [box.id, list] as const;
    }),
  );
  const across = (list: { w: number }[]) =>
    list.reduce((sum, chip) => sum + chip.w, 0) + Math.max(0, list.length - 1) * px(PAGE.chipGap);
  const chips = Math.max(0, ...[...tech.values()].map(across));
  const nameAt = margin + pad + icon;
  const spare = margin + w - pad - nameAt - names - notes - chips;
  const twoLines = chips > 0 && spare < 2 * px(PAGE.column);
  // 名前と説明と技術の3つの列の間を同じにする
  const noteAt = nameAt + names + (chips && !twoLines ? spare / 2 : px(PAGE.column));
  const h = px(twoLines ? PAGE.tall : PAGE.row);
  let y = pictureTop();
  const parts: PicturePart[] = [];
  diagram.boxes.forEach((box, beat) => {
    const cy = y + (twoLines ? px(PAGE.row) / 2 : h / 2);
    const main = prominent(box);
    const tile = { x: margin, y, w, h };
    parts.push({
      id: box.id,
      beat,
      box: tile,
      role: main ? roleOf(box) : undefined,
      tone: main ? "role" : "paper",
      weight: READER_LOOK.parts.box.stroke,
      glyph: iconAt(box, margin + pad + px(PAGE.iconLead), cy),
      words: [
        { text: box.name, x: margin + pad + icon, cy, style: "name" },
        ...(box.sub ? [{ text: box.sub, x: noteAt, cy, style: "edge" } as const] : []),
      ],
    });
    const list = tech.get(box.id)!;
    let x = twoLines ? nameAt : margin + w - pad - chips;
    const chipY =
      (twoLines ? y + px(PAGE.tall) - px(PAGE.chip) / 2 - px(PAGE.chipInset) : cy) -
      px(PAGE.chip) / 2;
    list.forEach((chip, i) => {
      parts.push({
        id: `${box.id}-tech-${i}`,
        detailId: box.id,
        beat,
        box: { x, y: chipY, w: chip.w, h: px(PAGE.chip) },
        radius: px(PAGE.radius),
        tone: "sand",
        weight: 0,
        ...(chip.logo
          ? {
              logo: {
                href: chip.logo,
                x: x + px(PAGE.chipPad - 2),
                y: chipY + px(PAGE.chip - PAGE.logo) / 2,
                size: px(PAGE.logo),
              },
            }
          : {}),
        words: [
          {
            text: chip.name,
            x: x + (chip.w + chip.lead) / 2,
            cy: chipY + px(PAGE.chip) / 2,
            style: "edge",
            align: "middle",
          },
        ],
      });
      x += chip.w + px(PAGE.chipGap);
    });
    parts.push({
      id: `${box.id}-outline`,
      detailId: box.id,
      beat,
      box: tile,
      tone: "outline",
      selectionOutline: main ? "initial" : "on-select",
      weight: READER_LOOK.parts.box.focus,
      role: "blue",
    });
    y += h + px(PAGE.gap);
  });
  return picture(diagram, w + 2 * margin, y + margin - px(PAGE.gap), parts, diagram.boxes.length);
}

export function layout(diagram: DiagramModel) {
  if (typography() === READER_LOOK.type) return pageLayout(diagram);
  const L = PICTURE.layers;
  const reader = typography() === READER_LOOK.type;
  const margin = px(PICTURE.margin),
    pad = px(20);
  const label = Math.max(
    px(L.label),
    ...diagram.boxes.map((b) => measured(b.name, "name") + (b.icon ? px(56) : 0) + 2 * pad),
  );
  const note = Math.max(0, ...diagram.boxes.map((b) => measured(b.sub, "edge")));
  const w = Math.max(px(PICTURE.width) - 2 * margin, label + note + 3 * pad);
  let y = pictureTop();
  const parts = diagram.boxes.map((box, beat): PicturePart => {
    const h = px(L.height);
    const x = margin;
    const cy = y + h / 2;
    const part: PicturePart = {
      id: box.id,
      beat,
      box: { x, y, w, h },
      role: reader && !prominent(box) ? undefined : roleOf(box),
      tone: reader && !prominent(box) ? "paper" : roleOf(box) ? "role" : "ground",
      weight: reader
        ? prominent(box)
          ? READER_LOOK.parts.box.focus
          : READER_LOOK.parts.box.stroke
        : prominent(box)
          ? PICTURE.primary
          : PICTURE.stroke,
      glyph: iconAt(box, x + pad + px(22), cy),
      words: [
        { text: box.name, x: x + pad + (box.icon ? px(56) : 0), cy, style: "name" },
        ...(box.sub
          ? [{ text: box.sub, x: x + w - pad, cy, style: "edge", align: "end" } as const]
          : []),
      ],
    };
    y += h + px(L.gap);
    return part;
  });
  return picture(diagram, w + 2 * margin, y + margin - px(L.gap), parts, parts.length);
}

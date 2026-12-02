/**
 * 試す図の舞台 (#3593) の再生の部品の操作。
 *
 * 図の下の帯 (`form[data-dragon="ask"]`) に、選ぶ欄 (`select[data-field]`) と押す釦 (`button[data-dragon="press"]`) を並べる。
 * `keep` の釦の図は「やり直す」の釦 (`button[data-dragon="reset"]`) も並べる。
 * 押すと、選んだ値で成り立つ行だけを段にして (`pressSteps`) 再生の部品へ渡し、足した最初の段から流す。
 * `keep` の無い図は押すたびに最初の段の後ろを差し替え、値を選び直すと最初の段だけに戻す。
 * `keep` の図は押すたびに段を積み、やり直す釦で最初の段だけに戻して選ぶ欄を初めの値に戻す。
 * 選んだ値は再生の部品の今の原本と、この部品の中だけに持ち、どこにも保存しない。
 * 見た目は試す図の操作の見た目 (`try-player.ts` の `ensureTryCss`) を使い、押す釦だけを図の色で塗る。
 */
import { textWidth } from "./layout/measure";
import { TRY_LOOK } from "./look/try";
import { LOOK, TYPE } from "./look/values";
import type { DiagramModel, Step } from "./schema";
import { keepApart, labelOf, nextRound, type Picks, pressSteps, type StageSpec, startPicks, waitingStep } from "./stage";
import { ensureTryCss, type TryControls } from "./try-player";
import type { Styles } from "./adopt-css";
import { TRY_TEXT } from "./try-text";
import type { NotationLang } from "./words";

const px = (v: number): string => `${v}px`;

const stageCss = (): string => {
  const tint = `var(--c-${TRY_LOOK.color.part})`;
  return `.dg-ask[data-stage] .dg-act[data-dragon="press"]{border-color:${tint};background:${tint};color:var(--on-c)}`;
};

/** 押す釦を図の色で塗る。操作を置く時に 1 度だけ入れる。口`styles`を渡された時は口で図を置いた所の根へ入れる (#3695) */
function ensureStageCss(doc: Document, styles: Styles | undefined): void {
  if (styles) return styles.adopt("dragon-stage-css", stageCss());
  if (doc.getElementById("dragon-stage-css")) return;
  const style = doc.createElement("style");
  style.id = "dragon-stage-css";
  style.textContent = stageCss();
  doc.head.appendChild(style);
}

/**
 * 舞台の操作を作る。`model` は舞台を持つ試す図の描く形。
 * `set` は今の原本の段を全て差し替えて描き直し、`from` を渡した時はその段から流して最後の段の止め絵で止め、渡さない時は最後の段の止め絵で止める。描き直せた時に真を返す
 */
export function mountStageControls(
  doc: Document,
  styles: Styles | undefined,
  model: DiagramModel,
  lang: NotationLang,
  set: (steps: Step[], from?: number) => boolean,
): TryControls {
  ensureTryCss(doc, styles);
  ensureStageCss(doc, styles);
  const spec = model.try?.stage;
  if (spec === undefined) throw new Error("mountStageControls は舞台を持つ試す図にだけ置く");
  const words = TRY_TEXT[lang];
  let picks: Picks = startPicks(spec);
  let steps: Step[] = [waitingStep(spec, picks)];

  const tools = doc.createElement("div");
  tools.className = "dg-try";
  tools.setAttribute("lang", lang);
  const form = doc.createElement("form");
  form.className = "dg-ask";
  form.dataset.dragon = "ask";
  form.dataset.stage = "";
  form.setAttribute("aria-label", model.title);
  const row = doc.createElement("div");
  row.className = "dg-ask-row";
  const selects = new Map<string, HTMLSelectElement>();
  const A = LOOK.player.ask;
  for (const pick of spec.picks) {
    const box = doc.createElement("label");
    box.className = "dg-field";
    const caption = doc.createElement("span");
    caption.className = "dg-fl";
    caption.textContent = pick.field;
    const select = doc.createElement("select");
    select.className = "dg-in";
    select.dataset.field = pick.field;
    for (const value of pick.values) {
      const option = doc.createElement("option");
      option.value = value.value;
      option.textContent = labelOf(spec, pick.field, value.value);
      select.append(option);
    }
    // 一番長い候補の字と余白と矢印と縁が収まる幅を、欄の幅の下限にする (`try-player.ts` の選ぶ欄と同じ決め方)
    const longest = Math.max(0, ...pick.values.map((v) => textWidth(labelOf(spec, pick.field, v.value), TYPE.askInput)));
    const least = Math.ceil(Math.max(longest + 2 * A.inset + A.arrow + 2 * LOOK.stroke.hair, textWidth(pick.field, TYPE.askLabel)));
    box.style.setProperty("--dg-field-min", px(least));
    const caret = doc.createElement("span");
    caret.className = "dg-caret";
    caret.setAttribute("aria-hidden", "true");
    box.append(caption, select, caret);
    row.append(box);
    selects.set(pick.field, select);
  }
  const button = (role: string, text: string, type: "submit" | "button"): HTMLButtonElement => {
    const b = doc.createElement("button");
    b.type = type;
    b.className = "dg-act";
    b.dataset.dragon = role;
    b.textContent = text;
    return b;
  };
  row.append(button("press", spec.press.text, "submit"));
  if (spec.press.keep) row.append(button("reset", words.tryReset, "button"));
  form.append(row);
  const reason = doc.createElement("p");
  reason.className = "dg-why";
  reason.dataset.dragon = "reason";
  reason.setAttribute("aria-live", "polite");
  tools.append(form, reason);
  const layer = doc.createElement("div");
  layer.className = "dg-ats";

  /** 選ぶ欄に今の値を出す */
  const sync = (): void => {
    for (const [field, select] of selects) select.value = picks[field] ?? "";
  };
  sync();

  /** 段を差し替える。描き直せた時だけ手元の段も替える */
  const replace = (next: Step[], from?: number): void => {
    reason.textContent = "";
    if (set(next, from)) steps = next;
  };

  const onChange = (event: Event): void => {
    const select = event.target as HTMLSelectElement | null;
    const field = select?.dataset.field;
    if (!select || field === undefined) return;
    picks = keepApart(spec, { ...picks, [field]: select.value }, field);
    sync();
    if (!spec.press.keep) replace([waitingStep(spec, picks)]);
  };
  const onSubmit = (event: Event): void => {
    event.preventDefault();
    const base = spec.press.keep ? steps : [waitingStep(spec, picks)];
    const added = pressSteps(spec, picks, nextRound(base));
    replace([...base, ...added], base.length);
  };
  const onClick = (event: Event): void => {
    const target = (event.target as Element | null)?.closest?.('button[data-dragon="reset"]');
    if (!target) return;
    picks = startPicks(spec);
    sync();
    replace([waitingStep(spec, picks)]);
  };
  form.addEventListener("change", onChange);
  form.addEventListener("submit", onSubmit);
  form.addEventListener("click", onClick);

  return {
    tools,
    layer,
    update: () => {},
    arrange: () => {},
    fit: () => {},
    mark: () => {},
    pick: () => {},
    refuse: (message) => {
      reason.textContent = message;
    },
    destroy: () => {
      form.removeEventListener("change", onChange);
      form.removeEventListener("submit", onSubmit);
      form.removeEventListener("click", onClick);
      tools.remove();
      layer.remove();
    },
  };
}

/** 書き出した頁で舞台の操作と図が出しうる字。舞台の欄の全ての字と、選ぶ値の見せる字と、操作と台帳の字 */
export function stageTexts(spec: StageSpec, lang: NotationLang): string[] {
  const w = TRY_TEXT[lang];
  const out: string[] = [];
  const walk = (value: unknown): void => {
    if (typeof value === "string") out.push(value);
    else if (Array.isArray(value)) for (const v of value) walk(v);
    else if (typeof value === "object" && value !== null) for (const v of Object.values(value)) walk(v);
  };
  walk(spec);
  return [...out, w.tryReset, w.tryMoreRows(0), "0123456789、, "];
}

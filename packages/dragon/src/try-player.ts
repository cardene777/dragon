/**
 * 試す図 (`try`、#3337) の再生の部品の操作。
 *
 * 再生の部品 (`player.ts`) は試す図を、書き手の最初の段だけを持つ原本 (今の原本) で描き、この file の操作を図の下と図の上に置く。
 * 図の下の入力の帯 (`form[data-dragon="ask"]`) には、欄ごとの入力と送る釦と、置き場 (`at`) を書かない釦 (`press`) を並べる。
 * 選択肢を持たない文字の欄は `TYPED_MOST` 字までしか打てず、図は打った名前を切らずに出す (#3458)。
 * 置き場を書いた釦は図の上のその部品の題の右に置き、寄って追う図か、帯の中身の幅が `LOOK.player.narrow` より狭い時は帯へ移す。
 * 空の待ち行列から取り出す釦と、満杯の待ち行列へ送る送る釦は押せなくし、押せない訳を `[data-dragon="reason"]` に出す。
 * 送る先の待ち行列が `accept` に書いていない名前を入れた送る釦と、2 つ以上の待ち行列のどれかが `take` 件に満たない釦も同じく押せなくする (#3453)。
 * 網の節の関門 (#3476) で止まる値は待ち行列に入らないので、送る先が満杯か受け入れないかを問わずに送れる。止まった段の本文は止まった節とエラーの名前を書く。
 * 機械の列が `edit` を持つ時、ブロックの中のチップを押すと書き換える欄 (`form[data-dragon="edit"]`) を出す。
 * 送る、押す、書き換えるたびに、記法と同じ出来事を 1 つ持つ段を渡した言葉の題と本文で作り、再生の部品へ渡す。
 * 押せるかと訳は今の原本の最後の段の状態 (`layout.states`) から読む。読み手の値はどこにも保存しない。
 * 操作の要素は描き直しても作り直さず、押した物は帯と図の上の層の 2 か所で受けるので、釦を移しても受け方は変わらない。
 * この file は試す図の描く部品と同じ塊 (`kinds/try.ts`) に入り、軽い入口では試す図を読んだ時に届く。
 * 再生の部品は試す図を描けた後にだけ操作を置くので、操作を置く時には塊が届いている。見た目は操作を置く時に頁へ 1 度だけ入れる。
 */
import { pressSpot } from "./blocks/press/draw";
import type { TryLayout } from "./kinds/try/layout";
import { textWidth } from "./layout/measure";
import { TRY_LOOK } from "./look/try";
import { LOOK, TYPE } from "./look/values";
import { cssFont as font } from "./render/parts";
import type { DiagramModel, Step, TryPart } from "./schema";
import {
  accepts,
  askFields,
  fromsOf,
  intoOf,
  numberOf,
  rootOf,
  shiftOutcome,
  stopOf,
  tickMost,
  tidyAmount,
  treeHashes,
  type TryState,
} from "./try-state";
import { TRY_TEXT } from "./try-text";
import type { NotationLang } from "./words";

type Part<T extends TryPart["type"]> = Extract<TryPart, { type: T }>;
/** 入力の帯と書き換えの欄。選択肢を持つ欄は選ぶ欄、持たない欄は文字の欄 (#3422) */
type FieldInput = HTMLInputElement | HTMLSelectElement;

const px = (v: number): string => `${v}px`;
const percent = (v: number): string => `${v * 100}%`;

/** チップの名前に使える字。原本はチップを名札で名指すので、名札に使えない字 (空白、`[`、`]`、`「`、`」`、`=`、`:`) を断る */
const NAME = /^[^\s[\]「」=:]+$/u;

/** 文字の欄に打てる字数。図はチップの名前を切らずに出すので、読み手が打つ値をここで限る (#3458) */
const TYPED_MOST = 12;

/** 入力の帯と書き換える欄と、図の上の釦の見た目。操作を置く時に頁へ 1 度だけ入れる */
function tryCss(): string {
  const P = LOOK.player;
  const A = P.ask;
  const hair = px(LOOK.stroke.hair);
  // 送る釦と決める釦と入力の縁は、図のチップとブロックと同じ色で塗る
  const tint = `var(--c-${TRY_LOOK.color.part})`;
  return [
    `.dg-try{display:flex;flex-direction:column;gap:${px(P.gap / 2)}}`,
    `.dg-ask{container:dg-ask/inline-size;margin:0;padding:${px(A.pad)};border:${hair} solid var(--hair);border-radius:${px(P.radius)};background:var(--sunk)}`,
    ".dg-ask[hidden]{display:none}",
    `.dg-ask-row{display:flex;flex-wrap:wrap;align-items:flex-end;gap:${px(P.gap)}}`,
    // 選ぶ欄は一番長い候補が収まる幅 (--dg-field-min) より縮めず、1 行に入らない欄は次の行へ送る (#3485)。打つ欄は今どおり縮める。
    // 次の行へ送った欄 (data-wrap) は伸ばさず、1 行目の欄だけが伸びて行を埋める (#3492)
    `.dg-field{position:relative;display:flex;flex-direction:column;gap:${px(A.label)};flex:1 1 ${px(A.field)};min-width:var(--dg-field-min,0px)}`,
    ".dg-field[data-wrap]{flex-grow:0}",
    `.dg-fl{${font(TYPE.askLabel)};color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`,
    `.dg-in{box-sizing:border-box;width:100%;height:${px(P.touch)};margin:0;padding:0 ${px(A.inset)};border:${hair} solid var(--line);border-radius:${px(A.radius)};background:var(--surf);color:var(--ink);${font(TYPE.askInput)}}`,
    `.dg-in:focus{outline:${hair} solid ${tint};border-color:${tint}}`,
    // 選ぶ欄はブラウザの矢印を描かず、右に矢印の場所を空けて、dragon が描く矢印 (.dg-caret) を右の縁から字と同じ余白で置く (#3492)
    `select.dg-in{appearance:none;-webkit-appearance:none;padding-right:${px(A.inset + A.arrow)}}`,
    `.dg-caret{position:absolute;right:${px(A.inset + LOOK.stroke.hair)};bottom:${px((P.touch - A.caret.h) / 2)};width:${px(A.caret.w)};height:${px(A.caret.h)};margin:0;padding:0;border:0;color:var(--mute);pointer-events:none}`,
    // 矢印の山形は、対角が矢印の幅になる正方形の右と下の縁を 45 度回して描く (#3499)。左右の角が枠の左右の端に、下の角が枠の下の端に来る
    `.dg-caret::before{content:"";position:absolute;left:50%;top:${px(A.caret.h - A.caret.w / 2)};width:${px(A.caret.w / Math.SQRT2)};height:${px(A.caret.w / Math.SQRT2)};box-sizing:border-box;border-right:${px(A.caret.line)} solid currentColor;border-bottom:${px(A.caret.line)} solid currentColor;transform:translate(-50%,-50%) rotate(45deg)}`,
    `.dg-act{box-sizing:border-box;flex:none;min-width:${px(P.touch)};min-height:${px(P.touch)};margin:0;padding:0 ${px(A.side)} .14em;border:${hair} solid var(--line);border-radius:${px(A.radius)};background:var(--surf);color:var(--ink);${font(TYPE.button)};cursor:pointer}`,
    `.dg-act:focus-visible{outline:${px(P.focus)} solid var(--c-blue);outline-offset:${px(P.focus)}}`,
    `.dg-act:is([data-dragon="send"],[data-dragon="apply"]){border-color:${tint};background:${tint};color:var(--on-c)}`,
    `.dg-act:disabled{opacity:${A.dim};cursor:not-allowed}`,
    `.dg-why{margin:0;${font(TYPE.askReason)};color:var(--t-amber);white-space:pre-line}`,
    ".dg-why:empty{display:none}",
    // 図の上の釦の層は図 (SVG) と同じ所と大きさに置き、釦の位置を図の寸法の割合で決める。層は図のチップへの押下を遮らない
    ".dg-player[data-try] .dg-frame{position:relative}",
    // 段の説明は図のすぐ下の結果の 1 行として、送った結果の色で地と左の縁を塗る (#3536)。色分けの無い段も同じ余白を取り、段を送っても高さが変わらない
    `.dg-player[data-try] .dg-say{padding:${px(A.result.padY)} ${px(A.result.padX)};border-radius:${px(P.radius)};background:var(--sunk)}`,
    // 試す図の説明の箱は全ての段の写しを重ねず、今の段の中身の高さにする。説明の文は 2 行分を高さの下限にし、段を送った時の帯の跳ねを抑える (#3536)
    ".dg-player[data-try] .dg-room{display:none}",
    `.dg-player[data-try] .dg-tb{min-height:${A.result.lines * LOOK.player.bodyLine}em;min-height:${A.result.lines}lh}`,
    ...(
      [
        ["ok", TRY_LOOK.color.part],
        ["ng", TRY_LOOK.color.stop],
        ["warn", TRY_LOOK.color.broken],
      ] as const
    ).map(([tone, color]) => `.dg-player[data-try] .dg-say[data-tone="${tone}"]{background:color-mix(in srgb,var(--c-${color}) ${A.result.tint}%,var(--surf));box-shadow:inset ${px(A.result.edge)} 0 0 var(--c-${color})}`),
    `.dg-player[data-try] .dg-say[data-tone="none"]{box-shadow:inset ${px(A.result.edge)} 0 0 var(--mute)}`,
    ".dg-ats{position:absolute;left:0;top:0;pointer-events:none}",
    `.dg-ats .dg-act{position:absolute;min-height:${px(P.button)};height:${px(P.button)};transform:translateY(-50%);pointer-events:auto;white-space:nowrap}`,
    `@media (pointer: coarse){.dg-ats .dg-act{min-height:${px(P.touch)};height:${px(P.touch)}}}`,
    ".dg-player [data-chip][data-editable]{cursor:pointer}",
    // 狭い帯 (携帯の幅) では欄と釦を 2 列の升に並べ、どれも帯の幅に収める
    `@container dg-ask (width < ${px(P.narrow)}){.dg-ask-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:end}.dg-field{min-width:0;max-width:none}.dg-act{width:100%;min-width:0}}`,
    // 角を落とす色味は、帯と入力と釦の角を丸めない (#3344)
    '.dg-player[data-corner="cut"] :is(.dg-ask,.dg-in,.dg-act){border-radius:0}',
  ].join("");
}

/** 見た目を頁に入れる。再生の部品の見た目 (`dragon-player-css`) の後ろに置く */
function ensureTryCss(doc: Document): void {
  if (doc.getElementById("dragon-try-css")) return;
  const style = doc.createElement("style");
  style.id = "dragon-try-css";
  style.textContent = tryCss();
  doc.head.appendChild(style);
}

/** 書き出した頁で試す図の操作が出しうる字。字の file に残す */
export function tryTexts(model: DiagramModel, lang: NotationLang): string[] {
  const w = TRY_TEXT[lang];
  const parts = model.try?.parts ?? [];
  return [
    ...parts.map((p) => p.id),
    ...askFields(parts),
    "0123456789",
    w.trySend,
    w.tryApply,
    w.tryClose,
    w.tryBlank,
    w.tryBlankEdit,
    w.tryFull("", 0),
    w.tryEmpty("", ""),
    // 待ち行列の accept と、2 つ以上の待ち行列から集める釦 (#3453) の、押せない訳と押した段の本文
    ...(parts.some((p) => p.type === "queue" && p.accept !== undefined) ? [w.tryRefused("", "")] : []),
    ...(parts.some((p) => p.type === "press" && fromsOf(p).length > 1)
      ? [w.tryShort("", "", 0), w.tryGatheredBody(1, ["", ""], 0), w.tryGatheredBody(2, ["", ""], 0), w.tryGatheredRecordBody(1, ["", ""], "", 0), w.tryGatheredRecordBody(2, ["", ""], "", 0)]
      : []),
    // 網の節の関門 (#3476) の、止まった記録の字と止まった段の本文
    ...(model.try?.checks ?? []).flatMap((c) => [c.node, c.no, w.tryStoppedAt(c.node), w.tryStoppedBody("", c.node, c.no), c.retry ? w.tryRetry : w.tryResend]),
    // 状態の部品 (#3536) の、状態の名前と移り先の無い記録の字と、読み手が送った段の本文
    ...parts.flatMap((p) =>
      p.type === "shift"
        ? [
            w.tryNoMove,
            w.tryResend,
            w.tryLockWait,
            ...Object.values(parts.find((x): x is Part<"ask"> => x.type === "ask")?.choices ?? {}).flat().map((name) => w.tryLockBy(name)),
            ...model.boxes.flatMap((b) => [b.id, b.name, w.tryStoppedAt(b.id), w.tryMovedBody("", p.id, b.id, ""), w.tryNoMoveBody("", b.id, ""), w.tryShiftStoppedBody("", b.id, "")]),
            ...(model.state?.paths ?? []).flatMap((path) => (path.label === undefined ? [] : [path.label])),
          ]
        : [],
    ),
    // 時間軸の部品と木の部品 (#3536) の、目盛りと量と hash の字と、読み手が足す段の題と本文と、選ぶ欄の値 (書き換えた葉の中身に出る)
    ...parts.flatMap((p) =>
      p.type === "tick"
        ? [
            ...Array.from({ length: p.count }, (_, n) => w.tryTickLabel(n, p.unit)),
            w.tryTickAmount(tickMost(p), tickMost(p)),
            w.tryTickAt(""),
            p.no,
            w.tryRetry,
            w.tryWaitedBody(p.id, "", 0),
            w.tryBoughtBody(p.id, 0, 0),
            w.tryTickNow(""),
            w.tryTickCap,
            w.tryTickCost(0),
            w.tryTickPaidBody("", 0, p.id, 0),
            w.tryTickRefusedBody("", 0, p.id, 0, p.no),
            w.tryTickEnd(p.id, ""),
          ]
        : p.type === "hash"
          ? [
              "0123456789abcdef",
              ...p.nodes.flatMap((n) => [n.id, ...n.of]),
              w.tryLeafEdited(""),
              w.tryRootDiffers,
              w.tryResend,
              w.tryFirstRoot,
              w.tryRootSame(""),
              w.tryRootOther(""),
              w.tryRootNow,
              w.tryUnchanged,
              w.tryLeafBody("", "", true),
              w.tryLeafBody("", "", false),
            ]
          : [],
    ),
    ...(parts.some((p) => p.type === "tick" || p.type === "hash")
      ? Object.values(parts.find((p): p is Part<"ask"> => p.type === "ask")?.choices ?? {}).flat()
      : []),
    w.tryBadName(""),
    w.tryEditField("", ""),
    w.trySent(""),
    w.trySentBody("", "", ""),
    w.trySentBody("", ""),
    w.tryPressed(""),
    w.tryPressedBody(1, "", 0),
    w.tryPressedBody(2, "", 0),
    // 記録の列 (#3441) の、読み手が足す記録の番号と印と、押した段の本文
    ...parts.flatMap((p) =>
      p.type === "log"
        ? [w.tryRecord(0), w.tryFoldedRecords(1), w.tryFoldedRecords(2), w.tryPressedRecordBody(1, "", "", 0), w.tryPressedRecordBody(2, "", "", 0), ...(p.all ? [p.all.yes, p.all.no] : [])]
        : [],
    ),
    w.tryEdited("", ""),
    w.tryEditedBody("", "", ""),
  ];
}

export interface TryControls {
  /** 図の下に置く帯。入力の帯と、開いている間の書き換える欄と、押せない訳を持つ */
  readonly tools: HTMLElement;
  /** 図の上に置く釦の層。図の枠の中に置く */
  readonly layer: HTMLElement;
  /** 今の原本を描いた置き場所で、押せるかと押せない訳と、図の上の釦の位置を決め直す */
  update(layout: TryLayout): void;
  /** 置き場を書いた釦を図の上と帯のどちらに置くかを選ぶ。`fallback` は帯の幅を測れない時に使う幅 */
  arrange(view: string, fallback: number): void;
  /** 図の上の釦の層を、図 (SVG) と同じ所と大きさにする */
  fit(frame: HTMLElement, svg: SVGSVGElement): void;
  /** 段 `step` の図で、書き換えられるチップ (ブロックの中のチップ) に印を付ける */
  mark(svg: SVGSVGElement, step: number): void;
  /** 図のチップ `item` を押した。段 `step` でブロックの中に居るチップなら書き換える欄を出す */
  pick(item: string, step: number): void;
  /** 段を足せなかった訳を出す */
  refuse(message: string): void;
  destroy(): void;
}

/**
 * 試す図の操作を作る。`model` は今の原本を描いた形、`layout` はその置き場所。
 * `add` は読み手の操作で作った段を受け取り、今の原本に足して描き直せた時に真を返す
 */
export function mountTryControls(
  doc: Document,
  model: DiagramModel,
  layout: TryLayout,
  lang: NotationLang,
  add: (step: Step) => boolean,
): TryControls {
  ensureTryCss(doc);
  const words = TRY_TEXT[lang];
  const parts = model.try?.parts ?? [];
  const ask = parts.find((p): p is Part<"ask"> => p.type === "ask");
  const presses = parts.filter((p): p is Part<"press"> => p.type === "press");
  /** 機械の列ごとの、読み手が書き換えられる欄 */
  const edits = new Map(
    parts.flatMap((p) =>
      p.type === "chain" && p.edit !== undefined ? [[p.id, p.edit] as const] : [],
    ),
  );
  const fields = askFields(parts);
  /** 送る先を受け入れる名前で限る待ち行列が在るか (#3453)。在れば、名前の欄を打ち直すたびに送れるかを決め直す */
  const limited = parts.some((p) => p.type === "queue" && p.accept !== undefined);
  /** 網の節の関門 (#3476) と、関門を置く入力の帯の網。関門を持つ図は、どの欄を打ち直しても送れるかを決め直す */
  const checks = model.try?.checks ?? [];
  const via = parts.find((p): p is Part<"route"> => p.type === "route" && p.id === ask?.via);
  /** 名札 `id` の時間軸の部品と木の部品 (#3536) */
  const tickOf = (id: string): Part<"tick"> | undefined => parts.find((p): p is Part<"tick"> => p.type === "tick" && p.id === id);
  const treeOf = (id: string): Part<"hash"> | undefined => parts.find((p): p is Part<"hash"> => p.type === "hash" && p.id === id);
  let current = layout;
  /** 押した時の断り (空の欄など)。次に描き直すか打ち込むまで出す */
  let notice = "";
  /** 押せない釦の訳 */
  let blocked: string[] = [];
  /** 置き場を書いた釦を図の上に置いているか */
  let over = false;

  const button = (role: string, text: string, type: "submit" | "button"): HTMLButtonElement => {
    const b = doc.createElement("button");
    b.type = type;
    b.className = "dg-act";
    b.dataset.dragon = role;
    b.textContent = text;
    return b;
  };
  /**
   * 選ぶ欄の右に置く下向きの矢印 (#3492)。見た目だけの印で、押した時は下の選ぶ欄が開く。
   * 形は CSS (`.dg-caret::before`) が描き、svg を使わない。図を置いた頁が svg に当てる幅や高さの規則で膨らまない (#3499)
   */
  const caret = (): HTMLSpanElement => {
    const mark = doc.createElement("span");
    mark.className = "dg-caret";
    mark.setAttribute("aria-hidden", "true");
    return mark;
  };
  /** 欄ごとの選択肢 (#3422)。選択肢を持つ欄は打たせず選ばせる */
  const choices = ask?.choices ?? {};
  /**
   * 欄 `name` の札と欄。選択肢を持つ欄は選択肢を書いた順に並べた選ぶ欄で、`value` が選択肢に無ければ最初の選択肢を選ぶ。
   * 選択肢を持たない欄は `TYPED_MOST` 字まで打てる文字の欄
   */
  const field = (name: string, label: string, value = ""): { label: HTMLLabelElement; input: FieldInput } => {
    const box = doc.createElement("label");
    box.className = "dg-field";
    const caption = doc.createElement("span");
    caption.className = "dg-fl";
    caption.textContent = label;
    const options = choices[name];
    let input: FieldInput;
    if (options) {
      const select = doc.createElement("select");
      for (const option of options) {
        const o = doc.createElement("option");
        o.value = option;
        o.textContent = option;
        select.append(o);
      }
      select.value = options.includes(value) ? value : (options[0] ?? "");
      // 一番長い候補の字と左右の余白と矢印と縁が収まる幅を、欄の幅の下限にする (#3485)。選んだ値の字を欄の幅で切らない。
      // 欄の名前の字の幅も下回らないので、次の行へ送って伸ばさない欄でも名前を「…」で切らない (#3492)
      const A = LOOK.player.ask;
      const longest = Math.max(0, ...options.map((option) => textWidth(option, TYPE.askInput)));
      const least = Math.ceil(Math.max(longest + 2 * A.inset + A.arrow + 2 * LOOK.stroke.hair, textWidth(label, TYPE.askLabel)));
      box.style.setProperty("--dg-field-min", px(least));
      input = select;
    } else {
      const text = doc.createElement("input");
      text.type = "text";
      text.autocomplete = "off";
      text.maxLength = TYPED_MOST;
      text.value = value;
      input = text;
    }
    input.className = "dg-in";
    input.dataset.field = name;
    box.append(caption, input);
    if (options) box.append(caret());
    return { label: box, input };
  };

  const tools = doc.createElement("div");
  tools.className = "dg-try";
  // 置いた頁の言葉と違っても、釦の字と押せない訳を渡した言葉の声で読ませる
  tools.setAttribute("lang", lang);
  const form = doc.createElement("form");
  form.className = "dg-ask";
  form.dataset.dragon = "ask";
  form.noValidate = true;
  form.setAttribute("aria-label", words.tryAsk);
  const row = doc.createElement("div");
  row.className = "dg-ask-row";
  form.append(row);
  const inputs = ask ? fields.map((name) => field(name, name)) : [];
  const send = ask ? button("send", words.trySend, "submit") : undefined;
  const pressed = new Map(
    presses.map((p) => {
      const b = button("press", p.id, "button");
      b.dataset.press = p.id;
      if (p.at !== undefined) b.dataset.at = p.at;
      return [p.id, b] as const;
    }),
  );
  row.append(...inputs.map((i) => i.label), ...(send ? [send] : []));
  const reason = doc.createElement("p");
  reason.className = "dg-why";
  reason.dataset.dragon = "reason";
  reason.setAttribute("aria-live", "polite");
  tools.append(form, reason);
  const layer = doc.createElement("div");
  layer.className = "dg-ats";
  let editor:
    { form: HTMLFormElement; input: FieldInput; item: string; field: string } | undefined;

  const lastState = (): TryState | undefined => current.states[current.states.length - 1];
  const say = (): void => {
    reason.textContent = [notice, ...blocked].filter((t) => t !== "").join("\n");
  };
  const refuse = (message: string): void => {
    notice = message;
    say();
  };

  /** 釦を置く図の上の所。図の上に置かない釦 (置き場を書かない釦、題を持たない部品に置く釦、帯へ移した釦) は `undefined` */
  const spotFor = (p: Part<"press">): { x: number; y: number } | undefined =>
    over && p.at !== undefined ? pressSpot(current, p.at) : undefined;
  /** 図の上の釦を、置き場の部品の題の右に置く。置き場所は描き直すと変わりうるので、描き直すたびに決め直す */
  const position = (): void => {
    for (const p of presses) {
      const b = pressed.get(p.id) as HTMLButtonElement;
      const spot = spotFor(p);
      if (spot) {
        b.style.left = `calc(${percent(spot.x / current.width)} + ${px(LOOK.player.ask.at)})`;
        b.style.top = percent(spot.y / current.height);
      } else {
        b.style.removeProperty("left");
        b.style.removeProperty("top");
      }
    }
  };
  /**
   * 釦を書いた順に帯か図の上の層へ並べる。並べる所が変わった時 (幅が変わった時) だけ呼び、
   * 描き直すたびには動かさない。押した釦と打ち込み中の欄から、押したり打ち込んだりする先 (focus) を外さないため
   */
  const move = (): void => {
    for (const p of presses)
      (spotFor(p) ? layer : row).append(pressed.get(p.id) as HTMLButtonElement);
    form.hidden = row.childElementCount === 0;
    position();
    // 釦を帯へ移すと行の並びが変わるので、次の行へ送った欄を決め直す (#3492)
    settle();
  };

  /** 入力の帯の今の値 */
  const typed = (): string[] => inputs.map((i) => i.input.value.trim());
  /** 送る先の待ち行列。`into` に欄を書いた入力の帯は、その欄に今選んでいる値の待ち行列 (#3441) */
  const target = (): string =>
    ask ? intoOf(ask, typed(), (id) => parts.some((p) => p.id === id)) : "";
  /** 今の値のチップが止まる関門 (#3476)。空の欄がある間は決めない */
  const stopped = (values: readonly string[]) =>
    via && values.every((v) => v !== "") ? stopOf(checks, via, fields, values) : undefined;
  const update = (next: TryLayout): void => {
    current = next;
    const last = lastState();
    const reasons: string[] = [];
    if (ask && send) {
      const into = target();
      const most = next.parts.find((p) => p.id === into)?.most ?? Number.POSITIVE_INFINITY;
      // 名前を入れる前は受け入れるかを問わない。空の欄は送る時に断る。関門で止まる値は待ち行列に入らないので、受け入れと満杯を問わない (#3476)
      const name = inputs[0]?.input.value.trim() ?? "";
      const passing = stopped(typed()) === undefined;
      const refused = passing && name !== "" && !accepts(parts.find((p) => p.id === into), name);
      const full = passing && (last?.queues[into]?.length ?? 0) >= most;
      send.disabled = refused || full;
      if (refused) reasons.push(words.tryRefused(into, name));
      if (full) reasons.push(words.tryFull(into, most));
    }
    for (const p of presses) {
      const b = pressed.get(p.id) as HTMLButtonElement;
      // 時刻を進める釦 (#3536) は、時間軸の最後の目盛りより先へ進む時だけ押せない
      const tick = p.from === undefined ? tickOf(p.into) : undefined;
      if (tick) {
        const end = (last?.ticks?.[tick.id]?.at ?? 0) + (p.take ?? 0) > tick.count - 1;
        b.disabled = end;
        if (end) reasons.push(words.tryTickEnd(tick.id, p.id));
        continue;
      }
      const froms = fromsOf(p);
      // 1 つの待ち行列から取り出す釦は 1 件でもあれば押せ、2 つ以上から集める釦はどれにも take 件要る (#3453)
      const need = froms.length > 1 ? (p.take ?? 1) : 1;
      const short = froms.find((id) => (last?.queues[id]?.length ?? 0) < need);
      b.disabled = short !== undefined;
      if (short !== undefined)
        reasons.push((last?.queues[short]?.length ?? 0) === 0 ? words.tryEmpty(short, p.id) : words.tryShort(short, p.id, p.take ?? 1));
    }
    blocked = reasons;
    notice = "";
    say();
    position();
  };

  const closeEdit = (): void => {
    editor?.form.remove();
    editor = undefined;
  };
  const openEdit = (item: string, name: string): void => {
    closeEdit();
    const value = lastState()?.items[item]?.[fields.indexOf(name)] ?? "";
    const editForm = doc.createElement("form");
    editForm.className = "dg-ask";
    editForm.dataset.dragon = "edit";
    editForm.dataset.item = item;
    editForm.noValidate = true;
    editForm.setAttribute("aria-label", words.tryEditForm);
    const editRow = doc.createElement("div");
    editRow.className = "dg-ask-row";
    const box = field(name, words.tryEditField(item, name), value);
    editRow.append(
      box.label,
      button("apply", words.tryApply, "submit"),
      button("close", words.tryClose, "button"),
    );
    editForm.append(editRow);
    tools.insertBefore(editForm, reason);
    editor = { form: editForm, input: box.input, item, field: name };
    box.input.focus();
    // 文字の欄は今の値を選んだ状態にして打ち直させる。選ぶ欄は今の値を選んで開く
    if (box.input.tagName === "INPUT") (box.input as HTMLInputElement).select();
  };

  /**
   * 状態の部品 (#3536) へ送る段の本文。今の状態から、関門で断られるか、移るか、移る道が無くて断られるかを送る前に引いて書く。
   * 状態の部品へ送らない入力の帯は `undefined`
   */
  const shiftBody = (name: string, values: readonly string[]): string | undefined => {
    const shift = parts.find((p): p is Part<"shift"> => p.type === "shift" && p.id === target());
    if (!shift) return undefined;
    const at = lastState()?.shifts?.[shift.id] ?? shift.from;
    const outcome = shiftOutcome(checks, model.state?.paths ?? [], fields, at, values);
    if (outcome.kind === "stop") return words.tryShiftStoppedBody(name, at, outcome.check.no);
    if (outcome.kind === "move") return words.tryMovedBody(name, shift.id, at, outcome.path.to);
    return words.tryNoMoveBody(name, at, outcome.event);
  };
  /**
   * 時間軸の部品 (#3536) へ送る段の本文。今の量と送るチップの費用から、通って量が減るか、量が足りずに断られるかを送る前に引いて書く。
   * 時間軸の部品へ送らない入力の帯と、費用が数でない値は `undefined` (費用が数でない値は送った時に断る)
   */
  const tickBody = (name: string, values: readonly string[]): string | undefined => {
    const tick = tickOf(target());
    const cost = numberOf(values[1] ?? "");
    if (!tick || cost === undefined) return undefined;
    const amount = lastState()?.ticks?.[tick.id]?.amount ?? Math.min(tickMost(tick), tick.from);
    return cost <= amount
      ? words.tryTickPaidBody(name, cost, tick.id, tidyAmount(amount - cost))
      : words.tryTickRefusedBody(name, cost, tick.id, amount, tick.no);
  };
  /** 木の部品 (#3536) の葉 `leaf` を書き換える段の本文。書き換えた後の根の hash が最初の根と同じかを送る前に引いて書く。木の部品へ送らない入力の帯は `undefined` */
  const treeBody = (leaf: string, values: readonly string[]): string | undefined => {
    const tree = treeOf(target());
    const now = tree ? lastState()?.trees?.[tree.id] : undefined;
    if (!tree || !now) return undefined;
    const value = values[1] ?? "";
    return words.tryLeafBody(leaf, value, treeHashes(tree, { ...now.values, [leaf]: value })[rootOf(tree)] === now.first);
  };
  const sendValues = (): void => {
    if (!ask || !send || send.disabled) return;
    const values = typed();
    if (values.some((v) => v === "")) return refuse(words.tryBlank);
    const name = values[0] ?? "";
    if (!NAME.test(name)) return refuse(words.tryBadName(fields[0] ?? ""));
    const stop = stopped(values)?.check;
    const leaf = treeOf(target()) !== undefined;
    add({
      title: leaf ? words.tryLeafEdited(name) : words.trySent(name),
      body:
        shiftBody(name, values) ??
        tickBody(name, values) ??
        treeBody(name, values) ??
        (stop ? words.tryStoppedBody(name, stop.node, stop.no) : words.trySentBody(name, target(), ask.via)),
      events: [{ type: "ask", values }],
    });
  };
  const press = (id: string | undefined): void => {
    const p = presses.find((x) => x.id === id);
    if (!p) return;
    const last = lastState();
    // 時刻を進める釦と買い足す釦 (#3536)。進めた目盛りの字か買い足した量と、その後の量を本文に書く
    const tick = p.from === undefined ? tickOf(p.into) : undefined;
    if (tick) {
      const now = last?.ticks?.[tick.id];
      const take = p.take ?? 0;
      const at = (now?.at ?? 0) + take;
      if (at > tick.count - 1) return;
      const most = tickMost(tick);
      const amount = tidyAmount(Math.min(most, (now?.amount ?? Math.min(most, tick.from)) + tick.gain * take + (p.add ?? 0)));
      add({
        title: words.tryPressed(p.id),
        body:
          take === 0 && p.add !== undefined
            ? words.tryBoughtBody(tick.id, p.add, amount)
            : words.tryWaitedBody(tick.id, words.tryTickLabel(at, tick.unit), amount),
        events: [{ type: "press", press: p.id }],
      });
      return;
    }
    const froms = fromsOf(p);
    const waiting = froms.map((from) => last?.queues[from]?.length ?? 0);
    const records = last?.logs?.[p.into];
    const next = records ? records.length + 1 : (last?.chains[p.into]?.length ?? 0) + 1;
    // 2 つ以上の待ち行列から集める釦は、どの待ち行列にも take 件ある時だけ押せる (#3453)
    if (froms.length > 1) {
      if (waiting.some((n) => n < (p.take ?? 1))) return;
      add({
        title: words.tryPressed(p.id),
        body: records ? words.tryGatheredRecordBody(p.take ?? 1, froms, p.into, next) : words.tryGatheredBody(p.take ?? 1, froms, next),
        events: [{ type: "press", press: p.id }],
      });
      return;
    }
    const from = froms[0] ?? "";
    const count = Math.min(p.take ?? 1, waiting[0] ?? 0);
    if (count === 0) return;
    add({
      title: words.tryPressed(p.id),
      body: records ? words.tryPressedRecordBody(count, from, p.into, next) : words.tryPressedBody(count, from, next),
      events: [{ type: "press", press: p.id }],
    });
  };
  const applyEdit = (): void => {
    if (!editor) return;
    const { item, field: name } = editor;
    const value = editor.input.value.trim();
    if (value === "") return refuse(words.tryBlankEdit);
    const from = lastState()?.items[item]?.[fields.indexOf(name)] ?? "";
    const added = add({
      title: words.tryEdited(item, name),
      body: words.tryEditedBody(name, from, value),
      events: [{ type: "item", item, values: { [name]: value } }],
    });
    if (added) closeEdit();
  };

  // 押した物は帯と図の上の層で受ける。釦を帯と層の間で移しても、描き直しても受け方が変わらない
  const onClick = (event: Event): void => {
    const target = (event.target as Element | null)?.closest?.("button");
    if (!target || target.disabled) return;
    const role = target.getAttribute("data-dragon");
    if (role === "press") press(target.getAttribute("data-press") ?? undefined);
    else if (role === "close") closeEdit();
  };
  const onSubmit = (event: Event): void => {
    event.preventDefault();
    if (event.target === form) sendValues();
    else if (editor && event.target === editor.form) applyEdit();
  };
  const onInput = (event: Event): void => {
    // into に書いた欄を選び直すと送る先の待ち行列が替わるので、送れるかを決め直す (#3441)。
    // 受け入れる名前を限る待ち行列が在る図は、名前の欄を打ち直しても決め直す (#3453)。関門を持つ図は、どの欄を打ち直しても決め直す (#3476)
    const changed = (event.target as HTMLElement | null)?.dataset?.field;
    if (ask && changed !== undefined && (changed === ask.into || (limited && changed === fields[0]) || checks.length > 0)) {
      update(current);
      return;
    }
    if (notice === "") return;
    notice = "";
    say();
  };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && editor?.form.contains(event.target as Node | null)) closeEdit();
  };
  tools.addEventListener("click", onClick);
  tools.addEventListener("submit", onSubmit);
  tools.addEventListener("input", onInput);
  tools.addEventListener("change", onInput);
  tools.addEventListener("keydown", onKey);
  layer.addEventListener("click", onClick);

  /**
   * 帯の 2 行目より下へ送った欄に `data-wrap` を付け、伸ばさない (#3492)。印は伸びる幅だけを変え、どの欄がどの行に入るかは変えないので、
   * 1 度の判定で落ち着く。2 列の升 (細い帯) では行の並びを升が決めるので印を外す。帯の大きさが変わるたびに判定し直す
   */
  const settle = (): void => {
    const boxes = [...row.querySelectorAll<HTMLElement>(":scope > .dg-field")];
    for (const box of boxes) box.removeAttribute("data-wrap");
    const view = doc.defaultView;
    if (boxes.length === 0 || !view || view.getComputedStyle(row).display !== "flex") return;
    const top = boxes[0]?.offsetTop ?? 0;
    for (const box of boxes) if (box.offsetTop > top + 1) box.setAttribute("data-wrap", "");
  };

  move();
  update(layout);

  /** 釦の層を図 (SVG) と同じ所と大きさにする */
  const fitLayer = (frame: HTMLElement, svg: SVGSVGElement): void => {
    const f = frame.getBoundingClientRect();
    const s = svg.getBoundingClientRect();
    layer.style.left = px(s.left - f.left - frame.clientLeft + frame.scrollLeft);
    layer.style.top = px(s.top - f.top - frame.clientTop + frame.scrollTop);
    layer.style.width = px(s.width);
    layer.style.height = px(s.height);
  };
  /**
   * 合わせた図。頁が図の幅だけを替えて縮める時 (見本帳の枠に合わせた倍率など) は枠の大きさが変わらず、
   * 再生の部品は合わせ直さない。図の大きさが替わるたびに層を合わせ直し、元の大きさの層が枠からはみ出さないようにする
   */
  let fitted: { frame: HTMLElement; svg: SVGSVGElement } | undefined;
  const Observer = (doc.defaultView as (Window & { ResizeObserver?: typeof ResizeObserver }) | null)
    ?.ResizeObserver;
  const resized = Observer
    ? new Observer(() => {
        if (fitted) fitLayer(fitted.frame, fitted.svg);
      })
    : undefined;
  /** 入力の帯の行の大きさが変わったら、次の行へ送った欄を決め直す (#3492) */
  const rowResized = Observer ? new Observer(() => settle()) : undefined;
  rowResized?.observe(row);

  return {
    tools,
    layer,
    update,
    arrange: (view, fallback) => {
      const inner = (tools.clientWidth || fallback) - (LOOK.player.ask.pad + LOOK.stroke.hair) * 2;
      const next = view === "fixed" && inner >= LOOK.player.narrow;
      if (next === over) return;
      over = next;
      move();
    },
    fit: (frame, svg) => {
      if (fitted?.svg !== svg) {
        if (fitted) resized?.unobserve(fitted.svg);
        resized?.observe(svg);
      }
      fitted = { frame, svg };
      fitLayer(frame, svg);
    },
    mark: (svg, step) => {
      if (edits.size === 0) return;
      const chains = current.states[step]?.chains ?? {};
      const editable = new Set(
        Object.entries(chains)
          .filter(([id]) => edits.has(id))
          .flatMap(([, blocks]) => blocks.flatMap((b) => b.items)),
      );
      for (const chip of svg.querySelectorAll("[data-chip]"))
        chip.toggleAttribute("data-editable", editable.has(chip.getAttribute("data-chip") ?? ""));
    },
    pick: (item, step) => {
      const chains = current.states[step]?.chains ?? {};
      const chain = Object.entries(chains).find(([, blocks]) =>
        blocks.some((b) => b.items.includes(item)),
      )?.[0];
      const name = chain === undefined ? undefined : edits.get(chain);
      if (name !== undefined) openEdit(item, name);
    },
    refuse,
    destroy: () => {
      resized?.disconnect();
      rowResized?.disconnect();
      tools.removeEventListener("click", onClick);
      tools.removeEventListener("submit", onSubmit);
      tools.removeEventListener("input", onInput);
      tools.removeEventListener("keydown", onKey);
      layer.removeEventListener("click", onClick);
      tools.remove();
      layer.remove();
    },
  };
}

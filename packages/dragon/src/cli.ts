#!/usr/bin/env node
/**
 * `dragon export <図の file>` の命令。原本の JSON (`.json`) か記法 (`.dragon`) を読み、mp4、GIF、HTML、PNG を書き出す。
 * 書き出した file の path を 1 行ずつ出す。
 * md (`.md`) を渡すと、見出しをタブに分けた頁の HTML を md の隣か `--out` のフォルダに 1 つ書き、図の書き出しの設定は断る (#3755)。
 * `dragon embed <HTML の file>` の命令は、頁の script の1行の入口を束ねた script の中身に置き換え、外へ通信しない1 file を書く (#3343)。
 * `dragon check <file>` の命令は、記法を描かずに確かめ、誤りと知らせを `<file>:<行>:<列> <重さ> <文>` の 1 件 1 行で出す (#3455)。
 * 誤りがあれば終わり方 1、知らせだけなら 0 で終わる。`dragon --version` は package の版を出す。
 * `dragon icon <file.svg>` の命令は、書き手が持つ色付きの SVG を、色付きの絵柄の印のブロックの定義の行にして出す (#3633)。
 * `dragon convert <file>` の命令は、記法 (`.dragon`) をHTMLの形の図に、mdの頁を `<dragon-page>` のHTMLの頁に、HTMLをその逆に変えて出す (#3908)。
 * `dragon check` はHTMLのfileも読み、HTMLの形の図の誤りを要素の行と名前で出す。
 * 1 色で塗っていない形と変形と線を持つ要素は、要素を名指して断り、終わり方 1 で終わる。
 * 図に字の重なりがある時は、書き出したうえで重なりを段と文で 1 件 1 行ずつ標準エラーに出し、終わり方は 0 のままにする (#3178)。
 * 重なりは描けない誤りではなく、止めると避けられない重なりを持つ図を書き出せなくなるため。
 *
 * 使い方の文と誤りの文は `--lang` の言葉で出し、無ければ英語で出す (#3003、#3338)。
 * 図の中の字も `--lang` の言葉で描き、無ければ書き出しが図の題と `say` に仮名か漢字があれば日本語、無ければ英語で描く (#3516)。
 * dragon記法の語は英語だけで file から言葉が決まらないため、記法の file も JSON の原本と同じに扱う (#3137)。
 */
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  CHECKED_FILES,
  type CheckedForm,
  checkText,
  isBlocksFile,
  type LayoutCoordinates,
  type Problem,
  problemLine,
  readBlocksFile,
} from "./check";
import { embedPage } from "./export/embed";
import { type ExportFormat, exportDiagram, FORMATS, NoSuchStep } from "./export/index";
import { redrawFile, RedrawRefusal, type RedrawOptions, type RedrawProblem } from "./export/redraw";
import { exportPage } from "./page/export";
import { htmlToNotation, notationToHtml } from "./html-form/convert";
import { htmlToMarkdown, markdownToHtml } from "./html-form/page";
import { PAGE_TAG } from "./html-form/shape";
import { formMessage } from "./html-form/figure";
import { DESIGNS, type DesignName } from "./look/design";
import { PALETTES, type Theme } from "./look/values";
import { iconDefinition, iconNameOf, type SvgIconRefusal, svgIcon } from "./svg-icon";
import { parseNotation } from "./parser";
import { printNotation } from "./printer";
import { printJson, readDiagram } from "./version";
import { notationJsonSchema } from "./notation-json-schema";
import { authoredPath } from "./notation-json";
import { describeOverlap } from "./render/ink";
import { LINE_STYLES, type LineStyle } from "./render/pen-store";
import type { UserBlocks } from "./user-blocks";
import { DEFAULT_LANG, type NotationLang } from "./words";

const REDRAW_OPTIONS = {
  out: { type: "string" },
  palette: { type: "string" },
  design: { type: "string" },
  line: { type: "string" },
  theme: { type: "string" },
  lang: { type: "string" },
} as const;

const OPTIONS = {
  ...REDRAW_OPTIONS,
  width: { type: "string" },
  fps: { type: "string" },
  "gif-fps": { type: "string" },
  format: { type: "string" },
  step: { type: "string" },
  blocks: { type: "string" },
} as const;

/** `dragon embed` の設定 */
const EMBED_OPTIONS = { out: { type: "string" }, lang: { type: "string" } } as const;

/** `dragon check` の設定 */
const CHECK_OPTIONS = {
  json: { type: "boolean" },
  layout: { type: "boolean" },
  design: { type: "string" },
  lang: { type: "string" },
  blocks: { type: "string" },
} as const;

/** `dragon convert` の設定 (#3908) */
const CONVERT_OPTIONS = {
  out: { type: "string" },
  lang: { type: "string" },
  to: { type: "string" },
  "format-version": { type: "string" },
} as const;

/** `dragon icon` の設定 (#3633) */
const ICON_OPTIONS = { name: { type: "string" }, lang: { type: "string" } } as const;

/** package の版。build が入れる (`tsup.config.ts`) */
declare const __DRAGON_VERSION__: string;

type Values = Partial<Record<keyof typeof OPTIONS, string>>;

const THEMES: readonly Theme[] = ["light", "dark"];
/** 色味の名前。使い方の文と `--palette` の値の確かめに使う */
const PALETTE_NAMES = Object.keys(PALETTES).join(" / ");
const DESIGN_NAMES = Object.keys(DESIGNS).join(" / ");
/** 線の描き方の名前。使い方の文と `--line` の値の確かめに使う (#3643) */
const LINE_NAMES = LINE_STYLES.join(" / ");

interface CliText {
  usage: string;
  /** `dragon export <md の file>` の使い方 (#3755) */
  pageUsage: string;
  /** mdを1つか、言葉の違う2つより多く渡した時の余った引数 (#3899) */
  extraPages: (extra: string[]) => string;
  redrawUsage: string;
  redraw: Record<RedrawProblem | "unchanged" | "duplicate-output", string>;
  /** `dragon embed` の使い方 */
  embedUsage: string;
  /** `dragon embed` の誤りの文 */
  embed: {
    extraFiles: (extra: string[]) => string;
    noFile: (path: string) => string;
    unreadable: (path: string, detail: string) => string;
    noEntry: (path: string) => string;
  };
  /** `dragon check` の使い方 */
  checkUsage: string;
  /** `dragon check` が読めない拡張子の file */
  cannotCheck: (path: string) => string;
  /** `dragon check --blocks` か `dragon export --blocks` に渡した定義の file が無い (#3508、#3606) */
  noBlocksFile: (path: string) => string;
  /** `dragon check --blocks` か `dragon export --blocks` に渡した file が足したブロックの定義の file でない (#3508、#3606) */
  notBlocksFile: (path: string) => string;
  /** `dragon --version` の使い方 */
  versionUsage: string;
  /** `dragon convert` の使い方と、変えられない拡張子のfile (#3908) */
  convertUsage: string;
  cannotConvert: (path: string) => string;
  /** `dragon icon` の使い方と誤りの文 (#3633) */
  iconUsage: string;
  icon: {
    noFile: (path: string) => string;
    badName: (name: string) => string;
    refused: (path: string, refusal: SvgIconRefusal) => string;
  };
  unknownOption: (name: string) => string;
  missingValue: (name: string) => string;
  extraFiles: (extra: string[]) => string;
  noFile: (path: string) => string;
  unreadable: (path: string, detail: string) => string;
  badJson: (path: string, detail: string) => string;
  cannotWrite: (path: string, detail: string) => string;
  badValue: (option: string, value: string, allowed: string) => string;
  /** 設定ごとの許す値の言い方 */
  allowed: {
    lang: string;
    theme: string;
    positive: string;
    format: string;
    step: string;
    steps: (count: number) => string;
  };
  /** 字の重なりの 1 行。`step` は 1 から数える */
  overlap: (step: number, text: string) => string;
  /** md の書き出しに渡した、図の書き出しの設定 (#3755) */
  pageOptions: (names: string[]) => string;
}

/** 命令が出す文。英語は日本語の文をそのまま英語にする */
const CLI_TEXT: Record<NotationLang, CliText> = {
  ja: {
    usage: [
      "使い方: dragon export <図のファイル (.json か .dragon)> [設定]",
      "  --out <dir>        書き出す先 (既定は今のフォルダ)",
      "  --width <px>       枠の幅。見せ方を選び、寄って見せる窓の幅になる",
      `  --palette <名前>   色味 (${PALETTE_NAMES})`,
      `  --design <名前>    見た目 (${DESIGN_NAMES})。既定は handwritten`,
      `  --line <名前>      線の描き方 (${LINE_NAMES})。既定は手描き風の pen。まっすぐな線は ruler`,
      "  --theme <明暗>     light か dark",
      "  --lang <言葉>      図の中の文字とコマンドの文の言葉 (ja か en)。書かなければ図の中の文字はタイトルと say の言葉、コマンドの文は en",
      "  --fps <数>         mp4 の1秒のコマの数 (既定 30)",
      "  --gif-fps <数>     GIF の1秒のコマの数 (既定 10)",
      "  --format <形>      書き出す形 (mp4,gif,html,png,svg) を , で区切る (既定 mp4,gif,html,png)",
      "  --step <番号>      png に撮るステップ (1から数える。既定は最後のステップ)",
      "  --blocks <file>    足したブロックの定義のファイルを読み、その定義で図を描いて書き出す",
    ].join("\n"),
    pageUsage: [
      "使い方: dragon export <md のファイル (.md)> [もう一方の言葉の md のファイル (.md)] [設定]",
      "  見出しをページとタブに分けた HTML のページを1つ書く (#はタイトル、##はステップ、###は項目、####と#####はタブ)",
      "  日本語と英語の説明のページ (layout: guide) の md を2つ渡すと、言葉を切り替えて読めるページを1つ書く。ページの名前は先に渡した md から付ける",
      "  --out <dir>        書き出す先 (既定は md のあるフォルダ)",
      "  --lang <言葉>      ページに足す文字とエラーの文の言葉 (ja か en)。既定は md の本文に仮名か漢字があれば ja、なければ en",
    ].join("\n"),
    redrawUsage: [
      "使い方: dragon redraw <HTMLのfile> [HTMLのfile…] [設定]",
      "  書き出したHTMLを今の見た目で描き直す。CDNを読むページはURLのバージョンを替える",
      "  --out <dir>        元のファイルを保ち、指定したフォルダへ同じ名前で書く",
      `  --design <名前>    見た目 (${DESIGN_NAMES})`,
      `  --palette <名前>   色味 (${PALETTE_NAMES})`,
      `  --line <名前>      線の描き方 (${LINE_NAMES})`,
      "  --theme <明暗>     light か dark",
      "  --lang <言葉>      ja か en",
    ].join("\n"),
    redraw: {
      unsupported: "書き出した図もdragonのCDNを読むscriptも見つからない",
      edited: "書き出したHTMLの形と異なり、書き足した内容が失われる可能性がある",
      integrity: "scriptにintegrityがあるため、バージョンを替えられない",
      offline: "元のHTMLにdragon embedを実行し直す",
      json: "中のJSONを読めない",
      "same-file": "--outが元のfileと同じ場所を指している",
      changed: "描き直している間に元のfileが変わった",
      missing: "HTMLのfileが見つからない",
      encoding: "HTMLをUTF-8として読めない",
      unchanged: "変わる所がない",
      "duplicate-output": "同じ名前のfileをすでに書き出した",
    },
    embedUsage: [
      "使い方: dragon embed <HTML の file> [設定]",
      "  --out <file>       書き出すファイル (既定は元のファイルの隣の <名前>.offline.html)",
      "  --lang <言葉>      コマンドの文の言葉 (ja か en)。既定は en",
    ].join("\n"),
    embed: {
      extraFiles: (extra) => `HTML のファイルは1つだけ渡す。余分な引数: ${extra.join(" ")}`,
      noFile: (path) => `HTML のファイルがない: ${path}`,
      unreadable: (path, detail) => `HTML のファイルを読めない: ${path} (${detail})`,
      noEntry: (path) => `入口の1行 (src が dist/cdn/dragon.js で終わる script) がない: ${path}`,
    },
    checkUsage: [
      "使い方: dragon check <記法のファイル (.dragon か .md か .html) か -> [設定]",
      "  --json             エラーと知らせを JSON で出す",
      "  --layout           図を描き、崩れ (番号や線の詰まり、文字を横切る線、文字どうしの重なり、箱の形や図の枠からのはみ出し) もステップごとに知らせる",
      `  --design <名前>    --layout で確かめる見た目 (${DESIGN_NAMES})`,
      "  --blocks <file>    足したブロックの定義のファイルを読み、その定義を図に渡して確かめる",
      "  --lang <言葉>      コマンドの文と、--layout で描く図の中の文字の言葉 (ja か en)。書かなければコマンドの文は en、図の中の文字は書き出しと同じくファイルから決める",
    ].join("\n"),
    cannotCheck: (path) => `確かめられないファイル: ${path} (.dragon か .md か .html のファイルか、標準入力の - を渡す)`,
    noBlocksFile: (path) => `足したブロックの定義のファイルがない: ${path}`,
    notBlocksFile: (path) => `足したブロックの定義のファイルでない: ${path} (注釈の後の最初の行を blocks 1 にする)`,
    versionUsage: "使い方: dragon --version (バージョンを出す)",
    convertUsage: [
      "使い方: dragon convert <ファイル (.dragon か .html か .json か .md)> [設定]",
      "  記法 (.dragon) はHTMLの形の図に、HTMLと JSON は記法に、md のページは <dragon-page> のHTMLのページに変える。<dragon-page> のHTMLは md のページに戻す",
      "  --to <形>          変える先 (html / notation / json)。渡さなければ上の組み合わせで変える",
      "  --out <file>       書き出すファイル (既定は標準出力)",
      "  --lang <言葉>      エラーの文の言葉 (ja か en)。既定は en",
    ].join("\n"),
    cannotConvert: (path) => `変えられないファイル: ${path} (.dragon か .html か .json か .md のファイルを渡す)`,
    iconUsage: [
      "使い方: dragon icon <SVG の file> [設定]",
      "  手元の色付きの SVG を、色付きのアイコンのブロックの定義 (blocks 1 から end まで) にして出す",
      "  --name <+名前>     定義の名前。既定はファイルの名前から作る",
      "  --lang <言葉>      コマンドの文の言葉 (ja か en)。既定は en",
    ].join("\n"),
    icon: {
      noFile: (path) => `SVG のファイルを読めない: ${path}`,
      badName: (name) => `定義の名前 ${name} は + で始め、英小文字で始まり、英小文字と数字と - で書く (+lambda など)`,
      refused: (path, r) => {
        const why =
          r.reason === "not-svg"
            ? "svg の要素がない"
            : r.reason === "no-view"
              ? "svg の要素に表示の枠 (viewBox) か幅と高さがない"
              : r.reason === "empty"
                ? "1色で塗った形が1つもない"
                : r.reason === "unsupported"
                  ? `${r.element} の要素は1色で塗った形でない (グラデーション、模様、画像、切り抜き、文字は変えられない)`
                  : r.reason === "transform"
                    ? `${r.element} の要素が変形 (transform) を持つ。変形を形の座標に直した SVG を渡す`
                    : r.reason === "stroke"
                      ? `${r.element} の要素を線 (stroke) で描いている。線を塗った形に直した SVG を渡す`
                      : r.reason === "color"
                        ? `${r.element} の要素の塗りの色 ${r.value} を16進の色に直せない`
                        : `${r.element} の要素の形が path の文法の文字だけで書けていないか、長すぎる`;
        return `色付きのアイコンに変えられない: ${path} (${why})`;
      },
    },
    unknownOption: (name) => `知らない設定: ${name}`,
    missingValue: (name) => `設定に値がない: ${name}`,
    extraFiles: (extra) => `図のファイルは1つだけ渡す。余分な引数: ${extra.join(" ")}`,
    extraPages: (extra) => `md のファイルは1つか、言葉の違う2つを渡す。余分な引数: ${extra.join(" ")}`,
    noFile: (path) => `図のファイルがない: ${path}`,
    unreadable: (path, detail) => `図のファイルを読めない: ${path} (${detail})`,
    badJson: (path, detail) => `JSON として読めない: ${path} (${detail})`,
    cannotWrite: (path, detail) => `書き出せない: ${path} (${detail})`,
    badValue: (option, value, allowed) => `使えない値: ${option} ${value} (${allowed})`,
    allowed: { lang: "ja か en", theme: "light か dark", positive: "0より大きい数", format: `${FORMATS.join(" / ")} を , で区切る`, step: "1以上の整数", steps: (count) => `図のステップは1から ${count}` },
    overlap: (step, text) => `ステップ${step}: ${text}`,
    pageOptions: (names) => `md の書き出しは --out と --lang だけを受ける。使えない設定: ${names.join(" ")}`,
  },
  en: {
    usage: [
      "Usage: dragon export <diagram file (.json or .dragon)> [options]",
      "  --out <dir>        Where to write (default: the current dir)",
      "  --width <px>       Frame width. Picks the view and sets the window width when following",
      `  --palette <name>   Colors (${PALETTE_NAMES})`,
      `  --design <name>    Appearance (${DESIGN_NAMES}). Defaults to handwritten`,
      `  --line <name>      How lines are drawn (${LINE_NAMES}). Defaults to pen. Use ruler for straight lines`,
      "  --theme <mode>     light or dark",
      "  --lang <lang>      Language of the diagram text and command messages (ja or en). Without it, the diagram text follows the title and say lines, and messages are in en",
      "  --fps <n>          Frames per second of the mp4 (default 30)",
      "  --gif-fps <n>      Frames per second of the GIF (default 10)",
      "  --format <list>    Formats to write (mp4,gif,html,png,svg), separated by , (default mp4,gif,html,png)",
      "  --step <n>         Step the png shows (counted from 1, default: the last step)",
      "  --blocks <file>    Read the block definitions in this file and draw the diagram with them",
    ].join("\n"),
    pageUsage: [
      "Usage: dragon export <md file (.md)> [md file in the other language (.md)] [options]",
      "  Writes one HTML page with the headings split into pages and tabs (# title, ## group, ### item, #### and ##### tabs)",
      "  Given a Japanese and an English guide page (layout: guide), writes one page that switches between them, named after the first md",
      "  --out <dir>        Where to write (default: the dir of the md)",
      "  --lang <lang>      Language of the words the page adds and of the errors (ja or en). Defaults to ja when the md has kana or kanji, and en otherwise",
    ].join("\n"),
    redrawUsage: [
      "Usage: dragon redraw <HTML file> [HTML file …] [options]",
      "  Redraw an exported HTML diagram or update the version in its CDN URL",
      "  --out <dir>        Write copies to this directory and keep the originals",
      `  --design <name>    Appearance (${DESIGN_NAMES})`,
      `  --palette <name>   Colors (${PALETTE_NAMES})`,
      `  --line <name>      Line style (${LINE_NAMES})`,
      "  --theme <mode>     light or dark",
      "  --lang <lang>      ja or en",
    ].join("\n"),
    redraw: {
      unsupported: "No exported diagram or dragon CDN script found",
      edited: "This HTML differs from an export and redrawing could remove edited content",
      integrity: "The script has an integrity attribute that prevents changing its version",
      offline: "Run dragon embed again on the original HTML",
      json: "Cannot read the embedded JSON",
      "same-file": "--out points to the original file",
      changed: "The original file changed during redraw",
      missing: "No such HTML file",
      encoding: "Cannot read the HTML as UTF-8",
      unchanged: "Nothing to change",
      "duplicate-output": "A file with this name has already been written",
    },
    embedUsage: [
      "Usage: dragon embed <HTML file> [options]",
      "  --out <file>       Where to write (default: <name>.offline.html next to the file)",
      "  --lang <lang>      Language of the command messages (ja or en). Defaults to en",
    ].join("\n"),
    embed: {
      extraFiles: (extra) => `Pass only one HTML file. Extra arguments: ${extra.join(" ")}`,
      noFile: (path) => `No such HTML file: ${path}`,
      unreadable: (path, detail) => `Cannot read the HTML file: ${path} (${detail})`,
      noEntry: (path) => `No entry line (a script whose src ends with dist/cdn/dragon.js): ${path}`,
    },
    checkUsage: [
      "Usage: dragon check <notation file (.dragon, .md or .html) or -> [options]",
      "  --json             Print the errors and warnings as JSON",
      "  --layout           Draw the diagram and also warn about layout breaks (crowded badges or lines, lines crossing text, overlapping texts, parts sticking out of a box shape or the diagram frame) per step",
      `  --design <name>    Appearance checked by --layout (${DESIGN_NAMES})`,
      "  --blocks <file>    Read the block definitions in this file and check the diagrams with them",
      "  --lang <lang>      Language of the command messages and of the diagram text --layout draws (ja or en). Without it, messages are in en and the diagram text follows the file, as export does",
    ].join("\n"),
    cannotCheck: (path) => `Cannot check this file: ${path} (pass a .dragon, .md or .html file, or - for stdin)`,
    noBlocksFile: (path) => `No such block definitions file: ${path}`,
    notBlocksFile: (path) => `Not a block definitions file: ${path} (start it with blocks 1 after any comments)`,
    versionUsage: "Usage: dragon --version (prints the version)",
    convertUsage: [
      "Usage: dragon convert <file (.dragon, .html, .json or .md)> [options]",
      "  Turns .dragon notation into an HTML-form diagram, .html and .json into notation, and an .md page into a <dragon-page> HTML page and back",
      "  --to <form>        What to write (html / notation / json). Without it, the pairs above are used",
      "  --out <file>       Where to write (default: standard output)",
      "  --lang <lang>      Language of the error messages (ja or en). Defaults to en",
    ].join("\n"),
    cannotConvert: (path) => `Cannot convert this file: ${path} (pass a .dragon, .html, .json or .md file)`,
    iconUsage: [
      "Usage: dragon icon <SVG file> [options]",
      "  Print a colored SVG you have as the definition lines of a colored icon block (from blocks 1 to end)",
      "  --name <+name>     Name of the definition. Defaults to one made from the file name",
      "  --lang <lang>      Language of the command messages (ja or en). Defaults to en",
    ].join("\n"),
    icon: {
      noFile: (path) => `Cannot read the SVG file: ${path}`,
      badName: (name) => `Name the definition like +lambda: ${name} must start with + and a lowercase letter, and use lowercase letters, digits and -`,
      refused: (path, r) => {
        const why =
          r.reason === "not-svg"
            ? "it has no svg element"
            : r.reason === "no-view"
              ? "its svg element has no viewBox and no width and height"
              : r.reason === "empty"
                ? "it has no shape filled with one color"
                : r.reason === "unsupported"
                  ? `the ${r.element} element is not a shape filled with one color (gradients, patterns, images, clips and text cannot be converted)`
                  : r.reason === "transform"
                    ? `the ${r.element} element has a transform. Pass an SVG with the transform applied to the coordinates`
                    : r.reason === "stroke"
                      ? `the ${r.element} element is drawn with a stroke. Pass an SVG with the stroke turned into a filled shape`
                      : r.reason === "color"
                        ? `the fill ${r.value} of the ${r.element} element cannot be written as a hex color`
                        : `the shape of the ${r.element} element is not plain path syntax, or is too long`;
        return `Cannot convert to a colored icon: ${path} (${why})`;
      },
    },
    unknownOption: (name) => `Unknown option: ${name}`,
    missingValue: (name) => `Option needs a value: ${name}`,
    extraFiles: (extra) => `Pass only one diagram file. Extra arguments: ${extra.join(" ")}`,
    extraPages: (extra) => `Pass one md file, or two in different languages. Extra arguments: ${extra.join(" ")}`,
    noFile: (path) => `No such diagram file: ${path}`,
    unreadable: (path, detail) => `Cannot read the diagram file: ${path} (${detail})`,
    badJson: (path, detail) => `Cannot read as JSON: ${path} (${detail})`,
    cannotWrite: (path, detail) => `Cannot write: ${path} (${detail})`,
    badValue: (option, value, allowed) => `Invalid value: ${option} ${value} (${allowed})`,
    allowed: { lang: "ja or en", theme: "light or dark", positive: "a number above 0", format: `${FORMATS.join(" / ")} separated by ,`, step: "a whole number from 1", steps: (count) => `the diagram has steps 1 to ${count}` },
    overlap: (step, text) => `Step ${step}: ${text}`,
    pageOptions: (names) => `Writing a page from an md takes only --out and --lang. Options not available: ${names.join(" ")}`,
  },
};

const isLang = (value: string | undefined): value is NotationLang => value === "ja" || value === "en";

const number = (value: string | undefined): number | undefined =>
  value === undefined ? undefined : Number(value);

const detail = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** 設定を読む前に `--lang` の値を引く。設定の誤りの文も、選んだ言葉で出すため */
function langOf(args: string[]): string | undefined {
  for (const [i, arg] of args.entries()) {
    if (arg === "--lang") return args[i + 1];
    if (arg.startsWith("--lang=")) return arg.slice("--lang=".length);
  }
  return undefined;
}

/**
 * 設定の誤りを、Node の文ではなく命令の言葉で返す。誤りが無ければ `undefined`。
 * 値の要る設定の後ろに `-` で始まる語が続く時は、その語を値と取り違えずに値が無いとみなす (Node も同じ形を断る)。
 */
function optionProblem(
  args: string[],
  text: CliText,
  options:
    | typeof OPTIONS
    | typeof REDRAW_OPTIONS
    | typeof EMBED_OPTIONS
    | typeof CHECK_OPTIONS
    | typeof ICON_OPTIONS
    | typeof CONVERT_OPTIONS = OPTIONS,
): string | undefined {
  const { tokens } = parseArgs({
    args,
    options,
    allowPositionals: true,
    strict: false,
    tokens: true,
  });
  const types: Readonly<Record<string, { type: string }>> = options;
  for (const token of tokens) {
    if (token.kind !== "option") continue;
    if (!Object.hasOwn(options, token.name)) return text.unknownOption(token.rawName);
    // 値を取らない設定 (`--json`) は値を確かめない
    if (types[token.name]?.type !== "string") continue;
    if (token.value === undefined || (!token.inlineValue && token.value.startsWith("-"))) return text.missingValue(token.rawName);
  }
  return undefined;
}

/**
 * 設定の値を確かめ、使えない値を命令の言葉で返す。使えない値が無ければ `undefined` (#3011)。
 * 確かめないと、`--format xyz` は何も書き出さずに成功として終わり、`--theme blue` などは既定の値で黙って書き出す。
 */
function valueProblem(values: Values, text: CliText): string | undefined {
  const bad = (name: keyof typeof OPTIONS, value: string, allowed: string): string =>
    text.badValue(`--${name}`, value, allowed);
  if (values.lang !== undefined && !isLang(values.lang))
    return bad("lang", values.lang, text.allowed.lang);
  if (values.theme !== undefined && !THEMES.some((theme) => theme === values.theme))
    return bad("theme", values.theme, text.allowed.theme);
  if (values.palette !== undefined && !Object.hasOwn(PALETTES, values.palette))
    return bad("palette", values.palette, PALETTE_NAMES);
  if (values.design !== undefined && !Object.hasOwn(DESIGNS, values.design))
    return bad("design", values.design, DESIGN_NAMES);
  if (values.line !== undefined && !LINE_STYLES.some((line) => line === values.line))
    return bad("line", values.line, LINE_NAMES);
  if (
    values.format !== undefined &&
    !values.format.split(",").every((format) => FORMATS.some((known) => known === format))
  ) {
    return bad("format", values.format, text.allowed.format);
  }
  for (const name of ["width", "fps", "gif-fps"] as const) {
    const value = values[name];
    if (value !== undefined && !(Number.isFinite(Number(value)) && Number(value) > 0)) return bad(name, value, text.allowed.positive);
  }
  if (values.step !== undefined && !(Number.isInteger(Number(values.step)) && Number(values.step) >= 1)) return bad("step", values.step, text.allowed.step);
  return undefined;
}

function figureOptions(
  values: Values,
  lang: NotationLang | undefined,
): Omit<RedrawOptions, "outDir"> {
  return {
    ...(values.palette ? { palette: values.palette } : {}),
    ...(values.design ? { design: values.design as DesignName } : {}),
    ...(values.line ? { line: values.line as LineStyle } : {}),
    ...(values.theme ? { theme: values.theme as Theme } : {}),
    ...(lang ? { lang } : {}),
  };
}

async function redraw(args: string[], text: CliText): Promise<number> {
  const problem = optionProblem(args, text, REDRAW_OPTIONS);
  if (problem) {
    console.error(`${problem}\n${text.redrawUsage}`);
    return 2;
  }
  const { values, positionals } = parseArgs({
    args,
    options: REDRAW_OPTIONS,
    allowPositionals: true,
  });
  const bad = valueProblem(values, text);
  if (bad || positionals.length === 0) {
    console.error(bad ? `${bad}\n${text.redrawUsage}` : text.redrawUsage);
    return 2;
  }
  const realOrResolved = (path: string): string => {
    try {
      return realpathSync(path);
    } catch {
      return resolve(path);
    }
  };
  const options = {
    ...figureOptions(values, isLang(values.lang) ? values.lang : undefined),
    ...(values.out === undefined ? {} : { outDir: realOrResolved(values.out) }),
  };
  const inputs = new Set(positionals.map(realOrResolved));
  const written = new Set<string>();
  let exit = 0;
  for (const file of positionals) {
    const name = basename(file);
    try {
      if (options.outDir !== undefined && inputs.has(realOrResolved(join(options.outDir, name))))
        throw new RedrawRefusal("same-file");
      if (options.outDir !== undefined && written.has(name)) {
        console.error(`${file}: ${text.redraw["duplicate-output"]}`);
        exit = 1;
        continue;
      }
      const path = await redrawFile(file, options);
      if (path === undefined) console.log(`${file}: ${text.redraw.unchanged}`);
      else {
        written.add(name);
        console.log(path);
      }
    } catch (error) {
      const message = error instanceof RedrawRefusal ? text.redraw[error.problem] : detail(error);
      console.error(`${file}: ${message.replace(/\s*\r?\n\s*/gu, " ")}`);
      exit = 1;
    }
  }
  return exit;
}

/** Node が file か dir を扱えなかった誤りなら、扱えなかった path を返す。それ以外の誤りは `undefined` */
function failedPath(error: unknown): string | undefined {
  if (!(error instanceof Error) || !("syscall" in error) || !("path" in error)) return undefined;
  return typeof error.path === "string" ? error.path : undefined;
}

/** 図の file を読む。記法の行の誤りは `lang` の言葉で出す。`blocks` は図の頭に書かずに渡す足したブロックの定義 (`--blocks`、#3606) */
function read(file: string, text: CliText, lang: NotationLang, blocks?: UserBlocks): unknown {
  let source: string;
  try {
    source = readFileSync(file, "utf8");
  } catch (error) {
    const missing = error instanceof Error && "code" in error && error.code === "ENOENT";
    throw new Error(missing ? text.noFile(file) : text.unreadable(file, detail(error)));
  }
  if (extname(file) !== ".dragon") {
    try {
      return JSON.parse(source);
    } catch (error) {
      throw new Error(text.badJson(file, detail(error)));
    }
  }
  const parsed = parseNotation(source, { lang, ...(blocks !== undefined ? { blocks } : {}) });
  if (!parsed.ok) throw new Error(parsed.errors.map((e) => `${file}:${e.line} ${e.message}`).join("\n"));
  // 知らせ (箱を宣言しない図の似た名前、#3438) は、誤りと同じ形で標準エラーに出し、書き出しは続ける
  for (const notice of parsed.notices ?? []) console.error(`${file}:${notice.line} ${notice.message}`);
  return parsed.diagram;
}

/** `dragon embed <HTML の file>`。埋めた1 file を書き、その path を出す (#3343) */
async function embed(args: string[], text: CliText): Promise<number> {
  const problem = optionProblem(args, text, EMBED_OPTIONS);
  if (problem !== undefined) {
    console.error(`${problem}\n${text.embedUsage}`);
    return 2;
  }
  const { values, positionals } = parseArgs({ args, options: EMBED_OPTIONS, allowPositionals: true });
  if (values.lang !== undefined && !isLang(values.lang)) {
    console.error(`${text.badValue("--lang", values.lang, text.allowed.lang)}\n${text.embedUsage}`);
    return 2;
  }
  const [file, ...extra] = positionals;
  if (!file) {
    console.error(text.embedUsage);
    return 2;
  }
  if (extra.length > 0) {
    console.error(`${text.embed.extraFiles(extra)}\n${text.embedUsage}`);
    return 2;
  }
  let html: string;
  try {
    html = readFileSync(file, "utf8");
  } catch (error) {
    const missing = error instanceof Error && "code" in error && error.code === "ENOENT";
    throw new Error(missing ? text.embed.noFile(file) : text.embed.unreadable(file, detail(error)));
  }
  const page = await embedPage(html);
  if (page === undefined) throw new Error(text.embed.noEntry(file));
  const out = resolve(values.out ?? join(dirname(file), `${basename(file, extname(file))}.offline.html`));
  try {
    writeFileSync(out, page);
  } catch (error) {
    throw new Error(text.cannotWrite(out, detail(error)));
  }
  console.log(out);
  return 0;
}

/**
 * `dragon check <file>...`。記法の file と Markdown の file と標準入力 (`-`) を確かめる (#3455)。
 * 無い file か読めない拡張子の file が 1 つでも在れば、どれも確かめずに終わり方 2 で断る。
 * 足したブロックの定義の file も確かめ、`--blocks <file>` で渡した定義は確かめる図に渡す (#3508)。
 * 渡した定義の file が無いか定義の file でない時は終わり方 2 で断り、定義に誤りがある時はその誤りを出して終わり方 1 で終わる
 */
function check(args: string[], text: CliText): number {
  const problem = optionProblem(args, text, CHECK_OPTIONS);
  if (problem !== undefined) {
    console.error(`${problem}\n${text.checkUsage}`);
    return 2;
  }
  const { values, positionals } = parseArgs({ args, options: CHECK_OPTIONS, allowPositionals: true });
  if (values.lang !== undefined && !isLang(values.lang)) {
    console.error(`${text.badValue("--lang", values.lang, text.allowed.lang)}\n${text.checkUsage}`);
    return 2;
  }
  if (values.design !== undefined && !Object.hasOwn(DESIGNS, values.design)) {
    console.error(`${text.badValue("--design", values.design, DESIGN_NAMES)}\n${text.checkUsage}`);
    return 2;
  }
  if (positionals.length === 0) {
    console.error(text.checkUsage);
    return 2;
  }
  const lang = values.lang ?? DEFAULT_LANG;
  const sources: { file: string; source: string; form: CheckedForm }[] = [];
  for (const file of positionals) {
    const form = file === "-" ? "notation" : CHECKED_FILES[extname(file).toLowerCase()];
    if (form === undefined) {
      console.error(text.cannotCheck(file));
      return 2;
    }
    try {
      sources.push({ file, source: readFileSync(file === "-" ? 0 : file, "utf8"), form });
    } catch (error) {
      const missing = error instanceof Error && "code" in error && error.code === "ENOENT";
      console.error(missing ? text.noFile(file) : text.unreadable(file, detail(error)));
      return 2;
    }
  }
  const blocks = values.blocks === undefined ? undefined : blocksOption(values.blocks, lang, text, text.checkUsage);
  if (typeof blocks === "number") return blocks;
  if (blocks !== undefined && !blocks.ok) return report(blocks.problems, values.json === true);
  const layout = values.layout ? CLI_TEXT[lang].overlap : undefined;
  // `--lang` の無い時は、崩れを測る図を書き出しと同じく file の言語で描く (#3943)。知らせの文は既定の英語のまま
  const figureLang = values.lang === undefined ? { figureLang: "file" as const } : {};
  const coordinates: LayoutCoordinates[] = [];
  const layoutDetails =
    values.json && layout
      ? { layoutCoordinates: (record: LayoutCoordinates) => coordinates.push(record) }
      : {};
  return report(
    sources.flatMap(({ file, source, form }) =>
      checkText(file, source, form, lang, {
        ...(layout !== undefined ? { layout } : {}),
        ...(values.design === undefined ? {} : { design: values.design as DesignName }),
        ...(blocks !== undefined ? { blocks: blocks.blocks } : {}),
        ...figureLang,
        ...layoutDetails,
      }),
    ),
    values.json === true,
    coordinates,
  );
}

/**
 * `--blocks` で渡した定義の file を読む。無いか定義の file でない時は断りを出し、終わり方 2 を返す (#3508)。
 * `usage` は断りに添える使い方の文で、確かめる命令と書き出す命令が自分の使い方を渡す (#3606)
 */
function blocksOption(path: string, lang: NotationLang, text: CliText, usage: string): ReturnType<typeof readBlocksFile> | number {
  let source: string;
  try {
    source = readFileSync(path, "utf8");
  } catch (error) {
    const missing = error instanceof Error && "code" in error && error.code === "ENOENT";
    console.error(missing ? text.noBlocksFile(path) : text.unreadable(path, detail(error)));
    return 2;
  }
  if (!isBlocksFile(source)) {
    console.error(`${text.notBlocksFile(path)}\n${usage}`);
    return 2;
  }
  return readBlocksFile(path, source, lang);
}

/** 誤りと知らせを出し、誤りがあれば終わり方 1、無ければ 0 を返す */
function report(problems: Problem[], json: boolean, layout: LayoutCoordinates[] = []): number {
  if (json) console.log(JSON.stringify([...problems, ...layout], null, 2));
  else for (const found of problems) console.log(problemLine(found));
  return problems.some((found) => found.severity === "error") ? 1 : 0;
}

/**
 * `dragon convert <file>` (#3908)。記法はHTMLの形の図に、mdの頁は `<dragon-page>` のHTMLの頁に、
 * `<dragon-page>` を持つHTMLはmdの頁に、ほかのHTMLは最初のHTMLの形の図を記法に変え、`--out` のfileか標準出力に書く。
 * 変えられない時は `<file>:<行> <文>` を1件1行で標準エラーに出し、終わり方1で終わる。HTMLの誤りの文は要素の名前で始める
 */
function convert(args: string[], text: CliText): number {
  const problem = optionProblem(args, text, CONVERT_OPTIONS);
  if (problem !== undefined) {
    console.error(`${problem}\n${text.convertUsage}`);
    return 2;
  }
  const { values, positionals } = parseArgs({ args, options: CONVERT_OPTIONS, allowPositionals: true });
  if (values.lang !== undefined && !isLang(values.lang)) {
    console.error(`${text.badValue("--lang", values.lang, text.allowed.lang)}\n${text.convertUsage}`);
    return 2;
  }
  const [file, ...extra] = positionals;
  if (file === undefined || extra.length > 0) {
    console.error(extra.length > 0 ? `${text.extraFiles(extra)}\n${text.convertUsage}` : text.convertUsage);
    return 2;
  }
  const ext = extname(file).toLowerCase();
  if (![".dragon", ".md", ".markdown", ".html", ".htm", ".json"].includes(ext)) {
    console.error(text.cannotConvert(file));
    return 2;
  }
  let source: string;
  try {
    source = readFileSync(file, "utf8");
  } catch (error) {
    const missing = error instanceof Error && "code" in error && error.code === "ENOENT";
    console.error(missing ? text.noFile(file) : text.unreadable(file, detail(error)));
    return 2;
  }
  const options = { lang: values.lang ?? DEFAULT_LANG };
  type Converted =
    | { ok: true; text: string }
    | { ok: false; errors: { line: number; message: string; element?: string }[] };
  const converted = ((): Converted => {
    const to = values.to,
      version = values["format-version"];
    if (
      (to !== undefined && !["json", "notation", "html"].includes(to)) ||
      (version !== undefined && (version !== "2" || to !== "json"))
    )
      return {
        ok: false,
        errors: [
          {
            line: 1,
            message:
              options.lang === "ja"
                ? "--to は json、notation、html。--format-version 2は --to json と使う"
                : "Use --to json, notation, or html. Use --format-version 2 with --to json.",
          },
        ],
      };
    if (to === "json" || to === "notation" || ext === ".json") {
      const read =
        ext === ".json"
          ? (() => {
              let value: unknown;
              try {
                value = JSON.parse(source);
              } catch {
                const error = checkText(file, source, "json", options.lang)[0]!;
                return { ok: false as const, errors: [error] };
              }
              const parsed = readDiagram(value, options);
              return parsed.ok
                ? parsed
                : {
                    ok: false as const,
                    errors: parsed.errors.map(({ pointer, message }) => ({
                      line: 1,
                      message: `${authoredPath(pointer)} ${message}`,
                    })),
                  };
            })()
          : ext === ".dragon"
            ? parseNotation(source, options)
            : htmlToNotation(source, options);
      if (!read.ok) return read;
      if (to === "json")
        return {
          ok: true,
          text: printJson(read.diagram, {
            ...options,
            ...(version === "2" ? { formatVersion: 2 as const } : {}),
          }),
        };
      if (to === "html") {
        const html = notationToHtml(printNotation(read.diagram), options);
        return html.ok ? { ok: true, text: html.html } : html;
      }
      return { ok: true, text: printNotation(read.diagram) };
    }
    if (ext === ".dragon") {
      const done = notationToHtml(source, options);
      return done.ok ? { ok: true, text: done.html } : done;
    }
    if (ext === ".md" || ext === ".markdown") {
      const done = markdownToHtml(source, options);
      return done.ok ? { ok: true, text: done.html } : done;
    }
    if (new RegExp(`<${PAGE_TAG}[\\s>]`, "iu").test(source)) {
      const done = htmlToMarkdown(source, options);
      return done.ok ? { ok: true, text: done.markdown } : done;
    }
    const done = htmlToNotation(source, options);
    return done.ok ? { ok: true, text: done.notation } : done;
  })();
  if (!converted.ok) {
    for (const error of converted.errors) console.error(`${file}:${error.line} ${formMessage({ line: error.line, column: 0, element: error.element ?? "", message: error.message })}`);
    return 1;
  }
  if (values.out === undefined) {
    console.log(converted.text.replace(/\n$/u, ""));
    return 0;
  }
  const out = resolve(values.out);
  try {
    writeFileSync(out, converted.text);
  } catch (error) {
    throw new Error(text.cannotWrite(out, detail(error)));
  }
  console.log(out);
  return 0;
}

/** `dragon icon <file.svg>`。色付きの SVG を印のブロックの定義の行にして標準出力に出す (#3633) */
function icon(args: string[], text: CliText): number {
  const problem = optionProblem(args, text, ICON_OPTIONS);
  if (problem !== undefined) {
    console.error(`${problem}\n${text.iconUsage}`);
    return 2;
  }
  const { values, positionals } = parseArgs({ args, options: ICON_OPTIONS, allowPositionals: true });
  if (values.lang !== undefined && !isLang(values.lang)) {
    console.error(`${text.badValue("--lang", values.lang, text.allowed.lang)}\n${text.iconUsage}`);
    return 2;
  }
  const [file, ...extra] = positionals;
  if (file === undefined || extra.length > 0) {
    console.error(text.iconUsage);
    return 2;
  }
  const say = CLI_TEXT[values.lang ?? DEFAULT_LANG].icon;
  const name = values.name ?? iconNameOf(file);
  if (!/^\+[a-z][a-z0-9-]*$/u.test(name)) {
    console.error(say.badName(name));
    return 2;
  }
  let source: string;
  try {
    source = readFileSync(file, "utf8");
  } catch {
    console.error(say.noFile(file));
    return 1;
  }
  const read = svgIcon(source);
  if (!read.ok) {
    console.error(say.refused(file, read.refusal));
    return 1;
  }
  console.log(iconDefinition(name, read));
  return 0;
}

/**
 * `dragon export <md の file> [もう一方の言葉の md の file]`。見出しをタブに分けた頁の HTML を書き、その path を出す (#3755)。
 * 日本語と英語の説明の頁の md を 2 つ渡すと、言葉を替えて読める頁を 1 つ書く (#3899)。
 * 図の書き出しの設定 (`--fps` など) は頁に効かないので、黙って捨てずに名指して断る。書き出せない訳は `<file>:<行> <文>` で 1 件 1 行に出す
 */
async function markdownPage(files: readonly string[], values: Values, text: CliText, lang: NotationLang | undefined): Promise<number> {
  const refused = Object.keys(values).filter((key) => key !== "out" && key !== "lang");
  if (refused.length > 0) {
    console.error(`${text.pageOptions(refused.map((key) => `--${key}`))}\n${text.pageUsage}`);
    return 2;
  }
  const result = await exportPage(files, { ...(values.out === undefined ? {} : { outDir: values.out }), ...(lang ? { lang } : {}) });
  if (!result.ok) {
    for (const error of result.errors) console.error(`${error.file}:${error.line} ${error.message}`);
    return 1;
  }
  console.log(result.path);
  return 0;
}

async function main(argv: string[]): Promise<number> {
  const [command, ...rest] = argv;
  const chosen = langOf(argv);
  // file を読む前の文は、渡した言葉か既定の英語で出す。知らない言葉は英語の使い方で断る
  const early = CLI_TEXT[isLang(chosen) ? chosen : DEFAULT_LANG];
  if (command === "--version") {
    console.log(__DRAGON_VERSION__);
    return 0;
  }
  if (command === "redraw") return redraw(rest, early);
  if (command === "embed") return embed(rest, early);
  if (command === "check") return check(rest, early);
  if (command === "icon") return icon(rest, early);
  if (command === "convert") return convert(rest, early);
  if (command === "schema") {
    if (rest.length !== 1) {
      console.error("dragon schema <kind>");
      return 2;
    }
    try {
      console.log(JSON.stringify(notationJsonSchema(rest[0]!), null, 2));
      return 0;
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      return 2;
    }
  }
  if (command !== "export") {
    console.error(
      `${early.usage}\n\n${early.pageUsage}\n\n${early.redrawUsage}\n\n${early.embedUsage}\n\n${early.checkUsage}\n\n${early.convertUsage}\n\n${early.iconUsage}\n\n${early.versionUsage}`,
    );
    return 2;
  }
  const problem = optionProblem(rest, early);
  if (problem !== undefined) {
    console.error(`${problem}\n${early.usage}`);
    return 2;
  }
  const { values, positionals } = parseArgs({ args: rest, options: OPTIONS, allowPositionals: true });
  const badValue = valueProblem(values, early);
  if (badValue !== undefined) {
    console.error(`${badValue}\n${early.usage}`);
    return 2;
  }
  const [file, ...extra] = positionals;
  if (!file) {
    console.error(early.usage);
    return 2;
  }
  // 渡した言葉だけを書き出しに渡す。渡さなければ、書き出しが図の題と `say` から図の中の字の言葉を決め、命令の文は英語で出す (#3516)
  const lang = isLang(chosen) ? chosen : undefined;
  if (extname(file) === ".md") {
    // mdは、もう一方の言葉のmdを1つだけ足せる (#3899)。ほかの引数は図のfileと同じく名指して断る
    const pair = extname(extra[0] ?? "") === ".md" ? extra.slice(0, 1) : [];
    const rest = extra.slice(pair.length);
    if (rest.length > 0) {
      console.error(`${early.extraPages(rest)}\n${early.pageUsage}`);
      return 2;
    }
    return markdownPage([file, ...pair], values, early, lang);
  }
  // 2 つ目以降を黙って捨てると、`--out` を書き忘れた時に思った所と違う所へ書き出す (#3007)
  if (extra.length > 0) {
    console.error(`${early.extraFiles(extra)}\n${early.usage}`);
    return 2;
  }
  const width = number(values.width);
  const fps = number(values.fps);
  const gifFps = number(values["gif-fps"]);
  const step = number(values.step);
  // 足したブロックの定義は図より先に読む。定義を頭に書かない図は、定義が無いと読めない (#3606)
  const blocks = values.blocks === undefined ? undefined : blocksOption(values.blocks, lang ?? DEFAULT_LANG, early, early.usage);
  if (typeof blocks === "number") return blocks;
  if (blocks !== undefined && !blocks.ok) return report(blocks.problems, false);
  const diagram = read(file, early, lang ?? DEFAULT_LANG, blocks?.blocks);
  let result: Awaited<ReturnType<typeof exportDiagram>>;
  try {
    result = await exportDiagram(diagram, {
      outDir: resolve(values.out ?? "."),
      name: basename(file, extname(file)),
      ...(values.format ? { formats: values.format.split(",") as ExportFormat[] } : {}),
      ...(width === undefined ? {} : { width }),
      ...figureOptions(values, lang),
      ...(fps === undefined ? {} : { fps }),
      ...(gifFps === undefined ? {} : { gifFps }),
      ...(step === undefined ? {} : { step }),
      ...(blocks === undefined ? {} : { blocks: blocks.blocks }),
    });
  } catch (error) {
    // 図に無い段を選んだ時は、使えない値として使い方を添えて断る (#3484)
    if (error instanceof NoSuchStep) {
      console.error(`${early.badValue("--step", String(error.step), early.allowed.steps(error.count))}\n${early.usage}`);
      return 2;
    }
    // 書き出し先に書けない時だけ命令の言葉で書き直す。描けない時と道具が無い時の断りは、書き出しが言葉に合わせて出す (#3009)
    const path = failedPath(error);
    if (path !== undefined) throw new Error(CLI_TEXT[lang ?? DEFAULT_LANG].cannotWrite(path, detail(error)));
    throw error instanceof Error ? error : new Error(String(error));
  }
  for (const path of Object.values(result.files)) console.log(path);
  const said = lang ?? DEFAULT_LANG;
  for (const overlap of result.overlaps) console.error(CLI_TEXT[said].overlap(overlap.step + 1, describeOverlap(overlap, said)));
  return 0;
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(detail(error));
    process.exit(1);
  },
);

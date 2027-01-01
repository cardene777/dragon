/**
 * 既定の入口 (`index.ts`) と軽い入口 (`light.ts`) が共に出す部品 (#3248)。
 * 図の種類の部品を読むかだけが 2 つの入口で違うので、ここでは種類の部品を読まない。
 */
// 記法をエディタで開く URL (#3644)。依存を持たないので、描く入口と軽い入口の両方が出す
export { EDITOR_PASTE_HASH, EDITOR_URL_LIMIT, editorHashKind, editorPasteUrl, editorUrl, embedUrl, packedEditorUrl, readEditorHash, readPackedEditorHash, type EditorUrlOptions, type EmbedUrlOptions } from "./editor-url";
export { extractDiagrams, type Fence } from "./markdown";
export {
  type LineError,
  notationHeading,
  type ParseOptions,
  type Parsed,
  parseNotation,
} from "./parser";
// 箱の説明の見せ方 (#3877)。`parseNotation` の `note` に渡す値
export type { NoteMode } from "./blocks/pop/block";
export { type PrintOptions, printNotation } from "./printer";
export { type NotationLang, NOTATION_WORDS } from "./words";
export type { ArchitectureShape } from "./kinds/architecture/kind";
export type { Annotation } from "./blocks/annotation/block";
export type { SankeyShape } from "./blocks/band/limits";
export type { BoxAppearance, PaintColor, PipeNumbers } from "./blocks/box/appearance";
export type { OperationLayout, OperationLink } from "./blocks/box/operation";
export type { PaperWord, PartLayout, PicturePart, TextKind, Tone } from "./blocks/box/picture";
export type { CarryPreference } from "./blocks/carry/block";
export type { FillPattern, ItemDraw, ItemMark } from "./blocks/chart-item/block";
export type { ChartLook, LineLook } from "./blocks/chart-shape/block";
export type { GridColumn, GridRow } from "./blocks/comparison/block";
export type { DensityAxis, DensityValue } from "./blocks/density/block";
export type { NumericTile } from "./blocks/numeric-tile/block";
export type { About, Info, MenuPlace } from "./blocks/pop/block";
export type { DetailFacts, DetailField } from "./blocks/pop/reader-fields";
export type { CycleShape } from "./blocks/ring/limits";
export type { ImageNumber } from "./blocks/step/number-artwork";
export type { Receipt } from "./blocks/strip/receipts";
export type { GaugeReading, ValueBand, ValueScale } from "./blocks/value-scale/block";
export type { ChartDotGrid, WaterfallPlan } from "./kinds/chart/layout";
export type { TreeInside, TreeWord } from "./layout/tree/reader-box";
export type {
  TreeArt,
  TreeJoint,
  TreePiece,
  TreeReaderBox,
  TreeTone,
} from "./layout/tree/reader-layout";
export type {
  BoxPlacement,
  EdgePlacement,
  Gap,
  GroupPlacement,
  Move,
  Placement,
  Port,
  Size,
} from "./layout/placement";
export type {
  Border,
  BreakFinder,
  BreakGroup,
  BreakInput,
  DrawnFigure,
  PipePiece,
} from "./render/breaks";
export type { DrawOptions, PaperFrame } from "./render/draw";
export type { Framed, FramedPart, Ink, Shown, Stroke, StrokePart, Trace } from "./render/ink";
export type { Arrival, Reveal, RevealWave } from "./render/reveal";
export type { ViewSource } from "./view";
export {
  type Box,
  type CardDelete,
  type CardItem,
  type CardMake,
  type CardMove,
  type CardRefuse,
  type Carry,
  type ChartItem,
  type ChartSet,
  type ChartShape,
  type ChartSpec,
  type Checked,
  type CheckOp,
  type CheckOptions,
  type Color,
  type CycleLook,
  type Diagram,
  type DiagramBlocks,
  type DiagramEvent,
  type DiagramKind,
  type DiagramModel,
  type DiagramScene,
  type DiagramScenes,
  type ErCell,
  type ErField,
  type ErFormula,
  type ErLookup,
  type ErTable,
  type FieldError,
  type FlowChoice,
  type Gauge,
  type GaugeSet,
  type GitBranch,
  type GitCommit,
  type GitDelete,
  type LabelSide,
  type LineupAct,
  type LineupItem,
  type LineupLook,
  type LineupOrder,
  type LineupRole,
  type LineupShape,
  type LineupStamp,
  type MatrixAxis,
  type MatrixItem,
  type MatrixPlot,
  type MatrixShape,
  type MatrixSpec,
  type MindIdea,
  type PipeCalc,
  type PipeCall,
  type PipeCallKind,
  type PipeCheck,
  type PipeEmit,
  type PipeFold,
  type PipeHold,
  type PipeHoldLink,
  type PipeLayoutName,
  type PipeMove,
  type PipeReturn,
  type PipeRevert,
  type PipeWrite,
  type Region,
  type SankeyLook,
  type SceneShow,
  type StatePath,
  type Step,
  type StepSource,
  type Strip,
  type StripMeter,
  type TimeMarkEvent,
  type TimePeriod,
  type TimePoint,
  type TimeRow,
  type TimeScale,
  type TimeSpanEvent,
  type TimeSpec,
  type TimeTask,
  type TreeLeaf,
  type TreeNode,
  type TryAsk,
  type TryCheck,
  type TryEdit,
  type TryItem,
  type TryLine,
  type TryPart,
  type TryPress,
  type TryShape,
  type TryVerdict,
  validateDiagram,
  validatorLoaded,
  type VennCount,
  type VennLook,
  type VennNone,
  type VennSet,
  type VennShape,
  type ViewMode,
} from "./schema";
export { FORMAT_VERSION, type Read, readDiagram } from "./diagram-read";
export type {
  ReadBlocks,
  UserBase,
  UserBlock,
  UserBlockError,
  UserBlocks,
  UserPaint,
} from "./user-blocks";
export type {
  GaugeNote,
  GaugeNoteRow,
  Layout,
  Point,
  Rect,
  SceneAction,
  SceneBadge,
  SceneBox,
  SceneEdge,
  SceneEnd,
  SceneField,
  SceneLabel,
  SceneLifeline,
  SceneMark,
  SceneNote,
  ScenePath,
  SceneRegion,
  SceneSide,
  SceneStrip,
  SceneTrail,
} from "./layout/scene";
/** 量の目盛りの置き場所 (#3880) と、内訳の行の確定と予約の語 (#3895) */
export type { SceneGauge, Split } from "./blocks/gauge/layout";
export type { TimeAxis, TimeBox, TimeColumn, TimeLayout, TimeMark, TimePeriodPlaced, TimePointPlaced, TimeRowPlaced, TimeSpanPlaced, TimeTaskPlaced, TimeTick, TimeWire, TimeZoom } from "./kinds/time/layout";
export type { TreeLayout, TreeLink, TreePlaced, TreeRun } from "./kinds/tree/layout";
export type { SceneLanePlaced, SceneRowPlaced, ScenesPlaced, SceneText, TryChainPlaced, TryLayout, TryLogPlaced, TryMoment, TryNetLink, TryNodePlaced, TryPartPlaced, TryQueuePlaced, TryRoutePlaced, TryTitle } from "./kinds/try/layout";
// 場面を選ぶ見た目の答えの一文と理由 (#3873)。場面の図 (`ScenesPlaced`) の答えが持つ
export type { SceneAnswer } from "./kinds/try/scenes";
export type { StageAnswerBox, StageBand, StageCard, StageLayout, StageMoment, StagePass, StageText } from "./stage-layout";
export type { CircuitGeom, InspectBox, InspectLayout, InspectMoment, InspectWords, IsoGeom, PaperGeom } from "./inspect-layout";
export type {
  Board,
  BoardBox,
  BoardRow,
  InspectBoard,
  InspectMark,
  StageAnswer,
  StageBox,
  StageColor,
  StageCond,
  StageEvent,
  StageGroup,
  StageInspect,
  StageLine,
  StageLook,
  StageName,
  StagePick,
  StagePress,
  StageScene,
  StageSpec,
  StageTest,
  StageValue,
} from "./stage";
export type { TryBlock, TryRecord, TryState, TryTrip } from "./try-state";
export type {
  PipeArgRow,
  PipeAt,
  PipeBadge,
  PipeBranch,
  PipeBridge,
  PipeBus,
  PipeBusAt,
  PipeBusLine,
  PipeCallCard,
  PipeCallLane,
  PipeCallTag,
  PipeChip,
  PipeColumn,
  PipeConverter,
  PipeCrossing,
  PipeEnclosure,
  PipeEventChip,
  PipeFixed,
  PipeFlow,
  PipeFoldBox,
  PipeGauge,
  PipeGlass,
  PipeGulp,
  PipeHousing,
  PipeLane,
  PipeLayout,
  PipeLedger,
  PipeLevel,
  PipeLink,
  PipeLinkLabel,
  PipeLogCard,
  PipeMain,
  PipeParty,
  PipePill,
  PipePlate,
  PipePort,
  PipeRevertTag,
  PipeRing,
  PipeRole,
  PipeScore,
  PipeShape,
  PipeState,
  PipeStub,
  PipeTank,
  PipeText,
  PipeTicket,
  PipeTie,
  PipeValuePipe,
  PipeWords,
  PipeWordsInput,
  PipeWrite as PipeWritePlaced,
  StoredPipeLayout,
} from "./kinds/pipe/layout";
export type { ChartArc, ChartBarRow, ChartLayout, ChartLayoutOptions, ChartLegendRow, ChartPlan, ChartRow, ChartSpot, FunnelGap, FunnelPlan, FunnelRow, FunnelTotal, LineKey, LinePlan, LineSeries, LineTick } from "./kinds/chart/layout";
export type { LineupAhead, LineupAheadTag, LineupAt, LineupBack, LineupBand, LineupBandNote, LineupCount, LineupGhost, LineupHeadline, LineupLane, LineupLayout, LineupLegendRow, LineupMark, LineupNeedle, LineupPick, LineupRemark, LineupRoleCard, LineupRun, LineupScale, LineupScaleTick, LineupSeal, LineupSeat, LineupStamp as LineupStampPlaced, LineupStations, LineupStationsLine, LineupStop, LineupText, LineupTick, LineupValue, TextLine } from "./kinds/lineup/layout";
/** 階段の見た目の目盛りの単位 (#3640) */
export type { TimeUnit } from "./blocks/ring/limits";
export type { DotBox, DotGroup, DotPlan, DotSize, DotText, DotTextRole, PlacedDot } from "./layout/dots";
export { type Family, FONTS } from "./look/fonts";
export { DEFAULT_DESIGN, DESIGNS, type DesignName } from "./look/design";
export {
  type ColorKey,
  type ColorName,
  type Colors,
  type Corner,
  DEFAULT_PALETTE,
  type Palette,
  PALETTES,
  READABLE_PX,
  resolvePalette,
  type TextStyle,
  type Theme,
} from "./look/values";
export { mountDiagram, type Player, type PlayerOptions } from "./player";
// 再生の部品の設定`styles`が名指す、見た目を入れる口の型 (#3695)
export type { StyleRoot, Styles } from "./adopt-css";
export { ICONS } from "./blocks/icon/icons";
export { describeOverlap, type InkPart, type Overlap, type OverlapSpot } from "./render/ink";
export type { FrameSide, LayoutBreak, LayoutBreakKind, LayoutPart } from "./render/breaks";
export { checkLayoutText, describeBreak } from "./render/layout-check";
export { iconSvg } from "./blocks/icon/draw";
export {
  type DiagramWords,
  type Rendered,
  type RenderedScene,
  type RenderOptions,
  renderDiagram,
} from "./render/draw";
export { figureRoot, visibleFigure } from "./capture/figure";
export { drawExportPlayback, drawOverview } from "./render/draw";
export { LINE_STYLES, type LineStyle, penLoaded } from "./render/pen-store";
// 時系列図の見た目 (#3720)。図が選んだ見た目と、パイプ図の部品で描く見た目の部品を読んだかを返す
export { lookOf, sequenceLookLoaded } from "./render/look-store";
export { SEQUENCE_SHAPES, type SequenceShape } from "./schema";
export type { CarrierTime, EdgeTime, EventTime, LabelTime, MarkTime, Span, StateTime, Timeline } from "./timeline";
export { chooseView } from "./view";
/** ブロックを使える図の種類。ブロックの付け方と図の種類が受け付ける付け方から導く (#3348) */
export { blockKinds } from "./blocks/usable";

export type { CheckoutBlock, CheckoutDefinition, ReadCheckout } from "./checkout/read";
export type { CheckoutQuote, CheckoutState, CheckoutEvent, CheckoutView, CheckoutModel, CheckoutOptions, CheckoutController } from "./checkout/types";
// 判定の表の原本の `judge` の欄の型 (#3879)
export type { JudgeCase, JudgeFail, JudgeRule, JudgeSpec } from "./judge/types";
// 物の集まりの図の原本の `stock` の欄の型と、段の中の出来事の型 (#4178)
export type { StockCheck, StockDiff, StockEventDecl, StockFail, StockInput, StockItem, StockLine, StockLook, StockMake, StockNote, StockPick, StockPoint, StockPool, StockQueue, StockRefuse, StockRow, StockRule, StockSet, StockShape, StockSpec, StockStepEvent, StockTable, StockUnlock, StockUse } from "./stock/types";
// 部品の対応の図の原本の `pairs` の欄の型と、段の中の出来事の型 (#4178)
export type { PairsDiffer, PairsExample, PairsLook, PairsPair, PairsPart, PairsSide, PairsSpec, PairsStepEvent } from "./pairs/types";

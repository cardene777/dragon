/** `try` の図の描く部品を登録簿へ登録する、種類の登録の file (#3763)。読むだけで登録し、検査は使う種類の分だけを読む */
import * as tryKind from "../kinds/try";
import { registerKind } from "../kinds/registry";
import { registerStageReader } from "../stage-registry";
import { STAGE_READER } from "../stage-read";

registerKind("try", tryKind);
// 試す図の舞台 (#3593) の記法を読む処理。軽い入口は試す図を読む時と舞台の記法を読む時だけ後から読む
registerStageReader(STAGE_READER);

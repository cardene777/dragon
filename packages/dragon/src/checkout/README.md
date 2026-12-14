# 購入の操作図

`checkout`は、商品・配送・予算・最新条件の承認・利用上限付き支払い・注文を操作するdragon拡張です。
既存の箱の見た目を変える`blocks 1`とは別の、購入操作の意味を持つブロックです。
この拡張の定義は`version: 1`を要求します。

| ブロック | 定義するもの |
| --- | --- |
| `party` | 購入者、エージェント、販売事業者、決済事業者の表示名と役割 |
| `flow` | 4者の参照と、左右辺を水平につなぐ通信の表示 |
| `product` | 商品名、単価、数量の最小値・最大値・初期値、単位、販売店 |
| `delivery` / `option` | 配送の初期値と、名前・送料・説明・アイコンの選択肢 |
| `budget` | 予算の範囲・刻み・初期値 |
| `total` | 単価×数量＋送料の計算と、商品・配送への参照 |
| `approval` | 最新の合計への承認と、数量・配送変更時の失効 |
| `payment` | 承認額を上限にした、その購入・販売店だけへの支払い |
| `order` | 決済成功時に1件だけ作り、応答不達でも照会で増やさない注文 |
| `scenario` | 通常、決済拒否、応答不達の3つの結果 |

```ts
import { mountCheckout, parseCheckout } from "@cardenelabs/dragon/checkout";

const read = parseCheckout(source);
if (!read.ok) throw new Error(JSON.stringify(read.errors));
const controller = mountCheckout(element, source);
const snapshot = controller.getState();
controller.destroy();
```

`mountCheckout`が定義を検査し、各ブロックから値と操作を組み立てます。
描画はShadow DOM内に閉じ、複数の操作図の値とタイマーを共有しません。
`destroy`は描画・タイマー・監視・アニメーションを解除します。
表示名はHTMLとして評価せず、数式も列挙した計算規則だけを実行します。
金額は整数の円で、実決済・カード認証・期限経過・配送完了は扱いません。

`dragon check`はこの拡張のブロック、参照、初期値、計算・支払い・注文の規則を検査します。
この拡張は専用の`mountCheckout`を使います。
既存の`parseNotation`・`renderDiagram`・SVGや動画の書き出しへ対応したという意味ではありません。
画面の高さと接続はレスポンシブなHTMLで決まるため、ブラウザでの検証も行います。

記事の例は`examples/checkout/acp-purchase.dragon`にあります。

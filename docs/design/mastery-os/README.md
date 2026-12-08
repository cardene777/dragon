# MasteryOSのHTMLの図

MasteryOSの学習ページで、dragonの種類では描けずにHTMLで描いた図11枚と、図を組む部品のCSSを置く。
11枚とも、本人が段ごとの形を見て合格を出した図である。
dragonの記法で同じ図を描けるようにする時の見本として使う (#4182)。

## 図の一覧

| file | 問いの形 | 段 | 主な部品 |
|---|---|---|---|
| `figures/utxo/fig-set.html` | 誰が何を持ち、合わせて幾つか | 3 | `owners`、`owner`、`stack`、`disc`、`total` |
| `figures/utxo/fig-chain.html` | 何を使って何を作るか | 3 | `chain`、`origin`、`disc`、`tx`、`ar`、`fan`、`fee` |
| `figures/utxo/fig-change.html` | 1つの額がどう分かれるか | 4 | `chain`、`disc`、`tx`、`fan`、`fee rest`、`fee bad` |
| `figures/utxo/fig-double.html` | 同じ物を2回使おうとして、どちらが通るか | 3 | `chain duo`、`disc`、`tx`、`vd`、`ord` |
| `figures/utxo-and-accounts/fig-hold.html` | 2つの方式は額をどこに置くか | 3 | `duel`、`side`、`disc`、`state`、`root`、`acct` |
| `figures/utxo-and-accounts/fig-pay.html` | 1回の支払いで記録がどう変わるか | 4 | `duel`、`side`、`disc`、`tx`、`fan`、`state`、`acct`、`roll`、`delta` |
| `figures/utxo-and-accounts/fig-nonce.html` | 同じ額の2回目の支払いをどう止めるか | 4 | `duel`、`side`、`txs`、`vd`、`state`、`acct`、`roll`、`delta` |
| `figures/evm/fig-transition.html` | ブロックの取引で何が書き換わり、結果がどこに残るか | 5 | `flow`、`blocks`、`blk`、`b-row`、`tx`、`evm`、`state`、`acct`、`nodes`、`node` |
| `figures/evm/fig-stack.html` | 命令を1つずつ動かすと値がどう積まれるか | 4 | `lane`、`prog`、`op`、`alu`、`well`、`tile` |
| `figures/evm/fig-places.html` | 呼び出しの後に何が消えて何が残るか | 4 | `lane`、`call`、`well`、`mem`、`state`、`holder`、`acct`、`drawer`、`slot` |
| `figures/evm/fig-gas.html` | 限りの在る量を使い切るとどうなるか | 4 | `lane`、`prog`、`op`、`gas`、`cell`、`well`、`vd block` |

## 図の組み立て

1つの図は1つのHTMLで、`<ol class="fig-steps">`と`<div class="board">`を持つ。
`fig-steps`の`<li data-title>`が段の題で、`<li>`の中は空にする (段の説明は学習ページの本文が持つ)。
`board`の中は`figure-kit.css`の部品のclassだけで組み、寸法と色は図のHTMLに書かない。
`style`に書くのは、硬貨の大きさと棒の長さの割合 (`--v`、`--w`) だけである。

## 段の印

学習サイトは、段を変えるたびに段の印から次のclassを付け外しする。

| 印 | 付くclass | 意味 |
|---|---|---|
| `data-from="2"` | `is-hidden` (2より前) | その段から出る |
| `data-until="3"` | `is-hidden`、`is-past` (3より後) | その段まで出る。書き換わる値 (`roll`) の前の値は、`is-past`で上へ抜ける |
| `data-hl="2 3"` | `is-hl` | その段だけ橙の枠で見る所を示す |
| `data-dim="1"` | `is-dim` | その段だけ薄くする |
| `data-spent-from="2"` | `is-spent` | その段から使った形 (硬貨は中を抜いて錠を開け、ます目は空ける) |
| `data-ok-from`、`data-ng-from` | `is-ok`、`is-ng` | その段から受け入れ (緑) か断り (赤と✕) |
| `data-done-from="3"` | `is-done` | 命令の並びで、その段から動き終えた行 |

## 動き

段を1つ進めた時だけ、学習サイトが次の物を動かす。
動きを減らす設定の時と、段を戻した時は動かさない。

- `data-into="<相手のdata-id>"`を持つ物は、`data-spent-from`の段で写しが相手の中へ縮みながら入る。硬貨は入る前に鍵が錠を開ける
- `data-out-of="<相手のdata-id>"`を持つ物は、出る段で相手の場所から自分の場所へ出てくる
- 書き換わる値は`<span class="roll">`の中に段ごとの値を重ね、前の値が上へ抜けて新しい値が下から入る。値の右の増減の札 (`delta`) は書き換わる段だけに出る
- 流れ (`chain`) と横の並び (`lane`) の中で出ていない物は場所を取らず、物が出るか消えると周りの物を前の場所から寄せる
- スタックの筒 (`well`) に新しく積む積み木は上から落ちる
- 物の間の`ar`は場所を空けるだけで、線は物の場所から計算して引く。その段で見る物へ入る線は、中を値の玉か点が流れる。硬貨の図 (`board coins`) の線は点の道にする

## 見方

`figure-kit.css`を読み込んだページに図のHTMLの`body`の中身を置き、上の表のとおり段の印からclassを付けると、段ごとの形になる。
MasteryOSでは、学習サイトの図の部品が図をshadow rootに入れ、段のボタンと再生を付けて描いている。
色と字は`--text`、`--surface`、`--field-1`などの値を受け継ぎ、無い時は紙と墨の値を使う。

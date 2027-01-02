const o=`// 箱2つと線1本だけの、いちばん短い図。
sequence ログインを頼む

box ブラウザ as 利用者のブラウザ [note: 利用者が操作する, color: slate, icon: globe]
box アプリ [note: ログインを頼む側, color: blue, icon: app]

step ログインを押す
  say 利用者がアプリのログインを押す。アプリは本人の確認を認可サーバーに任せる。
  ブラウザ -> アプリ: GET /login
`,a=`// The shortest diagram, with two boxes and one line.
sequence Ask to sign in

box browser as User's browser [note: operated by the user, color: slate, icon: globe]
box app as App [note: asks for sign-in, color: blue, icon: app]

step Press sign in
  say The user presses the app's sign-in button. The app leaves identity checks to the authorization server.
  browser -> app: GET /login
`,s=`// OAuth 2.0の認可コードとPKCEで、ログインしてからAPIを呼ぶまで。
sequence OAuth 2.0でログインしてAPIを呼ぶ (認可コードとPKCE)

box ブラウザ as 利用者のブラウザ [note: 利用者が操作する, color: slate, icon: globe]
box アプリ [note: ログインを頼む側, color: blue, icon: app]
box 認可 as 認可サーバー [note: 本人を確かめる, color: violet, icon: shield]
box API [note: 利用者のデータ, color: green, icon: server]

strip アプリが持つ値: state, code_verifier, 認可コード, アクセストークン, リフレッシュトークン

step ログインを押す
  say 利用者がアプリのログインを押す。アプリはIDもパスワードも受け取らず、本人の確認を認可サーバーに任せる。
  code GET /login
  ブラウザ -> アプリ: GET /login

step 鍵の元を作る
  say アプリが使い捨てのcode_verifierを作り、そのSHA-256をcode_challengeにする。戻りを見分けるstateも作り、手元に残す。
  code code_challenge = BASE64URL(SHA-256(code_verifier))
  act アプリ: 鍵の元を作る
  set code_verifier: dBjf…
  set state: af0i…

step 認可サーバーへ回す
  say アプリはブラウザを認可サーバーへリダイレクトする。code_challengeとstateはURLに載り、ブラウザを通って運ばれる。
  code GET /authorize?code_challenge=…&state=…
  アプリ -> ブラウザ: 302で転送 [tag: challenge]
  ブラウザ -> 認可: GET /authorize [tag: challenge]

step ログインと同意
  say 認可サーバーが利用者を確かめ、アプリに渡す範囲 (scope)への同意を取る。パスワードはアプリに一度も渡らない。
  認可 -> ブラウザ: ログイン画面
  ブラウザ -> 認可: IDとパスワードと同意

step 認可コードを付けて戻す
  say 認可サーバーは短命の認可コードを発行し、登録済みのredirect_uriへブラウザを戻す。コードもブラウザを通る。
  code 302 redirect_uri?code=…&state=…
  認可 -> ブラウザ: 302で転送 [tag: code]
  ブラウザ -> アプリ: GET /callback [tag: code]
  set 認可コード: Splx…

step stateを確かめる
  say アプリは戻ったstateが送った値と同じかを確かめる。違えば他人が仕組んだ戻りとみなして捨てる。
  act アプリ: stateを照らす
  set state [tag: 一致]

step コードを交換する
  say アプリは認可コードとcode_verifierを、ブラウザを通さず認可サーバーへ直接送る。
  code POST /token  code=…&code_verifier=…
  アプリ -> 認可: POST /token [tag: code + verifier]
  set code_verifier [tag: 渡した]
  set 認可コード [tag: 渡した]

step 照らし合わせる
  say 認可サーバーはcode_verifierのSHA-256が最初のcode_challengeと同じか、コードが未使用で期限内かを確かめ、コードを使用済みにする。
  act 認可: 照らし合わせる
  set 認可コード [tag: 使えない]

step トークンを返す
  say 通ればアクセストークンとリフレッシュトークンを返す。コードだけを盗んだ者はcode_verifierを知らないので、前のステップで弾かれる。
  code access_token, refresh_token, expires_in
  認可 -> アプリ: 200でトークンを返す [tag: access + refresh]
  note アプリ: トークンを持つ
  set アクセストークン: eyJh… [tag: 60分]
  set リフレッシュトークン: 8xLO… [tag: 保管]

step APIを呼ぶ
  say アプリはアクセストークンをAuthorizationヘッダに載せてAPIを呼ぶ。
  code Authorization: Bearer <access_token>
  アプリ -> API: GET /me [tag: Bearer]

step 確かめて返す
  say APIはトークンの署名、期限、許された範囲を確かめ、通れば利用者のデータを返す。
  act API: トークンを確かめる
  API -> アプリ: 200でデータを返す
  note API: データを返した

step ログイン後の画面を返す
  say アプリはデータで画面を作って返す。アクセストークンが切れたら、リフレッシュトークンで新しく取り直す。
  アプリ -> ブラウザ: ログイン後の画面
  note ブラウザ: ログイン済み
`,r=`// Sign in with the OAuth 2.0 authorization code and PKCE, then call an API.
sequence Sign in with OAuth 2.0 and call an API (authorization code and PKCE)

box browser as User's browser [note: operated by the user, color: slate, icon: globe]
box app as App [note: asks for sign-in, color: blue, icon: app]
box auth as Authorization server [note: checks who you are, color: violet, icon: shield]
box API [note: the user's data, color: green, icon: server]

strip Values the app holds: state, code_verifier, authorization code, access token, refresh token

step Press sign in
  say The user presses the app's sign-in button. The app never receives an ID or a password and leaves identity checks to the authorization server.
  code GET /login
  browser -> app: GET /login

step Make the key material
  say The app makes a one-time code_verifier and uses its SHA-256 as the code_challenge. It also makes a state to recognise the return trip and keeps it.
  code code_challenge = BASE64URL(SHA-256(code_verifier))
  act app: make the key material
  set code_verifier: dBjf…
  set state: af0i…

step Send to the authorization server
  say The app redirects the browser to the authorization server. code_challenge and state ride in the URL and travel through the browser.
  code GET /authorize?code_challenge=…&state=…
  app -> browser: 302 redirect [tag: challenge]
  browser -> auth: GET /authorize [tag: challenge]

step Sign in and consent
  say The authorization server checks the user and asks for consent to the scope the app will get. The password never reaches the app.
  auth -> browser: sign-in screen
  browser -> auth: ID, password and consent

step Return with an authorization code
  say The authorization server issues a short-lived authorization code and sends the browser back to the registered redirect_uri. The code also passes through the browser.
  code 302 redirect_uri?code=…&state=…
  auth -> browser: 302 redirect [tag: code]
  browser -> app: GET /callback [tag: code]
  set authorization code: Splx…

step Check the state
  say The app checks that the returned state equals the one it sent. If not, it treats the return as forged and drops it.
  act app: compare the state
  set state [tag: match]

step Exchange the code
  say The app sends the authorization code and code_verifier straight to the authorization server, not through the browser.
  code POST /token  code=…&code_verifier=…
  app -> auth: direct POST /token [tag: code + verifier]
  set code_verifier [tag: sent]
  set authorization code [tag: sent]

step Compare
  say The authorization server checks that the SHA-256 of code_verifier equals the first code_challenge and that the code is unused and unexpired, then marks the code as used.
  act auth: compare
  set authorization code [tag: spent]

step Return the tokens
  say If everything matches, it returns an access token and a refresh token. Someone who stole only the code does not know code_verifier, so the previous step stops them.
  code access_token, refresh_token, expires_in
  auth -> app: direct 200 tokens [tag: access + refresh]
  note app: holds the tokens
  set access token: eyJh… [tag: 60 min]
  set refresh token: 8xLO… [tag: stored]

step Call the API
  say The app puts the access token in the Authorization header and calls the API.
  code Authorization: Bearer <access_token>
  app -> API: GET /me [tag: Bearer]

step Check and answer
  say The API checks the token's signature, expiry and allowed scope, and returns the user's data if it passes.
  act API: check the token
  API -> app: 200 data
  note API: returned the data

step Return the signed-in page
  say The app builds a page from the data and returns it. When the access token expires, it gets a new one with the refresh token.
  app -> browser: signed-in page
  note browser: signed in
`,i=`// Chainlink CCIPでメッセージとトークンが送信元チェーンから送信先チェーンへ届くまで。
architecture Chainlink CCIPでトークンを別のチェーンへ送る

group 送信元 as 送信元チェーン [note: Ethereumなど, color: blue, icon: chain]
  box 送るアプリ as 送る側のアプリ [note: メッセージを作る, icon: app]
  box 送信元Router as Router [note: ただ1つの入口, icon: router]
  box OnRamp [note: 確かめて送り出す, icon: on]
  box 送信元Pool as Token Pool [note: ロックかバーン, icon: pool]
  box ブロック [note: 送信元チェーンの記録, icon: block]
end

group 網 as Chainlinkネットワーク [note: DON, color: amber, icon: net]
  box Verifier as Committee Verifier [note: 署名を集めて証明を作る, icon: sign]
  box Indexer [note: 証明を置く, icon: idx]
  box Executor [note: 実行を頼む, icon: exe]
end

group 送信先 as 送信先チェーン [note: Arbitrumなど, color: green, icon: chain]
  box OffRamp [note: 確かめて実行する, icon: off]
  box 送信先Router as Router [note: ただ1つの入口, icon: router]
  box 送信先Pool as Token Pool [note: アンロックかミント, icon: pool]
  box 受けるアプリ as 受け取る側のアプリ [note: 受け取って処理する, icon: app]
end

strip メッセージ: ID, 宛先, 受け取る側, データ, トークン, 署名, 状態

about 送るアプリ: 受け取る側や送るデータ、トークンを入れたメッセージを作る。できたメッセージを入口のRouterに渡す。
about 送信元Router: 送る側のアプリが使う、ただ1つの入口。メッセージを宛先に合ったOnRampへ渡す。
about OnRamp: 送るトークンやデータ、宛先を確かめる。通ったメッセージの番号を決める。
about 送信元Pool: 送るトークンを預かるか、使えないようにする。トークンは送信元チェーンから出ていく。
about ブロック: 送信元チェーンにメッセージを記録する。記録が巻き戻らない状態になるまで待つ。
about Verifier: 送信元の記録とメッセージが合っているかを確かめて署名する。必要な数の署名がそろうと証明になる。
about Indexer: メッセージの番号と、その証明を結び付けて置く。証明は誰でも取り出せる。
about Executor: メッセージと必要な証明をIndexerから集める。送信先のOffRampへ実行を頼む。
about OffRamp: 送信先で必要な証明を確かめる。必要な証明が1つでも通らなければ実行しない。
about 送信先Router: OffRampからの呼び出しを、受け取る側のアプリに渡す。
about 送信先Pool: トークンを預かりから出すか新しく発行する。トークンは受け取る側に直接渡る。
about 受けるアプリ: 送信先でメッセージとトークンを受け取って処理する。
about 送信元: メッセージを作り、送り出したことを記録する側のチェーン。
about 網: 送信元の記録を確かめ、証明をそろえて送信先へ渡す仕組み。
about 送信先: 証明を確かめ、メッセージやトークンを受け取る側のチェーン。
about 送るアプリ->送信元Router: 宛先、データ、トークンを入れたメッセージをRouterに渡す。
about 送信元Router->OnRamp: Routerが、宛先に合う送り出し口へメッセージを渡す。
about OnRamp->送信元Pool: 送るトークンをロックするか、バーンする。
about OnRamp->ブロック: メッセージを送ったことを、送信元チェーンのブロックに記録する。
about ブロック->Verifier: 確定した記録をもとに、メッセージが記録と合っているかを確かめる。
about Verifier->Indexer: そろえた署名を証明にし、メッセージの番号と結び付けて置く。
about Indexer->Executor: 送信先から求められる証明とメッセージを集める。
about Executor->OffRamp: Executorが、送信先のOffRampに実行を頼む。
about OffRamp->送信先Pool: Token Poolに、トークンのアンロックかミントを頼む。
about 送信先Pool->受けるアプリ: アンロックされたか新しくミントされたトークンを、受け取る側に直接渡す。
about OffRamp->送信先Router: OffRampが、受け取る側への呼び出しをRouterに渡す。
about 送信先Router->受けるアプリ: 受け取る側のアプリを呼び出す。最後まで通ると成功として記録する。

info 送信元Pool 持っているデータ: 預かったトークン
info OnRamp 止まった時: 新しいメッセージを送り出せない。送り終えた分は届く。
info Verifier 止まった時: 必要な数の署名がそろうまで、証明ができない。
info Indexer 持っているデータ: メッセージの番号, 証明
info Executor 止まった時: 実行の呼び出しはだれでもできるので、ほかの人が代わりに頼める。
info OffRamp 止まった時: 証明が1つでも通らなければ、実行しない。
info 送信先Pool 持っているデータ: 渡すためのトークン
info 送るアプリ->送信元Router 渡し方: ccipSend()を呼び、手数料をLINKかそのチェーンの通貨で払う。
info ブロック->Verifier 渡し方: 記録が確定した後に、各ノードが見に来る。送る側は待たない。
info Executor->OffRamp 渡し方: execute()を呼ぶ。だれでも呼べる。
info Executor->OffRamp うまくいかない時: 証明がそろっていれば、もう一度呼び直せる。

step 送る
  say 送る側のアプリがメッセージを作り、RouterのccipSend()を呼ぶ。メッセージには受け取る側、データ、送るトークンを入れ、手数料をLINKかそのチェーンの通貨で払う。
  code ccipSend(宛先チェーン, メッセージ)
  set ID: まだない
  set 宛先: Arbitrum
  set 受け取る側: 0x7a1c…3f
  set データ: 注文 #42
  set トークン: 100 USDC
  送るアプリ -> 送信元Router: ccipSend() [side: above]

step 受け付ける
  say Routerが宛先に合ったOnRampへ渡す。Routerはアプリから見たただ1つの入口で、どのチェーンでも同じ形をしている。
  送信元Router -> OnRamp

step 中身を確かめる
  say OnRampがトークンの数、ガスの上限、データの長さを確かめ、宛先が緊急停止されていないことも確かめる。通ったメッセージのIDが決まる。
  act OnRamp: 中身を確かめる
  set ID: 0x9f3c…a1

step トークンを預ける
  say OnRampがToken PoolのlockOrBurn()を呼ぶ。トークンはロックされるかバーンされ、送信元チェーンから出ていく。一度に送れる量の上限もここで効く。
  code lockOrBurn()
  OnRamp -> 送信元Pool: lockOrBurn() [carry: coin, side: below]
  note 送信元Pool: −100 USDC

step 出来事を残す
  say OnRampがCCIPMessageSentを出し、メッセージは送信元チェーンのブロックに記録される。
  code CCIPMessageSent
  OnRamp -> ブロック: CCIPMessageSent [side: left]

step 確定を待つ
  say 既定では、そのブロックが確定するまで先へ進まない。チェーンごとの確定の条件を満たし、巻き戻らない状態になってから検証に入る。
  act ブロック: 確定を待つ

step 検証して署名する
  say Committee Verifier (ChainlinkのDON)の各ノードが、送信元チェーンの記録とメッセージが合っているかを確かめて署名する。定足数の署名がそろうと、そのメッセージの証明になる。
  ブロック -> Verifier [async]
  act Verifier: 署名を集める
  set 署名 [tag: 証明できた]

step 証明を置く
  say 証明はメッセージのIDに結び付けてIndexerに置かれ、誰でも取り出せる。
  code VerifierResult
  Verifier -> Indexer: VerifierResult [tag: 証明, side: above]
  note Indexer: 証明を置いた

step 証明をそろえる
  say Executorがメッセージと、送信先が求める全ての証明をIndexerから集め、送信先チェーンへ運ぶ。
  Indexer -> Executor

step 実行を頼む
  say Executorが送信先チェーンのOffRampのexecute()を呼ぶ。この呼び出しは誰でもでき、Executorは代わりに打っているだけ。
  code OffRamp.execute()
  Executor -> OffRamp: execute() [side: right]
  set 状態: UNTOUCHED

step 証明を確かめる
  say OffRampが各CCVに証明を確かめさせる。求められたCCVが1つでも通らなければ実行しない。
  act OffRamp: 証明を確かめる
  note OffRamp: CCVで確かめる
  set 署名 [tag: 検証済み]

step トークンを渡す
  say OffRampがToken PoolのreleaseOrMint()を呼ぶ。トークンはアンロックされるか新しくミントされ、受け取る側へ直接渡る。
  code releaseOrMint()
  note OffRamp: 確かめて実行する
  OffRamp -> 送信先Pool: releaseOrMint() [carry: none, side: above]
  note 送信先Pool: 100 USDCを発行
  送信先Pool -> 受けるアプリ [carry: coin]
  note 受けるアプリ: +100 USDC

step 届ける
  say OffRampがRouterを通して受け取る側のccipReceive()を呼ぶ。最後まで通ると、メッセージはSUCCESSとして記録される。
  code ccipReceive()
  OffRamp -> 送信先Router
  送信先Router -> 受けるアプリ
  note 受けるアプリ: ccipReceive()
  set 状態: SUCCESS
  note 受けるアプリ: 注文 #42と100 USDC
  note OffRamp: SUCCESSを記録
`,l=`// How a message and tokens travel from the source chain to the destination chain with Chainlink CCIP.
architecture Send tokens to another chain with Chainlink CCIP

group src as Source chain [note: e.g. Ethereum, color: blue, icon: chain]
  box senderApp as Sending app [note: builds the message, icon: app]
  box srcRouter as Router [note: the single entry, icon: router]
  box OnRamp [note: checks and sends out, icon: on]
  box srcPool as Token Pool [note: locks or burns, icon: pool]
  box block as Block [note: source chain record, icon: block]
end

group net as Chainlink network [note: DON, color: amber, icon: net]
  box Verifier as Committee Verifier [note: signs and builds a proof, icon: sign]
  box Indexer [note: stores proofs, icon: idx]
  box Executor [note: requests execution, icon: exe]
end

group dst as Destination chain [note: e.g. Arbitrum, color: green, icon: chain]
  box OffRamp [note: checks and executes, icon: off]
  box dstRouter as Router [note: the single entry, icon: router]
  box dstPool as Token Pool [note: releases or mints, icon: pool]
  box receiverApp as Receiving app [note: receives and handles, icon: app]
end

strip Message: ID, destination, receiver, data, tokens, signatures, status

about senderApp: Builds a message with the receiver, the data, and the tokens, then hands it to the Router.
about srcRouter: The single entry for sending apps. It hands each message to the OnRamp for its destination.
about OnRamp: Checks the tokens, the data, and the receiver, then gives the message its number.
about srcPool: Locks or burns the tokens, so they leave the source chain.
about block: Records the message on the source chain. Everyone waits until the record cannot be rolled back.
about Verifier: Checks the message against the source chain and signs it. Enough signatures make a proof.
about Indexer: Stores each proof under its message number. Anyone can read the proofs.
about Executor: Collects the message and its proofs from the Indexer, then asks the OffRamp to execute.
about OffRamp: Checks the proofs on the destination chain. If any proof fails, it does not execute.
about dstRouter: Passes the call from the OffRamp to the receiving app.
about dstPool: Releases or mints the tokens and sends them straight to the receiver.
about receiverApp: Receives the message and the tokens on the destination chain and handles them.
about src: The chain that builds the message and records that it was sent.
about net: Checks the source record, gathers the proofs, and carries them to the destination.
about dst: The chain that checks the proofs and receives the message and the tokens.
about senderApp->srcRouter: Hands the Router a message with the receiver, the data, and the tokens.
about srcRouter->OnRamp: Passes the message to the OnRamp for its destination.
about OnRamp->srcPool: Locks or burns the tokens to send.
about OnRamp->block: Records in a source chain block that the message was sent.
about block->Verifier: Checks the message against the final record.
about Verifier->Indexer: Turns the signatures into a proof and stores it under the message number.
about Indexer->Executor: Collects the message and the proofs the destination asks for.
about Executor->OffRamp: Asks the OffRamp on the destination chain to execute.
about OffRamp->dstPool: Asks the Token Pool to release or mint the tokens.
about dstPool->receiverApp: Sends the released or minted tokens straight to the receiver.
about OffRamp->dstRouter: Hands the call for the receiver to the Router.
about dstRouter->receiverApp: Calls the receiving app. When it finishes, the message is recorded as a success.

info srcPool Data: locked tokens
info OnRamp If it stops: No new messages leave. Messages already sent still arrive.
info Verifier If it stops: No proof is made until there are enough signatures.
info Indexer Data: message numbers, proofs
info Executor If it stops: Anyone can make the call, so someone else can ask instead.
info OffRamp If it stops: If any proof fails, it does not execute.
info dstPool Data: tokens to hand over
info senderApp->srcRouter How: Calls ccipSend() and pays the fee in LINK or the chain's own coin.
info block->Verifier How: Each node comes to look after the record is final. The sender does not wait.
info Executor->OffRamp How: Calls execute(). Anyone can call it.
info Executor->OffRamp If it fails: With the proofs in place, it can be called again.

step Send
  say The sending app builds a message and calls the Router's ccipSend(). The message holds the receiver, the data and the tokens to send, and the fee is paid in LINK or the chain's own currency.
  code ccipSend(destination chain, message)
  set ID: not yet
  set destination: Arbitrum
  set receiver: 0x7a1c…3f
  set data: order #42
  set tokens: 100 USDC
  senderApp -> srcRouter: ccipSend() [side: above]

step Accept
  say The Router hands the message to the OnRamp for the destination. The Router is the app's single entry and has the same shape on every chain.
  srcRouter -> OnRamp

step Check the contents
  say The OnRamp checks the token amount, the gas limit and the data length, and that the destination is not under an emergency stop. A message that passes gets its ID.
  act OnRamp: check the contents
  set ID: 0x9f3c…a1

step Deposit the tokens
  say The OnRamp calls the Token Pool's lockOrBurn(). The tokens are locked or burned and leave the source chain. The limit on how much can be sent at once also applies here.
  code lockOrBurn()
  OnRamp -> srcPool: lockOrBurn() [carry: coin, side: below]
  note srcPool: −100 USDC

step Record the event
  say The OnRamp emits CCIPMessageSent, and the message is recorded in a block on the source chain.
  code CCIPMessageSent
  OnRamp -> block: CCIPMessageSent [side: left]

step Wait for finality
  say By default nothing moves on until that block is final. Verification starts once the chain's finality rule is met and the block can no longer roll back.
  act block: wait for finality

step Verify and sign
  say Each node of the Committee Verifier (Chainlink's DON) checks that the message matches the source chain record and signs it. Once a quorum of signatures is in, they form the message's proof.
  block -> Verifier [async]
  act Verifier: collect signatures
  set signatures [tag: proof]

step Store the proof
  say The proof is stored in the Indexer under the message ID, where anyone can fetch it.
  code VerifierResult
  Verifier -> Indexer: VerifierResult [tag: proof, side: above]
  note Indexer: stored the proof

step Gather the proofs
  say The Executor gathers the message and every proof the destination asks for from the Indexer and carries them to the destination chain.
  Indexer -> Executor

step Request execution
  say The Executor calls execute() on the destination chain's OffRamp. Anyone may make this call, and the Executor only makes it on someone's behalf.
  code OffRamp.execute()
  Executor -> OffRamp: execute() [side: right]
  set status: UNTOUCHED

step Check the proofs
  say The OffRamp has each CCV check the proofs. If any required CCV fails, it does not execute.
  act OffRamp: check the proofs
  note OffRamp: checked by CCVs
  set signatures [tag: verified]

step Hand over the tokens
  say The OffRamp calls the Token Pool's releaseOrMint(). The tokens are released or newly minted and go straight to the receiver.
  code releaseOrMint()
  note OffRamp: checks and executes
  OffRamp -> dstPool: releaseOrMint() [carry: none, side: above]
  note dstPool: minted 100 USDC
  dstPool -> receiverApp [carry: coin]
  note receiverApp: +100 USDC

step Deliver
  say The OffRamp calls the receiver's ccipReceive() through the Router. When it all goes through, the message is recorded as SUCCESS.
  code ccipReceive()
  OffRamp -> dstRouter
  dstRouter -> receiverApp
  note receiverApp: ccipReceive()
  set status: SUCCESS
  note receiverApp: order #42 and 100 USDC
  note OffRamp: recorded SUCCESS
`,c=`checkout acp as 速達で予算を超える購入 [version: 1, note: 配送や数量を変えて、最新の購入条件を承認してみてください。]

// 注文フローの4者。商品や配送とは独立したブロック。
party buyer as あなた [role: buyer, note: 購入の判断, icon: user]
party agent as エージェント [role: agent, note: 情報をつなぐ, icon: agent]
party seller as 販売事業者 [role: seller, note: 条件と注文, icon: shop]
party processor as 決済事業者 [role: payment, note: 支払いの処理, icon: card]
flow orders as 注文フロー [buyer: buyer, agent: agent, seller: seller, payment: processor, wire: horizontal, carry: message]

// 商品・数量と配送の選択肢。
product shoes as 白いランニングシューズ [price: 18000, min: 1, max: 3, initial: 1, unit: 足, merchant: シューズ店A, art: shoe]
delivery shipping as 配送方法を変える [initial: express]
option express as 速達 [for: shipping, fee: 2500, note: 早さを優先, icon: bolt]
option standard as 通常配送 [for: shipping, fee: 1000, note: 送料を抑える, icon: truck]
option pickup as 店頭受取 [for: shipping, fee: 0, note: 配送しない, icon: bag]

// 合計と承認。値を変えるとtotalを再計算し、古い承認を無効にする。
budget spending as 送料込みの予算 [min: 15000, max: 60000, step: 500, initial: 20000]
total quote as 販売事業者が返した合計 [product: shoes, delivery: shipping, rule: price * quantity + fee]
approval consent as 最新条件の承認 [total: quote, invalidates: "quantity, delivery"]

// 支払いの上限は予算ではなく承認額。応答不達でも注文と決済を重複させない。
payment delegated as この購入に限った支払い [approval: consent, limit: approved-total]
order result as 注文 [payment: delegated, policy: once]

// ヘッダーで選ぶケース。固定の段階再生ではなく購入操作の結果を分岐する。
scenario normal as 通常の購入 [outcome: normal]
scenario declined as 決済拒否 [outcome: decline]
scenario missing as 応答不達 [outcome: lost]
`,h=`checkout acp as "Express delivery exceeds the budget" [version: 1, note: "Change delivery or quantity, then approve the latest quote."]
party buyer as "You" [role: buyer, note: "Purchase decision", icon: user]
party agent as "Agent" [role: agent, note: "Connect information", icon: agent]
party seller as "Merchant" [role: seller, note: "Terms and orders", icon: shop]
party processor as "Payment provider" [role: payment, note: "Process payment", icon: card]
flow orders as "Order flow" [buyer: buyer, agent: agent, seller: seller, payment: processor, wire: horizontal, carry: message]
product shoes as "Running shoes" [price: 18000, min: 1, max: 3, initial: 1, unit: items, merchant: "Example shop", art: shoe]
delivery shipping as "Delivery" [initial: express]
option express as "Express" [for: shipping, fee: 2500, note: "Faster delivery", icon: bolt]
option standard as "Standard" [for: shipping, fee: 1000, note: "Lower delivery fee", icon: truck]
option pickup as "Pickup" [for: shipping, fee: 0, note: "No delivery", icon: bag]
budget spending as "Budget including delivery" [min: 15000, max: 60000, step: 500, initial: 20000]
total quote as "Merchant total" [product: shoes, delivery: shipping, rule: price * quantity + fee]
approval consent as "Approve latest terms" [total: quote, invalidates: "quantity, delivery"]
payment delegated as "Payment for this purchase" [approval: consent, limit: approved-total]
order result as "Order" [payment: delegated, policy: once]
scenario normal as "Normal purchase" [outcome: normal]
scenario declined as "Payment declined" [outcome: decline]
scenario missing as "Lost response" [outcome: lost]
`,p=`checkout acp as 通常配送の購入条件を承認する [version: 1, note: 配送や数量を変えて、最新の購入条件を承認してみてください。]

// 注文フローの4者。商品や配送とは独立したブロック。
party buyer as あなた [role: buyer, note: 購入の判断, icon: user]
party agent as エージェント [role: agent, note: 情報をつなぐ, icon: agent]
party seller as 販売事業者 [role: seller, note: 条件と注文, icon: shop]
party processor as 決済事業者 [role: payment, note: 支払いの処理, icon: card]
flow orders as 注文フロー [buyer: buyer, agent: agent, seller: seller, payment: processor, wire: horizontal, carry: message]

// 商品・数量と配送の選択肢。
product shoes as 白いランニングシューズ [price: 18000, min: 1, max: 3, initial: 1, unit: 足, merchant: シューズ店A, art: shoe]
delivery shipping as 配送方法を変える [initial: standard]
option express as 速達 [for: shipping, fee: 2500, note: 早さを優先, icon: bolt]
option standard as 通常配送 [for: shipping, fee: 1000, note: 送料を抑える, icon: truck]
option pickup as 店頭受取 [for: shipping, fee: 0, note: 配送しない, icon: bag]

// 合計と承認。値を変えるとtotalを再計算し、古い承認を無効にする。
budget spending as 送料込みの予算 [min: 15000, max: 60000, step: 500, initial: 20000]
total quote as 販売事業者が返した合計 [product: shoes, delivery: shipping, rule: price * quantity + fee]
approval consent as 最新条件の承認 [total: quote, invalidates: "quantity, delivery"]

// 支払いの上限は予算ではなく承認額。応答不達でも注文と決済を重複させない。
payment delegated as この購入に限った支払い [approval: consent, limit: approved-total]
order result as 注文 [payment: delegated, policy: once]

// ヘッダーで選ぶケース。固定の段階再生ではなく購入操作の結果を分岐する。
scenario normal as 通常の購入 [outcome: normal]
scenario declined as 決済拒否 [outcome: decline]
scenario missing as 応答不達 [outcome: lost]
`,d=`checkout acp as "Approve standard delivery" [version: 1, note: "Change delivery or quantity, then approve the latest quote."]
party buyer as "You" [role: buyer, note: "Purchase decision", icon: user]
party agent as "Agent" [role: agent, note: "Connect information", icon: agent]
party seller as "Merchant" [role: seller, note: "Terms and orders", icon: shop]
party processor as "Payment provider" [role: payment, note: "Process payment", icon: card]
flow orders as "Order flow" [buyer: buyer, agent: agent, seller: seller, payment: processor, wire: horizontal, carry: message]
product shoes as "Running shoes" [price: 18000, min: 1, max: 3, initial: 1, unit: items, merchant: "Example shop", art: shoe]
delivery shipping as "Delivery" [initial: standard]
option express as "Express" [for: shipping, fee: 2500, note: "Faster delivery", icon: bolt]
option standard as "Standard" [for: shipping, fee: 1000, note: "Lower delivery fee", icon: truck]
option pickup as "Pickup" [for: shipping, fee: 0, note: "No delivery", icon: bag]
budget spending as "Budget including delivery" [min: 15000, max: 60000, step: 500, initial: 20000]
total quote as "Merchant total" [product: shoes, delivery: shipping, rule: price * quantity + fee]
approval consent as "Approve latest terms" [total: quote, invalidates: "quantity, delivery"]
payment delegated as "Payment for this purchase" [approval: consent, limit: approved-total]
order result as "Order" [payment: delegated, policy: once]
scenario normal as "Normal purchase" [outcome: normal]
scenario declined as "Payment declined" [outcome: decline]
scenario missing as "Lost response" [outcome: lost]
`,u=`checkout acp as 数量の変更後に条件を承認し直す [version: 1, note: 配送や数量を変えて、最新の購入条件を承認してみてください。]

// 注文フローの4者。商品や配送とは独立したブロック。
party buyer as あなた [role: buyer, note: 購入の判断, icon: user]
party agent as エージェント [role: agent, note: 情報をつなぐ, icon: agent]
party seller as 販売事業者 [role: seller, note: 条件と注文, icon: shop]
party processor as 決済事業者 [role: payment, note: 支払いの処理, icon: card]
flow orders as 注文フロー [buyer: buyer, agent: agent, seller: seller, payment: processor, wire: horizontal, carry: message]

// 商品・数量と配送の選択肢。
product shoes as 白いランニングシューズ [price: 18000, min: 1, max: 3, initial: 2, unit: 足, merchant: シューズ店A, art: shoe]
delivery shipping as 配送方法を変える [initial: express]
option express as 速達 [for: shipping, fee: 2500, note: 早さを優先, icon: bolt]
option standard as 通常配送 [for: shipping, fee: 1000, note: 送料を抑える, icon: truck]
option pickup as 店頭受取 [for: shipping, fee: 0, note: 配送しない, icon: bag]

// 合計と承認。値を変えるとtotalを再計算し、古い承認を無効にする。
budget spending as 送料込みの予算 [min: 15000, max: 60000, step: 500, initial: 40000]
total quote as 販売事業者が返した合計 [product: shoes, delivery: shipping, rule: price * quantity + fee]
approval consent as 最新条件の承認 [total: quote, invalidates: "quantity, delivery"]

// 支払いの上限は予算ではなく承認額。応答不達でも注文と決済を重複させない。
payment delegated as この購入に限った支払い [approval: consent, limit: approved-total]
order result as 注文 [payment: delegated, policy: once]

// ヘッダーで選ぶケース。固定の段階再生ではなく購入操作の結果を分岐する。
scenario normal as 通常の購入 [outcome: normal]
scenario declined as 決済拒否 [outcome: decline]
scenario missing as 応答不達 [outcome: lost]
`,m=`checkout acp as "Approve a changed quantity" [version: 1, note: "Change delivery or quantity, then approve the latest quote."]
party buyer as "You" [role: buyer, note: "Purchase decision", icon: user]
party agent as "Agent" [role: agent, note: "Connect information", icon: agent]
party seller as "Merchant" [role: seller, note: "Terms and orders", icon: shop]
party processor as "Payment provider" [role: payment, note: "Process payment", icon: card]
flow orders as "Order flow" [buyer: buyer, agent: agent, seller: seller, payment: processor, wire: horizontal, carry: message]
product shoes as "Running shoes" [price: 18000, min: 1, max: 3, initial: 2, unit: items, merchant: "Example shop", art: shoe]
delivery shipping as "Delivery" [initial: express]
option express as "Express" [for: shipping, fee: 2500, note: "Faster delivery", icon: bolt]
option standard as "Standard" [for: shipping, fee: 1000, note: "Lower delivery fee", icon: truck]
option pickup as "Pickup" [for: shipping, fee: 0, note: "No delivery", icon: bag]
budget spending as "Budget including delivery" [min: 15000, max: 60000, step: 500, initial: 40000]
total quote as "Merchant total" [product: shoes, delivery: shipping, rule: price * quantity + fee]
approval consent as "Approve latest terms" [total: quote, invalidates: "quantity, delivery"]
payment delegated as "Payment for this purchase" [approval: consent, limit: approved-total]
order result as "Order" [payment: delegated, policy: once]
scenario normal as "Normal purchase" [outcome: normal]
scenario declined as "Payment declined" [outcome: decline]
scenario missing as "Lost response" [outcome: lost]
`,b=`checkout acp as 応答不達でも注文を重ねない [version: 1, note: 配送や数量を変えて、最新の購入条件を承認してみてください。]

// 注文フローの4者。商品や配送とは独立したブロック。
party buyer as あなた [role: buyer, note: 購入の判断, icon: user]
party agent as エージェント [role: agent, note: 情報をつなぐ, icon: agent]
party seller as 販売事業者 [role: seller, note: 条件と注文, icon: shop]
party processor as 決済事業者 [role: payment, note: 支払いの処理, icon: card]
flow orders as 注文フロー [buyer: buyer, agent: agent, seller: seller, payment: processor, wire: horizontal, carry: message]

// 商品・数量と配送の選択肢。
product shoes as 白いランニングシューズ [price: 18000, min: 1, max: 3, initial: 1, unit: 足, merchant: シューズ店A, art: shoe]
delivery shipping as 配送方法を変える [initial: express]
option express as 速達 [for: shipping, fee: 2500, note: 早さを優先, icon: bolt]
option standard as 通常配送 [for: shipping, fee: 1000, note: 送料を抑える, icon: truck]
option pickup as 店頭受取 [for: shipping, fee: 0, note: 配送しない, icon: bag]

// 合計と承認。値を変えるとtotalを再計算し、古い承認を無効にする。
budget spending as 送料込みの予算 [min: 15000, max: 60000, step: 500, initial: 20000]
total quote as 販売事業者が返した合計 [product: shoes, delivery: shipping, rule: price * quantity + fee]
approval consent as 最新条件の承認 [total: quote, invalidates: "quantity, delivery"]

// 支払いの上限は予算ではなく承認額。応答不達でも注文と決済を重複させない。
payment delegated as この購入に限った支払い [approval: consent, limit: approved-total]
order result as 注文 [payment: delegated, policy: once]

// ヘッダーで選ぶケース。固定の段階再生ではなく購入操作の結果を分岐する。
scenario normal as 通常の購入 [outcome: normal]
scenario declined as 決済拒否 [outcome: decline]
scenario missing as 応答不達 [outcome: lost]
`,f=`checkout acp as "Check an order after a lost response" [version: 1, note: "Change delivery or quantity, then approve the latest quote."]
party buyer as "You" [role: buyer, note: "Purchase decision", icon: user]
party agent as "Agent" [role: agent, note: "Connect information", icon: agent]
party seller as "Merchant" [role: seller, note: "Terms and orders", icon: shop]
party processor as "Payment provider" [role: payment, note: "Process payment", icon: card]
flow orders as "Order flow" [buyer: buyer, agent: agent, seller: seller, payment: processor, wire: horizontal, carry: message]
product shoes as "Running shoes" [price: 18000, min: 1, max: 3, initial: 1, unit: items, merchant: "Example shop", art: shoe]
delivery shipping as "Delivery" [initial: express]
option express as "Express" [for: shipping, fee: 2500, note: "Faster delivery", icon: bolt]
option standard as "Standard" [for: shipping, fee: 1000, note: "Lower delivery fee", icon: truck]
option pickup as "Pickup" [for: shipping, fee: 0, note: "No delivery", icon: bag]
budget spending as "Budget including delivery" [min: 15000, max: 60000, step: 500, initial: 20000]
total quote as "Merchant total" [product: shoes, delivery: shipping, rule: price * quantity + fee]
approval consent as "Approve latest terms" [total: quote, invalidates: "quantity, delivery"]
payment delegated as "Payment for this purchase" [approval: consent, limit: approved-total]
order result as "Order" [payment: delegated, policy: once]
scenario normal as "Normal purchase" [outcome: normal]
scenario declined as "Payment declined" [outcome: decline]
scenario missing as "Lost response" [outcome: lost]
`,y=`// AliceがRouterに頼み、100 USDCをWETHに替えてBobへ送るまで。
// 移した分は最後まで暫定で、一番外の呼び出しが戻ったステップで全てが確定する。
pipe 100 USDCをWETHに替えてBobへ送る

box alice as Alice
box router as SwapRouter
box usdc as USDC
box pool as LiquidityPool
box weth as WETH
box bob as Bob

hold alice: 1000 USDC
hold pool: 2000 USDC, 10 WETH
hold bob: 0 WETH
hold usdc: "allowance[alice][router]" 100

step AliceがRouterに交換を頼む
  say AliceがRouterに、100 USDCをWETHに替えてBobへ送るよう頼む。受け取る量は最低0.04 WETHにする。
  alice -> router: 100 USDCを交換

step Routerが道筋を確かめる
  say Routerが、交換の道筋にあるトークンの数を確かめる。
  check router: 2 == 2

step RouterがUSDCに移させる
  say RouterがUSDCに、Aliceの100 USDCをPoolへ移させる。
  router -> usdc: 100 USDCを移す

step USDCが許可額を確かめる
  say USDCが、AliceがRouterに許した額で足りるかを確かめる。
  check usdc: 100 >= 100

step 100 USDCがAliceからPoolへ移る
  say USDCがAliceの残高を減らしてPoolに足し、使った分だけ許可額を減らす。
  move usdc: 100 alice -> pool
  write usdc: "allowance[alice][router]" 0
  emit usdc: Transfer(alice, pool, 100)

step USDCが移し終えたと返す
  say USDCがRouterに、移し終えたと返す。変更はまだ暫定のまま。
  gist 移した分はまだ暫定で、取引が終わるまで確定しない
  return usdc: true

step RouterがPoolに交換を頼む
  say RouterがPoolに、受け取ったUSDCをWETHに替えてBobへ送るよう頼む。
  router -> pool: 100 USDCを交換

step Poolが払うWETHを計算する
  say Poolが今の比率で、100 USDCがWETHでいくらになるかを計算する。
  calc pool: 100 USDC -> 0.05 WETH

step 0.05 WETHはAliceの最低額を満たす
  say 払う0.05 WETHが、Aliceの決めた最低0.04 WETH以上かを確かめる。
  check pool: 0.05 WETH >= 0.04 WETH

step PoolがWETHに払わせる
  say PoolがWETHに、0.05 WETHをBobへ送らせる。
  pool -> weth: 0.05 WETHを送る

step 0.05 WETHがPoolからBobへ移る
  say WETHがPoolの残高を減らしてBobに足す。
  move weth: 0.05 pool -> bob
  emit weth: Transfer(pool, bob, 0.05)

step WETHが送り終えたと返す
  say WETHがPoolに、送り終えたと返す。
  return weth: true

step Poolが払った量を返す
  say PoolがRouterに、0.05 WETHを払ったと返す。内側の呼び出しが戻っても、変更は暫定のまま。
  gist 内側の呼び出しが戻っても、変更は暫定のまま
  return pool: 0.05 WETH

step 交換が終わる
  say 一番外の呼び出しが戻り、ここで全ての変更が確定する。
  gist 一番外の呼び出しが戻った時に、全ての変更が確定する
  return router: 0.05 WETH
`,g=`// Alice asks the router to turn 100 USDC into WETH and send it to Bob.
// What moves stays provisional to the end, and every change becomes final at the step where the outermost call returns.
pipe Swap 100 USDC into WETH for Bob

box alice as Alice
box router as SwapRouter
box usdc as USDC
box pool as LiquidityPool
box weth as WETH
box bob as Bob

hold alice: 1000 USDC
hold pool: 2000 USDC, 10 WETH
hold bob: 0 WETH
hold usdc: "allowance[alice][router]" 100

step Alice asks the router to swap
  say Alice asks the router to turn 100 USDC into WETH and send it to Bob. She wants at least 0.04 WETH.
  alice -> router: swap 100 USDC

step The router checks the path
  say The router checks how many tokens are on the swap path.
  check router: 2 == 2

step The router has USDC move the funds
  say The router asks USDC to move Alice's 100 USDC to the pool.
  router -> usdc: move 100 USDC

step USDC checks the allowance
  say USDC checks that what Alice allowed the router covers the amount.
  check usdc: 100 >= 100

step 100 USDC moves from Alice to the pool
  say USDC takes 100 from Alice, adds it to the pool, and lowers the allowance by what was used.
  move usdc: 100 alice -> pool
  write usdc: "allowance[alice][router]" 0
  emit usdc: Transfer(alice, pool, 100)

step USDC reports that it is done
  say USDC tells the router it has moved the funds. The changes are still provisional.
  gist The moved funds stay provisional until the swap ends
  return usdc: true

step The router asks the pool to swap
  say The router asks the pool to turn the USDC into WETH and send it to Bob.
  router -> pool: swap 100 USDC

step The pool prices the swap
  say At its current rate, the pool works out how much WETH 100 USDC is worth.
  calc pool: 100 USDC -> 0.05 WETH

step 0.05 WETH meets the minimum
  say The pool checks that the 0.05 WETH it pays is at least the 0.04 WETH Alice asked for.
  check pool: 0.05 WETH >= 0.04 WETH

step The pool has WETH pay Bob
  say The pool asks WETH to send 0.05 WETH to Bob.
  pool -> weth: send 0.05 WETH

step 0.05 WETH moves from the pool to Bob
  say WETH takes 0.05 from the pool and adds it to Bob.
  move weth: 0.05 pool -> bob
  emit weth: Transfer(pool, bob, 0.05)

step WETH reports that it is done
  say WETH tells the pool it has sent the funds.
  return weth: true

step The pool reports what it paid
  say The pool tells the router it paid 0.05 WETH. An inner call returning leaves the changes provisional.
  gist An inner call returning leaves the changes provisional
  return pool: 0.05 WETH

step The swap ends
  say The outermost call returns, and every change becomes final here.
  gist Every change becomes final when the outermost call returns
  return router: 0.05 WETH
`,w=`// 交換で受け取る量が最低額に届かず、取引の全てが取り消されるまで。
// 移した分も書き換えた値も出したイベントも、一番外の呼び出しが失敗したステップで全て元に戻る。
pipe 受け取る量が足りず交換が取り消される

box alice as Alice
box router as SwapRouter
box usdc as USDC
box pool as LiquidityPool
box weth as WETH
box bob as Bob

hold alice: 1000 USDC
hold pool: 2000 USDC, 10 WETH
hold bob: 0 WETH
hold usdc: "allowance[alice][router]" 100

step AliceがRouterに交換を頼む
  say AliceがRouterに、100 USDCをWETHに替えてBobへ送るよう頼む。受け取る量は最低0.06 WETHにする。
  alice -> router: 100 USDCを交換

step Routerが道筋を確かめる
  say Routerが、交換の道筋にあるトークンの数を確かめる。
  check router: 2 == 2

step RouterがUSDCに移させる
  say RouterがUSDCに、Aliceの100 USDCをPoolへ移させる。
  router -> usdc: 100 USDCを移す

step USDCが許可額を確かめる
  say USDCが、AliceがRouterに許した額で足りるかを確かめる。
  check usdc: 100 >= 100

step 100 USDCがAliceからPoolへ移る
  say USDCがAliceの残高を減らしてPoolに足し、使った分だけ許可額を減らす。
  move usdc: 100 alice -> pool
  write usdc: "allowance[alice][router]" 0
  emit usdc: Transfer(alice, pool, 100)

step USDCが移し終えたと返す
  say USDCがRouterに、移し終えたと返す。変更はまだ暫定のまま。
  return usdc: true

step RouterがPoolに交換を頼む
  say RouterがPoolに、受け取ったUSDCをWETHに替えてBobへ送るよう頼む。
  router -> pool: 100 USDCを交換

step Poolが払うWETHを計算する
  say Poolが今の比率で、100 USDCがWETHでいくらになるかを計算する。
  calc pool: 100 USDC -> 0.05 WETH

step 0.05 WETHはAliceの最低額に届かない
  say 払える0.05 WETHは、Aliceの決めた最低0.06 WETHより少ない。
  check pool: 0.05 WETH >= 0.06 WETH

step 交換の全てが取り消される
  say Poolが落ち、受け止める者がいないままRouterも落ちる。移した分も書き換えた値もイベントも、全て元に戻る。
  revert pool: INSUFFICIENT_OUTPUT_AMOUNT
  revert router: INSUFFICIENT_OUTPUT_AMOUNT
`,k=`// The swap pays out less than the minimum, and the whole transaction is undone.
// What moved, the value that was written, and the event that was emitted all go back at the step where the outermost call fails.
pipe The swap pays too little and is undone

box alice as Alice
box router as SwapRouter
box usdc as USDC
box pool as LiquidityPool
box weth as WETH
box bob as Bob

hold alice: 1000 USDC
hold pool: 2000 USDC, 10 WETH
hold bob: 0 WETH
hold usdc: "allowance[alice][router]" 100

step Alice asks the router to swap
  say Alice asks the router to turn 100 USDC into WETH and send it to Bob. She wants at least 0.06 WETH.
  alice -> router: swap 100 USDC

step The router checks the path
  say The router checks how many tokens are on the swap path.
  check router: 2 == 2

step The router has USDC move the funds
  say The router asks USDC to move Alice's 100 USDC to the pool.
  router -> usdc: move 100 USDC

step USDC checks the allowance
  say USDC checks that what Alice allowed the router covers the amount.
  check usdc: 100 >= 100

step 100 USDC moves from Alice to the pool
  say USDC takes 100 from Alice, adds it to the pool, and lowers the allowance by what was used.
  move usdc: 100 alice -> pool
  write usdc: "allowance[alice][router]" 0
  emit usdc: Transfer(alice, pool, 100)

step USDC reports that it is done
  say USDC tells the router it has moved the funds. The changes are still provisional.
  return usdc: true

step The router asks the pool to swap
  say The router asks the pool to turn the USDC into WETH and send it to Bob.
  router -> pool: swap 100 USDC

step The pool prices the swap
  say At its current rate, the pool works out how much WETH 100 USDC is worth.
  calc pool: 100 USDC -> 0.05 WETH

step 0.05 WETH misses the minimum
  say The 0.05 WETH the pool can pay is less than the 0.06 WETH Alice asked for.
  check pool: 0.05 WETH >= 0.06 WETH

step The whole swap is undone
  say The pool fails, nobody catches it, and the router fails too. What moved, the written value, and the events all go back.
  revert pool: INSUFFICIENT_OUTPUT_AMOUNT
  revert router: INSUFFICIENT_OUTPUT_AMOUNT
`,v=`// AliceのUSDCを、2つのPoolを順に通してWETH経由でDAIに替えるまで。
// 関係者とトークンが増えても、置き場所は書かずに同じ決まりで並ぶ。
pipe USDCをWETH経由でDAIに替える

box alice as Alice
box router as SwapRouter
box usdc as USDC
box pool1 as Pool1
box weth as WETH
box pool2 as Pool2
box dai as DAI

hold alice: 1000 USDC, 0 DAI
hold pool1: 2000 USDC, 10 WETH
hold pool2: 5 WETH, 20000 DAI

step AliceがRouterに交換を頼む
  say AliceがRouterに、100 USDCをDAIに替えるよう頼む。受け取る量は最低150 DAIにする。
  alice -> router: 100 USDCをDAIに交換

step Routerが道筋を確かめる
  say Routerが、道筋にあるトークンの数を確かめる。USDCとWETHとDAIの3つ。
  check router: 3 == 3

step 100 USDCがAliceからPool1へ移る
  say RouterがUSDCに頼み、Aliceの100 USDCをPool1へ移させる。
  router -> usdc: 100 USDCを移す
  move usdc: 100 alice -> pool1
  emit usdc: Transfer(alice, pool1, 100)
  return usdc: true

step RouterがPool1に交換を頼む
  say RouterがPool1に、USDCをWETHに替えてPool2へ送るよう頼む。
  router -> pool1: 100 USDCを交換

step Pool1がWETHの量を計算する
  say Pool1が今の比率で、100 USDCがWETHでいくらになるかを計算する。
  calc pool1: 100 USDC -> 0.05 WETH

step 0.05 WETHがPool1からPool2へ移る
  say Pool1がWETHに頼み、0.05 WETHをPool2へ送らせる。
  pool1 -> weth: 0.05 WETHを送る
  move weth: 0.05 pool1 -> pool2
  emit weth: Transfer(pool1, pool2, 0.05)
  return weth: true

step Pool1が払った量を返す
  say Pool1がRouterに、0.05 WETHを払ったと返す。
  return pool1: 0.05 WETH

step RouterがPool2に交換を頼む
  say RouterがPool2に、届いたWETHをDAIに替えてAliceへ送るよう頼む。
  router -> pool2: 0.05 WETHを交換

step Pool2がDAIの量を計算する
  say Pool2が今の比率で、0.05 WETHがDAIでいくらになるかを計算する。
  calc pool2: 0.05 WETH -> 160 DAI

step 160 DAIはAliceの最低額を満たす
  say 払う160 DAIが、Aliceの決めた最低150 DAI以上かを確かめる。
  check pool2: 160 DAI >= 150 DAI

step 160 DAIがPool2からAliceへ移る
  say Pool2がDAIに頼み、160 DAIをAliceへ送らせる。
  pool2 -> dai: 160 DAIを送る
  move dai: 160 pool2 -> alice
  emit dai: Transfer(pool2, alice, 160)
  return dai: true

step Pool2が払った量を返す
  say Pool2がRouterに、160 DAIを払ったと返す。
  return pool2: 160 DAI

step 交換が終わる
  say 一番外の呼び出しが戻り、2回の交換の変更が全て確定する。
  gist 一番外の呼び出しが戻った時に、2回の交換の変更が全て確定する
  return router: 160 DAI
`,x=`// Alice's USDC passes through two pools in turn and becomes DAI by way of WETH.
// More parties and tokens still line up by the same rules, with no positions written.
pipe Turn USDC into DAI by way of WETH

box alice as Alice
box router as SwapRouter
box usdc as USDC
box pool1 as Pool1
box weth as WETH
box pool2 as Pool2
box dai as DAI

hold alice: 1000 USDC, 0 DAI
hold pool1: 2000 USDC, 10 WETH
hold pool2: 5 WETH, 20000 DAI

step Alice asks the router to swap
  say Alice asks the router to turn 100 USDC into DAI. She wants at least 150 DAI.
  alice -> router: swap 100 USDC into DAI

step The router checks the path
  say The router checks how many tokens are on the path. There are three: USDC, WETH, and DAI.
  check router: 3 == 3

step 100 USDC moves from Alice to pool 1
  say The router asks USDC to move Alice's 100 USDC to pool 1.
  router -> usdc: move 100 USDC
  move usdc: 100 alice -> pool1
  emit usdc: Transfer(alice, pool1, 100)
  return usdc: true

step The router asks pool 1 to swap
  say The router asks pool 1 to turn the USDC into WETH and send it to pool 2.
  router -> pool1: swap 100 USDC

step Pool 1 prices the WETH
  say At its current rate, pool 1 works out how much WETH 100 USDC is worth.
  calc pool1: 100 USDC -> 0.05 WETH

step 0.05 WETH moves from pool 1 to pool 2
  say Pool 1 asks WETH to send 0.05 WETH to pool 2.
  pool1 -> weth: send 0.05 WETH
  move weth: 0.05 pool1 -> pool2
  emit weth: Transfer(pool1, pool2, 0.05)
  return weth: true

step Pool 1 reports what it paid
  say Pool 1 tells the router it paid 0.05 WETH.
  return pool1: 0.05 WETH

step The router asks pool 2 to swap
  say The router asks pool 2 to turn the WETH that arrived into DAI and send it to Alice.
  router -> pool2: swap 0.05 WETH

step Pool 2 prices the DAI
  say At its current rate, pool 2 works out how much DAI 0.05 WETH is worth.
  calc pool2: 0.05 WETH -> 160 DAI

step 160 DAI meets the minimum
  say Pool 2 checks that the 160 DAI it pays is at least the 150 DAI Alice asked for.
  check pool2: 160 DAI >= 150 DAI

step 160 DAI moves from pool 2 to Alice
  say Pool 2 asks DAI to send 160 DAI to Alice.
  pool2 -> dai: send 160 DAI
  move dai: 160 pool2 -> alice
  emit dai: Transfer(pool2, alice, 160)
  return dai: true

step Pool 2 reports what it paid
  say Pool 2 tells the router it paid 160 DAI.
  return pool2: 160 DAI

step The swap ends
  say The outermost call returns, and every change from both swaps becomes final.
  gist The changes of both swaps become final when the outermost call returns
  return router: 160 DAI
`,T=`// 1つ目のPoolの送金が落ちても、Routerが受け止めて2つ目のPoolで交換し直すまで。
// 落ちた呼び出しの内側の変更だけが元に戻り、Routerの変更は暫定のまま続く。
pipe 失敗した交換を別のPoolでやり直す

box alice as Alice
box router as SwapRouter
box usdc as USDC
box pool1 as Pool1
box weth as WETH
box pool2 as Pool2

hold alice: 1000 USDC, 0 WETH
hold router: 0 USDC
hold router: tries 0
hold pool1: 2000 USDC, 0.01 WETH
hold pool2: 2000 USDC, 10 WETH

step AliceがRouterに交換を頼む
  say AliceがRouterに、100 USDCをWETHに替えるよう頼む。
  alice -> router: 100 USDCを交換

step RouterがAliceのUSDCを預かる
  say RouterがUSDCに頼み、Aliceの100 USDCを自分へ移させる。試した回数も1にする。
  router -> usdc: 100 USDCを預かる
  move usdc: 100 alice -> router
  emit usdc: Transfer(alice, router, 100)
  return usdc: true
  write router: tries 1

step RouterがPool1に交換を頼む
  say RouterがPool1に、USDCをWETHに替えてAliceへ送るよう頼む。
  router -> pool1: 100 USDCを交換

step Pool1がUSDCを受け取る
  say Pool1がUSDCに頼み、Routerの100 USDCを自分へ移させる。
  pool1 -> usdc: 100 USDCを受け取る
  move usdc: 100 router -> pool1
  emit usdc: Transfer(router, pool1, 100)
  return usdc: true

step Pool1がWETHに払わせる
  say Pool1がWETHに、0.05 WETHをAliceへ送らせる。
  pool1 -> weth: 0.05 WETHを送る

step WETHの送金が残高不足で落ちる
  say Pool1のWETHは0.01しかない。WETHが落ち、それを受けてPool1も落ちる。
  check weth: 0.01 WETH >= 0.05 WETH
  revert weth: 残高不足
  revert pool1: 送金の失敗

step RouterがPool2で交換し直す
  say RouterはPool1の失敗を受け止め、Pool2に同じ交換を頼む。元に戻ったのはPool1の内側の変更だけ。
  gist 元に戻ったのはPool1の内側の変更だけで、外側の変更は残る
  router -> pool2: 100 USDCを交換

step Pool2がUSDCを受け取る
  say Pool2がUSDCに頼み、Routerの100 USDCを自分へ移させる。
  pool2 -> usdc: 100 USDCを受け取る
  move usdc: 100 router -> pool2
  emit usdc: Transfer(router, pool2, 100)
  return usdc: true

step 0.05 WETHがPool2からAliceへ移る
  say Pool2がWETHに頼み、0.05 WETHをAliceへ送らせる。
  pool2 -> weth: 0.05 WETHを送る
  move weth: 0.05 pool2 -> alice
  emit weth: Transfer(pool2, alice, 0.05)
  return weth: true

step Pool2が払った量を返す
  say Pool2がRouterに、0.05 WETHを払ったと返す。
  return pool2: 0.05 WETH

step 交換が終わる
  say 一番外の呼び出しが戻り、残った変更が全て確定する。
  gist 一番外の呼び出しが戻った時に、残った変更が全て確定する
  return router: 0.05 WETH
`,S=`// The first pool fails to pay, the router catches the failure, and the swap is tried again through the second pool.
// Only the changes inside the failed call go back, and the router's own changes stay provisional.
pipe Retry a failed swap through another pool

box alice as Alice
box router as SwapRouter
box usdc as USDC
box pool1 as Pool1
box weth as WETH
box pool2 as Pool2

hold alice: 1000 USDC, 0 WETH
hold router: 0 USDC
hold router: tries 0
hold pool1: 2000 USDC, 0.01 WETH
hold pool2: 2000 USDC, 10 WETH

step Alice asks the router to swap
  say Alice asks the router to turn 100 USDC into WETH.
  alice -> router: swap 100 USDC

step The router takes Alice's USDC
  say The router asks USDC to move Alice's 100 USDC to the router, and counts one try.
  router -> usdc: take 100 USDC
  move usdc: 100 alice -> router
  emit usdc: Transfer(alice, router, 100)
  return usdc: true
  write router: tries 1

step The router asks pool 1 to swap
  say The router asks pool 1 to turn the USDC into WETH and send it to Alice.
  router -> pool1: swap 100 USDC

step Pool 1 takes the USDC
  say Pool 1 asks USDC to move the router's 100 USDC to pool 1.
  pool1 -> usdc: take 100 USDC
  move usdc: 100 router -> pool1
  emit usdc: Transfer(router, pool1, 100)
  return usdc: true

step Pool 1 has WETH pay Alice
  say Pool 1 asks WETH to send 0.05 WETH to Alice.
  pool1 -> weth: send 0.05 WETH

step The WETH transfer fails for lack of funds
  say Pool 1 holds only 0.01 WETH. WETH fails, and pool 1 fails with it.
  check weth: 0.01 WETH >= 0.05 WETH
  revert weth: insufficient balance
  revert pool1: transfer failed

step The router tries pool 2
  say The router catches the failure of pool 1 and asks pool 2 for the same swap. Only the changes inside pool 1 went back.
  gist Only the changes inside pool 1 went back, and the outer changes stay
  router -> pool2: swap 100 USDC

step Pool 2 takes the USDC
  say Pool 2 asks USDC to move the router's 100 USDC to pool 2.
  pool2 -> usdc: take 100 USDC
  move usdc: 100 router -> pool2
  emit usdc: Transfer(router, pool2, 100)
  return usdc: true

step 0.05 WETH moves from pool 2 to Alice
  say Pool 2 asks WETH to send 0.05 WETH to Alice.
  pool2 -> weth: send 0.05 WETH
  move weth: 0.05 pool2 -> alice
  emit weth: Transfer(pool2, alice, 0.05)
  return weth: true

step Pool 2 reports what it paid
  say Pool 2 tells the router it paid 0.05 WETH.
  return pool2: 0.05 WETH

step The swap ends
  say The outermost call returns, and every change that is left becomes final.
  gist The remaining changes become final when the outermost call returns
  return router: 0.05 WETH
`,C=`// AliceがProxyを通してVaultに1 ETHを預けるまで。
// ETHは呼び出しに添えて送り、Proxyは処理を借りて自分の値に書き込み、価格は書き込めない呼び出しで読む。
pipe Proxyを通してVaultに1 ETHを預ける

box alice as Alice
box proxy as VaultProxy
box logic as VaultLogic
box oracle as PriceOracle

hold alice: 5 ETH
hold proxy: 0 ETH
hold proxy: owner alice
hold proxy: "deposits[alice]" 0
hold proxy: paused false

step AliceがProxyに1 ETHを添えて頼む
  say AliceがProxyのdepositを呼び、呼び出しに1 ETHを添えて送る。
  alice -> proxy: deposit [value: 1 ETH]

step ProxyがVaultLogicの処理を借りる
  say Proxyは処理を持たず、VaultLogicの処理を借りて自分の値の上で動かす。
  gist Proxyは処理を持たず、借りた処理をProxyの値の上で動かす
  proxy -> logic: deposit [call: delegate]

step 止まっていないかを確かめる
  say 借りた処理が、Vaultが止められていないかを確かめる。
  check logic: paused == false

step 価格を読むだけの呼び出し
  say 借りた処理がPriceOracleに価格を尋ねる。この呼び出しの中では何も書き込めない。
  gist 読むだけの呼び出しの中では、何も書き込めない
  logic -> oracle: price [call: static]

step PriceOracleが価格を返す
  say PriceOracleが今のETHの価格を返す。
  return oracle: 3200

step 預けた額をProxyの値に書く
  say 借りた処理が書き込む先は、VaultLogicではなくProxyの値になる。
  write logic: "deposits[alice]" 1

step 借りた処理が終わる
  say VaultLogicの処理が終わり、Proxyに戻る。
  return logic: true

step Proxyが預けた記録を出す
  say Proxyが、誰がいくら預けたかをイベントとして出す。
  emit proxy: Deposited(alice, 1)

step 預け入れが終わる
  say 一番外の呼び出しが戻り、ETHの送金も書き込んだ値も確定する。
  gist 一番外の呼び出しが戻った時に、ETHの送金も書き込んだ値も確定する
  return proxy: true
`,A=`// Alice deposits 1 ETH in a vault through a proxy.
// The ETH rides along with the call, the proxy borrows code that writes to its own values, and the price is read with a call that cannot write.
pipe Deposit 1 ETH in a vault through a proxy

box alice as Alice
box proxy as VaultProxy
box logic as VaultLogic
box oracle as PriceOracle

hold alice: 5 ETH
hold proxy: 0 ETH
hold proxy: owner alice
hold proxy: "deposits[alice]" 0
hold proxy: paused false

step Alice calls the proxy with 1 ETH
  say Alice calls deposit on the proxy and sends 1 ETH along with the call.
  alice -> proxy: deposit [value: 1 ETH]

step The proxy borrows the vault logic
  say The proxy has no code of its own, so it runs the code of VaultLogic on its own values.
  gist The proxy has no code of its own and runs the borrowed code on the proxy's values
  proxy -> logic: deposit [call: delegate]

step The vault checks it is not paused
  say The borrowed code checks that the vault has not been paused.
  check logic: paused == false

step A call that only reads the price
  say The borrowed code asks PriceOracle for the price. Nothing can be written inside this call.
  gist Nothing can be written inside a read-only call
  logic -> oracle: price [call: static]

step PriceOracle returns the price
  say PriceOracle returns the current price of ETH.
  return oracle: 3200

step The deposit is written to the proxy
  say The borrowed code writes to the values of the proxy, not of VaultLogic.
  write logic: "deposits[alice]" 1

step The borrowed code ends
  say The code of VaultLogic finishes and control goes back to the proxy.
  return logic: true

step The proxy records the deposit
  say The proxy emits an event saying who deposited how much.
  emit proxy: Deposited(alice, 1)

step The deposit ends
  say The outermost call returns, and the ETH sent and the value written both become final.
  gist The ETH transfer and the written values become final when the outermost call returns
  return proxy: true
`,D=`// AliceのUSDCを、Aggregatorが3つのPoolに分けてWETHに替え、手数料を引いた残りをRouterがBobへ送るまで。
// 関係者が15あり、Aggregatorの内側は1つの箱にまとまり、内側にしか出ない9の関係者の列は箱を開くまで描かない。
pipe Aggregatorが3つのPoolに分けて交換する

box alice as Alice
box router as Router
box agg as Aggregator
box usdc as USDC
box oracle as Oracle
box lib as Lib
box pool1 as Pool1
box pool2 as Pool2
box pool3 as Pool3
box weth as WETH
box pool4 as Pool4
box dai as DAI
box fee as Fee
box vault as Vault
box bob as Bob

hold alice: 1000 USDC
hold router: 0 WETH
hold agg: 0 USDC, 0 WETH
hold pool1: 2000 USDC, 10 WETH
hold pool2: 1500 USDC, 8 WETH
hold pool3: 1000 USDC, 6 WETH
hold pool4: 30 WETH, 100000 DAI
hold fee: 0 DAI
hold bob: 0 WETH
hold vault: volume 0

step AliceがRouterに交換を頼む
  say AliceがRouterに、100 USDCをWETHに替えてBobへ送るよう頼む。受け取る量は最低0.049 WETHにする。
  alice -> router: 100 USDCをWETHに交換

step 100 USDCがAliceからAggregatorへ移る
  say RouterがUSDCに頼み、Aliceの100 USDCをAggregatorへ移させる。
  router -> usdc: 100 USDCを移す
  move usdc: 100 alice -> agg
  emit usdc: Transfer(alice, agg, 100)
  return usdc: true

step RouterがAggregatorに交換を任せる
  say RouterがAggregatorに交換を任せる。内側のステップは1つの箱にまとまり、押すと開く。
  gist Aggregatorの内側のステップは、箱を押すと開く
  router -> agg: 100 USDCをWETHに交換 [fold]

step Aggregatorが価格と分け方を読む
  say Aggregatorが、Oracleから価格を、Libから3つのPoolへの分け方を読む。
  agg -> oracle: price [call: static]
  return oracle: 3200
  agg -> lib: split [call: static]
  return lib: 40/35/25

step Pool1で40 USDCを替える
  say AggregatorがPool1へ40 USDCを送り、Pool1が0.02 WETHを返す。
  agg -> usdc: 40 USDCを送る
  move usdc: 40 agg -> pool1
  return usdc: true
  agg -> pool1: 40 USDCを交換
  calc pool1: 40 USDC -> 0.02 WETH
  pool1 -> weth: 0.02 WETHを送る
  move weth: 0.02 pool1 -> agg
  return weth: true
  return pool1: 0.02 WETH

step Pool2で35 USDCを替える
  say AggregatorがPool2へ35 USDCを送り、Pool2が0.0175 WETHを返す。
  agg -> usdc: 35 USDCを送る
  move usdc: 35 agg -> pool2
  return usdc: true
  agg -> pool2: 35 USDCを交換
  calc pool2: 35 USDC -> 0.0175 WETH
  pool2 -> weth: 0.0175 WETHを送る
  move weth: 0.0175 pool2 -> agg
  return weth: true
  return pool2: 0.0175 WETH

step Pool3で25 USDCを替える
  say AggregatorがPool3へ25 USDCを送り、Pool3が0.0125 WETHを返す。
  agg -> usdc: 25 USDCを送る
  move usdc: 25 agg -> pool3
  return usdc: true
  agg -> pool3: 25 USDCを交換
  calc pool3: 25 USDC -> 0.0125 WETH
  pool3 -> weth: 0.0125 WETHを送る
  move weth: 0.0125 pool3 -> agg
  return weth: true
  return pool3: 0.0125 WETH

step 手数料をDAIに替えてFeeへ送る
  say AggregatorがPool4へ0.0005 WETHを送り、Pool4が1.6 DAIを手数料としてFeeへ送る。
  agg -> weth: 0.0005 WETHを送る
  move weth: 0.0005 agg -> pool4
  return weth: true
  agg -> pool4: 手数料をDAIに交換
  calc pool4: 0.0005 WETH -> 1.6 DAI
  pool4 -> dai: 1.6 DAIをFeeへ送る
  move dai: 1.6 pool4 -> fee
  return dai: true
  return pool4: 1.6 DAI

step 残りのWETHをRouterへ送る
  say Aggregatorが、残りの0.0495 WETHをRouterへ送る。
  agg -> weth: 0.0495 WETHを送る
  move weth: 0.0495 agg -> router
  emit weth: Transfer(agg, router, 0.0495)
  return weth: true

step 交換した量を記録する
  say AggregatorがVaultに、交換した量を記録させる。
  agg -> vault: 量を記録
  write vault: volume 100
  return vault: true

step Aggregatorが戻る
  say AggregatorがRouterに、0.0495 WETHを送ったと返す。
  return agg: 0.0495 WETH

step 0.0495 WETHはAliceの最低額を満たす
  say Routerが、受け取った0.0495 WETHが最低0.049 WETH以上かを確かめる。
  check router: 0.0495 WETH >= 0.049 WETH

step RouterがWETHをBobへ送る
  say RouterがWETHに頼み、0.0495 WETHをBobへ送らせる。
  router -> weth: 0.0495 WETHをBobへ送る
  move weth: 0.0495 router -> bob
  emit weth: Transfer(router, bob, 0.0495)
  return weth: true

step 交換が終わる
  say 一番外の呼び出しが戻り、15の関係者にまたがる変更が全て確定する。
  gist 一番外の呼び出しが戻った時に、15の関係者にまたがる変更が全て確定する
  return router: 0.0495 WETH
`,E=`// An aggregator splits Alice's USDC across three pools into WETH, takes a fee, and the router sends the rest to Bob.
// There are 15 parties. The inside of the aggregator folds into one box, and the 9 parties that appear only inside are not drawn until the box opens.
pipe An aggregator swaps across three pools

box alice as Alice
box router as Router
box agg as Aggregator
box usdc as USDC
box oracle as Oracle
box lib as Lib
box pool1 as Pool1
box pool2 as Pool2
box pool3 as Pool3
box weth as WETH
box pool4 as Pool4
box dai as DAI
box fee as Fee
box vault as Vault
box bob as Bob

hold alice: 1000 USDC
hold router: 0 WETH
hold agg: 0 USDC, 0 WETH
hold pool1: 2000 USDC, 10 WETH
hold pool2: 1500 USDC, 8 WETH
hold pool3: 1000 USDC, 6 WETH
hold pool4: 30 WETH, 100000 DAI
hold fee: 0 DAI
hold bob: 0 WETH
hold vault: volume 0

step Alice asks the router to swap
  say Alice asks the router to turn 100 USDC into WETH and send it to Bob. She wants at least 0.049 WETH.
  alice -> router: swap 100 USDC into WETH

step 100 USDC moves from Alice to the aggregator
  say The router asks USDC to move Alice's 100 USDC to the aggregator.
  router -> usdc: move 100 USDC
  move usdc: 100 alice -> agg
  emit usdc: Transfer(alice, agg, 100)
  return usdc: true

step The router hands the swap to the aggregator
  say The router leaves the swap to the aggregator. The steps inside fold into one box that opens when pressed.
  gist The aggregator's inner steps open when you press the folded box
  router -> agg: swap 100 USDC into WETH [fold]

step The aggregator reads the price and the split
  say The aggregator reads the price from Oracle and how to split across three pools from Lib.
  agg -> oracle: price [call: static]
  return oracle: 3200
  agg -> lib: split [call: static]
  return lib: 40/35/25

step Pool 1 swaps 40 USDC
  say The aggregator sends 40 USDC to pool 1, and pool 1 pays back 0.02 WETH.
  agg -> usdc: send 40 USDC
  move usdc: 40 agg -> pool1
  return usdc: true
  agg -> pool1: swap 40 USDC
  calc pool1: 40 USDC -> 0.02 WETH
  pool1 -> weth: send 0.02 WETH
  move weth: 0.02 pool1 -> agg
  return weth: true
  return pool1: 0.02 WETH

step Pool 2 swaps 35 USDC
  say The aggregator sends 35 USDC to pool 2, and pool 2 pays back 0.0175 WETH.
  agg -> usdc: send 35 USDC
  move usdc: 35 agg -> pool2
  return usdc: true
  agg -> pool2: swap 35 USDC
  calc pool2: 35 USDC -> 0.0175 WETH
  pool2 -> weth: send 0.0175 WETH
  move weth: 0.0175 pool2 -> agg
  return weth: true
  return pool2: 0.0175 WETH

step Pool 3 swaps 25 USDC
  say The aggregator sends 25 USDC to pool 3, and pool 3 pays back 0.0125 WETH.
  agg -> usdc: send 25 USDC
  move usdc: 25 agg -> pool3
  return usdc: true
  agg -> pool3: swap 25 USDC
  calc pool3: 25 USDC -> 0.0125 WETH
  pool3 -> weth: send 0.0125 WETH
  move weth: 0.0125 pool3 -> agg
  return weth: true
  return pool3: 0.0125 WETH

step Pool 4 turns the fee into DAI for Fee
  say The aggregator sends 0.0005 WETH to pool 4, and pool 4 sends 1.6 DAI to Fee as the fee.
  agg -> weth: send 0.0005 WETH
  move weth: 0.0005 agg -> pool4
  return weth: true
  agg -> pool4: swap the fee into DAI
  calc pool4: 0.0005 WETH -> 1.6 DAI
  pool4 -> dai: send 1.6 DAI to Fee
  move dai: 1.6 pool4 -> fee
  return dai: true
  return pool4: 1.6 DAI

step The rest of the WETH goes to the router
  say The aggregator sends the remaining 0.0495 WETH to the router.
  agg -> weth: send 0.0495 WETH
  move weth: 0.0495 agg -> router
  emit weth: Transfer(agg, router, 0.0495)
  return weth: true

step The swapped amount is recorded
  say The aggregator asks the vault to record how much was swapped.
  agg -> vault: record the amount
  write vault: volume 100
  return vault: true

step The aggregator returns
  say The aggregator tells the router it sent 0.0495 WETH.
  return agg: 0.0495 WETH

step 0.0495 WETH meets the minimum
  say The router checks that the 0.0495 WETH it received is at least 0.049 WETH.
  check router: 0.0495 WETH >= 0.049 WETH

step The router sends the WETH to Bob
  say The router asks WETH to send 0.0495 WETH to Bob.
  router -> weth: send 0.0495 WETH to Bob
  move weth: 0.0495 router -> bob
  emit weth: Transfer(router, bob, 0.0495)
  return weth: true

step The swap ends
  say The outermost call returns, and every change across the 15 parties becomes final.
  gist Every change across the 15 parties becomes final when the outermost call returns
  return router: 0.0495 WETH
`,P=`// スマホのOSの割合が、2018年から2024年までにどう移ったかをドーナツで比べる。
// 値は形を見せるための見本の数で、実際の調べた数ではない。
chart スマホのOSの割合 [shape: donut]

item ios as iOS [color: blue]
item android as Android [color: green]
item other as その他 [color: slate]

step 2018年
  say iOSが7割を占め、Androidが3割弱。
  set ios: 70
  set android: 29
  set other: 1

step 2021年
  say Androidが少しずつ伸び、3割を超える。
  set ios: 66
  set android: 33

step 2024年
  say Androidが4割近くまで伸び、差が縮まる。
  set ios: 60
  set android: 39
`,R=`// How the share of smartphone operating systems moved from 2018 to 2024, compared on a donut.
// The values are sample numbers that show the shape, not measured figures.
chart Smartphone OS share [shape: donut]

item ios as iOS [color: blue]
item android as Android [color: green]
item other as Other [color: slate]

step 2018
  say iOS holds 70 percent and Android a little under 30.
  set ios: 70
  set android: 29
  set other: 1

step 2021
  say Android grows step by step and passes 30 percent.
  set ios: 66
  set android: 33

step 2024
  say Android nears 40 percent and the gap narrows.
  set ios: 60
  set android: 39
`,B=`// 窓口ごとの問い合わせの件数が、4月から6月までにどう移ったかを横棒で比べる。
// 値は形を見せるための見本の数で、実際の調べた数ではない。
chart 窓口ごとの問い合わせの件数 [shape: bar]

item mail as メール [color: blue]
item chat as チャット [color: green]
item phone as 電話 [color: amber]

step 4月
  say メールと電話で受け、チャットはまだ開いていない。
  set mail: 120
  set phone: 64

step 5月
  say チャットを開くと、電話の件数が減る。
  set mail: 104
  set chat: 38
  set phone: 58

step 6月
  say チャットが伸び、メールの件数を追う。
  set mail: 86
  set chat: 81
  set phone: 41
`,H=`// How the number of support requests per channel moved from April to June, compared on bars.
// The values are sample numbers that show the shape, not measured figures.
chart Support requests by channel [shape: bar]

item mail as Email [color: blue]
item chat as Chat [color: green]
item phone as Phone [color: amber]

step April
  say Requests come by email and phone, and chat is not open yet.
  set mail: 120
  set phone: 64

step May
  say Chat opens, and phone requests drop.
  set mail: 104
  set chat: 38
  set phone: 58

step June
  say Chat grows and catches up with email.
  set mail: 86
  set chat: 81
  set phone: 41
`,U=`// ログインの入力を、パスワードと2FAの2つの判断で確かめる手順。
// どちらかの判断が「いいえ」ならエラーを出す。最初のステップより前の線は今回は通らない道で、点線で残る。
flow ログインの判断

box input as 入力
choice pw as パスワードは正しい？
choice otp as 2FAは正しい？
box done as ログイン [color: blue]
box err as エラーを出す [color: rose]

pw -> err: いいえ
otp -> err: いいえ

step 入力する
  say 利用者がIDとパスワードを入れる。
  start -> input

step パスワードを確かめる
  say サーバーがパスワードを照らし合わせる。
  input -> pw: 送る

step 2FAを確かめる
  say パスワードが合ったので、2FAのコードを確かめる。
  pw -> otp: はい

step ログインする
  say コードも合い、ログインが済む。「いいえ」の道は点線のまま残る。
  otp -> done: はい
  done -> finish
`,W=`// A login input checked by two choices, the password and the 2FA code.
// If either choice says no, an error is shown. Lines written before the first step are paths not taken this time and stay dotted.
flow Login check

box input as Input
choice pw as Password correct?
choice otp as 2FA correct?
box done as Signed in [color: blue]
box err as Show an error [color: rose]

pw -> err: No
otp -> err: No

step Enter
  say The user enters an ID and a password.
  start -> input

step Check the password
  say The server checks the password.
  input -> pw: Send

step Check the 2FA code
  say The password matched, so the 2FA code is checked.
  pw -> otp: Yes

step Sign in
  say The code matches too, and the user is signed in. The no paths stay dotted.
  otp -> done: Yes
  done -> finish
`,I=`// ログインの入力を、パスワードと2FAの2つの判断で確かめる手順の全ての道を走る。
// 判断のステップに「はい」と「いいえ」の線を並べて書くと、点が両方の道へ同時に走る。先に書いた線が本筋で真下へ進み、後に書いた線は横へ分かれる。
flow ログインの全ての道

box input as 入力
choice pw as パスワードは正しい？
choice otp as 2FAは正しい？
box done as ログイン [color: blue]
box err as エラーを出す [color: rose]

step 入力する
  say 利用者がIDとパスワードを入れる。
  start -> input

step パスワードを確かめる
  say サーバーがパスワードを照らし合わせる。
  input -> pw: 送る

step パスワードで分かれる
  say 合えば2FAへ、違えばエラーへ進む。
  pw -> otp: はい
  pw -> err: いいえ

step 2FAで分かれる
  say 合えばログインへ、違えばエラーへ進む。
  otp -> done: はい
  otp -> err: いいえ
  done -> finish
`,O=`// Every path of a login check by two choices, the password and the 2FA code.
// Write both answers of a choice in the same step, and dots run down both paths at once. The line written first goes straight down as the main path, and the line written after it branches to the side.
flow Every path of a login

box input as Input
choice pw as Password correct?
choice otp as 2FA correct?
box done as Signed in [color: blue]
box err as Show an error [color: rose]

step Enter
  say The user enters an ID and a password.
  start -> input

step Check the password
  say The server compares the password.
  input -> pw: Send

step Split on the password
  say A match goes on to 2FA, and anything else goes to the error.
  pw -> otp: Yes
  pw -> err: No

step Split on 2FA
  say A match signs in, and anything else goes to the error.
  otp -> done: Yes
  otp -> err: No
  done -> finish
`,L=`// 画面がAPIに頼み、結果が返るまでの往復。
sequence 注文の一覧を取る

box ブラウザ as 利用者のブラウザ [note: 一覧の画面を開く, color: slate, icon: globe]
box API as APIサーバー [note: 注文の一覧を返す, color: blue, icon: server]
box DB as 注文のDB [note: 注文を持つ, color: violet, icon: db]

step 一覧を頼む
  say 利用者が注文の画面を開くと、ブラウザがAPIサーバーに注文の一覧を頼む。
  ブラウザ -> API: GET /orders

step 注文を読む
  say APIサーバーが、その利用者の注文をDBから読む。
  API -> DB: SELECT orders

step 行が返る
  say DBが当てはまる行を返す。戻りの線の名前は線の下に置き、行きの線の名前と見分ける。
  DB -> API: 12行 [side: below]

step 一覧を返す
  say APIサーバーが行をJSONにして、ブラウザに200 OKで返す。
  API -> ブラウザ: 200 OK [side: below]
`,q=`// A screen asks an API and gets the result back.
sequence Fetch the order list

box browser as User's browser [note: opens the order screen, color: slate, icon: globe]
box api as API server [note: returns the order list, color: blue, icon: server]
box db as Order DB [note: holds the orders, color: violet, icon: db]

step Ask for the list
  say The user opens the order screen, and the browser asks the API server for the order list.
  browser -> api: GET /orders

step Read the orders
  say The API server reads that user's orders from the DB.
  api -> db: SELECT orders

step Rows come back
  say The DB returns the matching rows. The reply label sits under the line so it reads apart from the request label.
  db -> api: 12 rows [side: below]

step Return the list
  say The API server turns the rows into JSON and returns them to the browser with 200 OK.
  api -> browser: 200 OK [side: below]
`,F=`// Ethereumで送ったトランザクションが、ビルダーの入札を経てブロックに入り、投票されるまで。
// カード1枚が1人のビルダーのブロックで、チップ1枚が1件のトランザクション。自分の分は色の付いたチップで追う。
// ビルダーは順序を替えて封をし、提案者は金額だけを見て選び、中身を見ずに署名する。
lineup 入札でブロックの中身が決まるまで

role リレー [note: 中身を封で隠す]
role 提案者 [note: 見えるのは金額だけ]

box メモリプール [order: none]
box ビルダーA
box ビルダーB [color: violet]
box ビルダーC
box バリデーター [color: green, order: none]

item 送金, 交換, 発行, 預入, 返済, 清算, 償還 [note: 取引 (名前はその取引でする事)]
item 自分 [color: amber, note: 自分の取引]
item 裏1, 裏2 [color: blue, note: 裏 (メモリプールを通らずビルダーに直接届いた取引)]
item 票1, 票2, 票3, 票4, 票5, 票6, 票7, 票8, 票9, 票10, 票11, 票12 [color: green, label: ✓, note: 票]

step トランザクションが列に並ぶ
  say 送ったトランザクションはメモリプールに入り、ほかの人の分と一緒に待つ。
  line メモリプール: 送金, 自分, 交換, 発行, 預入, 返済, 清算, 償還

step ビルダーが順序を決めて入札する
  say ビルダーは順序を並べ替え、メモリプールにない取引も足してブロックを組み、金額を付ける。
  line ビルダーA: 送金, 交換, 自分, 発行, 預入, 返済, 清算, 償還
  line ビルダーB: 裏1, 裏2, 発行, 自分, 送金, 交換, 預入, 返済
  line ビルダーC: 送金, 交換, 発行, 預入, 返済, 清算, 償還
  note ビルダーA: 0.05 ETH
  note ビルダーB: 0.12 ETH
  note ビルダーC: 0.08 ETH

step リレーが封をして中身を隠す
  say リレーは中身を預かって隠す。提案者が中身を盗めないようにするため。
  role リレー
  seal ビルダーA
  seal ビルダーB
  seal ビルダーC

step 提案者に金額だけを見せる
  say 提案者に届くのは金額だけで、最も高いビルダーBを選ぶ。
  role 提案者
  pick ビルダーB

step 提案者が中身を見ずに署名する
  say 提案者は中身を見ないまま、ブロックの頭に署名する。
  role 提案者
  stamp ビルダーB: 署名済み

step 封を開けて全文を公開する
  say 署名を受けたリレーが全文を公開する。負けた列の中身は公開されない。
  role リレー
  open ビルダーB

step バリデーターが投票する
  say バリデーターが実行し直して確かめ、正しければ投票する。あなたの取引はBのブロックの4番目で確定する。
  line バリデーター: 票1, 票2, 票3, 票4, 票5, 票6, 票7, 票8, 票9, 票10, 票11, 票12
`,M=`// How a transaction sent on Ethereum gets into a block through builder bids and is voted on.
// Each card is one builder's block and each chip is one transaction. Your own transaction is the coloured chip.
// Builders reorder and seal their blocks, and the proposer picks by price alone and signs without seeing the contents.
lineup How an auction decides what goes in a block

role Relay [note: Seals the contents]
role Proposer [note: Sees only the price]

box Mempool [order: none]
box BuilderA as Builder A
box BuilderB as Builder B [color: violet]
box BuilderC as Builder C
box Validators [color: green, order: none]

item send, swap, mint, stake, repay, settle, redeem [note: Transaction (named for what it does)]
item mine [color: amber, note: Your transaction]
item private1, private2 [color: blue, note: Private (sent straight to a builder without the mempool)]
item v1, v2, v3, v4, v5, v6, v7, v8, v9, v10, v11, v12 [color: green, label: ✓, note: Vote]

step Transactions line up
  say A transaction you send enters the mempool and waits with everyone else's.
  line Mempool: send, mine, swap, mint, stake, repay, settle, redeem

step Builders pick an order and bid
  say Builders reorder the transactions, add private ones the mempool never saw, and name a price.
  line BuilderA: send, swap, mine, mint, stake, repay, settle, redeem
  line BuilderB: private1, private2, mint, mine, send, swap, stake, repay
  line BuilderC: send, swap, mint, stake, repay, settle, redeem
  note BuilderA: 0.05 ETH
  note BuilderB: 0.12 ETH
  note BuilderC: 0.08 ETH

step The relay seals the contents
  say The relay holds the contents and hides them, so the proposer cannot steal them.
  role Relay
  seal BuilderA
  seal BuilderB
  seal BuilderC

step The proposer sees only the price
  say Only the price reaches the proposer, who picks the highest bid, Builder B.
  role Proposer
  pick BuilderB

step The proposer signs without looking
  say The proposer signs the block header without seeing the contents.
  role Proposer
  stamp BuilderB: Signed

step The seal opens and the block is published
  say With the signature in hand, the relay publishes the full block. The losing blocks stay hidden.
  role Relay
  open BuilderB

step Validators vote
  say Validators re-execute the block and vote for it if it is correct. Your transaction is confirmed as #4 in Builder B's block.
  line Validators: v1, v2, v3, v4, v5, v6, v7, v8, v9, v10, v11, v12
`,N=`// Ethereumでブロックが出てから確定して戻せなくなるまで。
// 上の帯が最初の4 slotの拡大、下が3 epoch分 (96 slot)の時間軸で、細い棒1本が1 slot (12秒)。
// 全体を止めたまま針を進め、checkpointが提案、正当化、確定と進む様子を下の帯と一緒に追う。
time Ethereumのブロックが確定して戻せなくなるまで

scale slot 12s 96 [from: 3200]
period epoch 32 [from: 100]
row ブロック [color: blue, empty: 3 13 45 79]
row 票 [color: amber]
point C100 at 0
point C101 at 32
point C102 at 64
zoom 0-3

box 提案者 [color: blue, icon: user]
box ブロック [color: blue, icon: box]
box 委員会 [note: 全体の1/32, color: amber]

strip 確定の進み: 経過, C100, C101, C102, 今のepochの票 [meter: 2/3]

step ブロックを出す
  say 時間は12秒ごとのslotに区切られる。slotごとにvalidatorから1人が提案者に選ばれ、ブロックを1つ出す。
  提案者 -> ブロック [at: 0]
  set 経過: 0秒

step 委員会が投票する
  say 各validatorは1 epochに1回、割り当てられたslotで投票 (attestation)する。票は先頭のブロックとcheckpointを指す。
  code attestation = { head, source, target }
  委員会 -> ブロック [tag: 票, at: 0]
  now -> 0
  set 経過: 12秒
  set 今のepochの票: 3%

step 空くslotもある
  say 提案者が応答しないと、そのslotはブロックのないまま過ぎる。チェーンは止まらず、そのslotの票は1つ前のブロックを指す。
  提案者 -> ブロック [at: 1]
  委員会 -> ブロック [tag: 票, at: 1]
  提案者 -> ブロック [at: 2]
  委員会 -> ブロック [tag: 票, at: 2]
  委員会 -> ブロック [tag: 票, at: 3, into: 2]
  now -> 3
  set 経過: 48秒
  set 今のepochの票: 12%

step checkpointを決める
  say 32 slot (6.4分)で1 epoch。epochの最初のslotのブロックが、そのepochのcheckpointになる。ここではC100と呼ぶ。
  note C100: 提案済み [color: blue]
  span 0-31: 32 slot = 6.4分 [color: slate]
  set C100: 提案済み

step 票が積み上がる
  say epochの間に全validatorが1回ずつ投票するので、C100への票はslotごとに積み上がる。票の重さは持っているstakeで量る。
  now -> 31
  set 経過: 6分24秒
  set 今のepochの票: 97%

step 正当化する
  say epochの終わりの集計で、C100への票が全体のstakeの2/3を超えていれば、C100は正当化 (justified)される。
  note C100: 正当化 [color: violet]
  set C100: 正当化

step 次のepochも同じ
  say 次のepochではC101へ票が集まる。票は直前に正当化されたC100を起点 (source)、C101を目標 (target)として数える。
  code source C100 → target C101
  note C101: 提案済み [color: blue]
  now -> 63
  set 経過: 12分48秒
  set 今のepochの票: 97%
  set C101: 提案済み

step 前のcheckpointが確定する
  say C101も正当化されると、続けて正当化された2つのうち前のC100が確定 (finalized)する。C100の提案から約2 epoch、12.8 分。
  C100 -> C101: 2/3を超えた [carry: none]
  note C101: 正当化 [color: violet]
  note C100: 確定 [color: green]
  mark ブロック 0 [color: green]
  span 0-63: C100の提案から確定まで 約12.8分 [color: green]
  set C101: 正当化
  set C100: 確定

step 確定が1 epochずつ進む
  say 以後はepochごとに同じことが起き、C102の正当化でC101までのブロックが確定する。確定した範囲は1 epochずつ伸びる。
  note C102: 提案済み [color: blue]
  now -> 95
  C101 -> C102: 2/3を超えた [carry: none]
  note C102: 正当化 [color: violet]
  note C101: 確定 [color: green]
  mark ブロック 1-32 [color: green]
  set 経過: 19分12秒
  set 今のepochの票: 97%
  set C101: 確定
  set C102: 正当化

step 確定したら戻せない
  say 確定したブロックを戻すには、全体のstakeの1/3以上を持つvalidatorが矛盾した票を出し、罰 (slashing)を受けなければならない。
  span 0-32: 確定して戻せない [shape: box, color: rose]
`,j=`// How an Ethereum block becomes final and cannot be reverted.
// The top band zooms into the first 4 slots, and the bottom is a timeline of 3 epochs (96 slots), one thin bar per slot (12 seconds).
// The whole view stays still while the needle moves, and the strip follows the checkpoints from proposed to justified to finalized.
time How an Ethereum block becomes final

scale slot 12s 96 [from: 3200]
period epoch 32 [from: 100]
row block [color: blue, empty: 3 13 45 79]
row vote [color: amber]
point C100 at 0
point C101 at 32
point C102 at 64
zoom 0-3

box proposer [color: blue, icon: user]
box block [color: blue, icon: box]
box committee [note: 1/32 of all, color: amber]

strip Finality: Elapsed, C100, C101, C102, Votes this epoch [meter: 2/3]

step Propose a block
  say Time is cut into 12-second slots. In each slot one validator is chosen as the proposer and puts out one block.
  proposer -> block [at: 0]
  set Elapsed: 0 s

step The committee votes
  say Each validator votes (attests) once per epoch, in its assigned slot. A vote points at the head block and at a checkpoint.
  code attestation = { head, source, target }
  committee -> block [tag: vote, at: 0]
  now -> 0
  set Elapsed: 12 s
  set Votes this epoch: 3%

step Some slots stay empty
  say When the proposer does not respond, the slot passes without a block. The chain does not stop, and the votes of that slot point at the block before it.
  proposer -> block [at: 1]
  committee -> block [tag: vote, at: 1]
  proposer -> block [at: 2]
  committee -> block [tag: vote, at: 2]
  committee -> block [tag: vote, at: 3, into: 2]
  now -> 3
  set Elapsed: 48 s
  set Votes this epoch: 12%

step Pick the checkpoint
  say 32 slots (6.4 minutes) make one epoch. The block in the first slot of an epoch becomes its checkpoint, called C100 here.
  note C100: Proposed [color: blue]
  span 0-31: 32 slots = 6.4 min [color: slate]
  set C100: Proposed

step Votes pile up
  say Every validator votes once during the epoch, so the votes for C100 pile up slot by slot. A vote weighs as much as the stake behind it.
  now -> 31
  set Elapsed: 6 min 24 s
  set Votes this epoch: 97%

step Justify
  say At the end of the epoch, if the votes for C100 pass 2/3 of all stake, C100 is justified.
  note C100: Justified [color: violet]
  set C100: Justified

step The next epoch does the same
  say In the next epoch the votes gather on C101. They count from C100, the last justified checkpoint (source), to C101 (target).
  code source C100 → target C101
  note C101: Proposed [color: blue]
  now -> 63
  set Elapsed: 12 min 48 s
  set Votes this epoch: 97%
  set C101: Proposed

step The earlier checkpoint is finalized
  say When C101 is justified too, the earlier of the two justified checkpoints in a row, C100, is finalized. About 2 epochs, 12.8 minutes, after C100 was proposed.
  C100 -> C101: passed 2/3 [carry: none]
  note C101: Justified [color: violet]
  note C100: Final [color: green]
  mark block 0 [color: green]
  span 0-63: From C100 proposed to final, about 12.8 min [color: green]
  set C101: Justified
  set C100: Final

step Finality moves one epoch at a time
  say The same happens every epoch after that. Justifying C102 finalizes the blocks up to C101, so the final range grows one epoch at a time.
  note C102: Proposed [color: blue]
  now -> 95
  C101 -> C102: passed 2/3 [carry: none]
  note C102: Justified [color: violet]
  note C101: Final [color: green]
  mark block 1-32 [color: green]
  set Elapsed: 19 min 12 s
  set Votes this epoch: 97%
  set C101: Final
  set C102: Justified

step Final cannot be reverted
  say Reverting a final block needs validators holding at least 1/3 of all stake to cast conflicting votes and be punished (slashed).
  span 0-32: Final and cannot be reverted [shape: box, color: rose]
`,J=`// 修正ブランチfixと作業ブランチfeatureを、merge commitでmainへ取り込むまで。
// 上の帯がmain、その下にfixとfeature。merge commitは取り込む先の先端と取り込むブランチの先端の2つを親に持つ。
// 取り込む先のブランチのラベルだけがmerge commitへ進み、取り込んだブランチのラベルは元のcommitに残る。
git 2本のブランチをmerge commitでmainへ取り込む

branch main [note: 取り込む先]
branch fix [note: 修正ブランチ]
branch feature [note: 作業ブランチ]

strip 参照: main, fix, feature

step mainにある
  say mainにcommit AとBがある。mainはBを指し、HEADはmainを指している。
  commit A on main [hash: 3fa0c19, note: 最初の形]
  commit B on main [hash: 8b04f71, note: 一覧を足す]
  set main: B 8b04f71

step ブランチを2本切る
  say Bから修正ブランチfixと作業ブランチfeatureを切る。どちらもBを指し、HEADは後から切ったfeatureを指す。
  code git branch fix → git switch -c feature
  fix from B
  feature from B
  set fix: B 8b04f71
  set feature: B 8b04f71

step 直しを積む
  say fixに誤字の直しFを積む。fixはFへ進み、featureとmainはBのまま。
  commit F on fix [hash: 5b2e7a1, note: 誤字を直す]
  set fix: F 5b2e7a1

step 作業を積む
  say featureにCとDを積む。commitのたびにfeatureが新しいcommitへ進む。
  code git commit
  commit C on feature [hash: c41d0e5, note: 価格を丸める]
  commit D on feature [hash: d72b9a3, note: 送料を足す]
  set feature: D d72b9a3

step 直しを取り込む
  say mainでfixを取り込むと、merge commitのM1ができる。M1の親はmainの先端のBとfixの先端のFの2つで、mainだけがM1へ進む。
  code git switch main → git merge fix
  commit M1 on main merge fix [hash: 9a1c3e4, note: fixを取り込む]
  set main: M1 9a1c3e4

step 作業を取り込む
  say 続けてfeatureを取り込むと、M1とDを親に持つM2ができる。fixとfeatureは元のcommitに残る。
  code git merge feature
  commit M2 on main merge feature [hash: 4e8f0b2, note: featureを取り込む]
  set main: M2 4e8f0b2

step 枝分かれの形が残る
  say merge commitはブランチのcommitを作り直さないので、hashは変わらず、枝分かれの形も履歴に残る。rebaseで1本にする時との違いはここにある。
  code git log --graph --oneline
`,G=`// Bringing the fix branch and the feature branch into main with merge commits.
// The top lane is main, with fix and feature below it. A merge commit has two parents: the tip of the target and the tip of the merged branch.
// Only the target's ref moves to the merge commit; the merged branch's ref stays on its own commit.
git Merge two branches into main with merge commits

branch main [note: Merge target]
branch fix [note: Fix branch]
branch feature [note: Work branch]

strip Refs: main, fix, feature

step On main
  say main has commits A and B. main points at B, and HEAD points at main.
  commit A on main [hash: 3fa0c19, note: First shape]
  commit B on main [hash: 8b04f71, note: Add the list]
  set main: B 8b04f71

step Cut two branches
  say Cut the fix branch fix and the work branch feature from B. Both point at B, and HEAD points at feature, the one cut last.
  code git branch fix → git switch -c feature
  fix from B
  feature from B
  set fix: B 8b04f71
  set feature: B 8b04f71

step Commit a fix
  say Add the typo fix F on fix. fix moves to F, while feature and main stay at B.
  commit F on fix [hash: 5b2e7a1, note: Fix a typo]
  set fix: F 5b2e7a1

step Commit work
  say Add C and D on feature. Each commit moves feature to the new commit.
  code git commit
  commit C on feature [hash: c41d0e5, note: Round prices]
  commit D on feature [hash: d72b9a3, note: Add shipping]
  set feature: D d72b9a3

step Merge the fix
  say Merging fix on main creates the merge commit M1. M1 has two parents, B at the tip of main and F at the tip of fix, and only main moves to M1.
  code git switch main → git merge fix
  commit M1 on main merge fix [hash: 9a1c3e4, note: Merge fix]
  set main: M1 9a1c3e4

step Merge the work
  say Merging feature next creates M2, with M1 and D as parents. The fix and feature refs stay on their own commits.
  code git merge feature
  commit M2 on main merge feature [hash: 4e8f0b2, note: Merge feature]
  set main: M2 4e8f0b2

step The branches stay
  say A merge commit does not rewrite the branch commits, so their hashes stay the same and the branching shape stays in the history. That is the difference from rebasing into one line.
  code git log --graph --oneline
`,V=`// 8件の取引から組んだMerkle木で、取引3が含まれることをルートまでたどって証明する。
// 前半の4ステップで葉からルートまで組み上げ、後半の4ステップで取引3の値から隣の値を受けてルートまで上る。
// ルートは上の真ん中に、葉は下に並ぶ。値を持つ葉は箱に値を、下のラベルに名前を出す。
tree Merkle木で取引を証明する

box ブロックヘッダー [note: ルートはe71c, color: green, icon: box]

strip 証明: 確かめる取引, 使った値, 出したルート, 結果

step 取引ごとに値を出す
  say 8件の取引それぞれから値を出す。この値が木の葉になる。
  leaf 取引1 [hash: 3fa0]
  leaf 取引2 [hash: 8b04]
  leaf 取引3 [hash: c41d]
  leaf 取引4 [hash: e5f8]
  leaf 取引5 [hash: a90c]
  leaf 取引6 [hash: d72b]
  leaf 取引7 [hash: f1e7]
  leaf 取引8 [hash: 5c3e]

step 2つずつ組む
  say 隣どうしの値を2つずつつないで、もう1度値を出す。親が4つできる。
  node 1から2 of 取引1, 取引2 [hash: 7a21]
  node 3から4 of 取引3, 取引4 [hash: b9e4]
  node 5から6 of 取引5, 取引6 [hash: 4d0f]
  node 7から8 of 取引7, 取引8 [hash: 92c6]

step さらに2つを組む
  say 親の値も同じように2つずつ組む。親が2つになる。
  node 1から4 of 1から2, 3から4 [hash: 1e8b]
  node 5から8 of 5から6, 7から8 [hash: 6f53]

step ルートができる
  say 残った2つを組むと、全ての取引の値をまとめたルートが1つできる。ブロックヘッダーにはこのルートだけを記録する。
  node ルート of 1から4, 5から8 [hash: e71c]

step 取引3の値を出す
  say 取引3が含まれることを確かめる。まず取引3そのものから値c41dを出す。
  set 確かめる取引: 取引3 [tag: c41d]

step e5f8と組む
  say 隣の値e5f8を受け取ってc41dと組み、親の値b9e4を出す。ほかの取引は読まなくてよい。
  取引3 -> 3から4 [tag: c41d]
  取引4 -> 3から4 [tag: e5f8]
  set 使った値: e5f8

step 7a21と組む
  say 隣の値7a21を受け取ってb9e4と組み、さらに上の親の値1e8bを出す。
  3から4 -> 1から4 [tag: b9e4]
  1から2 -> 1から4 [tag: 7a21]
  set 使った値: e5f8, 7a21

step 6f53と組んでルートと照合する
  say 隣の値6f53と組むとルートの値が出る。ブロックヘッダーに記録したe71cと一致するので、取引3は確かに含まれている。
  1から4 -> ルート [tag: 1e8b]
  5から8 -> ルート [tag: 6f53]
  ブロックヘッダー -> ルート: 照合する [tag: e71c]
  set 使った値: e5f8, 7a21, 6f53
  set 出したルート: e71c
  set 結果: 一致
`,z=`// Prove that transaction 3 is in a Merkle tree built from 8 transactions, by climbing to the root.
// The first 4 steps build the tree from the leaves to the root. The last 4 climb from the value of transaction 3 with the neighbouring values.
// The root sits at the top center and the leaves below. A leaf with a value shows the value in its box and its id on the card below.
tree Proving a transaction with a Merkle tree

box header as Block header [note: root e71c, color: green, icon: box]

strip Proof: Transaction, Values used, Computed root, Result

step Hash each transaction
  say Compute a value from each of the 8 transactions. These values become the leaves.
  leaf tx1 [hash: 3fa0]
  leaf tx2 [hash: 8b04]
  leaf tx3 [hash: c41d]
  leaf tx4 [hash: e5f8]
  leaf tx5 [hash: a90c]
  leaf tx6 [hash: d72b]
  leaf tx7 [hash: f1e7]
  leaf tx8 [hash: 5c3e]

step Pair them up
  say Join neighbouring values two at a time and hash again. Four parents appear.
  node 1to2 of tx1, tx2 [hash: 7a21]
  node 3to4 of tx3, tx4 [hash: b9e4]
  node 5to6 of tx5, tx6 [hash: 4d0f]
  node 7to8 of tx7, tx8 [hash: 92c6]

step Pair the parents
  say Pair the parent values the same way. Two parents remain.
  node 1to4 of 1to2, 3to4 [hash: 1e8b]
  node 5to8 of 5to6, 7to8 [hash: 6f53]

step The root appears
  say Joining the last two gives one root that sums up every transaction. The block header records only this root.
  node root of 1to4, 5to8 [hash: e71c]

step Hash transaction 3
  say To check that transaction 3 is included, first compute its value c41d from the transaction itself.
  set Transaction: tx3 [tag: c41d]

step Pair with e5f8
  say Take the neighbouring value e5f8, pair it with c41d and compute the parent value b9e4. The other transactions stay unread.
  tx3 -> 3to4 [tag: c41d]
  tx4 -> 3to4 [tag: e5f8]
  set Values used: e5f8

step Pair with 7a21
  say Take the neighbouring value 7a21, pair it with b9e4 and compute the next parent value 1e8b.
  3to4 -> 1to4 [tag: b9e4]
  1to2 -> 1to4 [tag: 7a21]
  set Values used: e5f8, 7a21

step Pair with 6f53 and compare
  say Pairing with 6f53 gives the root value. It matches the e71c recorded in the block header, so transaction 3 is included.
  1to4 -> root [tag: 1e8b]
  5to8 -> root [tag: 6f53]
  header -> root: Compare [tag: e71c]
  set Values used: e5f8, 7a21, 6f53
  set Computed root: e71c
  set Result: Match
`,_=`// ネット通販の注文 #1042が受け付けられ、届いた後に返品されて返金で閉じるまでの状態。
// 最初のステップより前の線は、移れるが今回は通らない取り消しの道。
state ネット通販の注文が届いて返金されるまでの状態

box 注文受付 [note: 番号を付ける, color: blue, icon: doc]
box 支払い待ち [note: 入金を待つ, color: amber, icon: clock]
box 支払い済み [note: 決済が通った, color: amber, icon: card]
box 発送準備 [note: 棚から出す, color: blue, icon: box]
box 発送済み [note: 業者が運ぶ, color: violet, icon: truck]
box 配達完了 [note: 受け取られた, color: blue, icon: check]
box 返品の受付 [note: 検品を待つ, color: rose, icon: undo]
box 返金済み [note: 代金を戻す, color: rose, icon: yen]
box キャンセル [note: 払った分は返す, color: rose, icon: x]

strip 注文 #1042: 支払い, 在庫, 伝票番号, 経過

支払い待ち -> キャンセル
支払い済み -> キャンセル: 取り消す
発送準備 -> キャンセル
キャンセル -> finish

step 注文を受け付ける
  say カートの中身で注文を確定すると、注文受付から始まる。注文番号 #1042が付き、ここから先の動きは全て記録に残る。
  start -> 注文受付: 注文を確定 [tag: #1042]
  set 支払い: まだ
  set 在庫: 未確保
  set 経過: 0分

step 支払いを待つ
  say 決済へ進むと支払い待ちに移る。期限までに払われなければ、この状態から取り消しへ移る。
  注文受付 -> 支払い待ち: 決済へ進む [tag: #1042]
  set 経過: 2分

step 支払いが確定する
  say 決済会社から入金の知らせが届き、支払い済みに移る。金額の4,980円が記録に入る。
  支払い待ち -> 支払い済み: 支払いを確定 [tag: #1042]
  set 支払い: 4,980円
  set 経過: 5分

step 在庫を確保する
  say 倉庫が在庫を引き当て、発送準備に移る。ここまでは取り消せて、取り消すと払った分を返す。
  支払い済み -> 発送準備: 在庫を確保 [tag: #1042]
  set 在庫: 確保した
  set 経過: 3時間

step 発送する
  say 配送業者に渡して伝票番号を発行し、発送済みに移る。発送した後は取り消しの道が閉じる。
  発送準備 -> 発送済み: 伝票を発行 [tag: #1042]
  set 在庫: 出荷した
  set 伝票番号: 4821-0937
  set 経過: 1日

step 届く
  say 配送業者が受け取りを記録すると、配達完了に移る。普通の注文はここで終わる。
  発送済み -> 配達完了: 配達を記録 [tag: #1042]
  set 経過: 2日

step 返品を申し込む
  say 購入者が返品を申し込み、返品の受付に移る。届いてから決まった日数の間だけ選べる道。
  配達完了 -> 返品の受付: 返品を申請 [tag: #1042]
  set 経過: 6日

step 戻った品を確かめる
  say 戻った商品を検品する。状態は返品の受付のまま変わらないので、同じ状態へ戻る矢印で表す。
  返品の受付 -> 返品の受付: 検品する [tag: #1042]
  note 返品の受付: 検品を通った
  set 在庫: 棚へ戻した
  set 経過: 9日

step 返金する
  say 検品を通ったので返金を実行し、返金済みに移る。支払いの欄が返金した、に変わる。
  返品の受付 -> 返金済み: 返金を実行 [tag: #1042]
  note 返金済み: 全額を戻した
  set 支払い: 返金した
  set 経過: 10日

step 注文を閉じる
  say 返金済みは終わりの状態で、ここから先へは移らない。注文は閉じ、通った道は記録として残る。
  返金済み -> finish: 注文を閉じる [tag: #1042]
`,Q=`// The states of online order #1042, from the order to delivery, then a return and a refund that close it.
// The lines before the first step are the cancel path, which the order could take but does not this time.
state States of an online order from delivery to refund

box received as Received [note: Gets a number, color: blue, icon: doc]
box awaiting as Awaiting payment [note: Waits for funds, color: amber, icon: clock]
box paid as Paid [note: Payment cleared, color: amber, icon: card]
box packing as Packing [note: Off the shelf, color: blue, icon: box]
box shipped as Shipped [note: With the carrier, color: violet, icon: truck]
box delivered as Delivered [note: Handed over, color: blue, icon: check]
box returning as Return requested [note: Awaiting the check, color: rose, icon: undo]
box refunded as Refunded [note: Money goes back, color: rose, icon: yen]
box cancelled as Cancelled [note: Payment returned, color: rose, icon: x]

strip Order #1042: Payment, Stock, Tracking no., Elapsed

awaiting -> cancelled
paid -> cancelled: Cancel
packing -> cancelled
cancelled -> finish

step Receive the order
  say Confirming the cart starts the order at Received. It gets the number #1042, and every later move is recorded.
  start -> received: Place order [tag: #1042]
  set Payment: not yet
  set Stock: not held
  set Elapsed: 0 min

step Wait for payment
  say Going to checkout moves the order to Awaiting payment. If it is not paid in time, it moves from here to Cancelled.
  received -> awaiting: Check out [tag: #1042]
  set Elapsed: 2 min

step Confirm the payment
  say The payment company reports the deposit, and the order moves to Paid. The amount of 4,980 yen is recorded.
  awaiting -> paid: Confirm payment [tag: #1042]
  set Payment: 4,980 yen
  set Elapsed: 5 min

step Hold the stock
  say The warehouse holds the stock, and the order moves to Packing. Up to here it can be cancelled, and the payment is returned.
  paid -> packing: Hold stock [tag: #1042]
  set Stock: held
  set Elapsed: 3 h

step Ship
  say The parcel goes to the carrier with a tracking number, and the order moves to Shipped. After shipping, the cancel path is closed.
  packing -> shipped: Issue label [tag: #1042]
  set Stock: shipped
  set Tracking no.: 4821-0937
  set Elapsed: 1 day

step Deliver
  say The carrier records the handover, and the order moves to Delivered. A normal order ends here.
  shipped -> delivered: Record delivery [tag: #1042]
  set Elapsed: 2 days

step Request a return
  say The buyer asks for a return, and the order moves to Return requested. This path is open only for a set number of days after delivery.
  delivered -> returning: Request return [tag: #1042]
  set Elapsed: 6 days

step Check the returned item
  say The returned item is inspected. The state stays Return requested, so the arrow goes back to the same state.
  returning -> returning: Inspect [tag: #1042]
  note returning: Passed the check
  set Stock: back on shelf
  set Elapsed: 9 days

step Refund
  say The item passed, so the refund runs and the order moves to Refunded. The payment field changes to refunded.
  returning -> refunded: Run refund [tag: #1042]
  note refunded: Fully returned
  set Payment: refunded
  set Elapsed: 10 days

step Close the order
  say Refunded is a final state, and the order moves nowhere after it. The order closes, and the path it took stays on record.
  refunded -> finish: Close order [tag: #1042]
`,Y=`// 作業ブランチfeatureをmainの先端へrebaseし、mainを早送りで進めて履歴を1本にするまで。
// 上の帯がmain、下の帯がfeature。commitは丸で、hashと一言を丸の外に添える。
// 当て直したC' とD' はmainの列に積み、ブランチのラベルは動かさない。HEADはブランチから離れた間だけラベルで出す。
git 作業ブランチをrebaseしてmainへ取り込む

branch main [note: 取り込む先]
branch feature [note: 作業ブランチ]

box 作業ツリー [note: 手元のファイル, color: violet, icon: doc]

strip 参照: main, feature, HEAD, 履歴の形

step mainにある
  say mainにcommit AとBがある。mainはBを指し、HEADはmainを指している。手元で開いているのはBの中身。
  commit A on main [hash: 3fa0c19, note: 最初の形]
  commit B on main [hash: 8b04f71, note: 一覧を足す]
  set main: B 8b04f71
  set HEAD: \`main\`
  set 履歴の形: 一直線

step ブランチを切る
  say Bから作業ブランチfeatureを作って移る。featureもBを指し、HEADはfeatureを指す。中身はまだmainと同じ。
  code git switch -c feature
  feature from B
  set feature: B 8b04f71
  set HEAD: \`feature\`

step 作業を積む
  say featureにCとDを積む。commitのたびにfeatureが新しいcommitへ進み、HEADも付いていく。mainはBのまま。
  code git commit
  commit C on feature [hash: c41d0e5, note: 価格を丸める]
  commit D on feature [hash: d72b9a3, note: 送料を足す]
  set feature: D d72b9a3

step mainが進む
  say その間に他の人の変更Eがmainに入り、手元のmainも取り込んでEを指す。featureは古いBから分かれたまま。
  commit E on main [hash: e5f8312, note: 税率を直す]
  set main: E e5f8312
  set 履歴の形: 枝分かれ

step rebaseを始める
  say Gitは分かれ目のBまで戻ってCとDを控え、HEADをEへ移す。HEADはブランチを通さずEを直接指す (切り離し)。ここから1つずつ当て直す。
  code git rebase main
  HEAD -> E: \`git rebase main\`
  set HEAD: E (切り離し)
  set 履歴の形: 当て直し中

step 衝突で止まる
  say CをEの上へ当て直すと、Eも同じ行を変えていたので衝突する。rebaseはそこで止まり、直すのを待つ。
  note 作業ツリー: src/price.tsで衝突
  set 履歴の形: 衝突で停止

step 直して続ける
  say 衝突した行を直して続けると、Cと同じ変更を持つC' ができる。親がBからEに変わったのでhashも変わる。
  code git add → git rebase --continue
  note 作業ツリー: 直してgit addした
  commit C' on main copy C [hash: a90c6b4, note: 価格を丸める]
  set HEAD: C' (切り離し)
  set 履歴の形: 当て直し中

step Dを当て直す
  say Dは衝突せずD' になる。当て終わるとfeatureがD' へ移り、HEADもfeatureに戻る。元のCとDはどこからも指されない。
  commit D' on main copy D [hash: f1e7d28, note: 送料を足す]
  feature -> D'
  set feature: D' f1e7d28
  set HEAD: \`feature\`
  set 履歴の形: 早送りできる

step 検査が通る
  say D' はEの変更も含んだ形になっている。この形で検査を回し、全て通ることを確かめてから取り込む。
  note 作業ツリー: D' で検査を回す
  note 作業ツリー: 型、単体、結合が通った

step mainを早送り
  say mainをD' まで進める。mainの先にC' とD' が一直線に続くので、merge commitを作らず参照を動かすだけで済む。
  code git switch main → git merge --ff-only feature
  main -> D': git merge --ff-only feature
  set main: D' f1e7d28
  set HEAD: \`main\`
  set 履歴の形: 一直線

step 一直線の履歴
  say mainの履歴を先端からたどるとD'、C'、E、B、Aの1本になる。元のCとDはreflogに残るが、期限が過ぎると掃除される。
  code git log --oneline
`,K=`// Rebasing the work branch feature onto the tip of main, then fast-forwarding main into one straight history.
// The top lane is main and the lower lane is feature. Commits are circles, with the hash and a short note beside them.
// The replayed C' and D' sit on the main lane and do not move branch refs. HEAD shows as a tag only while it is detached.
git Rebase a work branch and bring it into main

branch main [note: Merge target]
branch feature [note: Work branch]

box worktree as Worktree [note: Local files, color: violet, icon: doc]

strip Refs: main, feature, HEAD, History

step On main
  say main has commits A and B. main points at B, and HEAD points at main. The files you have open are B's.
  commit A on main [hash: 3fa0c19, note: First shape]
  commit B on main [hash: 8b04f71, note: Add the list]
  set main: B 8b04f71
  set HEAD: \`main\`
  set History: Straight

step Cut a branch
  say Create the work branch feature from B and switch to it. feature also points at B, and HEAD points at feature. The files are still the same as main.
  code git switch -c feature
  feature from B
  set feature: B 8b04f71
  set HEAD: \`feature\`

step Commit work
  say Add C and D on feature. Each commit moves feature to the new commit, and HEAD follows. main stays at B.
  code git commit
  commit C on feature [hash: c41d0e5, note: Round prices]
  commit D on feature [hash: d72b9a3, note: Add shipping]
  set feature: D d72b9a3

step main moves on
  say Meanwhile someone else's change E lands on main, and the local main pulls it in and points at E. feature still branches off the old B.
  commit E on main [hash: e5f8312, note: Fix the tax rate]
  set main: E e5f8312
  set History: Branched

step Start the rebase
  say Git walks back to the fork point B, sets C and D aside, and moves HEAD to E. HEAD points at E directly, not through a branch (detached). From here it replays one commit at a time.
  code git rebase main
  HEAD -> E: \`git rebase main\`
  set HEAD: E (detached)
  set History: Replaying

step Stop on a conflict
  say Replaying C on top of E conflicts, because E changed the same lines. The rebase stops there and waits for a fix.
  note worktree: Conflict in src/price.ts
  set History: Stopped on a conflict

step Fix and continue
  say Fix the conflicting lines and continue, and C' appears with the same change as C. Its parent changed from B to E, so its hash changes too.
  code git add → git rebase --continue
  note worktree: Fixed and staged
  commit C' on main copy C [hash: a90c6b4, note: Round prices]
  set HEAD: C' (detached)
  set History: Replaying

step Replay D
  say D replays without a conflict and becomes D'. When the replay ends, feature moves to D' and HEAD returns to feature. The old C and D are no longer pointed at by anything.
  commit D' on main copy D [hash: f1e7d28, note: Add shipping]
  feature -> D'
  set feature: D' f1e7d28
  set HEAD: \`feature\`
  set History: Can fast-forward

step Checks pass
  say D' now includes the change in E. Run the checks on this shape and make sure they all pass before bringing it in.
  note worktree: Running checks on D'
  note worktree: Types, unit, integration pass

step Fast-forward main
  say Move main up to D'. C' and D' continue in a straight line after main, so no merge commit is needed; only the ref moves.
  code git switch main → git merge --ff-only feature
  main -> D': git merge --ff-only feature
  set main: D' f1e7d28
  set HEAD: \`main\`
  set History: Straight

step A straight history
  say Following main back from its tip gives one line: D', C', E, B, A. The old C and D stay in the reflog until they expire and are cleaned up.
  code git log --oneline
`,$=`// 支払いの頼みが時間切れになり、間を空けて同じ頼みを送り直すまで。
sequence 決済を頼み直す

box アプリ as 店のアプリ [note: 1回目, color: blue, icon: app]
box 決済 as 決済API [note: 混んでいる, color: violet, icon: card]

step 頼む
  say 店のアプリが決済APIに支払いを頼む。
  アプリ -> 決済: POST /charges

step 断られる
  say 決済APIが混んでいて、503 で断る。
  決済 -> アプリ: 503で断る [side: below]

step 待つ
  say アプリはすぐに頼み直さず、1 秒待ってから2回目を送る。
  act アプリ: 1秒待つ
  note アプリ: 2回目

step 頼み直す
  say 同じ頼みをもう一度送る。決済APIの混み具合は落ち着いている。
  アプリ -> 決済: POST /charges
  note 決済: 空いている

step 通る
  say 2回目は通り、決済APIが支払いの番号を200 OKで返す。
  決済 -> アプリ: 200 OK [side: below]
`,X=`// A payment request times out, and the same request is sent again after a wait.
sequence Retry the payment

box app as Shop app [note: attempt 1, color: blue, icon: app]
box pay as Payment API [note: busy, color: violet, icon: card]

step Ask
  say The shop app asks the payment API to charge the card.
  app -> pay: POST /charges

step Turned away
  say The payment API is busy and answers 503.
  pay -> app: 503 busy [side: below]

step Wait
  say The app does not retry at once. It waits one second before the second attempt.
  act app: wait 1 second
  note app: attempt 2

step Ask again
  say The app sends the same request again. The payment API has calmed down.
  app -> pay: POST /charges
  note pay: free

step Through
  say The second attempt goes through, and the payment API returns the payment ID with 200 OK.
  pay -> app: 200 OK [side: below]
`,Z=`// 送ったトランザクションがネットワークを伝わってビルダーに届き、手数料の高い順にブロックへ入り、前のブロックのhashを持ってチェーンにつながるまで。
// 読み手は送り手、宛先、量、手数料を打ち込んで送り、ブロックを作るボタンを押し、ブロックの中のチップを押して量を書き換えられる。
// チップ1枚が1件のトランザクションで、チップには名前と手数料だけを出す。
try トランザクションがブロックに入るまで

route ネットワーク: あなた - node-1 - node-4 - ビルダー, あなた - node-2 - node-5 - ビルダー, node-1 - node-3 - ビルダー, node-2 - node-4 [from: あなた, to: ビルダー]
queue メモリプール [order: 手数料]
chain チェーン [edit: 量]
ask 送り手, 宛先, 量, 手数料 [into: メモリプール, via: ネットワーク]
press ブロックを作る [from: メモリプール, into: チェーン, take: 3]

item 取引1 [宛先: Carol, 量: 3, 手数料: 7]
item 取引2 [宛先: Dave, 量: 5, 手数料: 5]
item 取引3 [宛先: Erin, 量: 2, 手数料: 4]
item 取引4 [宛先: Bob, 量: 8, 手数料: 9]
item 取引5 [宛先: Carol, 量: 1, 手数料: 6]
item 取引6 [宛先: Erin, 量: 4, 手数料: 8]
item 取引7 [宛先: Dave, 量: 6, 手数料: 6]
item 取引8 [宛先: Bob, 量: 2, 手数料: 3]
item 取引9 [宛先: Carol, 量: 7, 手数料: 4]
item 取引10 [宛先: Erin, 量: 3, 手数料: 2]

step トランザクションが並んで待つ
  say メモリプールのトランザクションは手数料の高い順に並び、ビルダーがブロックに入れるのを待つ。
  line チェーン: 取引4, 取引5, 取引8
  line チェーン: 取引1, 取引2, 取引3
  line メモリプール: 取引6, 取引7, 取引9, 取引10

step あなたが送る
  say あなたのトランザクションはネットワークを伝わってビルダーに届き、手数料の順でメモリプールに並ぶ。
  ask あなた, Bob, 5, 12

step ブロックを作る
  say ビルダーは手数料の高い順に3件をブロック3に入れ、prevにブロック2のhashを持たせる。
  press ブロックを作る

step 中身を書き換える
  say ブロック2の取引2の量を書き換えるとhashが変わり、ブロック3が持つprevと食い違う。
  item 取引2 [量: 50]
`,ee=`// How a transaction you send crosses the network to the builder, enters a block in fee order, and joins the chain by holding the previous block's hash.
// The reader types a sender, recipient, amount and fee and sends it, presses the button that builds a block, and taps a chip in a block to change its amount.
// Each chip is one transaction and shows only its name and fee.
try How a transaction gets into a block

route Network: You - node-1 - node-4 - Builder, You - node-2 - node-5 - Builder, node-1 - node-3 - Builder, node-2 - node-4 [from: You, to: Builder]
queue Mempool [order: Fee]
chain Chain [edit: Amount]
ask Sender, To, Amount, Fee [into: Mempool, via: Network]
press Build [from: Mempool, into: Chain, take: 3]

item tx1 [To: Carol, Amount: 3, Fee: 7]
item tx2 [To: Dave, Amount: 5, Fee: 5]
item tx3 [To: Erin, Amount: 2, Fee: 4]
item tx4 [To: Bob, Amount: 8, Fee: 9]
item tx5 [To: Carol, Amount: 1, Fee: 6]
item tx6 [To: Erin, Amount: 4, Fee: 8]
item tx7 [To: Dave, Amount: 6, Fee: 6]
item tx8 [To: Bob, Amount: 2, Fee: 3]
item tx9 [To: Carol, Amount: 7, Fee: 4]
item tx10 [To: Erin, Amount: 3, Fee: 2]

step Transactions wait in line
  say Transactions in the mempool line up from the highest fee and wait for the builder to put them in a block.
  line Chain: tx4, tx5, tx8
  line Chain: tx1, tx2, tx3
  line Mempool: tx6, tx7, tx9, tx10

step You send one
  say Your transaction crosses the network to the builder and lines up in the mempool by its fee.
  ask You, Bob, 5, 12

step The builder makes a block
  say The builder puts the three highest fees into block 3 and gives it block 2's hash as prev.
  press Build

step Someone changes a block
  say Changing the amount of tx2 in block 2 changes its hash, so it no longer matches the prev that block 3 holds.
  item tx2 [Amount: 50]
`,ne=`// Canton NetworkとEthereumで、3人の送金の中身がどのノードの台帳に残るかを、押して比べる。
try 送金の中身は誰に見えるのか

choose 仕組み: canton as Canton Network, eth as Ethereum
choose 送り手: Alice, Bob, Carol
choose 送り先: Bob, Carol, Alice [not: 送り手, start: Carol]
press 送る [keep]
wait 仕組みと2人を選んで「送る」を押します

group 送金アプリ
  box アプリ as 送金アプリ [note: 選んだ2人の間で100ドルを送る]
end
group ノード
  box A as Node A [over: Participant Node, note: Aliceをホストする, for: Alice, rows: 4]
  box B as Node B [over: Participant Node, note: Bobをホストする, for: Bob, rows: 4]
  box C as Node C [over: Participant Node, note: Carolをホストする, for: Carol, rows: 4]
end
group Global Synchronizer
  box Sequencer [note: 順序を付けて運ぶ, rows: 4]
  box Mediator [note: 確かめた結果を集める, rows: 4]
end

name Sequencer: ブロックの提案者 [when: 仕組み = eth]
name Mediator: Mediatorはない [when: 仕組み = eth]

step 送り手のノードがコマンドを受ける
  say 送金アプリが {送り手} のノードへ、{送り先} に100ドルを送るコマンドを渡す。
  アプリ -> {送り手}: コマンド

step 送り手のノードが次へ渡す
  say {仕組み} で、{送り手} のノードが送金を次へ渡す。
  {送り手} -> Sequencer: 暗号文 [when: 仕組み = canton]
  {送り手} -> Sequencer: 送金 [when: 仕組み = eth]
  row Sequencer: 暗号文 宛先 {送り手}と{送り先} [when: 仕組み = canton]
  row Sequencer: {送り手}→{送り先} 100ドル [when: 仕組み = eth]
  note Sequencer: 暗号文と宛先だけを見る [color: amber, when: 仕組み = canton]
  note Sequencer: 中身を読める [color: green, when: 仕組み = eth]

step 中身が届くノードの台帳に行が増える
  say 中身を受け取ったノードだけが、自分の台帳に送金の行を足す。
  Sequencer -> {送り手}, {送り先}: View [when: 仕組み = canton]
  Sequencer -> A, B, C: 中身 [when: 仕組み = eth]
  row {送り手}, {送り先}: {送り手}→{送り先} 100ドル [when: 仕組み = canton]
  row A, B, C: {送り手}→{送り先} 100ドル [when: 仕組み = eth]
  note {送り手}, {送り先}: 中身を読める [color: green, when: 仕組み = canton]
  note {ほか}: 何も届かない [color: slate, when: 仕組み = canton]
  note A, B, C: 中身を読める [color: green, when: 仕組み = eth]

step 確かめた結果を集める
  say {仕組み} で、送金が正しいことを確かめる。
  {送り先} -> Mediator: Confirmation [when: 仕組み = canton]
  row Mediator: {送り手}と{送り先}の確認 [when: 仕組み = canton]
  note Mediator: Confirmationだけを見る [color: amber, when: 仕組み = canton]
  note Mediator: 各ノードが確かめる [color: slate, when: 仕組み = eth]

answer {送り手}→{送り先} の送金は {ほか} のノードに届きません [when: 仕組み = canton]
  say {送り手} と {送り先} のノードだけが中身を読みます。SequencerとMediatorは間に立ちますが、中身を読めません。
answer {送り手}→{送り先} の送金は全てのノードが読めます [tone: warn, when: 仕組み = eth]
  say {ほか} はこの送金に関わっていませんが、この送金は {ほか} のノードの台帳にも残ります。
`,te=`// Press to compare which node ledgers keep the contents of a transfer between three people on Canton Network and Ethereum.
try Who can see the contents of a transfer

choose system: canton as Canton Network, eth as Ethereum
choose sender: Alice, Bob, Carol
choose receiver: Bob, Carol, Alice [not: sender, start: Carol]
press Send [keep]
wait Pick the system and two people, then press Send

group Transfer app
  box App as Transfer app [note: sends 100 USD between the two people]
end
group Nodes
  box A as Node A [over: Participant Node, note: hosts Alice, for: Alice, rows: 4]
  box B as Node B [over: Participant Node, note: hosts Bob, for: Bob, rows: 4]
  box C as Node C [over: Participant Node, note: hosts Carol, for: Carol, rows: 4]
end
group Global Synchronizer
  box Sequencer [note: orders and carries, rows: 4]
  box Mediator [note: collects the checks, rows: 4]
end

name Sequencer: block proposer [when: system = eth]
name Mediator: no Mediator [when: system = eth]

step The sender's node gets a command
  say The transfer app gives the node of {sender} a command to send 100 USD to {receiver}.
  App -> {sender}: command

step The sender's node passes it on
  say On {system}, the node of {sender} passes the transfer on.
  {sender} -> Sequencer: ciphertext [when: system = canton]
  {sender} -> Sequencer: transfer [when: system = eth]
  row Sequencer: ciphertext to {sender} and {receiver} [when: system = canton]
  row Sequencer: {sender}→{receiver} 100 USD [when: system = eth]
  note Sequencer: sees only ciphertext and recipients [color: amber, when: system = canton]
  note Sequencer: can read the contents [color: green, when: system = eth]

step Nodes that get the contents add a ledger row
  say Only the nodes that receive the contents add the transfer to their own ledger.
  Sequencer -> {sender}, {receiver}: View [when: system = canton]
  Sequencer -> A, B, C: contents [when: system = eth]
  row {sender}, {receiver}: {sender}→{receiver} 100 USD [when: system = canton]
  row A, B, C: {sender}→{receiver} 100 USD [when: system = eth]
  note {sender}, {receiver}: can read the contents [color: green, when: system = canton]
  note {others}: nothing arrives [color: slate, when: system = canton]
  note A, B, C: can read the contents [color: green, when: system = eth]

step The checks are collected
  say On {system}, the transfer is checked.
  {receiver} -> Mediator: Confirmation [when: system = canton]
  row Mediator: check by {sender} and {receiver} [when: system = canton]
  note Mediator: sees only the Confirmation [color: amber, when: system = canton]
  note Mediator: each node checks it [color: slate, when: system = eth]

answer The transfer {sender}→{receiver} never reaches the node of {others} [when: system = canton]
  say Only the nodes of {sender} and {receiver} read the contents. Sequencer and Mediator stand between them but cannot read the contents.
answer Every node can read the transfer {sender}→{receiver} [tone: warn, when: system = eth]
  say {others} has no part in this transfer, but it stays in the ledger of the node of {others} too.
`,oe=`// CantonでViewを受けたNode Bが5つの検査で確かめ、届いたViewの問題で落ちる検査と返す応答が変わる。
try どの検査が何を見つけるのか

choose Viewの問題: none as 問題がない, conformance as 再実行すると結果が違う, authorization as 要るpartyの認可がない, consistency as 入力のコントラクトが消費済み, time as ledger timeが幅の外, root as root hashのメッセージと合わない [start: consistency]
press 検査する
wait Viewの問題を選んで「検査する」を押します

box Sequencer [note: 暗号のまま運ぶ]
box B as Node B [over: Participant Node, note: Bobをホストし、届いたViewを自分だけで確かめる]
box Mediator [note: 応答を集める]

inspect B: View [from: Sequencer, to: Mediator, key: Bの秘密鍵, ok: Approve, ng: Reject]
  test conformance: Damlのロジックを再実行し、Viewが主張する結果と同じかを見る [fail: Viewの問題 = conformance, why: 再実行の結果がViewの主張と違う]
  test authorization: 各actionを要るpartyが認可したかを確かめる [fail: Viewの問題 = authorization, why: 要るpartyの認可がない]
  test consistency: 入力のコントラクトが手元のACSでまだactiveかを確かめる [fail: Viewの問題 = consistency, why: 入力のコントラクトが消費済み]
  test time bounds: ledger timeがsequencing timeに対して許される幅の中かを確かめる [fail: Viewの問題 = time, why: ledger timeが幅の外]
  test root hash: 受けたViewがroot hashのメッセージと整合するかを確かめる [fail: Viewの問題 = root, why: root hashと整合しない]
end

answer 5つの検査が通り、ノードはApproveを返します [when: Viewの問題 = none]
  say 受けた全てのViewで全ての検査が通ると、ノードはApproveのmediator responseを作ります。
answer conformanceの検査で落ち、ノードはRejectを返します [tone: warn, when: Viewの問題 = conformance]
  say Viewが不正か、送り手が不正直です。
answer authorizationの検査で落ち、ノードはRejectを返します [tone: warn, when: Viewの問題 = authorization]
  say signatoryとcontrollerの認可が揃っていません。
answer consistencyの検査で落ち、ノードはRejectを返します [tone: warn, when: Viewの問題 = consistency]
  say 消費済みのコントラクトは再び使えないので、この検査が1つのSynchronizerの中の二重支払いを防ぎます。
answer time boundsの検査で落ち、ノードはRejectを返します [tone: warn, when: Viewの問題 = time]
  say 許される幅はSynchronizerのparameterで決まります。
answer root hashの検査で落ち、ノードはRejectを返します [tone: warn, when: Viewの問題 = root]
  say 送り手がノードごとに違うViewを送った時に、正直なノードがここで見つけます。
`,ae=`// Press to see how Node B checks a View with five checks on Canton and how the failing check and reply change with the problem in the View.
try Which check finds what

choose Problem: none as No problem, conformance as Re-running gives a different result, authorization as Required party authorization is missing, consistency as Input contract already spent, time as ledger time is outside the bounds, root as Does not match the root hash message [start: consistency]
press Check
wait Pick a problem in the View, then press Check

box Sequencer [note: Carries it encrypted]
box B as Node B [over: Participant Node, note: Hosts Bob and checks the View it receives on its own]
box Mediator [note: Collects responses]

inspect B: View [from: Sequencer, to: Mediator, key: B's private key, ok: Approve, ng: Reject]
  test conformance: Re-runs the Daml logic and checks that the result matches what the View claims [fail: Problem = conformance, why: The re-run result differs from the View's claim]
  test authorization: Checks that every action was authorized by the required parties [fail: Problem = authorization, why: Required party authorization is missing]
  test consistency: Checks that the input contracts are still active in the local ACS [fail: Problem = consistency, why: An input contract is already spent]
  test time bounds: Checks that ledger time is within the allowed bounds relative to sequencing time [fail: Problem = time, why: ledger time is outside the bounds]
  test root hash: Checks that the received View matches the root hash message [fail: Problem = root, why: Does not match the root hash]
end

answer All five checks pass and the node returns Approve [when: Problem = none]
  say When every check passes for every received View, the node creates an Approve mediator response.
answer The conformance check fails and the node returns Reject [tone: warn, when: Problem = conformance]
  say The View is invalid or the sender is dishonest.
answer The authorization check fails and the node returns Reject [tone: warn, when: Problem = authorization]
  say The authorizations from the signatories and controllers are incomplete.
answer The consistency check fails and the node returns Reject [tone: warn, when: Problem = consistency]
  say A spent contract cannot be used again, so this check prevents double spending within one Synchronizer.
answer The time bounds check fails and the node returns Reject [tone: warn, when: Problem = time]
  say The allowed bounds are set by the Synchronizer parameters.
answer The root hash check fails and the node returns Reject [tone: warn, when: Problem = root]
  say An honest node finds it here when the sender sends a different View to each node.
`,se=`// ウォレットでログインし、署名した取引を送るまで。
sequence ウォレットで署名して送る

box dApp as 取引所のdApp [note: 取引を組む, color: blue, icon: app]
box ウォレット [note: 鍵を持つ, color: amber, icon: key]
box ノード as RPCノード [note: 取引を受け付ける, color: slate, icon: server]
box チェーン as ブロックチェーン [note: 取引を記録する, color: green, icon: chain]

step 署名を頼む
  say dAppが送る取引を組み、ウォレットに署名と送信を頼む。
  code eth_sendTransaction
  dApp -> ウォレット: 取引を頼む

step 署名する
  say 利用者がウォレットの画面で中身を確かめて承認し、ウォレットが鍵で署名する。
  act ウォレット: 承認して署名する

step 送る
  say ウォレットが署名した取引をRPCノードへ送る。
  code eth_sendRawTransaction
  ウォレット -> ノード: 署名した取引 [tag: 0x02f8…]

step 取り込まれる
  say ノードが取引をネットワークへ広め、取引がブロックに取り込まれる。
  ノード -> チェーン: 取引を広める

step レシートを受け取る
  say dAppが取引のレシートを取き、成功したことを画面に出す。
  code eth_getTransactionReceipt
  dApp -> ノード: レシートを取く
  ノード -> dApp: status 1 [side: below]
`,re=`// Signing in with a wallet and sending a signed transaction.
sequence Sign in the wallet and send

box dapp as Exchange dApp [note: builds the transaction, color: blue, icon: app]
box wallet as Wallet [note: holds the key, color: amber, icon: key]
box node as RPC node [note: accepts transactions, color: slate, icon: server]
box chain as Blockchain [note: records transactions, color: green, icon: chain]

step Ask to sign
  say The dApp builds the transaction and asks the wallet to sign and send it.
  code eth_sendTransaction
  dapp -> wallet: request transaction

step Sign
  say The user checks the details in the wallet and approves, and the wallet signs with its key.
  act wallet: approve and sign

step Send
  say The wallet sends the signed transaction to the RPC node.
  code eth_sendRawTransaction
  wallet -> node: signed transaction [tag: 0x02f8…]

step Included
  say The node spreads the transaction to the network, and a block includes it.
  node -> chain: broadcast

step Get the receipt
  say The dApp fetches the transaction receipt and shows that it succeeded.
  code eth_getTransactionReceipt
  dapp -> node: get receipt
  node -> dapp: status 1 [side: below]
`,ie=`// Bridgeがトークンを別のチェーンへ渡すまで。
architecture 足したブロックでBridgeを描く

blocks 1
block +bridge
  base box
  color violet
  icon tabler:building-bridge-2
end
block +relay
  base edge
  shape dashed
  color amber
end
block +key
  base icon
  shape path "M -8 0 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0 M 0 0 h 8 M 5 0 v 3"
end

box eth as Ethereum [note: 送る側のチェーン]
+bridge cc as Bridge [note: チェーンをまたいで渡す]
box base as Base [note: 受け取る側のチェーン, icon: +key]

step 送る
  say EthereumがトークンをBridgeへ送る。Bridgeの箱は、足した箱の定義に書いた色と石の橋のアイコンで描かれる。
  eth -> cc: 送る

step 渡す
  say BridgeがBaseへトークンを渡す。破線は足した線の定義で、受け取る側の鍵の印は足した印の定義で描かれる。
  cc +relay base: 渡す
`,le=`// How a bridge hands tokens to another chain.
architecture Draw a bridge with added blocks

blocks 1
block +bridge
  base box
  color violet
  icon tabler:building-bridge-2
end
block +relay
  base edge
  shape dashed
  color amber
end
block +key
  base icon
  shape path "M -8 0 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0 M 0 0 h 8 M 5 0 v 3"
end

box eth as Ethereum [note: sending chain]
+bridge cc as Bridge [note: carries tokens across chains]
box base as Base [note: receiving chain, icon: +key]

step Send
  say Ethereum sends the token to the bridge. The bridge box is drawn in the color and stone bridge icon its definition gives.
  eth -> cc: send

step Hand over
  say The bridge hands the token to Base. The dashed line comes from the added line, and the key on the receiving side from the added icon.
  cc +relay base: hand over
`,ce=`// L2からL1へ資産を引き出す時の7日の待ち。
// 目盛り1つが1日で、10 日分を並べる。L1へ出した状態に誰でも異議を出せる7日を囲みで示し、
// 針が7日を進んでからL1で受け取れる様子を追う。箱と拡大の帯を持たない、目盛りと節目だけの図。
time L2からL1へ引き出すまでの7日の待ち

scale 日 1d 10
row 提出 as L1への提出 [color: blue]
point 申し込み at 0
point 受け取り at 8

strip 引き出しの進み: 経過, 異議を出せる残り, 引き出し

step 引き出しを申し込む
  say 利用者はL2で引き出しの取引を出す。L2の中では数秒で済むが、L1で受け取るのはまだ先になる。
  note 申し込み: 申し込んだ [color: violet]
  set 経過: 0日
  set 引き出し: 申し込んだ

step 状態をL1へ出す
  say L2は取引をまとめた状態をL1へ出す。この提出から、誰でも異議を出せる7日が始まる。
  now -> 0
  note 申し込み: L1に提出 [color: blue]
  set 経過: 1日
  set 異議を出せる残り: 7日

step 7日待つ
  say 出した状態が誤っていれば、誰でも7日の間に不正の証明を出して取り消せる。異議がなければ状態は確かになる。
  span 1-7: 異議を出せる7日 [shape: box, color: amber]
  now -> 7
  set 経過: 8日
  set 異議を出せる残り: 0日

step L1で受け取る
  say 7日の間に異議が出なかったので、利用者はL1で引き出しを確かめて資産を受け取る。
  申し込み -> 受け取り: 引き出す [carry: coin]
  note 受け取り: 受け取った [color: green]
  now -> 8
  set 経過: 9日
  set 引き出し: 受け取った
`,he=`// The 7-day wait when withdrawing assets from L2 to L1.
// One unit is one day, and the axis shows 10 days. A box marks the 7 days in which anyone can dispute the state sent to L1,
// and the needle moves through those 7 days before the assets can be received on L1. A diagram of the axis and points only, with no boxes or zoom band.
time The 7-day wait to withdraw from L2 to L1

scale day 1d 10
row batch as Posted to L1 [color: blue]
point request at 0
point receive at 8

strip Withdrawal: Elapsed, Dispute days left, Withdrawal

step Request the withdrawal
  say The user sends a withdrawal on L2. It takes seconds inside L2, but receiving it on L1 is still a while away.
  note request: Requested [color: violet]
  set Elapsed: 0 d
  set Withdrawal: Requested

step Post the state to L1
  say L2 posts the state that bundles the transactions to L1. From this post, anyone has 7 days to dispute it.
  now -> 0
  note request: Posted to L1 [color: blue]
  set Elapsed: 1 d
  set Dispute days left: 7 d

step Wait 7 days
  say If the posted state is wrong, anyone can submit a fraud proof within the 7 days and cancel it. With no dispute the state becomes settled.
  span 1-7: 7 days to dispute [shape: box, color: amber]
  now -> 7
  set Elapsed: 8 d
  set Dispute days left: 0 d

step Receive on L1
  say No dispute came in the 7 days, so the user proves the withdrawal on L1 and receives the assets.
  request -> receive: withdraw [carry: coin]
  note receive: Received [color: green]
  now -> 8
  set Elapsed: 9 d
  set Withdrawal: Received
`,pe=`// リリースまでの14日の工程。
// 設計、実装、テスト、リリースの4つの作業を、目盛り1つが1日の軸に太い棒で並べる。実装とテストは期間が重なる。
// 針が進むと、通った分の棒が濃く塗られる。箱と拡大の帯を持たない、作業の棒だけの図。
time リリースまでの工程

scale 日 1d 14 [from: 1]
task design as 設計 0-2 [color: blue]
task build as 実装 3-8 [color: violet]
task test as テスト 7-10 [color: amber]
task ship as リリース 13 [color: green]

step 設計
  say 最初の3日で画面と仕様を決める。
  now -> 2

step 実装とテスト
  say 4日目から実装し、8日目からテストを重ねて進める。
  now -> 10

step リリース
  say 14日目にリリースする。全ての作業の棒が塗られる。
  now -> 13
`,de=`// A 14-day schedule up to a release.
// Four tasks, design, build, test and release, are thick bars on an axis where one tick is one day. Build and test overlap.
// As the needle moves, the part of each bar it has passed fills in. A diagram of task bars only, with no boxes or zoom band.
time Schedule up to the release

scale day 1d 14 [from: 1]
task design as Design 0-2 [color: blue]
task build as Build 3-8 [color: violet]
task test as Test 7-10 [color: amber]
task ship as Release 13 [color: green]

step Design
  say Settle the screens and the spec in the first 3 days.
  now -> 2

step Build and test
  say Start building on day 4, and start testing alongside it on day 8.
  now -> 10

step Release
  say Release on day 14. Every task bar is filled.
  now -> 13
`,ue=`// ECサイトで利用者が出した注文が、配信網とWebの層とAPIの層を通り、在庫と決済を経て後で処理する仕事に回されるまで。
// 上のグループが店の外で、利用者と借りているサービスを置く。下のグループが自社で動かす店の中。
architecture ECサイトで注文が流れる道

group 外 as 店の外 [note: 利用者と借りるサービス, color: slate, icon: globe]
  box 画面 as 利用者の画面 [note: 品物を選ぶ, icon: user]
  box CDN as 配信網 [note: 近くからページを返す, icon: globe]
  box 決済 as 決済のサービス [note: カードで払う, color: violet, icon: card]
end

group 中 as 店の中 [note: 自社で動かす, color: blue, icon: cart]
  box Web as Webの層 [note: ページを組む, icon: server]
  box API as APIの層 [note: 注文を受ける, icon: code]
  box 在庫 as 在庫の仕組み [note: 残りを数える, icon: box]
  box DB as データベース [note: 注文を残す, icon: db]
  box 待ち as 注文の待ち行列 [note: 後で片付ける仕事, color: amber, icon: layers]
end

strip 注文: 番号, 品物, 代金, 在庫, 状態

about 画面: お客さんが品物を選び、注文のボタンを押す画面。注文が済むと、ここに受付の番号が出る。
about CDN: 画像や決まったページの写しを、お客さんの近くに置いておく仕組み。見つからないページを店に頼むので、早く開く。
about 決済: カードの支払いを引き受ける外の会社。カードの番号はここだけが扱い、店には残らない。
about Web: 画面に出すページを組み立てる所。注文が来たら、APIの層へ渡す。
about API: 注文を受けて、ほかの仕組みへ順番に仕事を頼む所。靴を取り置き、代金を請求し、残りの仕事を後に回す。
about 在庫: 品物の残りを数える所。払う前に靴を1足取り置くので、同じ靴を2人に売らない。
about DB: 注文の記録を残す所。番号、品物、代金、今の状態を持つ。
about 待ち: 時間の掛かる仕事を並べておく所。お客さんを待たせずに、出荷の手配とメールを後から片付ける。
about 外: お客さんと、店が借りている外のサービス。
about 中: 店が自分で動かしている仕組み。
about 画面->CDN: 画像や決まったページの写しを、お客さんの近くの置き場から返す。
about CDN->Web: 近くの置き場に見つからないページを店のWebの層に頼む。
about Web->API: Webの層が受け取った注文を、注文を扱う仕組みへ渡す。
about API->在庫: 在庫の仕組みに残りを聞き、支払いの前に靴を1足取り置く。
about API->DB: 受けた注文の記録をデータベースに残す。
about API->決済: 店から決済のサービスに、靴1足の代金8,800円を請求する。カードの番号は店の中に残さない。
about 決済->API: カードで支払えることを、決済のサービスから店に返す。
about API->待ち: 出荷の手配と知らせのメールを、後で処理する仕事に回す。
about 待ち->在庫: 取り置いた靴を注文に割り当てて、出荷へ回す。

info 画面 使っている技術: ブラウザ
info 画面 止まった時: 注文のボタンを2回押しても、受付の番号が同じなら1つにまとめる。
info CDN 使っている技術: Cloudflare
info CDN 持っているデータ: 画像の写し, ページの写し
info CDN 止まった時: ページが開くのは遅くなるが、注文は受けられる。
info 決済 使っている技術: Stripe
info 決済 持っているデータ: カードの番号, 支払いの控え
info 決済 止まった時: 新しい注文を受けられない。取り置いた靴は30分で棚に戻す。
info Web 使っている技術: Next.js
info Web 止まった時: ページが開かなくなる。2台で動かし、片方が落ちてももう1台で続ける。
info API 使っている技術: Node.js, TypeScript
info API 止まった時: 注文を受けられない。見るだけのページは開ける。
info 在庫 使っている技術: Go
info 在庫 持っているデータ: 靴ごとの残り, 取り置きの期限
info 在庫 止まった時: 残りが分からないので、注文を受けずに待ってもらう。
info DB 使っている技術: PostgreSQL
info DB 持っているデータ: 注文の番号, 品物, 代金, 今の状態
info DB 止まった時: 控えのデータベースへ1分ほどで切り替える。
info 待ち 使っている技術: Amazon SQS
info 待ち 持っているデータ: まだ片付いていない仕事
info 待ち 止まった時: 注文は受けられるが、出荷の手配とメールが遅れる。
info 外 だれが見るか: 借りている会社
info 中 だれが見るか: 店の開発の係
info CDN->Web 渡し方: HTTPSで頼み、返事を待つ。
info Web->API 渡し方: HTTPSで送り、返事を待つ。
info API->在庫 渡し方: 店の中の通信で頼み、返事を待つ。
info API->在庫 うまくいかない時: 残りがなければ、注文を受けずに売り切れと返す。
info API->DB うまくいかない時: 書けなければ取り置きを戻し、注文を受けない。
info API->決済 渡し方: HTTPSで頼み、返事を待つ。
info API->決済 うまくいかない時: 断られたら取り置きを戻し、別のカードを選んでもらう。
info API->待ち 渡し方: 渡したらすぐ次へ進み、終わるのを待たない。
info API->待ち うまくいかない時: 3回やり直し、それでもだめなら係の人に知らせる。

step ページを開く
  say 利用者が品物のページを開く。画像や決まったページは配信網が近くの置き場から返し、置き場に見つからないページをWebの層に頼む。
  画面 -> CDN: ページを開く [side: right]
  CDN -> Web: ページを頼む
  note CDN: 画像は置き場から返す

step 注文を送る
  say 利用者が注文のボタンを押す。注文は配信網を素通りしてWebの層に届き、Webの層がAPIの層へ渡す。
  code POST /api/orders
  Web -> API: 注文する
  set 番号: #2087
  set 品物: 靴1足
  set 代金: 8,800円
  set 状態: 受付

step 靴を取り置く
  say APIの層が在庫の仕組みに残りを聞いて靴を1足取り置き、注文をデータベースに残す。払う前に取り置くので、同じ靴を2人に売らない。
  API -> 在庫: 取り置く
  note 在庫: 残り3足 → 2足
  API -> DB: 注文を残す [side: left]
  set 在庫: 取り置いた
  set 状態: 支払い待ち

step 代金を払う
  say APIの層が外の決済のサービスに代金を頼み、カードの承認を受け取る。カードの番号は店の中に残さない。
  API -> 決済: 8,800円を請求 [carry: coin]
  決済 -> API: 承認 [carry: none]
  set 代金: 8,800円 [tag: 払った]
  set 状態: 支払い済み

step 仕事を後に回す
  say 時間の掛かる出荷の手配と知らせのメールは、注文の待ち行列に入れて後に回す。APIの層は仕事を渡したらすぐに利用者の画面へ受付を返す。
  API -> 待ち: 後に回す [tag: #2087, async]
  note 画面: 注文#2087を受け付けた
  set 状態: 出荷待ち

step 出荷へ回す
  say 待ち行列から仕事を取り出した処理が、取り置いた靴を出荷へ回す。利用者は待たずに次のページへ進める。
  待ち -> 在庫: 出荷へ回す [side: right]
  note 在庫: 残り2足
  set 在庫: 出荷へ回した [tag: 手配済み]
  set 状態: 出荷準備中
`,me=`// How an order placed on an online shop passes the CDN, the web tier and the API tier, holds stock, gets paid and lands in the queue.
// The top region is outside the shop, with the user and the rented services. The lower region is inside the shop, run by the company itself.
architecture How an order flows through an online shop

group outside as Outside the shop [note: user and rented services, color: slate, icon: globe]
  box screen as User's screen [note: picks an item, icon: user]
  box cdn as CDN [note: serves pages nearby, icon: globe]
  box pay as Payment service [note: takes the card, color: violet, icon: card]
end

group inside as Inside the shop [note: run in-house, color: blue, icon: cart]
  box web as Web tier [note: builds pages, icon: server]
  box api as API tier [note: takes orders, icon: code]
  box stock as Stock service [note: counts what is left, icon: box]
  box db as Database [note: keeps orders, icon: db]
  box queue as Order queue [note: work for later, color: amber, icon: layers]
end

strip Order: No., Item, Price, Stock, Status

about screen: Where the customer picks an item and presses the order button. The order number shows up here.
about cdn: Keeps copies of images and fixed pages near the customer. It asks the shop only for pages it does not have, so pages open fast.
about pay: An outside company that charges cards. Only it handles the card number, and nothing stays in the shop.
about web: Builds the page people see. It hands each order to the API tier.
about api: Takes the order and asks the other parts to work in turn. It holds the shoes, charges the card, and leaves the rest for later.
about stock: Counts what is left. It holds one pair before payment, so the same pair is never sold twice.
about db: Keeps the record of every order, with its number, item, price, and status.
about queue: Lines up slow work. Shipping and mail are handled later, so the customer does not wait.
about outside: The customer and the outside services the shop rents.
about inside: What the shop runs by itself.
about screen->cdn: Returns images and fixed pages from the nearby cache.
about cdn->web: Asks the web tier for pages the cache does not have.
about web->api: Hands the order to the part that takes orders.
about api->stock: Asks what is left and holds one pair before payment.
about api->db: Saves the order in the database.
about api->pay: Asks for 8,800 yen for one pair of shoes. The card number never stays in the shop.
about pay->api: Tells the shop that the card can pay.
about api->queue: Leaves shipping and the notice mail for later.
about queue->stock: Assigns the held shoes to the order and passes them on to shipping.

info screen Tech: Browser
info screen If it stops: Pressing the button twice still makes one order, because the number is the same.
info cdn Tech: Cloudflare
info cdn Data: image copies, page copies
info cdn If it stops: Pages open more slowly, but orders still go through.
info pay Tech: Stripe
info pay Data: card numbers, payment receipts
info pay If it stops: No new orders. Held shoes go back on the shelf after 30 minutes.
info web Tech: Next.js
info web If it stops: Pages do not open. Two servers run, so one can fail.
info api Tech: Node.js, TypeScript
info api If it stops: No orders, but pages can still be read.
info stock Tech: Go
info stock Data: stock per item, hold deadlines
info stock If it stops: What is left is unknown, so orders wait.
info db Tech: PostgreSQL
info db Data: order number, item, price, status
info db If it stops: Switches to the standby database in about a minute.
info queue Tech: Amazon SQS
info queue Data: work not done yet
info queue If it stops: Orders still go through, but shipping and mail are late.
info outside Looked after by: The companies we rent from
info inside Looked after by: The shop's developers
info cdn->web How: Asks over HTTPS and waits for the reply.
info web->api How: Sends over HTTPS and waits for the reply.
info api->stock How: Asks inside the shop's network and waits for the reply.
info api->stock If it fails: With nothing left, the order is refused as sold out.
info api->db If it fails: Releases the held shoes and refuses the order.
info api->pay How: Asks over HTTPS and waits for the reply.
info api->pay If it fails: Releases the held shoes and asks for another card.
info api->queue How: Moves on at once and does not wait for the work.
info api->queue If it fails: Tries three times, then tells the person in charge.

step Open the page
  say The user opens an item page. The CDN serves images and fixed pages from a nearby cache, and only fetches pages it does not have from the web tier.
  screen -> cdn: open page [side: right]
  cdn -> web: missing pages
  note cdn: images from the cache

step Send the order
  say The user presses the order button. The order passes straight through the CDN to the web tier, which hands it to the API tier.
  code POST /api/orders
  web -> api: place order
  set No.: #2087
  set Item: 1 pair of shoes
  set Price: 8,800 yen
  set Status: received

step Hold the stock
  say The API tier asks the stock service what is left, holds one pair, and keeps the order in the database. Holding it before payment stops the same pair being sold twice.
  api -> stock: hold
  note stock: 3 left → 2 left
  api -> db: keep order [side: left]
  set Stock: held
  set Status: awaiting payment

step Take the payment
  say The API tier asks the outside payment service for the money and gets the card approval back. The card number is never kept inside the shop.
  api -> pay: charge 8,800 yen [carry: coin]
  pay -> api: approved [carry: none]
  set Price: 8,800 yen [tag: paid]
  set Status: paid

step Queue the work
  say Slow work such as arranging the shipment and sending the mail goes into the order queue for later. The API tier tells the user's screen the order is in as soon as it is queued.
  api -> queue: queue [tag: #2087, async]
  note screen: order #2087 received
  set Status: awaiting shipment

step Finish in the back
  say A worker takes the job from the queue, commits the held stock and passes the order on to shipping. The user does not wait and can move on to the next page.
  queue -> stock: commit [side: right]
  note stock: 2 left
  set Stock: committed [tag: done]
  set Status: arranging shipment
`,be=`// 投稿者が上げた動画を、待ち行列から仕事を取って変換とサムネイル作りに回し、置き場に保存して配信網から視聴者へ届けるまで。
// グループの外の上が投稿者、下が視聴者。真ん中の2つのグループが、動画を整える仕組みと届ける仕組み。
architecture 動画を上げてから視聴者に届くまで

box 投稿者 [note: 動画を上げる, color: slate, icon: user]

group 整える as 変換の仕組み [note: 上がった動画を整える, color: blue, icon: refresh]
  box 受付 as 受付のAPI [note: 動画を受け取る, icon: server]
  box 原本 as 原本の置き場 [note: 上げたままの形, icon: db]
  box 待ち as 変換の待ち行列 [note: 仕事を順に渡す, color: amber, icon: layers]
  box 変換 as 変換の仕事 [note: 画質ごとに作る, icon: refresh]
  box サムネ as サムネイルの仕事 [note: 一覧の絵を作る, icon: paint]
end

group 届ける as 届ける仕組み [note: 置いて配る, color: green, icon: globe]
  box 保存 as 配る形の置き場 [note: 変換した動画, icon: db]
  box CDN as 配信網 [note: 近くから届ける, icon: globe]
end

box 視聴者 [note: 動画を見る, color: slate, icon: user]

strip 動画: 名前, 長さ, 画質, サムネイル, 状態

step 動画を上げる
  say 投稿者が撮った動画を受付のAPIへ上げる。受付のAPIは上がったままの形を原本の置き場にしまい、後の仕事はいつでも原本からやり直せる。
  code PUT /uploads/v-318
  投稿者 -> 受付: 動画を上げる
  受付 -> 原本: しまう [side: right]
  set 名前: 旅の記録.mov
  set 長さ: 12分
  set 状態: 受付

step 仕事を積む
  say 変換は数分かかるので、受付のAPIはその場で待たずに、変換とサムネイル作りの2つの仕事を待ち行列に積む。投稿者にはすぐに受け付けたと返す。
  受付 -> 待ち: 仕事を積む [tag: v-318]
  note 待ち: 2つの仕事を待つ
  set 状態: 変換待ち

step 画質ごとに変える
  say 変換の仕事が待ち行列から1つ取り出し、原本を1080p、720p、480pの3つの画質に作り直して、配る形の置き場へ置く。見る人の回線に合わせて画質を選べるようにする。
  待ち -> 変換: 取り出す
  act 変換: 3つの画質に変える
  変換 -> 保存: 置く
  set 画質: 1080p, 720p, 480p

step サムネイルを作る
  say サムネイルの仕事がもう1つの仕事を取り出し、動画の3か所から絵を切り出して置き場へ置く。一覧のページにはこの絵が並ぶ。
  待ち -> サムネ: 取り出す [side: right]
  act サムネ: 3か所を切り出す
  サムネ -> 保存: 絵を置く
  note 待ち: 空になった
  set サムネイル: 3枚

step 配信網へ載せる
  say 置き場の動画を配信網へ渡す。配信網は各地の置き場に写しを持ち、見る人の近くから届ける。
  保存 -> CDN: 配る
  note CDN: 各地へ写した
  set 状態: 公開 [tag: 済]

step 視聴者へ届ける
  say 視聴者が再生を押すと、近くの配信網が動画を少しずつに分けて届ける。回線が遅くなれば、途中から低い画質へ切り替える。
  視聴者 -> CDN: 再生する [side: right]
  CDN -> 視聴者: 少しずつ届ける [side: left]
  note 視聴者: 720pで見ている
`,fe=`// An uploaded video goes through a queue to transcoding and thumbnail work, is stored, and reaches viewers through a CDN.
// Outside the regions, the uploader is at the top and the viewer at the bottom. The two regions in between prepare the video and deliver it.
architecture From upload to the viewer's screen

box uploader as Uploader [note: uploads a video, color: slate, icon: user]

group prepare as Transcoding [note: prepares the upload, color: blue, icon: refresh]
  box intake as Upload API [note: takes the video, icon: server]
  box raw as Original store [note: as uploaded, icon: db]
  box queue as Transcode queue [note: hands out jobs, color: amber, icon: layers]
  box transcode as Transcode job [note: one per quality, icon: refresh]
  box thumbs as Thumbnail job [note: pictures for lists, icon: paint]
end

group deliver as Delivery [note: stores and serves, color: green, icon: globe]
  box store as Delivery store [note: transcoded video, icon: db]
  box cdn as CDN [note: serves from nearby, icon: globe]
end

box viewer as Viewer [note: watches the video, color: slate, icon: user]

strip Video: Name, Length, Quality, Thumbnails, Status

step Upload the video
  say The uploader sends the recorded video to the upload API. The API puts it as uploaded into the original store, so any later job can start again from the original.
  code PUT /uploads/v-318
  uploader -> intake: upload
  intake -> raw: keep [side: right]
  set Name: trip-diary.mov
  set Length: 12 min
  set Status: received

step Queue the jobs
  say Transcoding takes minutes, so the upload API does not wait and puts two jobs on the queue, one to transcode and one for thumbnails. The uploader hears back right away.
  intake -> queue: queue jobs [tag: v-318]
  note queue: 2 jobs waiting
  set Status: waiting to transcode

step Transcode by quality
  say The transcode job takes one job from the queue, rebuilds the original in three qualities, 1080p, 720p and 480p, and puts them in the delivery store. Each viewer can then get the quality that suits their connection.
  queue -> transcode: take
  act transcode: make 3 qualities
  transcode -> store: put
  set Quality: 1080p, 720p, 480p

step Make thumbnails
  say The thumbnail job takes the other job, cuts pictures from three points in the video and puts them in the store. These pictures fill the list pages.
  queue -> thumbs: take [side: right]
  act thumbs: cut 3 frames
  thumbs -> store: put pictures
  note queue: now empty
  set Thumbnails: 3

step Load onto the CDN
  say The stored video is handed to the CDN. The CDN keeps copies in many places and serves each viewer from nearby.
  store -> cdn: serve
  note cdn: copied out
  set Status: public [tag: done]

step Deliver to the viewer
  say When the viewer presses play, the nearest CDN sends the video in small pieces. If the connection slows, it switches to a lower quality partway.
  viewer -> cdn: play [side: right]
  cdn -> viewer: send in pieces [side: left]
  note viewer: watching in 720p
`,ye=`// ウォレットで送った取引が、mempoolで待ち、手数料を上げて置き換えられ、ブロックに入って確定するまでの状態。
// 最初のステップより前の線は、期限切れでmempoolから落ちる、今回は通らない道。
state 送った取引が確定するまでの状態

box 署名済み [note: nonce 7を付けた, color: blue, icon: sign]
box 待機中 [note: mempoolで待つ, color: amber, icon: clock]
box ブロック入り [note: 確認を待つ, color: violet, icon: block]
box 確定 [note: もう戻らない, color: blue, icon: check]
box 落ちた [note: 送り直しが要る, color: rose, icon: x]

strip nonce 7の取引: ハッシュ, 手数料, 確認数, 経過

待機中 -> 落ちた: 期限切れ
落ちた -> finish

step 署名する
  say ウォレットが取引にnonce 7を付けて署名し、署名済みから始まる。まだ誰にも送っていない。
  start -> 署名済み: 署名する [tag: nonce 7]
  set ハッシュ: 0x3fa2…
  set 手数料: 1 gwei
  set 確認数: 0
  set 経過: 0秒

step mempoolへ送る
  say ノードへ送ると、待機中に移る。手数料が低いので、ブロックを作る側にすぐには選ばれない。
  署名済み -> 待機中: ノードへ送る [tag: nonce 7]
  set 経過: 1秒

step 手数料を上げて置き換える
  say 同じnonceで手数料を上げた取引を送り、前の取引を置き換える。状態は待機中のままなので、同じ状態へ戻る矢印で表す。
  待機中 -> 待機中: 手数料を上げる [tag: nonce 7]
  note 待機中: 置き換えた
  set ハッシュ: 0x9c1e…
  set 手数料: 3 gwei
  set 経過: 2分

step ブロックに入る
  say 手数料が上がったので選ばれ、ブロックに入る。確認数は1で、まだ確定ではない。
  待機中 -> ブロック入り: 取り込まれる [tag: nonce 7]
  set 確認数: 1
  set 経過: 2分12秒

step 確定する
  say 後ろにブロックが積まれて確定し、確定に移る。ここから先は取引が取り消されない。
  ブロック入り -> 確定: 確定する [tag: nonce 7]
  set 確認数: 64
  set 経過: 15分

step 記録を閉じる
  say 確定は終わりの状態で、ここから先へは移らない。ウォレットの履歴に済んだ取引として残る。
  確定 -> finish: 履歴に残す [tag: nonce 7]
`,ge=`// The states of a transaction sent from a wallet, as it waits in the mempool, is replaced with a higher fee, and lands in a block until it is final.
// The lines before the first step are the path where it expires and drops out of the mempool, which it does not take this time.
state States of a sent transaction until it is final

box signed as Signed [note: Nonce 7 set, color: blue, icon: sign]
box pending as Pending [note: In the mempool, color: amber, icon: clock]
box included as In a block [note: Awaiting confirms, color: violet, icon: block]
box final as Final [note: Cannot be undone, color: blue, icon: check]
box dropped as Dropped [note: Must be resent, color: rose, icon: x]

strip Tx nonce 7: Hash, Fee, Confirms, Elapsed

pending -> dropped: Expire
dropped -> finish

step Sign
  say The wallet signs the transaction with nonce 7, and it starts at Signed. It has not been sent to anyone yet.
  start -> signed: Sign [tag: nonce 7]
  set Hash: 0x3fa2…
  set Fee: 1 gwei
  set Confirms: 0
  set Elapsed: 0 s

step Send to the mempool
  say Sending it to a node moves it to Pending. The fee is low, so block builders do not pick it right away.
  signed -> pending: Send to node [tag: nonce 7]
  set Elapsed: 1 s

step Replace with a higher fee
  say A transaction with the same nonce and a higher fee replaces the earlier one. The state stays Pending, so the arrow goes back to the same state.
  pending -> pending: Raise fee [tag: nonce 7]
  note pending: Replaced
  set Hash: 0x9c1e…
  set Fee: 3 gwei
  set Elapsed: 2 min

step Land in a block
  say With the higher fee it is picked and lands in a block. It has 1 confirmation and is not final yet.
  pending -> included: Get included [tag: nonce 7]
  set Confirms: 1
  set Elapsed: 2 min 12 s

step Become final
  say More blocks are built on top, and it moves to Final. From here the transaction cannot be reversed.
  included -> final: Finalize [tag: nonce 7]
  set Confirms: 64
  set Elapsed: 15 min

step Close the record
  say Final is an end state, and nothing moves on from it. The wallet keeps it in its history as a settled transaction.
  final -> finish: Keep in history [tag: nonce 7]
`,we=`// 動画のサブスクの契約が、無料体験から有料に移り、支払いに失敗して止まった後、カードを直して再開するまでの状態。
// 最初のステップより前の線は、止まる前ならいつでも選べるが今回は通らない解約の道。
state サブスクの契約が止まって再開するまでの状態

box 無料体験 [note: 14日だけ使える, color: blue, icon: flag]
box 有料 [note: 毎月払う, color: blue, icon: card]
box 猶予期間 [note: 7日は見られる, color: amber, icon: clock]
box 停止 [note: 見られない, color: rose, icon: off]
box 解約 [note: 契約を終える, color: rose, icon: x]

strip 契約 #A-207: 料金, 支払い, 見られるか, 経過

無料体験 -> 解約
有料 -> 解約: 解約する
猶予期間 -> 解約
解約 -> finish

step 無料体験を始める
  say 会員になると、無料体験から始まる。カードは登録するが、14日の間は請求しない。
  start -> 無料体験: 会員になる [tag: #A-207]
  set 料金: 0円
  set 支払い: まだ
  set 見られるか: 見られる
  set 経過: 0日

step 有料に移る
  say 体験の期間が終わると、自動で有料に移る。月の料金の990円を毎月引き落とす。
  無料体験 -> 有料: 体験が終わる [tag: #A-207]
  set 料金: 990円
  set 支払い: 払った
  set 経過: 14日

step 支払いに失敗する
  say 翌月の引き落としがカードの期限切れで通らず、猶予期間に移る。すぐには止めず、7日の間は動画も見られる。
  有料 -> 猶予期間: 支払いに失敗 [tag: #A-207]
  set 支払い: 失敗した
  set 経過: 44日

step 停止する
  say 猶予の7日が過ぎても払われず、停止に移る。契約は残るが、動画は見られなくなる。
  猶予期間 -> 停止: 期限が過ぎる [tag: #A-207]
  set 見られるか: 見られない
  set 経過: 52日

step 再開する
  say 会員がカードを直して払い、有料に戻る。止まっていた間の分は請求せず、また見られる。
  停止 -> 有料: カードを直す [tag: #A-207]
  note 有料: 再開した
  set 支払い: 払った
  set 見られるか: 見られる
  set 経過: 55日
`,ke=`// The states of a video subscription that moves from a free trial to paid, stops after a failed payment, and resumes once the card is fixed.
// The lines before the first step are the cancel path, open any time before it stops, which it does not take this time.
state States of a subscription that stops and resumes

box trial as Free trial [note: 14 days to try, color: blue, icon: flag]
box paid as Paid [note: Billed monthly, color: blue, icon: card]
box grace as Grace period [note: 7 days to watch, color: amber, icon: clock]
box suspended as Suspended [note: Cannot watch, color: rose, icon: off]
box cancelled as Cancelled [note: Plan ended, color: rose, icon: x]

strip Plan #A-207: Price, Payment, Can watch, Elapsed

trial -> cancelled
paid -> cancelled: Cancel
grace -> cancelled
cancelled -> finish

step Start the free trial
  say Signing up starts the plan at Free trial. The card is registered, but nothing is charged for 14 days.
  start -> trial: Sign up [tag: #A-207]
  set Price: 0 yen
  set Payment: not yet
  set Can watch: yes
  set Elapsed: 0 days

step Move to paid
  say When the trial ends, the plan moves to Paid on its own. The monthly price of 990 yen is charged every month.
  trial -> paid: Trial ends [tag: #A-207]
  set Price: 990 yen
  set Payment: paid
  set Elapsed: 14 days

step Fail to pay
  say The next month's charge fails because the card has expired, and the plan moves to Grace period. It is not stopped right away, and videos stay watchable for 7 days.
  paid -> grace: Payment fails [tag: #A-207]
  set Payment: failed
  set Elapsed: 44 days

step Suspend
  say The 7 days of grace pass without payment, and the plan moves to Suspended. The plan remains, but videos can no longer be watched.
  grace -> suspended: Time runs out [tag: #A-207]
  set Can watch: no
  set Elapsed: 52 days

step Resume
  say The member fixes the card and pays, and the plan goes back to Paid. The stopped days are not charged, and videos can be watched again.
  suspended -> paid: Fix the card [tag: #A-207]
  note paid: Resumed
  set Payment: paid
  set Can watch: yes
  set Elapsed: 55 days
`,ve=`// #318の問い合わせが受け付けられ、担当が決まって解決した後、同じ件の連絡で再開してから閉じるまでの状態。
// 最初のステップより前の線は、返事が来ないまま自動で閉じる、今回は通らない道。
state 問い合わせの対応が閉じるまでの状態

box 受付 [note: 番号を付ける, color: blue, icon: doc]
box 対応中 [note: 担当が調べる, color: violet, icon: user]
box 回答待ち [note: 返事を待つ, color: amber, icon: clock]
box 解決済み [note: 直ったと分かった, color: blue, icon: check]
box 再開 [note: 同じ件が再び起きた, color: violet, icon: refresh]
box 完了 [note: 記録に残す, color: blue, icon: lock]
box 自動で閉じた [note: 返事がなかった, color: rose, icon: x]

strip 問い合わせ #318: 担当, 返事, 経過

回答待ち -> 自動で閉じた: 14日たつ
自動で閉じた -> finish

step 受け付ける
  say 窓口の画面から問い合わせが届き、受付から始まる。番号は#318で、やり取りは全て記録に残る。
  start -> 受付: 問い合わせが届く [tag: #318]
  set 担当: まだ
  set 返事: まだ
  set 経過: 0時間

step 担当を決める
  say 内容を見て担当を割り当て、対応中に移る。担当が原因を調べ始める。
  受付 -> 対応中: 担当を割り当てる [tag: #318]
  set 担当: 2班
  set 経過: 1時間

step 回答を待つ
  say 直し方の手順を送り、回答待ちに移る。返事が14日来なければ、この状態から自動で閉じる。
  対応中 -> 回答待ち: 手順を送る [tag: #318]
  set 返事: 待っている
  set 経過: 3時間

step 解決する
  say 手順で直ったと返事が届き、解決済みに移る。すぐには閉じず、同じ件の連絡を7日待つ。
  回答待ち -> 解決済み: 直ったと返事 [tag: #318]
  set 返事: 直った
  set 経過: 1日

step 再開する
  say 同じ件でまた問い合わせが届き、再開に移る。番号は同じ#318のまま、続きとして同じ担当が受ける。
  解決済み -> 再開: 再び問い合わせ [tag: #318]
  set 返事: また起きた
  set 経過: 3日

step 閉じる
  say 担当が設定を直し、完了に移って問い合わせを閉じる。完了は終わりの状態で、通った道は記録として残る。
  再開 -> 完了: 設定を直す [tag: #318]
  完了 -> finish: 閉じる [tag: #318]
  note 完了: 2回目で直った
  set 返事: 直った
  set 経過: 4日
`,xe=`// The states of support request #318, from intake and an assigned owner to a fix, then a reopen on the same issue before it closes.
// The lines before the first step are the path where it closes on its own with no reply, which it does not take this time.
state States of a support request until it closes

box new as New [note: Gets a number, color: blue, icon: doc]
box working as In progress [note: Owner looks into it, color: violet, icon: user]
box waiting as Awaiting reply [note: Waits for the user, color: amber, icon: clock]
box resolved as Resolved [note: Confirmed fixed, color: blue, icon: check]
box reopened as Reopened [note: Same issue came back, color: violet, icon: refresh]
box closed as Closed [note: Kept on record, color: blue, icon: lock]
box autoclosed as Auto-closed [note: No reply came, color: rose, icon: x]

strip Request #318: Owner, Reply, Elapsed

waiting -> autoclosed: 14 days pass
autoclosed -> finish

step Take the request
  say A request arrives from the help form and starts at New. It gets the number #318, and every exchange is recorded.
  start -> new: Request arrives [tag: #318]
  set Owner: none yet
  set Reply: none yet
  set Elapsed: 0 h

step Assign an owner
  say Someone reads it and assigns an owner, and it moves to In progress. The owner starts looking for the cause.
  new -> working: Assign owner [tag: #318]
  set Owner: Team 2
  set Elapsed: 1 h

step Wait for a reply
  say The fix steps are sent, and it moves to Awaiting reply. If no reply comes in 14 days, it closes on its own from here.
  working -> waiting: Send steps [tag: #318]
  set Reply: waiting
  set Elapsed: 3 h

step Resolve
  say A reply says the steps fixed it, and it moves to Resolved. It does not close right away, and waits 7 days for news on the same issue.
  waiting -> resolved: Reply says fixed [tag: #318]
  set Reply: fixed
  set Elapsed: 1 day

step Reopen
  say Another request comes in on the same issue, and it moves to Reopened. It keeps the number #318, and the same owner picks it up as a follow-up.
  resolved -> reopened: Asks again [tag: #318]
  set Reply: happened again
  set Elapsed: 3 days

step Close
  say The owner fixes a setting, and it moves to Closed. Closed is a final state, and the path it took stays on record.
  reopened -> closed: Fix setting [tag: #318]
  closed -> finish: Close [tag: #318]
  note closed: Fixed on 2nd try
  set Reply: fixed
  set Elapsed: 4 days
`,Te=`// 公開ブランチreleaseで見つかった不具合を修正ブランチhotfixで直し、releaseへ取り込んでバージョンのタグを付け、同じ直しをcherry-pickでmainへ戻すまで。
// 上の帯がmain、真ん中がhotfix、下がrelease。mainには直しのcommitだけを写し、releaseにだけある変更は持ち込まない。
git 公開中の不具合を直してmainへ戻す

branch main [note: 次のバージョン]
branch hotfix [note: 修正ブランチ]
branch release [note: 公開中のバージョン]

box 印 as タグ [note: v2.4.0はR, color: green, icon: flag]

strip 参照: main, release, hotfix, 公開中

step 公開ブランチがある
  say mainのAからreleaseを切り、Rをv2.4.0として公開した。その後もmainには次のバージョンに向けたBが積まれている。
  commit A on main [hash: 3fa0c19, note: 一覧を足す]
  release from A
  commit R on release [hash: 6c1e2b8, note: v2.4.0にする]
  commit B on main [hash: 8b04f71, note: 検索を足す]
  set main: B 8b04f71
  set release: R 6c1e2b8
  set 公開中: v2.4.0

step 修正ブランチを切る
  say 公開中のv2.4.0で合計の金額がずれる不具合が見つかる。releaseの先端Rからhotfixを切り、直しのHを積む。
  code git switch -c hotfix release → git commit
  hotfix from R
  commit H on hotfix [hash: 5b2e7a1, note: 合計の丸めを直す]
  set hotfix: H 5b2e7a1

step 公開ブランチへ取り込む
  say releaseでhotfixをmerge commitで取り込む。M1の親はreleaseの先端Rとhotfixの先端Hの2つで、releaseだけがM1へ進む。
  code git switch release → git merge --no-ff hotfix
  commit M1 on release merge hotfix [hash: 9a1c3e4, note: hotfixを取り込む]
  set release: M1 9a1c3e4

step バージョンのタグを付ける
  say M1にv2.4.1のタグを付けて公開する。タグは動かないので、後からどのcommitを配ったかをたどれる。
  code git tag v2.4.1 → git push origin v2.4.1
  note 印: v2.4.1はM1
  set 公開中: v2.4.1 [tag: 新しい]

step mainへ戻す
  say mainでcherry-pickを使い、Hの変更だけをBの上に写してH'を作る。releaseにだけあるバージョンの変更Rは持ち込まず、mainがH'へ進む。
  code git switch main → git cherry-pick 5b2e7a1
  commit H' on main [hash: d72b9a3, note: Hの修正を写す]
  set main: H' d72b9a3

step 両方に直しが入る
  say releaseのv2.4.1とmainの次のバージョンの両方に、同じ直しが入った。H'は親がBなので、Hと同じ変更でもhashは別になる。
  code git log --graph --oneline main release
`,Se=`// A bug found on the release branch is fixed on the hotfix branch, merged into release and tagged, and the same fix goes back to main with cherry-pick.
// The top lane is main, the middle is hotfix and the bottom is release. Only the fix commit is copied to main, and nothing that lives only on release comes along.
git Fix a released bug and bring it back to main

branch main [note: Next version]
branch hotfix [note: Fix branch]
branch release [note: Released version]

box tag as Version tag [note: v2.4.0 is R, color: green, icon: flag]

strip Refs: main, release, hotfix, Live

step The release branch
  say release was cut from A on main, and R went out as v2.4.0. Since then main has gained B for the next version.
  commit A on main [hash: 3fa0c19, note: Add the list]
  release from A
  commit R on release [hash: 6c1e2b8, note: Set version 2.4.0]
  commit B on main [hash: 8b04f71, note: Add search]
  set main: B 8b04f71
  set release: R 6c1e2b8
  set Live: v2.4.0

step Cut a fix branch
  say A bug in the live v2.4.0 makes the total come out wrong. Cut hotfix from R at the tip of release, and add the fix H.
  code git switch -c hotfix release → git commit
  hotfix from R
  commit H on hotfix [hash: 5b2e7a1, note: Fix total rounding]
  set hotfix: H 5b2e7a1

step Merge into release
  say On release, merge hotfix with a merge commit. M1 has two parents, R at the tip of release and H at the tip of hotfix, and only release moves to M1.
  code git switch release → git merge --no-ff hotfix
  commit M1 on release merge hotfix [hash: 9a1c3e4, note: Merge hotfix]
  set release: M1 9a1c3e4

step Tag the version
  say Tag M1 as v2.4.1 and ship it. A tag is a ref that never moves, so you can always trace which commit went out.
  code git tag v2.4.1 → git push origin v2.4.1
  note tag: v2.4.1 is M1
  set Live: v2.4.1 [tag: new]

step Bring it back to main
  say On main, cherry-pick copies only the change in H onto B as H'. The version change R that lives only on release stays out, and main moves to H'.
  code git switch main → git cherry-pick 5b2e7a1
  commit H' on main [hash: d72b9a3, note: Copy the fix in H]
  set main: H' d72b9a3

step The fix is in both
  say The same fix is now in v2.4.1 on release and in the next version on main. H' has B as its parent, so its hash differs from H even though the change is the same.
  code git log --graph --oneline main release
`,Ce=`// 機能ブランチfeatureに積んだいくつものcommitをsquashで1つにまとめてmainへ取り込み、featureを消すまで。
// 上の帯がmain、下の帯がfeature。まとめたSは親をmainの先端の1つだけ持ち、featureのcommitはmainの履歴に入らない。
git 機能ブランチをsquashで1つにまとめて取り込む

branch main [note: 取り込む先]
branch feature [note: 機能ブランチ]

box 遠く as リモートリポジトリ [note: mainだけを置いている, color: violet, icon: cloud]

strip 参照: main, mainの履歴

step ブランチを切る
  say mainにAとBがある。Bから機能ブランチfeatureを切って移る。
  code git switch -c feature
  commit A on main [hash: 3fa0c19, note: 最初の形]
  commit B on main [hash: 8b04f71, note: 一覧を足す]
  feature from B
  set main: B 8b04f71
  set mainの履歴: \`B, A\`

step 細かく積む
  say featureに検索の機能を3つのcommitに分けて積み、リモートリポジトリへ送る。途中の誤字の直しやテストの足し忘れも、そのまま履歴に残る。
  code git commit → git push -u origin feature
  commit C1 on feature [hash: c41d0e5, note: 検索欄を足す]
  commit C2 on feature [hash: 1e94a7c, note: 誤字を直す]
  commit C3 on feature [hash: f1e7d28, note: テストを足す]
  note 遠く: featureがC3まで届いた

step mainが進む
  say その間に他の人の変更DとEがmainに入る。featureは古いBから分かれたまま。
  commit D on main [hash: e5f8312, note: 税率を直す]
  commit E on main [hash: 2a7c9d0, note: 送料を足す]
  set main: E 2a7c9d0
  set mainの履歴: \`E, D, B, A\`

step squashでまとめる
  say mainへ戻ってfeatureをsquashで取り込み、C1からC3の変更を全て合わせた1つのcommit Sを作る。Sの親はmainの先端Eだけで、featureとは線で繋がらない。
  code git switch main → git merge --squash feature → git commit
  HEAD -> E: \`git switch main\`
  main -> E
  commit S on main [hash: 7d3a5e2, note: C1からC3をまとめる]
  note 遠く: mainにSが届いた
  set main: S 7d3a5e2
  set mainの履歴: \`S, E, D, B, A\` [tag: 一直線]

step 機能ブランチを消す
  say squashしたfeatureのcommitはmainからたどれないので、-dでは消せず-Dで消す。リモートリポジトリのブランチも消す。featureの名前が消え、どのブランチからもたどれなくなったC1からC3は点線の丸になる。
  code git branch -D feature → git push origin --delete feature
  delete feature
  note 遠く: featureを消した

step 1本の履歴
  say mainを先端からたどると、S、E、D、B、Aの1本になる。C1からC3はどのブランチからもたどれなくなり、reflogの期限が過ぎると掃除される。
  code git log --oneline main
`,Ae=`// Squashing the many commits on the feature branch into one, bringing it into main, and deleting the feature branch.
// The top lane is main and the lower lane is feature. The squashed S has only one parent, the tip of main, and the feature commits never enter main's history.
git Squash a feature branch into one commit on main

branch main [note: Merge target]
branch feature [note: Feature branch]

box remote as Remote repo [note: holds only main, color: violet, icon: cloud]

strip Refs: main, main history

step Cut a branch
  say main has A and B. Cut the feature branch feature from B and switch to it.
  code git switch -c feature
  commit A on main [hash: 3fa0c19, note: First shape]
  commit B on main [hash: 8b04f71, note: Add the list]
  feature from B
  set main: B 8b04f71
  set main history: \`B, A\`

step Commit in small pieces
  say Build search on feature in three commits and push them to the remote repo. The typo fix and the forgotten check along the way stay in the history as they are.
  code git commit → git push -u origin feature
  commit C1 on feature [hash: c41d0e5, note: Add the search box]
  commit C2 on feature [hash: 1e94a7c, note: Fix a typo]
  commit C3 on feature [hash: f1e7d28, note: Add checks]
  note remote: feature is up to C3

step main moves on
  say Meanwhile other people's changes D and E land on main. feature still branches off the old B.
  commit D on main [hash: e5f8312, note: Fix the tax rate]
  commit E on main [hash: 2a7c9d0, note: Add shipping]
  set main: E 2a7c9d0
  set main history: \`E, D, B, A\`

step Squash into one
  say Switch back to main and squash-merge feature to make one commit S that holds every change from C1 to C3. S has only E at the tip of main as its parent, and no line joins it to feature.
  code git switch main → git merge --squash feature → git commit
  HEAD -> E: \`git switch main\`
  main -> E
  commit S on main [hash: 7d3a5e2, note: Squash C1 to C3]
  note remote: main now has S
  set main: S 7d3a5e2
  set main history: \`S, E, D, B, A\` [tag: straight]

step Delete the feature branch
  say The squashed feature commits cannot be reached from main, so -d refuses and -D deletes the branch. The branch on the remote repo goes too. The feature ref disappears, and C1 to C3, now reachable from no branch, turn into dotted circles.
  code git branch -D feature → git push origin --delete feature
  delete feature
  note remote: feature deleted

step One straight history
  say Following main back from its tip gives one line: S, E, D, B, A. C1 to C3 can no longer be reached from any branch and are cleaned up once the reflog expires.
  code git log --oneline main
`,De=`// 新しい店を借りてから開店するまでの4週間の準備の工程。
// 目盛り1つが1日で、内装、採用、仕入れ、研修、試しの営業の作業を太い棒で並べる。作業は日をまたいで重なる。
// 針が進むと通った分の棒が塗られ、内装の引き渡しと開店の2つの節目の状態が変わる。
time 新しい店を開くまでの準備

scale 日 1d 31 [from: 1]
task interior as 内装 0-11 [color: violet]
task hire as 採用 3-10 [color: blue]
task stock as 仕入れ 12-20 [color: amber]
task train as 研修 14-21 [color: blue]
task trial as 試しの営業 21-24 [color: rose]
point 引き渡し at 11
point 開店 at 27

strip 開店までの進み: 経過, 店員, 開店まで

step 内装の工事を始める
  say 店を借りた日から内装の工事を始める。工事は12日かかり、その間は店に品物を置けない。
  note 引き渡し: 工事中 [color: amber]
  note 開店: 準備中 [color: blue]
  now -> 2
  set 経過: 3日
  set 店員: 0人
  set 開店まで: 25日

step 工事と並べて店員を集める
  say 工事が終わるのを待たず、4日目から採用を始める。2つの作業を重ねて、開店までの日数を縮める。
  now -> 10
  set 経過: 11日
  set 店員: 6人
  set 開店まで: 17日

step 内装を引き渡してもらう
  say 12日目に内装が仕上がり、店を引き渡してもらう。ここから棚に品物を入れられる。
  note 引き渡し: 済み [color: green]
  now -> 11
  set 経過: 12日
  set 開店まで: 16日

step 仕入れと研修を重ねる
  say 品物を仕入れて棚に並べながら、店員はレジと接客の研修を受ける。研修は並べた棚を使って行う。
  span 14-20: 仕入れと研修が重なる7日 [color: slate]
  now -> 20
  set 経過: 21日
  set 開店まで: 7日

step 試しの営業で確かめる
  say 知り合いを招いて4日だけ店を開け、レジの流れと品切れを確かめる。直す所は開店までの2日で直す。
  span 25-26: 直す2日 [color: rose]
  now -> 24
  set 経過: 25日
  set 開店まで: 3日

step 開店する
  say 28日目に店を開ける。内装の引き渡しから16日で、全ての作業の棒が塗られる。
  引き渡し -> 開店: 16日 [carry: none]
  note 開店: 営業中 [color: green]
  now -> 27
  set 経過: 28日
  set 開店まで: 0日
`,Ee=`// A 4-week schedule from renting a new shop to opening it.
// One tick is one day, and the fit-out, hiring, stocking, training and trial run are thick bars. The tasks overlap across days.
// As the needle moves, the part of each bar it has passed fills in, and the status of the two points, the handover and the opening, changes.
time Getting a new shop ready to open

scale day 1d 31 [from: 1]
task interior as Fit-out 0-11 [color: violet]
task hire as Hiring 3-10 [color: blue]
task stock as Stocking 12-20 [color: amber]
task train as Training 14-21 [color: blue]
task trial as Trial run 21-24 [color: rose]
point Handover at 11
point Opening at 27

strip Road to opening: Elapsed, Staff, Days left

step Start the fit-out
  say The fit-out starts the day the shop is rented. It takes 12 days, and nothing can be stocked until it is done.
  note Handover: Building [color: amber]
  note Opening: Preparing [color: blue]
  now -> 2
  set Elapsed: 3 d
  set Staff: 0
  set Days left: 25 d

step Hire alongside the fit-out
  say Hiring starts on day 4 without waiting for the fit-out to end. Running both at once brings the opening closer.
  now -> 10
  set Elapsed: 11 d
  set Staff: 6
  set Days left: 17 d

step Take over the finished shop
  say The fit-out is done on day 12 and the shop is handed over. From here the shelves can be stocked.
  note Handover: Done [color: green]
  now -> 11
  set Elapsed: 12 d
  set Days left: 16 d

step Stock and train at once
  say While the goods come in and fill the shelves, the staff train on the till and with customers, using the stocked shelves.
  span 14-20: 7 days of stocking and training [color: slate]
  now -> 20
  set Elapsed: 21 d
  set Days left: 7 d

step Check with a trial run
  say The shop opens for 4 days to invited friends to check the till and spot gaps on the shelves. Fixes go into the 2 days before opening.
  span 25-26: 2 days to fix [color: rose]
  now -> 24
  set Elapsed: 25 d
  set Days left: 3 d

step Open the shop
  say The shop opens on day 28, 16 days after the handover, and every task bar is filled.
  Handover -> Opening: 16 days [carry: none]
  note Opening: Open [color: green]
  now -> 27
  set Elapsed: 28 d
  set Days left: 0 d
`,Pe=`// 8チームのトーナメント表で、1回戦から決勝まで勝ったチームが上へ進み、優勝が根になるまでを追う。
// 試合の箱は勝ったチームが上がる所で、線のラベルが勝ったチームの名前を運ぶ。
tree 社内のフットサル大会

box 優勝旗 [note: まだ渡さない, color: amber, icon: flag]

strip 勝ち上がり: 準決勝へ, 決勝へ, 優勝

step 8チームが出そろう
  say 部署ごとに8チームが出る。隣どうしが1回戦で当たるように並べる。
  leaf 営業
  leaf 開発
  leaf 経理
  leaf 総務
  leaf 人事
  leaf 広報
  leaf 法務
  leaf 企画

step 1回戦を組む
  say 隣どうしの2チームを1つの試合にまとめる。1回戦は4試合になる。
  node 第1試合 of 営業, 開発
  node 第2試合 of 経理, 総務
  node 第3試合 of 人事, 広報
  node 第4試合 of 法務, 企画

step 1回戦を戦う
  say 4試合それぞれで勝ったチームが、試合の箱へ上がる。負けたチームはここで終わる。
  開発 -> 第1試合 [tag: 開発]
  経理 -> 第2試合 [tag: 経理]
  広報 -> 第3試合 [tag: 広報]
  法務 -> 第4試合 [tag: 法務]
  set 準決勝へ: 開発, 経理, 広報, 法務

step 準決勝を戦う
  say 1回戦の勝者どうしが当たる。勝った2チームが決勝へ進む。
  node 準決勝1 of 第1試合, 第2試合
  node 準決勝2 of 第3試合, 第4試合
  第1試合 -> 準決勝1 [tag: 開発]
  第4試合 -> 準決勝2 [tag: 法務]
  set 決勝へ: 開発, 法務

step 決勝で優勝が決まる
  say 残った2チームが決勝で当たる。勝ったチームが根の優勝に着き、木が1つにまとまる。
  node 優勝 of 準決勝1, 準決勝2
  準決勝2 -> 優勝 [tag: 法務]
  set 優勝: 法務

step 優勝旗を渡す
  say 優勝した法務に優勝旗を渡す。3回勝てば、8チームの頂点に立つ。
  優勝 -> 優勝旗: 渡す [tag: 法務]
  note 優勝旗: 法務が受け取った
`,Re=`// An 8-team tournament bracket, following the winners from the first round to the final until the champion becomes the root.
// A match box is where its winner climbs to, and the tag on each line carries the winning team's name.
tree Office futsal cup

box Trophy [note: Not awarded yet, color: amber, icon: flag]

strip Progress: To the semis, To the final, Champion

step Eight teams enter
  say Eight teams enter, one per department. Neighbours are lined up to meet in the first round.
  leaf Sales
  leaf Dev
  leaf Finance
  leaf Admin
  leaf HR
  leaf PR
  leaf Legal
  leaf Planning

step Draw the first round
  say Put each pair of neighbours into one match. The first round has four matches.
  node Game1 of Sales, Dev
  node Game2 of Finance, Admin
  node Game3 of HR, PR
  node Game4 of Legal, Planning

step Play the first round
  say The winner of each of the four matches climbs to its match box. The losing teams stop here.
  Dev -> Game1 [tag: Dev]
  Finance -> Game2 [tag: Finance]
  PR -> Game3 [tag: PR]
  Legal -> Game4 [tag: Legal]
  set To the semis: Dev, Finance, PR, Legal

step Play the semifinals
  say The first-round winners meet each other. The two teams that win go on to the final.
  node Semi1 of Game1, Game2
  node Semi2 of Game3, Game4
  Game1 -> Semi1 [tag: Dev]
  Game4 -> Semi2 [tag: Legal]
  set To the final: Dev, Legal

step The final decides the champion
  say The last two teams meet in the final. The winner reaches the root, and the tree comes together as one.
  node Champion of Semi1, Semi2
  Semi2 -> Champion [tag: Legal]
  set Champion: Legal

step Award the trophy
  say The trophy goes to Legal, the champion. Three wins put a team on top of all eight.
  Champion -> Trophy: Award [tag: Legal]
  note Trophy: Legal holds it
`,Be=`// 会社のサイトのページを、下のページから区分のページ、トップへと組み上げ、訪れた人が見積もりのページまでたどる道を追う。
// 前半の3ステップで下のページからトップまでの階層を組み、後半の3ステップで訪れた人がトップから2回のクリックで見積もりに着く。
tree 会社のサイトのページ構成

box 訪れた人 [note: 検索から来た, color: slate, icon: user]

strip 訪問: 入口, たどったページ, クリック

step 下のページを並べる
  say 一番下のページを、区分ごとに隣り合うよう左から並べる。中身を持つのはこのページたち。
  leaf 機能
  leaf 導入事例
  leaf プラン
  leaf 見積もり
  leaf お知らせ
  leaf 技術記事
  leaf 会社概要
  leaf 採用
  leaf 問い合わせ

step 区分のページにまとめる
  say 下のページを、製品、料金、ブログ、会社案内の4つの区分のページにまとめる。区分のページは下のページへの入口になる。
  node 製品 of 機能, 導入事例
  node 料金 of プラン, 見積もり
  node ブログ of お知らせ, 技術記事
  node 会社案内 of 会社概要, 採用, 問い合わせ

step トップのページを置く
  say 4つの区分のページをトップのページから開けるようにする。トップが根になり、どのページもトップからたどれる。
  node トップ of 製品, 料金, ブログ, 会社案内

step 訪れた人がトップを開く
  say 検索から来た人が、まずトップのページを開く。
  訪れた人 -> トップ: 開く
  set 入口: トップ
  set クリック: 0回

step 料金のページへ進む
  say メニューの料金を押して、区分のページへ1段下りる。
  トップ -> 料金
  set たどったページ: 料金
  set クリック: 1回

step 見積もりのページに着く
  say 料金のページから見積もりを押して着く。どの下のページにもトップから2回で届くので、迷いにくい。
  料金 -> 見積もり
  set たどったページ: 料金, 見積もり
  set クリック: 2回
  note 訪れた人: 見積もりを読んでいる
`,He=`// Build the pages of a company site from the bottom pages up through the section pages to the home page, then follow a visitor down to the quote page.
// The first 3 steps build the hierarchy up to the home page. The last 3 follow a visitor who reaches the quote page in two clicks from home.
tree Page hierarchy of a company site

box visitor as Visitor [note: Came from search, color: slate, icon: user]

strip Visit: Entry, Pages visited, Clicks

step Line up the bottom pages
  say Line up the bottom pages from the left, keeping each section's pages next to each other. These pages hold the content.
  leaf Features
  leaf Cases
  leaf Plans
  leaf Quote
  leaf News
  leaf tech-posts as Tech posts
  leaf About
  leaf Careers
  leaf Contact

step Group them into sections
  say Group the bottom pages under four section pages, Products, Pricing, Blog and Company. A section page is the way into its pages.
  node Products of Features, Cases
  node Pricing of Plans, Quote
  node Blog of News, tech-posts
  node Company of About, Careers, Contact

step Place the home page
  say Make the four section pages open from the home page. Home becomes the root, and every page can be reached from it.
  node Home of Products, Pricing, Blog, Company

step A visitor opens home
  say A visitor who came from search opens the home page first.
  visitor -> Home: Open
  set Entry: Home
  set Clicks: 0

step Go to the pricing page
  say Clicking Pricing in the menu goes one level down to a section page.
  Home -> Pricing
  set Pages visited: Pricing
  set Clicks: 1

step Reach the quote page
  say A click on Quote from the pricing page arrives. Every bottom page is two clicks from home, so visitors rarely get lost.
  Pricing -> Quote
  set Pages visited: Pricing, Quote
  set Clicks: 2
  note visitor: Reading the quote
`,Ue=`tree 会社の組織

node ceo as 社長
node sales as 営業部 in ceo
node engineering as 開発部 in ceo
node operations as 管理部 in ceo
node customers as 法人営業課 in sales
node partners as 代理店営業課 in sales
node products as 製品開発課 in engineering
node quality as 品質管理課 in engineering
node finance as 経理課 in operations
node people as 人事課 in operations
`,We=`tree Company organization

node ceo as CEO
node sales as Sales department in ceo
node engineering as Engineering department in ceo
node operations as Operations department in ceo
node customers as Corporate sales in sales
node partners as Partner sales in sales
node products as Product development in engineering
node quality as Quality assurance in engineering
node finance as Finance in operations
node people as Human resources in operations
`,Ie=`// HDウォレットで、1つのシードからマスター鍵、用途、コインの種類、口座、受け取りのアドレスへと鍵が枝分かれする様子を追う。
// 前半の3ステップでアドレスからシードまで鍵の木を組み、後半の3ステップでリカバリーフレーズからシードを作り、シードからアドレス1まで鍵を導く。
tree HDウォレットの鍵の派生

box リカバリーフレーズ [note: 12語を紙に控える, color: amber, icon: key]

strip 導出: 道, 出した鍵, アドレス

step 受け取りのアドレスを並べる
  say ウォレットが使う受け取りのアドレスは4つ。どれも別々に作った鍵でなく、1つのシードから導いた鍵で決まる。
  leaf アドレス1 [hash: 7c2e]
  leaf アドレス2 [hash: 41b9]
  leaf アドレス3 [hash: d05a]
  leaf アドレス4 [hash: 9e73]

step 口座とコインの種類で分ける
  say アドレスは口座ごとにまとまり、口座はコインの種類ごとに分かれる。ETHの下に普段用と取引用、BTCの下に長期用の口座を持つ。
  node 普段用 of アドレス1, アドレス2 [hash: 3a8f]
  node 取引用 of アドレス3 [hash: c612]
  node 長期用 of アドレス4 [hash: 58d4]
  node ETH of 普段用, 取引用 [hash: b27e]
  node BTC of 長期用 [hash: 6f01]

step シードまで束ねる
  say コインの種類は用途44'の鍵の下に並び、用途はマスター鍵の下に、マスター鍵はシードの下にある。全ての鍵が1つのシードへ集まる。
  node 用途44' of ETH, BTC [hash: e94c]
  node マスター鍵 of 用途44' [hash: 12fd]
  node シード of マスター鍵 [hash: a5c3]

step 12語からシードとマスター鍵を作る
  say 控えた12語からシードを作り、シードからマスター鍵を出す。12語さえ残っていれば、どの鍵も作り直せる。
  リカバリーフレーズ -> シード: 作る
  シード -> マスター鍵 [tag: 12fd]
  set 道: \`m\`
  set 出した鍵: 12fd

step 用途とコインの種類と口座をたどる
  say マスター鍵から用途44'、ETHの60'、口座の0'の順に子の鍵を出す。印の'は、子の鍵から元の鍵をたどれないよう守る導き方。
  マスター鍵 -> 用途44' [tag: e94c]
  用途44' -> ETH [tag: b27e]
  ETH -> 普段用 [tag: 3a8f]
  set 道: m/44'/60'/0'
  set 出した鍵: 3a8f

step 受け取りのアドレスに着く
  say 口座の鍵から受け取り用の0番目の鍵を出すと、アドレス1が決まる。同じ道をたどれば、別のウォレットでも同じアドレスになる。
  普段用 -> アドレス1 [tag: 7c2e]
  set 道: m/44'/60'/0'/0/0
  set 出した鍵: 7c2e
  set アドレス: アドレス1
`,Oe=`// How an HD wallet branches one seed into keys, through the master key, purpose, coin type and account down to receiving addresses.
// The first 3 steps build the key tree from the addresses up to the seed. The last 3 make the seed from the recovery phrase and derive keys down to addr1.
tree Key derivation in an HD wallet

box phrase as Recovery phrase [note: 12 words kept on paper, color: amber, icon: key]

strip Derivation: Path, Derived key, Address

step Line up the receiving addresses
  say The wallet uses four receiving addresses. Each one comes from a key derived from a single seed, not from a key made on its own.
  leaf addr1 [hash: 7c2e]
  leaf addr2 [hash: 41b9]
  leaf addr3 [hash: d05a]
  leaf addr4 [hash: 9e73]

step Split by account and coin type
  say Addresses group under accounts, and accounts split by coin type. ETH holds a daily and a trading account, and BTC holds a holding account.
  node Daily of addr1, addr2 [hash: 3a8f]
  node Trading of addr3 [hash: c612]
  node Holding of addr4 [hash: 58d4]
  node ETH of Daily, Trading [hash: b27e]
  node BTC of Holding [hash: 6f01]

step Gather everything into the seed
  say The coin types sit under the purpose 44' key, the purpose sits under the master key, and the master key sits under the seed. Every key gathers into one seed.
  node purpose44' of ETH, BTC [hash: e94c]
  node master of purpose44' [hash: 12fd]
  node seed of master [hash: a5c3]

step Make the seed and master key
  say Turn the 12 saved words into the seed, and derive the master key from the seed. As long as the words survive, every key can be made again.
  phrase -> seed: Make
  seed -> master [tag: 12fd]
  set Path: \`m\`
  set Derived key: 12fd

step Follow purpose, coin type and account
  say From the master key, derive child keys for purpose 44', ETH's 60' and account 0' in turn. The ' mark is a way of deriving that keeps a child key from leading back to its parent.
  master -> purpose44' [tag: e94c]
  purpose44' -> ETH [tag: b27e]
  ETH -> Daily [tag: 3a8f]
  set Path: m/44'/60'/0'
  set Derived key: 3a8f

step Reach the receiving address
  say Deriving receiving key number 0 from the account key fixes addr1. Following the same path gives the same address in any other wallet.
  Daily -> addr1 [tag: 7c2e]
  set Path: m/44'/60'/0'/0/0
  set Derived key: 7c2e
  set Address: addr1
`,Le=`// 病院に着いた患者が、受付から診察待ち、検査、会計の列へ移っていく順番。
// チップ1枚が1人の患者で、名前は来た用件。自分は色の付いたチップで追い、急ぎの患者は赤いチップで示す。
// 受付はその日に来た患者を控えるだけで順番を持たず、診察待ちから先の列は上から呼ばれる。
lineup 病院の受付から会計までの順番

role 受付係 [note: 来た順に受け付ける]
role 看護師 [note: 急ぎかを見分ける]
role 医師 [note: 診て検査を決める]

box 受付 [order: none]
box 診察待ち
box 検査 [color: violet]
box 会計 [color: green]

item 発熱, 腹痛, 健診, 頭痛 [note: 患者 (名前は来た用件)]
item 自分 [color: amber, note: 自分 (腰の痛みで来た)]
item 胸痛 [color: rose, note: 急ぎの患者 (救急で運ばれた)]

step 受付に診察券を出す
  say 着いた患者は受付に診察券を出す。受付は来た患者を控えるだけで、まだ順番は付けない。
  role 受付係
  line 受付: 発熱, 腹痛, 自分, 健診, 頭痛

step 来た順に診察を待つ
  say 受付を済ませた順に診察待ちの列に入る。自分は3番目で、待ちは40分ほど。
  role 受付係
  line 診察待ち: 発熱, 腹痛, 自分, 健診, 頭痛
  note 診察待ち: 40分

step 急ぎの患者を先に呼ぶ
  say 胸の痛みを訴える患者が救急で運ばれた。看護師が急ぎと見て、受付を通さず列の先頭に入れる。
  role 看護師
  line 診察待ち: 胸痛, 発熱, 腹痛, 自分, 健診, 頭痛
  note 診察待ち: 60分

step 診察を終えて検査へ回る
  say 医師が上から順に診て、検査が要る患者を検査の列へ回す。自分はレントゲンを撮る。
  role 医師
  line 検査: 胸痛, 発熱, 腹痛, 自分, 健診
  line 診察待ち: 頭痛
  note 診察待ち: 10分

step 検査を終えて会計へ進む
  say 結果を見た医師が会計へ回す。胸痛の患者はそのまま入院し、列から外れる。
  role 医師
  line 会計: 発熱, 腹痛, 自分
  line 検査: 健診

step 上から払って帰る
  say 会計の列は上から順に呼ばれ、自分も3番目に払い終える。これでこの日の受診は終わる。
  role 受付係
  stamp 会計: 支払い済み
`,qe=`// The order in which patients at a hospital move from the front desk to the queues for the doctor, tests and payment.
// Each chip is one patient, named for why they came. You are the coloured chip, and the urgent patient is the red chip.
// The front desk only logs who came that day and keeps no order, while every queue after it is called from the top.
lineup From the front desk to payment at a hospital

role Clerk [note: Checks people in]
role Nurse [note: Spots urgent cases]
role Doctor [note: Sees and orders tests]

box Desk as Front desk [order: none]
box Waiting as Waiting for doctor
box Tests [color: violet]
box Payment [color: green]

item fever, stomach, checkup, headache [note: Patient (named for why they came)]
item me [color: amber, note: You (came with a sore back)]
item chest [color: rose, note: Urgent patient (came by ambulance)]

step Hand in your card
  say Patients hand their card to the front desk. The desk only logs who came, and gives no order yet.
  role Clerk
  line Desk: fever, stomach, me, checkup, headache

step Wait for the doctor in order
  say Patients join the queue in the order they checked in. You are third, about 40 minutes away.
  role Clerk
  line Waiting: fever, stomach, me, checkup, headache
  note Waiting: 40 min

step Call the urgent patient first
  say A patient with chest pain arrives by ambulance. The nurse sees it is urgent and puts them at the top without the desk.
  role Nurse
  line Waiting: chest, fever, stomach, me, checkup, headache
  note Waiting: 60 min

step From the doctor to tests
  say The doctor sees patients from the top and sends those who need tests to the test queue. You get an X-ray.
  role Doctor
  line Tests: chest, fever, stomach, me, checkup
  line Waiting: headache
  note Waiting: 10 min

step From tests to payment
  say The doctor reads the results and sends patients on to payment. The chest pain patient is admitted and leaves the queues.
  role Doctor
  line Payment: fever, stomach, me
  line Tests: checkup

step Pay from the top and go home
  say The payment queue is called from the top, and you pay third. That ends your visit for the day.
  role Clerk
  stamp Payment: Paid
`,Fe=`// かんばんの作業が、やること、作業中、確認待ち、済みの列を移っていく様子。
// チップ1枚が1件の作業。作業中は3件までと決め、列の見出しの数と目盛りで今の件数を示す。枠が空くまで、急ぎの作業も取らない。確認で直しが要った作業は作業中へ差し戻す。
lineup かんばんで作業中を3件に絞る

role 開発者 [note: 作業中を上から進める]
role 確認係 [note: 仕上がりを確かめる]

box やること
box 作業中 [color: violet, limit: 3]
box 確認待ち [color: amber]
box 済み [color: green, order: none]

item 検索, 通知, 決済, 文言, 画像 [note: 作業 (名前は手を入れる所)]
item 不具合 [color: rose, note: 急ぎの不具合]

step 先にやる順に並べる
  say 作業はやることの列に、先にやる順で上から並べる。
  line やること: 検索, 通知, 決済, 文言, 画像

step 上から3件を取る
  say 作業中は3件までと決めている。上から3件を取ると枠が埋まる。
  role 開発者
  line 作業中: 検索, 通知, 決済
  line やること: 文言, 画像

step 枠が埋まっていれば取らない
  say 急ぎの不具合がやることの先頭に入った。作業中が埋まっているので、すぐには取らず今の作業を先に終える。
  role 開発者
  line やること: 不具合, 文言, 画像

step 終えた作業を確認へ回す
  say 検索の作業が終わり、確認待ちへ回す。作業中の枠が1つ空く。
  role 開発者
  line 確認待ち: 検索
  line 作業中: 通知, 決済

step 空いた枠に次の1件を取る
  say 空いた枠に、やることの先頭の不具合を取る。数を絞るので、急ぎの作業も待たずに流れる。
  role 開発者
  line 作業中: 不具合, 通知, 決済
  line やること: 文言, 画像

step 確かめて済みにする
  say 確認係が検索の仕上がりを確かめて済みへ送る。終えた通知が入れ替わりに確認待ちへ来る。
  role 確認係
  line 済み: 検索
  line 確認待ち: 通知
  line 作業中: 不具合, 決済

step 直しが要れば作業中へ差し戻す
  say 確認係が通知に直す所を見つけ、作業中へ差し戻す。差し戻した作業も枠を1つ使うので、作業中はまた3件で埋まる。
  role 確認係
  line 作業中: 不具合, 決済, 通知
  line 確認待ち:
`,Me=`// How tasks on a kanban board move through the To do, Doing, Review and Done columns.
// Each chip is one task. Doing is limited to 3 tasks, and the count and ticks at the top of the column show how many are in it. Even an urgent task waits until a slot frees up. A task that needs fixing after review is sent back to Doing.
lineup Limit work in progress to 3 on a kanban board

role Developer [note: Takes the top card in Doing]
role Reviewer [note: Checks the result]

box Todo as To do
box Doing [color: violet, limit: 3]
box Review [color: amber]
box Done [color: green, order: none]

item search, notify, checkout, wording, images [note: Task (named for the part it changes)]
item bug [color: rose, note: Urgent bug]

step Order by what comes first
  say Tasks go in the To do column from the top, in the order they should be done.
  line Todo: search, notify, checkout, wording, images

step Take the top 3
  say Doing is limited to 3 tasks. Taking the top 3 fills every slot.
  role Developer
  line Doing: search, notify, checkout
  line Todo: wording, images

step Take nothing while Doing is full
  say An urgent bug lands at the top of To do. Doing is full, so it is not taken yet, and the current work is finished first.
  role Developer
  line Todo: bug, wording, images

step Send finished work to review
  say The search task is done and goes to Review. One slot in Doing frees up.
  role Developer
  line Review: search
  line Doing: notify, checkout

step Fill the free slot with the next task
  say The free slot takes the bug at the top of To do. With the limit in place, even urgent work flows without a long wait.
  role Developer
  line Doing: bug, notify, checkout
  line Todo: wording, images

step Check it and mark it done
  say The reviewer checks the search task and moves it to Done. The finished notify task takes its place in Review.
  role Reviewer
  line Done: search
  line Review: notify
  line Doing: bug, checkout

step Send it back to Doing if it needs a fix
  say The reviewer finds something to fix in notify and sends it back to Doing. A task sent back takes a slot too, so Doing is full with 3 again.
  role Reviewer
  line Doing: bug, checkout, notify
  line Review:
`,Ne=`// 変更がレビューとステージングを通って本番へ出るまでの流れ。
// チップ1枚が1件の変更。ステージングには2件まで載せる。ステージングで問題が出た変更は開発へ差し戻し、直してから流し直す。
lineup 変更を本番へ出す流れ [shape: stations]

role 開発者 [note: 変更を作って直す]
role レビュー係 [note: 変更を読んで通す]
role 運用係 [note: ステージングで確かめて本番へ出す]

box dev as 開発
box review as レビュー [color: violet]
box staging as ステージング [color: amber, limit: 2]
box live as 本番 [color: green, order: none, note: v1.4]

item ログイン, 検索, 通知 [note: 変更 (名前は手を入れる所)]

step 変更を作る
  say 開発で3件の変更を作る。カードは開発の駅に並ぶ。
  role 開発者
  line dev: ログイン, 検索, 通知

step 2件をレビューに出す
  say 出来上がったログインと検索をレビューに出す。通知はまだ開発に残る。
  role 開発者
  line review: ログイン, 検索
  line dev: 通知

step レビューを通してステージングへ
  say レビュー係が2件を読んで通し、ステージングへ載せる。ステージングは2件で埋まる。
  role レビュー係
  line staging: ログイン, 検索
  line review:

step 問題が出たら開発へ差し戻す
  say 運用係がステージングで検索の遅さを見つけ、開発へ差し戻す。ステージングの枠が1つ空く。
  role 運用係
  line dev: 検索, 通知
  line staging: ログイン

step 確かめた変更を本番へ出す
  say 問題の出なかったログインを本番へ出す。本番のバージョンが1つ上がる。
  role 運用係
  line live: ログイン
  line staging:
  note live: v1.5

step 直した変更を流し直す
  say 直した検索を、もう一度レビューへ出す。差し戻した変更も同じ順に駅を通る。
  role 開発者
  line review: 検索
  line dev: 通知
`,je=`// How a change goes through review and staging before it reaches production.
// Each chip is one change. Staging holds up to 2 changes. A change that fails on staging is sent back to Dev, fixed and sent through again.
lineup Ship a change to production [shape: stations]

role Developer [note: Makes and fixes changes]
role Reviewer [note: Reads and approves changes]
role Operator [note: Checks on staging and ships]

box dev as Dev
box review as Review [color: violet]
box staging as Staging [color: amber, limit: 2]
box live as Production [color: green, order: none, note: v1.4]

item login, search, notify [note: Change (named for the part it touches)]

step Make the changes
  say Three changes are made in Dev. The chips line up at the Dev stop.
  role Developer
  line dev: login, search, notify

step Send 2 to review
  say The finished login and search changes go to Review. notify stays in Dev.
  role Developer
  line review: login, search
  line dev: notify

step Approve them onto staging
  say The reviewer reads both changes, approves them and puts them on Staging. Staging is now full with 2.
  role Reviewer
  line staging: login, search
  line review:

step Send it back to Dev if it fails
  say The operator finds search too slow on Staging and sends it back to Dev. One slot on Staging frees up.
  role Operator
  line dev: search, notify
  line staging: login

step Ship what passed
  say login passed, so it ships to production. The production version goes up by one.
  role Operator
  line live: login
  line staging:
  note live: v1.5

step Send the fix through again
  say The fixed search goes to Review again. A change sent back passes the same stops in the same order.
  role Developer
  line review: search
  line dev: notify
`,Je=`// スマートコントラクトが自動検査と監査人の確認を通って監査済みになるまでの流れ。
// チップ1枚が1本のコントラクト。監査人は1本ずつ読む。重い指摘が出たコントラクトは提出へ差し戻し、直してから自動検査に流し直す。
lineup コントラクトの監査の流れ [shape: stations]

role 開発者 [note: コントラクトを書いて直す]
role 監査人 [note: 1本ずつ読んで指摘を出す]

box submitted as 提出
box checks as 自動検査 [color: amber]
box audit as 監査 [color: violet, limit: 1]
box done as 監査済み [color: green, order: none]

item Vault, Token, Router [note: コントラクト]

step 監査に出す
  say 開発者が3本のコントラクトを監査に出す。
  role 開発者
  line submitted: Vault, Token, Router

step 自動検査にかける
  say 3本を自動検査にかける。よくある誤りを先に機械で拾う。
  line checks: Vault, Token, Router
  line submitted:

step 1本ずつ監査する
  say 監査人は1本ずつ読む。まずVaultを読み、残りは自動検査の後で待つ。
  role 監査人
  line audit: Vault
  line checks: Token, Router

step 重い指摘が出たら差し戻す
  say Vaultに資金を引き出せる穴が見つかり、提出へ差し戻す。監査は次のTokenへ移る。
  role 監査人
  line submitted: Vault
  line audit: Token
  line checks: Router
  note submitted: 指摘2件

step 通ったコントラクトを監査済みにする
  say 指摘のなかったTokenを監査済みにし、Routerを読み始める。
  role 監査人
  line done: Token
  line audit: Router
  line checks:

step 直したコントラクトを流し直す
  say 開発者が指摘を直したVaultを、もう一度自動検査にかける。
  role 開発者
  line checks: Vault
  line submitted:
  note submitted: 指摘0件
`,Ge=`// How smart contracts go through automated checks and an auditor's review before they are audited.
// Each chip is one contract. The auditor reads one at a time. A contract with a serious finding is sent back to Submitted, fixed and put through the checks again.
lineup Audit smart contracts [shape: stations]

role Developer [note: Writes and fixes contracts]
role Auditor [note: Reads one at a time and reports findings]

box submitted as Submitted
box checks as Auto checks [color: amber]
box audit as Audit [color: violet, limit: 1]
box done as Audited [color: green, order: none]

item Vault, Token, Router [note: Contract]

step Submit for audit
  say The developer submits three contracts for audit.
  role Developer
  line submitted: Vault, Token, Router

step Run the automated checks
  say The three contracts go through automated checks, which catch common mistakes first.
  line checks: Vault, Token, Router
  line submitted:

step Audit one at a time
  say The auditor reads one contract at a time. Vault goes first, and the rest wait after the checks.
  role Auditor
  line audit: Vault
  line checks: Token, Router

step Send it back on a serious finding
  say A hole that lets funds be drained is found in Vault, so it is sent back to Submitted. The audit moves on to Token.
  role Auditor
  line submitted: Vault
  line audit: Token
  line checks: Router
  note submitted: 2 findings

step Mark what passed as audited
  say Token has no findings, so it is marked audited, and the auditor starts on Router.
  role Auditor
  line done: Token
  line audit: Router
  line checks:

step Put the fix through again
  say The developer fixes the findings in Vault and puts it through the automated checks again.
  role Developer
  line checks: Vault
  line submitted:
  note submitted: 0 findings
`,Ve=`// L2で送った取引が、シーケンサーの列に並び、バッチにまとめられてL1に載るまで。
// チップ1枚が1件の取引で、自分の分は色の付いたチップで追う。並びは最初にシーケンサーが決め、L1に載るまで変わらない。
// 封はバッチを圧縮した形で、L1に載ったデータは誰でも開いて中身を確かめられる。
lineup ロールアップが取引をまとめてL1に載せるまで

role シーケンサー [note: 届いた順に並べる]
role バッチャー [note: まとめてL1へ出す]
role 検証者 [note: L1のデータで確かめる]

box 受け口 [order: none]
box L2ブロック
box バッチ [color: violet]
box L1 [color: green]

item 送金, 交換, 発行, 預入, 引出, 返済, 清算 [note: 取引 (名前はその取引でする事)]
item 自分 [color: amber, note: 自分の取引]

step 取引が受け口に届く
  say L2で送った取引は、シーケンサーの受け口に届く。L1で直に送るより手数料が安い。
  line 受け口: 送金, 交換, 自分, 発行, 預入, 引出, 返済, 清算

step シーケンサーが順番を決める
  say シーケンサーは届いた順に並べてL2のブロックにし、数秒で結果を返す。まだL1には載っていない。
  role シーケンサー
  line L2ブロック: 送金, 交換, 自分, 発行, 預入, 引出
  note L2ブロック: 数秒

step 並びを保ってバッチにまとめる
  say バッチャーはL2のブロックを並びのまま集めて、1つのバッチにする。後から届いた取引は次のバッチに回る。
  role バッチャー
  line バッチ: 送金, 交換, 自分, 発行, 預入, 引出
  note バッチ: 6件

step 圧縮してL1へ出す
  say バッチを圧縮し、L1へ1件の取引として出す。L1の手数料を6件で分けるので、1件あたりが安くなる。
  role バッチャー
  line L1: 送金, 交換, 自分, 発行, 預入, 引出
  seal L1
  note L1: 1件

step 誰でも中身を確かめられる
  say L1に載ったデータは誰でも読める。開いて取引を作り直せば、L2の状態が正しいかを確かめられる。
  role 検証者
  open L1

step L1で確定する
  say L1のブロックが確定すると、取引の並びはL1と同じ強さで戻せなくなる。自分の取引は3番目のまま載っている。
  stamp L1: 確定
`,ze=`// How transactions sent on L2 line up at the sequencer, get bundled into a batch and land on L1.
// Each chip is one transaction, and your own is the coloured chip. The sequencer sets the order first, and it stays the same all the way to L1.
// The seal is the compressed batch, and anyone can open the data on L1 to check what is inside.
lineup How a rollup bundles transactions onto L1

role Sequencer [note: Orders them as they arrive]
role Batcher [note: Bundles them for L1]
role Verifier [note: Checks with L1 data]

box Inbox [order: none]
box L2Block as L2 block
box Batch [color: violet]
box L1 [color: green]

item send, swap, mint, deposit, withdraw, repay, settle [note: Transaction (named for what it does)]
item mine [color: amber, note: Your transaction]

step Transactions reach the inbox
  say Transactions sent on L2 reach the sequencer's inbox. The fee is lower than sending straight on L1.
  line Inbox: send, swap, mine, mint, deposit, withdraw, repay, settle

step The sequencer sets the order
  say The sequencer puts them in arrival order into an L2 block and answers within seconds. Nothing is on L1 yet.
  role Sequencer
  line L2Block: send, swap, mine, mint, deposit, withdraw
  note L2Block: Seconds

step Bundle a batch in the same order
  say The batcher gathers the L2 blocks in order into one batch. Transactions that arrive later go into the next batch.
  role Batcher
  line Batch: send, swap, mine, mint, deposit, withdraw
  note Batch: 6 txs

step Compress and post to L1
  say The batch is compressed and posted to L1 as one transaction, so 6 transactions share one L1 fee.
  role Batcher
  line L1: send, swap, mine, mint, deposit, withdraw
  seal L1
  note L1: 1 tx

step Anyone can check the contents
  say The data on L1 is open to everyone. Unpacking it and replaying the transactions shows whether the L2 state is right.
  role Verifier
  open L1

step Final on L1
  say Once the L1 block is final, the order of the transactions can no longer be reverted, just like L1 itself. Your transaction is still third.
  stamp L1: Final
`,_e=`// L2で送った交換の取引が、アプリからL1で戻せなくなるまでに通る5つの層。
// カードは1件の取引で、ステップごとに1つ下の層へ下り、層の印にその層でした事と掛かった時間を残す。
lineup L2の取引が確定するまで [shape: layers]

box app as アプリ [note: 画面で交換を頼む, color: blue]
box wallet as ウォレット [note: 鍵で署名する, color: violet]
box l2 as L2 (ロールアップ) [note: "2,000件の取引をまとめて縮める", color: amber]
box da as データの置き場 [note: まとめたデータをL1に置く, color: slate]
box l1 as L1 (Ethereum) [note: 戻せなくなるまで待つ, color: green]

item 取引 [color: blue, note: 100 USDCを替える]

step アプリで交換を頼む
  say 画面で100 USDCを別のトークンに替える取引を作る。
  line app: 取引
  note app: 頼んだ

step ウォレットが鍵で署名する
  say 取引はウォレットへ下り、持ち主の鍵で署名される。
  line wallet: 取引
  note wallet: 1秒で署名した

step L2が取引をまとめる
  say L2のシーケンサーが2,000件の取引を1つのまとまりにし、数秒で結果を返す。
  line l2: 取引
  note l2: 2秒でまとめた

step まとめたデータをL1に置く
  say まとめた取引のデータは、誰でも確かめられるようにL1に置かれる。
  line da: 取引
  note da: 1分でL1に置いた

step L1で確定する
  say L1のブロックが確定すると、取引はL1と同じ強さで戻せなくなる。
  line l1: 取引
  note l1: 13分で確定した
`,Qe=`// The five layers a swap sent on an L2 passes through, from the app until it can no longer be undone on L1.
// The card is one transaction. It steps down one layer per step, and each layer's mark keeps what that layer did and how long it took.
lineup An L2 transaction until it is final [shape: layers]

box app as App [note: Asks for a swap on screen, color: blue]
box wallet as Wallet [note: Signs with the private key, color: violet]
box l2 as L2 (rollup) [note: "Bundles 2,000 transactions into one", color: amber]
box da as Data availability [note: Posts the bundled data to L1, color: slate]
box l1 as L1 (Ethereum) [note: Waits until it cannot be undone, color: green]

item Transaction [color: blue, note: Swap 100 USDC]

step Ask for a swap in the app
  say The screen makes a transaction that swaps 100 USDC for another token.
  line app: Transaction
  note app: Asked

step The wallet signs with the private key
  say The transaction steps down to the wallet and is signed with the owner's key.
  line wallet: Transaction
  note wallet: Signed in 1 s

step The L2 bundles the transactions
  say The L2 sequencer bundles 2,000 transactions into one and answers within seconds.
  line l2: Transaction
  note l2: Bundled in 2 s

step Post the bundled data to L1
  say The data of the bundled transactions is posted to L1 so that anyone can check it.
  line da: Transaction
  note da: Posted in 1 min

step L1 makes it final
  say Once the L1 block is final, the transaction can no longer be undone, as firmly as on L1.
  line l1: Transaction
  note l1: Final in 13 min
`,Ye=`// Webの画面で保存を押した時のリクエストが、ブラウザからデータベースまで届くまでに通る4つの層。
// カードは1件のリクエストで、ステップごとに1つ下の層へ下り、層の印にその層でした事と掛かった時間を残す。
lineup WebのリクエストがDBに届くまで [shape: layers]

box browser as 画面 (ブラウザ) [note: 保存を押すとリクエストを送る, color: blue]
box cdn as 配信網 (CDN) [note: 近くの拠点で受けて先へ渡す, color: violet]
box api as サーバー (API) [note: ログインと中身を確かめる, color: amber]
box db as データベース (DB) [note: 行を書いて控える, color: green]

item リクエスト [color: blue, note: POST /notes]

step 画面で保存を押す
  say メモの画面で保存を押すと、ブラウザが中身をリクエストにして送る。
  line browser: リクエスト
  note browser: リクエストを作った

step 近くの拠点が受ける
  say リクエストは配信網へ下り、使う人に近い拠点が受けてサーバーへ渡す。
  line cdn: リクエスト
  note cdn: 20ミリ秒で受けた

step サーバーが確かめる
  say サーバーはログインしている人かと、メモの中身の形を確かめる。
  line api: リクエスト
  note api: 80ミリ秒で確かめた

step データベースに書く
  say 確かめたリクエストはデータベースへ下り、メモの行として書かれる。
  line db: リクエスト
  note db: 30ミリ秒で書いた
`,Ke=`// The four layers a save request from a web page passes through, from the browser down to the data store.
// The card is one request. It steps down one layer per step, and each layer's mark keeps what that layer did and how long it took.
lineup A web request from the page to the store [shape: layers]

box browser as Page (browser) [note: Turns the save tap into a request, color: blue]
box cdn as Edge network (CDN) [note: Takes it at a nearby point and passes it on, color: violet]
box api as Server (API) [note: Checks the login and the content, color: amber]
box db as Data store (DB) [note: Writes the row and keeps it, color: green]

item Request [color: blue, note: POST /notes]

step Tap save on the page
  say Tapping save on the notes page makes the browser send the content as a request.
  line browser: Request
  note browser: Made the request

step A nearby point takes it
  say The request steps down to the edge network, where a point near the user takes it and passes it to the server.
  line cdn: Request
  note cdn: Taken in 20 ms

step The server checks it
  say The server checks that the user is logged in and that the note has the right form.
  line api: Request
  note api: Checked in 80 ms

step Write it to the store
  say The checked request steps down to the data store and is written as a row of notes.
  line db: Request
  note db: Written in 30 ms
`,$e=`// 撮った動画が、見る人の端末で見られるようになるまでに通る5つの層。
// カードは1本の動画で、ステップごとに1つ下の層へ下り、右の目盛りの針がそこまでに経った時間を指す。
lineup 動画が見られるようになるまで [shape: stairs]

box phone as 撮った端末 [note: 撮り終えた動画を持つ, color: blue, time: 0s]
box upload as 送る [note: 動画を置き場へ送る, color: violet, time: 40s]
box encode as 変換する [note: 画質ごとの動画に作り直す, color: amber, time: 3min]
box cdn as 配信網に置く [note: 見る人の近くへ写す, color: slate, time: 20s]
box viewer as 見る人の端末 [note: 動画を読み込んで再生する, color: green, time: 3s]

item 動画 [color: blue, note: 旅行の動画]

step 撮り終える
  say 端末で旅行の動画を撮り終える。
  line phone: 動画
  note phone: 撮り終えた

step 置き場へ送る
  say 動画を端末から置き場へ送る。
  line upload: 動画
  note upload: 送り終えた

step 画質ごとに変換する
  say 置き場が動画を4つの画質に作り直す。
  line encode: 動画
  note encode: 4つの画質にした

step 配信網に置く
  say 作り直した動画を、見る人の近くの配信網へ写す。
  line cdn: 動画
  note cdn: 近くへ写した

step 見る人の端末で再生する
  say 見る人の端末が動画を読み込み、再生を始める。
  line viewer: 動画
  note viewer: 再生を始めた
`,Xe=`// The five layers a video passes through, from the phone that shot it until a viewer can watch it.
// The card is one video. It steps down one layer per step, and the needle of the scale on the right points at the time spent so far.
lineup Until a video can be watched [shape: stairs]

box phone as Shooting phone [note: Holds the finished video, color: blue, time: 0s]
box upload as Upload [note: Sends the video to storage, color: violet, time: 40s]
box encode as Encode [note: Remakes it for each quality, color: amber, time: 3min]
box cdn as Place on CDN [note: Copies it near the viewers, color: slate, time: 20s]
box viewer as Viewer's device [note: Loads and plays the video, color: green, time: 3s]

item video [color: blue, note: Trip video]

step Finish shooting
  say The phone finishes shooting a trip video.
  line phone: video
  note phone: Shot

step Upload to storage
  say The phone sends the video to storage.
  line upload: video
  note upload: Uploaded

step Encode for each quality
  say Storage remakes the video in four qualities.
  line encode: video
  note encode: Four qualities

step Place on the CDN
  say The remade video is copied to the CDN near the viewers.
  line cdn: video
  note cdn: Copied nearby

step Play on the viewer's device
  say The viewer's device loads the video and starts playback.
  line viewer: video
  note viewer: Playing
`,Ze=`// コンビニのレジで、客が品数ごとに2つの列に分かれて来た順に並び、2台のレジが自分の列の先頭から順に呼ぶまで。
// 読み手は客の名前と品数を選んで列に並ばせ、レジのボタンを押して列の先頭の客を呼べる。
try コンビニのレジの行列

route 店内: 入口 - おにぎりの棚 - レジ前, 入口 - 飲み物の棚 - レジ前 [from: 入口, to: レジ前]
queue 6点以上
queue 5点まで
log レジ1
log レジ2
ask 客, 品数 [into: 品数, via: 店内]
choose 品数: 6点以上, 5点まで
press レジ1が呼ぶ [from: 6点以上, into: レジ1, take: 1]
press レジ2が呼ぶ [from: 5点まで, into: レジ2, take: 1]
side 6点以上, レジ1
side 5点まで, レジ2

item 客1 [品数: 6点以上]
item 客2 [品数: 6点以上]
item 客3 [品数: 5点まで]

step 2つの列に並ぶ
  say 品数が6点以上の客はレジ1の列に、5点までの客は専用のレジ2の列に、来た順に並ぶ。
  line 6点以上: 客1, 客2
  line 5点まで: 客3

step あなたが並ぶ
  say 品数に5点までを選ぶと、あなたは棚を回ってレジ前に着き、5点までの列の最後に並ぶ。
  ask あなた, 5点まで

step レジ1が呼ぶ
  say レジ1は6点以上の列の先頭の客1を呼び、会計を始める。
  press レジ1が呼ぶ

step 専用のレジ2が呼ぶ
  say 5点まで専用のレジ2は、その列の先頭の客3を呼ぶ。
  press レジ2が呼ぶ

step あなたの番が来る
  say 品数の少ない客は会計がすぐ済むので、先に並んでいた客2より先にあなたの番が来る。
  press レジ2が呼ぶ
`,en=`// How shoppers at a convenience store split into two lines by how many items they carry, and how two tills each call the next shopper in their own line.
// The reader picks a name and an item count to join a line, and presses a till's button to call the shopper at the front.
try Lines at a convenience store till

route Store: Door - Snacks - Counter, Door - Drinks - Counter [from: Door, to: Counter]
queue 6+
queue 1-5
log Till1
log Till2
ask Shopper, Items [into: Items, via: Store]
choose Items: 6+, 1-5
press Call1 [from: 6+, into: Till1, take: 1]
press Call2 [from: 1-5, into: Till2, take: 1]
side 6+, Till1
side 1-5, Till2

item Guest1 [Items: 6+]
item Guest2 [Items: 6+]
item Guest3 [Items: 1-5]

step Two lines form
  say Shoppers with 6 or more items line up for till 1, and those with 1 to 5 line up for till 2, which only takes small baskets. Each line keeps the order they came in.
  line 6+: Guest1, Guest2
  line 1-5: Guest3

step You join a line
  say Pick 1-5 for items and you walk past the shelves to the counter, then join the back of the 1-5 line.
  ask You, 1-5

step Till 1 calls
  say Till 1 calls Guest1 from the front of the 6+ line and starts ringing up.
  press Call1

step The express till calls
  say Till 2, kept for 1 to 5 items, calls Guest3 from the front of its line.
  press Call2

step Your turn comes
  say Small baskets clear fast, so your turn comes before Guest2, who was in line before you.
  press Call2
`,nn=`// 注文が倉庫の棚を回り、棚ごとの関門で在庫が足りるかを確かめられ、足りれば引き当てて出荷へ、足りなければ取り寄せ待ちへ回るまで。
// 読み手は注文の名前と水と米の数を打ち込んで送り、出荷のボタンを押せる。関門の値は棚の今の在庫の数で、引き当てても減らない。
try 注文の在庫を引き当てる

route 倉庫: 受付 - 水の棚 - 米の棚 - 出荷口 [from: 受付, to: 出荷口]
queue 引き当て済み
log 取り寄せ待ち
log 出荷
ask 注文, 水, 米 [into: 引き当て済み, via: 倉庫]
press 出荷する [from: 引き当て済み, into: 出荷, take: 2]
side 引き当て済み, 出荷

check 水の棚: 水 <= 6 [no: 水の在庫不足, retry, into: 取り寄せ待ち]
check 米の棚: 米 <= 3 [no: 米の在庫不足, retry, into: 取り寄せ待ち]

item 注文1 [水: 2, 米: 1]
item 注文2 [水: 4, 米: 0]

step 引き当て済みの注文が待つ
  say 在庫は水が6箱、米が3袋。どちらの数も在庫以下の注文は引き当てられ、出荷を待つ。
  line 引き当て済み: 注文1, 注文2

step 在庫が足りる注文
  say 水1箱と米2袋の注文3は、水の棚と米の棚の関門を通り、引き当て済みの最後に並ぶ。
  ask 注文3, 1, 2

step 米が足りない注文
  say 米5袋の注文4は水の棚を通るが、米の棚で在庫の3袋を超えて止まり、取り寄せ待ちに回る。
  ask 注文4, 3, 5

step 水が足りない注文
  say 水9箱の注文5は最初の水の棚で止まる。取り寄せ待ちの注文は、品が届けば送り直せる。
  ask 注文5, 9, 1

step 出荷する
  say 出荷のボタンを押すと、引き当て済みの上から2件が1回の出荷にまとまる。
  press 出荷する
`,tn=`// How an order walks the warehouse racks, where a check at each rack asks whether there is enough stock, so the order is reserved and shipped, or sent to wait for a backorder.
// The reader types an order name and how much water and rice it wants, sends it, and presses the ship button. Each check holds the rack's stock now, which reserving does not lower.
try Reserving stock for an order

route Warehouse: Intake - WaterRack - RiceRack - Dock [from: Intake, to: Dock]
queue Reserved
log Backorder
log Shipped
ask Order, Water, Rice [into: Reserved, via: Warehouse]
press Ship [from: Reserved, into: Shipped, take: 2]
side Reserved, Shipped

check WaterRack: Water <= 6 [no: Short of water, retry, into: Backorder]
check RiceRack: Rice <= 3 [no: Short of rice, retry, into: Backorder]

item Order1 [Water: 2, Rice: 1]
item Order2 [Water: 4, Rice: 0]

step Reserved orders wait
  say The stock is 6 cases of water and 3 bags of rice. An order within the stock of both is reserved and waits to ship.
  line Reserved: Order1, Order2

step An order with enough stock
  say Order3, for 1 case of water and 2 bags of rice, passes the checks at both racks and joins the end of Reserved.
  ask Order3, 1, 2

step Not enough rice
  say Order4 passes the water rack, but its 5 bags of rice go over the 3 in stock, so it stops at the rice rack and goes to Backorder.
  ask Order4, 3, 5

step Not enough water
  say Order5 wants 9 cases of water and stops at the first rack. An order on backorder can be sent again once the goods arrive.
  ask Order5, 9, 1

step Ship
  say Pressing the ship button bundles the top 2 reserved orders into one shipment.
  press Ship
`,on=`// マルチシグの金庫で、送金の提案が3人の署名者のうち2人以上の署名を集めた時だけ関門を通って実行され、ブロックに入るまで。
// 読み手は提案の名前と宛先と量を打ち込み、署名の数を選んで送り、実行のボタンを押せる。署名が1人分の提案は金庫の関門で止まる。
try マルチシグの送金の承認

route ネットワーク: あなた - node-1 - 金庫, あなた - node-2 - node-3 - 金庫 [from: あなた, to: 金庫]
queue 実行待ち
chain チェーン
log 止まった提案
ask 提案, 宛先, 量, 署名の数 [into: 実行待ち, via: ネットワーク]
choose 署名の数: 1, 2, 3
press 実行する [from: 実行待ち, into: チェーン, take: 2]
side 実行待ち, 止まった提案

check 金庫: 署名の数 >= 2 [no: 署名が足りない, into: 止まった提案]

item 提案1 [宛先: 0xA1, 量: 3, 署名の数: 2]
item 提案2 [宛先: 0xB2, 量: 5, 署名の数: 3]

step 署名の揃った提案が待つ
  say 金庫は3人の署名者のうち2人以上が署名した提案だけを通す。提案1と提案2は署名が揃い、実行を待つ。
  line 実行待ち: 提案1, 提案2

step 署名が1人分の提案
  say あなただけが署名した提案3はネットワークを伝わって金庫に着くが、関門で止まり、止まった提案に記録される。
  ask 提案3, 0xC3, 8, 1

step 2人目の署名を集める
  say もう1人の署名者が署名して2人分になった提案3を送り直すと、関門を通って実行待ちに並ぶ。
  ask 提案3, 0xC3, 8, 2

step 実行してブロックに入れる
  say 実行のボタンを押すと、金庫は実行待ちの上から2件を送金し、ブロック1に入れる。
  press 実行する

step 次のブロックへつなぐ
  say 提案3もブロック2に入り、prevにブロック1のhashを持つ。
  press 実行する
`,an=`// How a transfer proposal to a multisig vault passes its check and runs only once at least 2 of its 3 signers have signed, then lands in a block.
// The reader types a proposal name, recipient and amount, picks how many signers signed, sends it, and presses the execute button. A proposal with one signature stops at the vault's check.
try Approving a multisig transfer

route Network: You - node-1 - Vault, You - node-2 - node-3 - Vault [from: You, to: Vault]
queue Pending
chain Chain
log Stopped
ask Proposal, To, Amount, Signatures [into: Pending, via: Network]
choose Signatures: 1, 2, 3
press Execute [from: Pending, into: Chain, take: 2]
side Pending, Stopped

check Vault: Signatures >= 2 [no: Not enough signatures, into: Stopped]

item P1 [To: 0xA1, Amount: 3, Signatures: 2]
item P2 [To: 0xB2, Amount: 5, Signatures: 3]

step Signed proposals wait
  say The vault lets through only proposals that at least 2 of the 3 signers have signed. P1 and P2 have enough signatures and wait to run.
  line Pending: P1, P2

step One signature only
  say P3, signed by you alone, crosses the network to the vault but stops at its check and is logged in Stopped.
  ask P3, 0xC3, 8, 1

step A second signer signs
  say Once a second signer signs, P3 has 2 signatures. Sent again, it passes the check and joins Pending.
  ask P3, 0xC3, 8, 2

step Execute into a block
  say Pressing the execute button makes the vault send the top 2 pending proposals and puts them in block 1.
  press Execute

step Link the next block
  say P3 goes into block 2, which holds block 1's hash as prev.
  press Execute
`,sn=`// 頼んだ処理の結果を画面が受け取る3つの方法で、画面とサーバーとキューとワーカーのやり取りの順がどう替わるかを比べる。
// 読み手は返し方を選んで送り、その返し方のやり取りが順に引かれた後に、画面がどうなるかの答えを読む。
try 頼んだ処理の結果を画面が受け取る方法を比べる [shape: scenes]

route 頼む: 画面 - サーバー - キュー - ワーカー [from: 画面, to: ワーカー]
queue やり取り
ask 名前, 返し方, 送り手, 受け手, 中身 [into: やり取り, via: 頼む]
choose 返し方: その場で返す, 後で知らせる, 画面が聞きに行く

item 返す1 [返し方: その場で返す, 送り手: 画面, 受け手: サーバー, 中身: 処理を頼む]
item 返す2 [返し方: その場で返す, 送り手: サーバー, 受け手: ワーカー, 中身: 処理を渡す]
item 返す3 [返し方: その場で返す, 送り手: ワーカー, 受け手: ワーカー, 中身: 処理を終える]
item 返す4 [返し方: その場で返す, 送り手: ワーカー, 受け手: サーバー, 中身: 結果]
item 返す5 [返し方: その場で返す, 送り手: サーバー, 受け手: 画面, 中身: 結果を返す]
item 返すの答え [返し方: その場で返す, 中身: 画面は、処理が終わるまで次へ進めない。サーバーがワーカーの結果を待ってから返すためです。]

item 知らせる1 [返し方: 後で知らせる, 送り手: 画面, 受け手: サーバー, 中身: 処理を頼む]
item 知らせる2 [返し方: 後で知らせる, 送り手: サーバー, 受け手: キュー, 中身: ジョブを積む]
item 知らせる3 [返し方: 後で知らせる, 送り手: サーバー, 受け手: 画面, 中身: 受け付けた印と問い合わせの番号を返す]
item 知らせる4 [返し方: 後で知らせる, 送り手: キュー, 受け手: ワーカー, 中身: ジョブを渡す]
item 知らせる5 [返し方: 後で知らせる, 送り手: ワーカー, 受け手: 画面, 中身: 終わったと知らせる]
item 知らせるの答え [返し方: 後で知らせる, 中身: 画面は、受け付けた印を受け取ってすぐ次へ進める。結果は、ワーカーが終わった時に画面へ知らせるためです。]

item 聞く1 [返し方: 画面が聞きに行く, 送り手: 画面, 受け手: サーバー, 中身: 処理を頼む]
item 聞く2 [返し方: 画面が聞きに行く, 送り手: サーバー, 受け手: キュー, 中身: ジョブを積む]
item 聞く3 [返し方: 画面が聞きに行く, 送り手: サーバー, 受け手: 画面, 中身: 受け付けた印を返す]
item 聞く4 [返し方: 画面が聞きに行く, 送り手: 画面, 受け手: サーバー, 中身: 終わったかを聞く]
item 聞く5 [返し方: 画面が聞きに行く, 送り手: サーバー, 受け手: 画面, 中身: まだと返す]
item 聞く6 [返し方: 画面が聞きに行く, 送り手: キュー, 受け手: ワーカー, 中身: ジョブを渡す]
item 聞く7 [返し方: 画面が聞きに行く, 送り手: 画面, 受け手: サーバー, 中身: もう一度聞く]
item 聞く8 [返し方: 画面が聞きに行く, 送り手: サーバー, 受け手: 画面, 中身: 結果を返す]
item 聞くの答え [返し方: 画面が聞きに行く, 中身: 画面は、結果が出るまで何度もサーバーに聞く。ワーカーは終わっても知らせず、画面が聞いた時にだけ結果が返るためです。]

step その場で返すと画面は待つ
  say サーバーは、ワーカーの結果を受け取ってから画面へ返します。
  ask 返す5, その場で返す, サーバー, 画面, 結果を返す

step 後で知らせると画面はすぐ進む
  say サーバーは受け付けた印だけを先に返し、ワーカーが終わった時に画面へ知らせます。
  ask 知らせる5, 後で知らせる, ワーカー, 画面, 終わったと知らせる

step 画面が聞きに行くと何度も聞く
  say 画面は、結果が出るまでサーバーに聞き直します。
  ask 聞く7, 画面が聞きに行く, 画面, サーバー, もう一度聞く
`,rn=`// Compares three ways a screen gets the result of work it asked for, and how the order of exchanges between the screen, the server, the queue and the worker changes.
// The reader picks a reply way and sends it. The exchanges of that way are drawn in order, then the answer tells what the screen can do.
try Comparing how a screen gets the result of its request [shape: scenes]

route Request: Screen - Server - Queue - Worker [from: Screen, to: Worker]
queue Exchanges
ask Tag, Reply, Sender, Receiver, Content [into: Exchanges, via: Request]
choose Reply: Reply at once, Notify later, Screen polls

item wait1 [Reply: Reply at once, Sender: Screen, Receiver: Server, Content: Ask for the work]
item wait2 [Reply: Reply at once, Sender: Server, Receiver: Worker, Content: Pass on the work]
item wait3 [Reply: Reply at once, Sender: Worker, Receiver: Worker, Content: Finish the work]
item wait4 [Reply: Reply at once, Sender: Worker, Receiver: Server, Content: Result]
item wait5 [Reply: Reply at once, Sender: Server, Receiver: Screen, Content: Return the result]
item waitAnswer [Reply: Reply at once, Content: The screen cannot move on until the work is done. The server waits for the worker's result before it replies.]

item notify1 [Reply: Notify later, Sender: Screen, Receiver: Server, Content: Ask for the work]
item notify2 [Reply: Notify later, Sender: Server, Receiver: Queue, Content: Queue the request]
item notify3 [Reply: Notify later, Sender: Server, Receiver: Screen, Content: Return a receipt and a ticket number]
item notify4 [Reply: Notify later, Sender: Queue, Receiver: Worker, Content: Hand over the request]
item notify5 [Reply: Notify later, Sender: Worker, Receiver: Screen, Content: Say it is done]
item notifyAnswer [Reply: Notify later, Content: The screen gets the receipt and moves on at once. The worker tells the screen when the work is done.]

item poll1 [Reply: Screen polls, Sender: Screen, Receiver: Server, Content: Ask for the work]
item poll2 [Reply: Screen polls, Sender: Server, Receiver: Queue, Content: Queue the request]
item poll3 [Reply: Screen polls, Sender: Server, Receiver: Screen, Content: Return a receipt]
item poll4 [Reply: Screen polls, Sender: Screen, Receiver: Server, Content: Ask if it is done]
item poll5 [Reply: Screen polls, Sender: Server, Receiver: Screen, Content: Say not yet]
item poll6 [Reply: Screen polls, Sender: Queue, Receiver: Worker, Content: Hand over the request]
item poll7 [Reply: Screen polls, Sender: Screen, Receiver: Server, Content: Ask again]
item poll8 [Reply: Screen polls, Sender: Server, Receiver: Screen, Content: Return the result]
item pollAnswer [Reply: Screen polls, Content: The screen asks the server again and again until the result is ready. The worker never says when it is done and the result comes back only when the screen asks.]

step Reply at once makes the screen wait
  say The server returns to the screen only after it gets the worker's result.
  ask wait5, Reply at once, Server, Screen, Return the result

step Notify later lets the screen move on
  say The server first returns only a receipt, and tells the screen when the worker is done.
  ask notify5, Notify later, Worker, Screen, Say it is done

step The screen polls again and again
  say The screen asks the server again until the result is ready.
  ask poll7, Screen polls, Screen, Server, Ask again
`,ln=`// 1日のガス代の目安が、夜中から夜までの時間帯でどう移るかを、急ぎ方ごとの横棒で比べる。
// 値は形を見せるための見本の数で、実際の調べた数ではない。
chart 時間帯ごとのガス代の目安 [shape: bar]

item slow as 遅くてよい [color: green]
item normal as 普通 [color: blue]
item fast as 急ぐ [color: amber]

step 3時
  say 夜中は取引が少なく、ガス代が一番安い。値の単位はgweiで、急ぐほど上乗せが要る。
  set slow: 8
  set normal: 10
  set fast: 13

step 9時
  say 朝になって取引が増え、どの急ぎ方でもガス代が上がり始める。
  set slow: 15
  set normal: 18
  set fast: 24

step 13時
  say 昼は取引が少し落ち着き、ガス代も下がる。
  set slow: 12
  set normal: 14
  set fast: 18

step 18時
  say 別の地域の取引が重なり、急ぐ取引の上乗せが大きく開く。
  set slow: 22
  set normal: 27
  set fast: 36

step 22時
  say 1日で一番混む。急がない取引は、夜中まで待つと4分の1ほどで済む。
  set slow: 30
  set normal: 38
  set fast: 52
`,cn=`// How the gas fee estimate moves through a day from late night to night, compared on bars for each speed.
// The values are sample numbers to show the shape, not measured figures.
chart Gas fee estimate by hour [shape: bar]

item slow as Slow [color: green]
item normal as Normal [color: blue]
item fast as Fast [color: amber]

step 3:00
  say Late at night there are few transactions, so gas is cheapest. Values are in gwei, and the faster you want it, the more you add on top.
  set slow: 8
  set normal: 10
  set fast: 13

step 9:00
  say Transactions pick up in the morning, and gas starts to rise at every speed.
  set slow: 15
  set normal: 18
  set fast: 24

step 13:00
  say Midday calms down a little, and gas falls with it.
  set slow: 12
  set normal: 14
  set fast: 18

step 18:00
  say Traffic from another region overlaps, and the extra for fast transactions widens.
  set slow: 22
  set normal: 27
  set fast: 36

step 22:00
  say The busiest hour of the day. A transaction that can wait until late night costs about a quarter.
  set slow: 30
  set normal: 38
  set fast: 52
`,hn=`// ステーキングの1か月の報酬の内訳が、1月から3月までにどう移ったかをドーナツで比べる。
// 値は形を見せるための見本の数で、実際の調べた数ではない。
chart ステーキングの報酬の内訳 [shape: donut]

item vote as 投票の報酬 [color: blue]
item propose as 提案の報酬 [color: green]
item tip as 手数料の上乗せ [color: amber]
item sync as 同期委員会 [color: violet]

step 1月
  say 報酬の8割は、毎回の投票で受け取る報酬が占める。ブロックの提案に選ばれる回は少ない。
  set vote: 82
  set propose: 10
  set tip: 8

step 2月
  say ブロックの提案に2回選ばれ、提案の報酬と手数料の上乗せが膨らむ。
  set vote: 80
  set propose: 26
  set tip: 30

step 3月
  say 同期委員会に選ばれ、その期間は委員会の報酬が加わる。投票の報酬は毎月ほぼ変わらない。
  set vote: 79
  set propose: 9
  set tip: 7
  set sync: 45
`,pn=`// How the breakdown of one month of staking rewards moved from January to March, compared on a donut.
// The values are sample numbers to show the shape, not measured figures.
chart Breakdown of staking rewards [shape: donut]

item vote as Attestations [color: blue]
item propose as Proposals [color: green]
item tip as Fee tips [color: amber]
item sync as Sync committee [color: violet]

step January
  say About 80 percent of the reward comes from attesting every time. The validator is rarely picked to propose a block.
  set vote: 82
  set propose: 10
  set tip: 8

step February
  say The validator is picked to propose a block twice, and proposal rewards and fee tips swell.
  set vote: 80
  set propose: 26
  set tip: 30

step March
  say The validator joins the sync committee, and committee rewards come in for that period. Attestation rewards stay nearly the same every month.
  set vote: 79
  set propose: 9
  set tip: 7
  set sync: 45
`,dn=`// 通販の店を訪れた人が、商品を見てカートに入れて買うまでに、段階ごとに何人去るかを比べる。
// 値は形を見せるための見本の数で、実際の調べた数ではない。
chart 店で買うまでの人数 [shape: funnel]

item visit as 店を訪れた [color: blue]
item view as 商品を見た [color: violet]
item cart as カートに入れた [color: amber]
item buy as 買った [color: green]

step 訪れる
  say 店のサイトを10,000人が訪れた。
  set visit: 10000

step 商品を見る
  say 商品のページまで進んだのは4,200人で、5,800人は商品を見ずに去った。
  set view: 4200

step カートに入れる
  say カートに入れたのは1,100人で、商品を見た人の26%だった。
  set cart: 1100

step 買う
  say 買ったのは380人で、カートに入れた人のうち720人は買わずに去った。
  set buy: 380

step 振り返る
  say 店を訪れた10,000人のうち、最後に買ったのは3.8%だった。
`,un=`// How many visitors to an online shop leave at each stage on the way from a visit to a purchase, compared as a funnel.
// The values are sample numbers to show the shape, not real measurements.
chart People on the way to buying [shape: funnel]

item visit as Visited the shop [color: blue]
item view as Viewed a product [color: violet]
item cart as Added to cart [color: amber]
item buy as Bought [color: green]

step Visit
  say 10,000 people visited the shop site.
  set visit: 10000

step View a product
  say 4,200 people went on to a product page, and 5,800 left without seeing one.
  set view: 4200

step Add to cart
  say 1,100 people added to cart, 26% of those who viewed a product.
  set cart: 1100

step Buy
  say 380 people bought, and 720 of those who added to cart left without buying.
  set buy: 380

step Look back
  say Of the 10,000 people who visited the shop, 3.8% bought in the end.
`,mn=`// ウォレットのアプリを入れた人が、ウォレットを作って初めて送るまでに、段階ごとに何人去るかを比べる。
// 値は形を見せるための見本の数で、実際の調べた数ではない。
chart ウォレットを作ってから初めて送るまで [shape: funnel]

item install as アプリを入れた [color: blue]
item create as ウォレットを作った [color: violet]
item backup as リカバリーフレーズを控えた [color: amber]
item fund as 初めて受け取った [color: slate]
item send as 初めて送った [color: green]

step 入れる
  say ウォレットのアプリを8,000人が入れた。
  set install: 8000

step 作る
  say ウォレットを作ったのは6,400人で、1,600人は作らずに去った。
  set create: 6400

step 控える
  say リカバリーフレーズを控えたのは4,200人で、控えずに去った人が2,200人いた。
  set backup: 4200

step 受け取る
  say 初めて資産を受け取ったのは2,600人で、控えた人の62%だった。
  set fund: 2600

step 送る
  say 初めて送ったのは1,500人で、受け取った人のうち1,100人は送らずに去った。
  set send: 1500

step 振り返る
  say アプリを入れた8,000人のうち、初めて送るまで進んだのは19%だった。
`,bn=`// How many people who install a wallet app leave at each stage on the way to their first send, compared as a funnel.
// The values are sample numbers to show the shape, not real measurements.
chart From a new wallet to the first send [shape: funnel]

item install as Installed the app [color: blue]
item create as Created a wallet [color: violet]
item backup as Saved the recovery phrase [color: amber]
item fund as First received funds [color: slate]
item send as Sent for the first time [color: green]

step Install
  say 8,000 people installed the wallet app.
  set install: 8000

step Create
  say 6,400 people created a wallet, and 1,600 left without one.
  set create: 6400

step Save the phrase
  say 4,200 people saved the recovery phrase, and 2,200 left without saving it.
  set backup: 4200

step Receive
  say 2,600 people received funds for the first time, 62% of those who saved the phrase.
  set fund: 2600

step Send
  say 1,500 people sent for the first time, and 1,100 of those who received funds left without sending.
  set send: 1500

step Look back
  say Of the 8,000 people who installed the app, 19% went on to their first send.
`,fn=`// 小さなベーカリーの1週間の売り上げを、店頭と通販の2本の線で日ごとに比べる。
// 値は形を見せるための見本の数で、実際の調べた数ではない。
chart ベーカリーの1週間の売り上げ (円) [shape: line]

item shop as 店頭 [color: amber]
item online as 通販 [color: blue]

step 月
  say 週の初めは、店頭が42,000円、通販が12,000円だった。
  set shop: 42000
  set online: 12000

step 火
  say 雨の火曜は、店頭が38,000円に減り、通販が15,000円に増えた。
  set shop: 38000
  set online: 15000

step 水
  say 水曜は、店頭が45,000円に戻り、通販は14,000円だった。
  set shop: 45000
  set online: 14000

step 木
  say 木曜は、店頭が40,000円で、通販が18,000円に増えた。
  set shop: 40000
  set online: 18000

step 金
  say 金曜は、仕事帰りの客で店頭が56,000円に伸びた。
  set shop: 56000
  set online: 22000

step 土
  say 土曜は、店頭が週で一番多い78,000円になった。
  set shop: 78000
  set online: 20000

step 日
  say 日曜は、店頭が71,000円で、通販が週で一番多い26,000円になった。
  set shop: 71000
  set online: 26000
`,yn=`// A small bakery's sales over one week, compared day by day between the shop counter and online orders.
// The values are sample numbers for showing the shape, not measured figures.
chart A bakery's sales over one week (yen) [shape: line]

item shop as Counter [color: amber]
item online as Online [color: blue]

step Mon
  say The week starts with 42,000 yen at the counter and 12,000 yen online.
  set shop: 42000
  set online: 12000

step Tue
  say On a rainy Tuesday the counter drops to 38,000 yen, and online grows to 15,000 yen.
  set shop: 38000
  set online: 15000

step Wed
  say The counter comes back to 45,000 yen, and online is 14,000 yen.
  set shop: 45000
  set online: 14000

step Thu
  say The counter takes 40,000 yen, and online grows to 18,000 yen.
  set shop: 40000
  set online: 18000

step Fri
  say People on their way home from work lift the counter to 56,000 yen.
  set shop: 56000
  set online: 22000

step Sat
  say The counter has its best day of the week at 78,000 yen.
  set shop: 78000
  set online: 20000

step Sun
  say The counter takes 71,000 yen, and online has its best day at 26,000 yen.
  set shop: 71000
  set online: 26000
`,gn=`// トークンを預ける前に、残高と承認済みの量を判断し、足りなければ承認の取引を送ってから預ける手順。
// 最初のステップより前の線は今回は通らない道で、点線で残る。残高が足りなければ止め、承認が足りていれば承認を飛ばして預ける。
flow トークンを預ける前の承認

box input as 預ける量を入れる [note: 100 USDC, icon: user]
choice bal as 残高は足りる？
choice allow as 承認済みの量は足りる？
box approve as 承認の取引を送る [note: 量を許す, color: amber, icon: sign]
box deposit as 預ける取引を送る [note: Vaultへ移す, color: blue, icon: pool]
box short as 足りないと伝える [note: 預けずに止める, color: rose, icon: x]

strip 預け入れ: 残高, 承認済み, 預けた量

bal -> short: いいえ
allow -> deposit: はい

step 量を入れる
  say 利用者が預ける量に100 USDCを入れる。ウォレットの残高は250 USDCある。
  start -> input
  set 残高: 250 USDC
  set 承認済み: 0 USDC
  set 預けた量: 0 USDC

step 残高を確かめる
  say 画面がウォレットの残高を読み、預ける量に足りるかを判断する。
  input -> bal: 調べる

step 承認の量を確かめる
  say 残高は足りる。次に、Vaultが動かしてよいと承認済みの量を読む。
  bal -> allow: はい

step 承認の取引を送る
  say 承認済みは0 USDCで足りないので、100 USDCを動かしてよいと承認する取引を送る。ブロックに入ると、承認済みが100 USDCになる。
  allow -> approve: いいえ
  set 承認済み: 100 USDC

step 預ける
  say 承認が確定したので、預ける取引を送る。Vaultが100 USDCを引き取り、承認済みの量は使い切る。
  approve -> deposit: 確定を待つ
  deposit -> finish
  set 残高: 150 USDC
  set 承認済み: 0 USDC
  set 預けた量: 100 USDC
`,wn=`// Before depositing tokens, check the balance and the approved amount, and send an approval transaction first if it falls short.
// Lines written before the first step are paths not taken this time and stay dotted. A short balance stops it, and an approval that already covers the amount skips straight to the deposit.
flow Approve before a token deposit

box input as Enter the amount [note: 100 USDC, icon: user]
choice bal as Enough balance?
choice allow as Enough approved?
box approve as Send the approval [note: Allow the amount, color: amber, icon: sign]
box deposit as Send the deposit [note: Move to the vault, color: blue, icon: pool]
box short as Say it falls short [note: Stop before deposit, color: rose, icon: x]

strip Deposit: Balance, Approved, Deposited

bal -> short: No
allow -> deposit: Yes

step Enter the amount
  say The user enters 100 USDC as the amount to deposit. The wallet holds 250 USDC.
  start -> input
  set Balance: 250 USDC
  set Approved: 0 USDC
  set Deposited: 0 USDC

step Check the balance
  say The app reads the wallet balance and decides whether it covers the amount.
  input -> bal: Check

step Check the approval
  say The balance is enough. Next, it reads how much the vault is already approved to move.
  bal -> allow: Yes

step Send the approval
  say The approved amount is 0 USDC and falls short, so a transaction approving 100 USDC is sent. Once it lands in a block, the approved amount becomes 100 USDC.
  allow -> approve: No
  set Approved: 100 USDC

step Deposit
  say The approval is final, so the deposit transaction is sent. The vault takes the 100 USDC, and the approval is used up.
  approve -> deposit: Wait for final
  deposit -> finish
  set Balance: 150 USDC
  set Approved: 0 USDC
  set Deposited: 100 USDC
`,kn=`// 届いた返品を、期限内か、未使用か、返金か交換かの3つの判断で確かめ、返金、交換、断るに分ける手順。
// 最初のステップより前の線は今回は通らない道で、点線で残る。期限か未使用のどちらかが「いいえ」なら断り、交換を望めば同じ品を送る。
flow 返品を受けるかの判断

box arrive as 返品が届く [note: 届いて開ける, icon: box]
choice term as 30日以内？
choice unused as 未使用？
box form as 申し込みを読む [note: 選んだ望みを見る, icon: doc]
choice refund as 返金か交換か？
box pay as 返金する [note: 代金を戻す, color: blue, icon: yen]
box swap as 交換の品を送る [note: 同じ品を送る, color: violet, icon: truck]
box reject as 断って送り返す [note: 理由を添える, color: rose, icon: x]

strip 返品 #R-52: 日数, 状態, 結果

term -> reject: いいえ
unused -> reject: いいえ
refund -> swap: 交換

step 返品が届く
  say 買った人が送り返した品が倉庫に届き、手順が始まる。
  start -> arrive
  set 日数: 数える前
  set 状態: 見る前
  set 結果: まだ

step 期限を確かめる
  say 届けた日から数え、30日以内に返されたかを判断する。
  arrive -> term: 日付を見る
  set 日数: 12日

step 状態を確かめる
  say 12日なので期限内。次に、箱と品を開けて使った跡がないかを確かめる。
  term -> unused: はい
  set 状態: 未使用

step 申し込みを読む
  say 使った跡はないので、受けられる返品と分かる。次に、申し込みの時に選んだ望みを読む。
  unused -> form: はい

step 望みで分ける
  say 申し込みに書かれた望みで、返金か交換かに分ける。
  form -> refund: 調べる

step 返金する
  say 返金を望んでいたので、代金を戻して手順が終わる。交換を望んでいれば、点線の道で同じ品を送る。
  refund -> pay: 返金
  pay -> finish
  set 結果: 返金した
`,vn=`// A returned item checked by three choices, whether it is in time, unused, and wanted as a refund or a swap, that split it into refund, swap, or refusal.
// Lines written before the first step are paths not taken this time and stay dotted. A no on time or use refuses the return, and a wish for a swap sends the same item again.
flow Whether to accept a return

box arrive as Return arrives [note: Open the parcel, icon: box]
choice term as Within 30 days?
choice unused as Unused?
box form as Read the request [note: See the chosen wish, icon: doc]
choice refund as Refund or swap?
box pay as Refund [note: Pay the money back, color: blue, icon: yen]
box swap as Send a swap [note: Same item again, color: violet, icon: truck]
box reject as Refuse and send back [note: Give the reason, color: rose, icon: x]

strip Return #R-52: Days, Condition, Result

term -> reject: No
unused -> reject: No
refund -> swap: Swap

step The return arrives
  say The item the buyer sent back reaches the warehouse, and the procedure starts.
  start -> arrive
  set Days: unknown
  set Condition: unseen
  set Result: pending

step Check the time limit
  say Counting from the delivery date, a choice decides whether it came back within 30 days.
  arrive -> term: See the date
  set Days: 12 days

step Check the condition
  say 12 days is in time. Next, the box and the item are opened to check for signs of use.
  term -> unused: Yes
  set Condition: unused

step Read the request
  say There are no signs of use, so the return can be accepted. Next, the wish chosen in the request is read.
  unused -> form: Yes

step Split on the wish
  say The wish written in the request splits it into a refund or a swap.
  form -> refund: Check

step Refund
  say The buyer wanted a refund, so the money is paid back and the procedure ends. A wish for a swap would take the dotted path and send the same item.
  refund -> pay: Refund
  pay -> finish
  set Result: refunded
`,xn=`// Ethereumの1つのスロットは12秒で、提案者が取引を集めてブロックを出し、委員が投票し、投票をまとめて次の提案者へ渡す。
// 12秒たつと次のスロットが始まり、同じ4つの手順をもう一度回る。
cycle Ethereumの12秒のスロット

box collect as 取引を集める [note: メモリプールから, color: blue]
box propose as ブロックを出す [note: 提案者が1人, color: violet]
box vote as 委員が投票する [note: 約3万人が署名, color: green]
box gather as 投票をまとめる [note: 次の提案者へ, color: amber]

strip スロット: 番号, 経過

step 取引を集める
  say 提案者が、送られて待っている取引をメモリプールから集める。
  set 番号: #18,402,113
  set 経過: 始まりから0秒

step ブロックを出す
  say 提案者が集めた取引でブロックを作り、スロットの始まりにネットワークへ出す。
  collect -> propose [tag: 取引]

step 委員が投票する
  say このスロットの委員が、届いたブロックを正しい先頭と認めて署名する。
  propose -> vote [tag: ブロック]
  set 経過: 始まりから4秒

step 投票をまとめる
  say 集まった署名を1つにまとめ、次のスロットの提案者へ渡す。
  vote -> gather [tag: 投票]
  set 経過: 始まりから8秒

step 次のスロットへ
  say 12秒たつと次のスロットが始まり、次の提案者が取引を集める。
  gather -> collect [tag: 次へ]
  set 番号: #18,402,114
  set 経過: 始まりから0秒
`,Tn=`// One Ethereum slot lasts 12 seconds. The proposer collects transactions and puts out a block, the committee votes, and the votes are aggregated and passed to the next proposer.
// After 12 seconds the next slot begins and goes around the same four steps again.
cycle Ethereum's 12-second slot

box collect as Collect txs [note: from the mempool, color: blue]
box propose as Propose block [note: by one proposer, color: violet]
box vote as Committee votes [note: about 30k sign, color: green]
box gather as Aggregate votes [note: to next proposer, color: amber]

strip Slot: number, elapsed

step Collect transactions
  say The proposer collects the waiting transactions from the mempool.
  set number: #18,402,113
  set elapsed: 0s into the slot

step Propose the block
  say The proposer builds a block from those transactions and sends it to the network at the start of the slot.
  collect -> propose [tag: txs]

step The committee votes
  say The committee for this slot accepts the block as the head of the chain and signs it.
  propose -> vote [tag: block]
  set elapsed: 4s into the slot

step Aggregate the votes
  say The signatures are aggregated into one and passed to the proposer of the next slot.
  vote -> gather [tag: votes]
  set elapsed: 8s into the slot

step On to the next slot
  say After 12 seconds the next slot begins, and the next proposer collects transactions.
  gather -> collect [tag: next]
  set number: #18,402,114
  set elapsed: 0s into the slot
`,Sn=`// 2週間のスプリントで、やる物を選んで計画し、少しずつ作り、できた物を見せ、進め方を振り返って次のスプリントの計画へ戻る。
cycle 2週間のスプリント

box plan as 計画する [note: やる物を選ぶ, color: blue]
box build as 開発する [note: 毎日少しずつ, color: violet]
box demo as 見せる [note: できた物を見せる, color: green]
box retro as 振り返る [note: 直すことを決める, color: amber]

strip スプリント: 回, 日

step 計画する
  say チームで2週間にやる物を選び、誰が何をするかを決める。
  set 回: 第12スプリント
  set 日: 1日目

step 開発する
  say 選んだ物を毎日少しずつ作り、作った分をその日のうちに確かめる。
  plan -> build [tag: やる物]
  set 日: 2日目から9日目

step 見せる
  say できた物を使う人に動かして見せ、意見をもらう。
  build -> demo [tag: できた物]
  set 日: 10日目

step 振り返る
  say 2週間の進め方を振り返り、次のスプリントで直すことを1つ決める。
  demo -> retro [tag: 意見]

step 次のスプリントへ
  say 直すことを持って、次のスプリントの計画へ戻る。
  retro -> plan [tag: 直すこと]
  set 回: 第13スプリント
  set 日: 1日目
`,Cn=`// In a two-week sprint the team picks the work and plans it, builds it bit by bit, shows what is done, looks back on how it went and returns to planning the next sprint.
cycle A two-week sprint

box plan as Plan [note: pick the work, color: blue]
box build as Build [note: a little each day, color: violet]
box demo as Show [note: show what is done, color: green]
box retro as Look back [note: pick one fix, color: amber]

strip Sprint: round, day

step Plan
  say The team picks the work for the two weeks and decides who does what.
  set round: Sprint 12
  set day: Day 1

step Build
  say The work is built a little each day and checked the same day.
  plan -> build [tag: work]
  set day: Days 2 to 9

step Show
  say What is done is shown running to the people who use it, and they give feedback.
  build -> demo [tag: done]
  set day: Day 10

step Look back
  say The team looks back on how the two weeks went and picks one thing to fix next sprint.
  demo -> retro [tag: feedback]

step On to the next sprint
  say The team takes the fix back to planning the next sprint.
  retro -> plan [tag: fix]
  set round: Sprint 13
  set day: Day 1
`,An=`// 店の売り場をPDCAで直す。売れ行きから棚の計画を立て、並べ替えて売ってみて、売上を確かめ、直す点を決めて次の回の計画へ戻る。
cycle PDCAで売り場を直す

box plan as 計画 [note: Plan, color: blue]
box run as 実行 [note: Do, color: green]
box check as 確かめる [note: Check, color: amber]
box fix as 直す [note: Act, color: rose]

strip 売り場: 回, 売上

step 計画を立てる
  say 先月の売れ行きを見て、よく売れる商品を入口の近くへ移す計画を立てる。
  set 回: 1回目
  set 売上: 週に120万円

step 並べ替えて売る
  say 計画どおりに棚を並べ替え、2週間売ってみる。
  plan -> run [tag: 棚の計画]

step 売上を確かめる
  say 並べ替えた後の売上を、前の週と比べて確かめる。
  run -> check [tag: 売上]
  set 売上: 週に138万円

step 直す点を決める
  say 伸びた棚はそのまま残し、伸びなかった棚の並べ方を直すと決める。
  check -> fix [tag: 比べた結果]

step 次の回へ
  say 直す点を次の計画に入れ、2回目を始める。
  fix -> plan [tag: 直す点]
  set 回: 2回目
`,Dn=`// A shop fixes its floor with PDCA. It plans the shelves from what sold, rearranges them and sells for a while, checks the sales, decides what to fix and returns to planning the next round.
cycle Fix the shop floor with PDCA

box plan as Plan [note: set the goal, color: blue]
box run as Do [note: try it out, color: green]
box check as Check [note: measure it, color: amber]
box fix as Act [note: adjust, color: rose]

strip Shop floor: round, sales

step Make the plan
  say From last month's sales, plan to move the best sellers near the entrance.
  set round: Round 1
  set sales: 12,000 USD a week

step Rearrange and sell
  say The shelves are rearranged as planned and the shop sells for two weeks.
  plan -> run [tag: shelf plan]

step Check the sales
  say The sales after the change are checked against the weeks before.
  run -> check [tag: sales]
  set sales: 13,800 USD a week

step Decide what to fix
  say Shelves that sold more stay as they are, and the layout of the others gets fixed.
  check -> fix [tag: results]

step On to the next round
  say The fixes go into the next plan, and round 2 begins.
  fix -> plan [tag: fixes]
  set round: Round 2
`,En=`// ステーキングで付いた報酬を受け取り、元の預け入れに足して預け直す。預け直すたびに、報酬が付く元の量が増える。
cycle ステーキングの報酬を預け直す

box stake as 預ける [note: バリデーターへ委任, color: blue]
box earn as 報酬が付く [note: ブロックごと, color: green]
box claim as 受け取る [note: 報酬を引き出す, color: amber]
box again as 預け直す [note: 元の量に足す, color: violet]

strip 預けた量: 量, 報酬

step 預ける
  say 100 ATOMをバリデーターへ預け (委任し)、ステーキングを始める。
  set 量: 100 ATOM
  set 報酬: 0 ATOM

step 報酬が付く
  say ブロックが進むたびに、預けた量に応じて報酬が少しずつ付く。
  stake -> earn [tag: 100 ATOM]
  set 報酬: 1.2 ATOM

step 受け取る
  say 30日たったので、付いた報酬を受け取る取引を送る。
  earn -> claim [tag: 1.2 ATOM]

step 預け直す
  say 受け取った報酬を、同じバリデーターへもう一度預ける。
  claim -> again [tag: 1.2 ATOM]
  set 報酬: 0 ATOM

step 次の回へ
  say 預けた量が101.2 ATOMになり、次の回はこの量に報酬が付く。
  again -> stake [tag: 101.2 ATOM]
  set 量: 101.2 ATOM
`,Pn=`// The rewards earned by staking are claimed and staked again on top of the first deposit. Each time they are staked again, the amount that earns rewards grows.
cycle Restake the staking rewards

box stake as Stake [note: delegate to a validator, color: blue]
box earn as Earn rewards [note: every block, color: green]
box claim as Claim [note: withdraw the rewards, color: amber]
box again as Restake [note: add to the stake, color: violet]

strip Staked: amount, rewards

step Stake
  say 100 ATOM is delegated to a validator and staking begins.
  set amount: 100 ATOM
  set rewards: 0 ATOM

step Earn rewards
  say With every block, rewards build up in line with the staked amount.
  stake -> earn [tag: 100 ATOM]
  set rewards: 1.2 ATOM

step Claim
  say After 30 days a transaction claims the rewards.
  earn -> claim [tag: 1.2 ATOM]

step Restake
  say The claimed rewards are delegated again to the same validator.
  claim -> again [tag: 1.2 ATOM]
  set rewards: 0 ATOM

step On to the next round
  say The stake is now 101.2 ATOM, and the next round earns rewards on it.
  again -> stake [tag: 101.2 ATOM]
  set amount: 101.2 ATOM
`,Rn=`// 1時間の集中の時間割。25分集中し、5分休み、10分で振り返り、20分長く休んで、次の集中へ戻る。
cycle 集中と休みの時間割 [shape: clock]

box focus as 集中する [time: 25min, color: blue]
box short as 短く休む [time: 5min, color: green]
box review as 振り返る [time: 10min, color: amber]
box long as 長く休む [time: 20min, color: rose]

strip 時間割: 回, 集中した時間

step 集中を始める
  say 通知を切り、手元の作業に25分集中する。
  set 回: 1回目
  set 集中した時間: 0分

step 短く休む
  say 25分たったら手を止め、5分だけ立って体を伸ばす。
  focus -> short [tag: 25分]
  set 集中した時間: 25分

step 振り返る
  say 休みを終えたら、進んだ所と詰まった所を10分で書き出す。
  short -> review

step 長く休む
  say 書き出したら、20分しっかり休んで頭を空ける。
  review -> long [tag: メモ]

step 次の回へ
  say 休みを終えて、2回目の集中を始める。
  long -> focus
  set 回: 2回目
`,Bn=`// An hour of focused work. Focus for 25 minutes, rest for 5, look back for 10, take a long 20 minute rest and return to the next focus.
cycle Focus and rest schedule [shape: clock]

box focus as Focus [time: 25min, color: blue]
box short as Short rest [time: 5min, color: green]
box review as Look back [time: 10min, color: amber]
box long as Long rest [time: 20min, color: rose]

strip Schedule: round, focused

step Start focusing
  say Notifications go off and the work at hand gets 25 minutes of focus.
  set round: Round 1
  set focused: 0 min

step Short rest
  say After 25 minutes the work stops for a 5 minute stretch.
  focus -> short [tag: 25 min]
  set focused: 25 min

step Look back
  say After the rest, 10 minutes go into writing down what moved and what got stuck.
  short -> review

step Long rest
  say With the notes written, a long 20 minute rest clears the head.
  review -> long [tag: notes]

step On to the next round
  say The rest ends and the second round of focus begins.
  long -> focus
  set round: Round 2
`,Hn=`// 畑の1年。春に種をまき、夏に育て、秋に収穫し、冬に土を休めて、2年目の春にまた種をまく。
cycle 畑の1年 [shape: band]

box sow as 種をまく [time: 60d, color: green]
box grow as 育てる [time: 120d, color: blue]
box harvest as 収穫する [time: 60d, color: amber]
box rest as 土を休める [time: 120d, color: slate]

strip 畑: 年, 季節

step 種をまく
  say 春に土を耕し、畑へ種をまく。
  set 年: 1年目
  set 季節: 春

step 育てる
  say 芽が出たら、夏の間は水をやって苗を育てる。
  sow -> grow [tag: 苗]
  set 季節: 夏

step 収穫する
  say 秋に実った作物を収穫する。
  grow -> harvest [tag: 実]
  set 季節: 秋

step 土を休める
  say 収穫を終えた畑に堆肥をまき、冬の間は土を休める。
  harvest -> rest [tag: 堆肥]
  set 季節: 冬

step 2年目へ
  say 春が来たら、休めた土にまた種をまく。
  rest -> sow [tag: 種]
  set 年: 2年目
  set 季節: 春

step 2年目も育てる
  say 2年目も、芽が出た苗を夏の間に育てる。
  sow -> grow [tag: 苗]
  set 季節: 夏
`,Un=`// A year on a field. Sow in spring, grow through summer, harvest in autumn, rest the soil in winter, and sow again in the second spring.
cycle A year on the field [shape: band]

box sow as Sow [time: 60d, color: green]
box grow as Grow [time: 120d, color: blue]
box harvest as Harvest [time: 60d, color: amber]
box rest as Rest the soil [time: 120d, color: slate]

strip Field: year, season

step Sow
  say In spring the soil is tilled and seeds go into the field.
  set year: Year 1
  set season: Spring

step Grow
  say Once the shoots are up, they get water and grow all summer.
  sow -> grow [tag: shoots]
  set season: Summer

step Harvest
  say In autumn the ripe crop is harvested.
  grow -> harvest [tag: crop]
  set season: Autumn

step Rest the soil
  say After the harvest, compost goes on the field and the soil rests through winter.
  harvest -> rest [tag: compost]
  set season: Winter

step Into year 2
  say When spring comes, seeds go into the rested soil again.
  rest -> sow [tag: seeds]
  set year: Year 2
  set season: Spring

step Grow in year 2
  say In year 2 the shoots again grow through the summer.
  sow -> grow [tag: shoots]
  set season: Summer
`,Wn=`// 家計簿のアプリに入れる機能を、入力、集計、通知、共有の4つの枝に分けて考える。
// ステップごとに枝を1つ伸ばし、その枝で作る機能を葉に書き出す。
mind 家計簿のアプリの機能

step 題を置く
  say 毎月のお金の出入りを続けて付けられる、家計簿のアプリを真ん中に置く。
  idea app as 家計簿のアプリ

step 入力の枝
  say 付ける手間を減らす機能を考える。手で打つ数が減るほど続く。
  idea input as 入力 of app
  idea receipt as レシートを撮って読む of input
  idea bank as 口座の明細を取り込む of input

step 集計の枝
  say 付けた記録から、どこにいくら使ったかを見せる機能を考える。
  idea sum as 集計 of app
  idea category as 費目ごとの円グラフ of sum
  idea month as 前の月と比べる of sum

step 通知の枝
  say 使いすぎに気付ける知らせを考える。
  idea alert as 通知 of app
  idea over as 予算を超えそうな時 of alert
  idea payday as 引き落としの前の日 of alert

step 共有の枝
  say 家族と同じ家計簿を見る機能を考える。
  idea share as 共有 of app
  idea family as 家族と同じ帳簿を見る of share
  idea split as 立て替えを分ける of share
`,In=`// Think through the features of a budget app in four branches: input, summary, alerts and sharing.
// Each step grows one branch and lists the features it needs as leaves.
mind Features for a budget app

step Put the title
  say Put in the middle a budget app that makes it easy to keep tracking money every month.
  idea app as Budget app

step Input branch
  say Think of features that cut the effort of logging. The less typing, the longer people keep at it.
  idea input as Input of app
  idea receipt as Scan receipts of input
  idea bank as Import bank records of input

step Summary branch
  say Think of features that show where the money went.
  idea sum as Summary of app
  idea category as Pie chart by category of sum
  idea month as Compare with last month of sum

step Alerts branch
  say Think of alerts that catch overspending early.
  idea alert as Alerts of app
  idea over as About to pass the budget of alert
  idea payday as Day before a direct debit of alert

step Sharing branch
  say Think of features for keeping one budget with the family.
  idea share as Sharing of app
  idea family as Shared family book of share
  idea split as Split shared costs of share
`,On=`// 3泊4日の旅行の計画を、行き先、移動、宿、予算の4つの枝に分けて立てる。
// ステップごとに枝を1つ伸ばし、決めることを葉に書き出す。
mind 夏の旅行の計画

step 題を置く
  say 家族4人で行く3泊4日の旅行を真ん中に置く。
  idea trip as 夏の旅行

step 行き先の枝
  say どこで何をするかを決める。
  idea place as 行き先 of trip
  idea kyoto as 京都で寺を回る of place
  idea nara as 奈良で鹿を見る of place

step 移動の枝
  say 家から行き先までと、行き先の中の移動を決める。
  idea move as 移動 of trip
  idea train as 新幹線の指定席 of move
  idea bus as 市バスの1日券 of move

step 宿の枝
  say 泊まる所を決める。
  idea stay as 宿 of trip
  idea inn as 駅に近い旅館 of stay
  idea breakfast as 朝ごはん付き of stay

step 予算の枝
  say 使えるお金を決め、枝ごとに割り振る。
  idea budget as 予算 of trip
  idea total as 全部で20万円 of budget
  idea reserve as 1割は残しておく of budget
`,Ln=`// Plan a four-day summer trip in four branches: places, travel, stay and budget.
// Each step grows one branch and lists what to decide as leaves.
mind Planning a summer trip

step Put the title
  say Put in the middle a four-day trip for a family of four.
  idea trip as Summer trip

step Places branch
  say Decide where to go and what to do there.
  idea place as Places of trip
  idea kyoto as Temples in Kyoto of place
  idea nara as Deer in Nara of place

step Travel branch
  say Decide how to get there and how to get around.
  idea move as Travel of trip
  idea train as Reserved bullet train of move
  idea bus as City bus day pass of move

step Stay branch
  say Decide where to sleep.
  idea stay as Stay of trip
  idea inn as Inn near the station of stay
  idea breakfast as Breakfast included of stay

step Budget branch
  say Decide how much to spend and share it out across the branches.
  idea budget as Budget of trip
  idea total as 200,000 yen in all of budget
  idea reserve as Keep a tenth spare of budget
`,qn=`// DAOに出す提案を、目的、予算、投票、実行の4つの枝に分けて練る。
// ステップごとに枝を1つ伸ばし、提案に書くことを葉に書き出す。
mind 開発者への助成の提案

step 題を置く
  say DAOの金庫から、道具を作る開発者に助成する提案を真ん中に置く。
  idea grant as 開発者への助成

step 目的の枝
  say なぜ助成するかを書く。
  idea goal as 目的 of grant
  idea tools as 使う人の道具を増やす of goal
  idea devs as 新しい開発者を呼ぶ of goal

step 予算の枝
  say どれだけ出すかを書く。
  idea budget as 予算 of grant
  idea amount as 金庫から5万USDC of budget
  idea milestone as 節目ごとに分けて払う of budget

step 投票の枝
  say どう決めるかを書く。
  idea vote as 投票 of grant
  idea period as 7日間の投票 of vote
  idea quorum as 定足数は4% of vote

step 実行の枝
  say 決まった後にどう動かすかを書く。
  idea run as 実行 of grant
  idea timelock as 2日のタイムロック of run
  idea multisig as 3人のマルチシグで払う of run
`,Fn=`// Shape a proposal for a DAO in four branches: goal, budget, vote and execution.
// Each step grows one branch and lists what the proposal must say as leaves.
mind A developer grant proposal

step Put the title
  say Put in the middle a proposal to fund, from the DAO treasury, developers who build tools.
  idea grant as Developer grant

step Goal branch
  say Write why the DAO should fund it.
  idea goal as Goal of grant
  idea tools as More tools for users of goal
  idea devs as Bring in new developers of goal

step Budget branch
  say Write how much to give.
  idea budget as Budget of grant
  idea amount as 50,000 USDC from treasury of budget
  idea milestone as Paid out by milestone of budget

step Vote branch
  say Write how the DAO decides.
  idea vote as Vote of grant
  idea period as Seven-day vote of vote
  idea quorum as Quorum at 4% of vote

step Execution branch
  say Write how it runs once passed.
  idea run as Execution of grant
  idea timelock as Two-day timelock of run
  idea multisig as Paid by a 3-person multisig of run
`,Mn=`// ウォレットの使いやすさを、鍵の管理、送金、表示、復旧の4つの枝に分けて考える。
// ステップごとに枝を1つ伸ばし、使う人がつまずく所を直す手を葉に書き出す。
mind ウォレットの使いやすさ

step 題を置く
  say 初めて暗号資産を持つ人が迷わないウォレットを真ん中に置く。
  idea wallet as 使いやすいウォレット

step 鍵の管理の枝
  say 鍵をなくさず、盗まれない形を考える。
  idea key as 鍵の管理 of wallet
  idea passkey as パスキーで署名する of key
  idea limit as 1日に送れる額の上限 of key

step 送金の枝
  say 送る前の確かめと、手数料の見せ方を考える。
  idea send as 送金 of wallet
  idea address as 宛先を名前で選ぶ of send
  idea fee as 手数料を円で出す of send

step 表示の枝
  say 持っている物と、署名する中身の見せ方を考える。
  idea view as 表示 of wallet
  idea balance as 残高を円で合計する of view
  idea readable as 署名の中身を文で出す of view

step 復旧の枝
  say 端末をなくした時に戻す道を考える。
  idea recover as 復旧 of wallet
  idea guardian as 信頼する人で戻す of recover
  idea backup as 暗号化した控え of recover
`,Nn=`// Think through how easy a wallet is to use in four branches: key safety, sending, display and recovery.
// Each step grows one branch and lists fixes for where users stumble as leaves.
mind Making a wallet easy to use

step Put the title
  say Put in the middle a wallet that first-time crypto holders can use without getting lost.
  idea wallet as Easy-to-use wallet

step Key safety branch
  say Think of ways to keep the key from being lost or stolen.
  idea key as Key safety of wallet
  idea passkey as Sign with a passkey of key
  idea limit as Daily sending limit of key

step Sending branch
  say Think of the checks before sending and how to show the fee.
  idea send as Sending of wallet
  idea address as Pick payees by name of send
  idea fee as Show the fee in your currency of send

step Display branch
  say Think of how to show holdings and what a signature does.
  idea view as Display of wallet
  idea balance as Total in your currency of view
  idea readable as Explain what you sign of view

step Recovery branch
  say Think of a way back when the device is lost.
  idea recover as Recovery of wallet
  idea guardian as Recover with trusted people of recover
  idea backup as Encrypted backup of recover
`,jn=`// ネット通販の注文の合計を出す。利用者から注文、注文の明細、商品へと結びをたどって値段を集め、数と値段から合計を出して注文に書く。
er 注文の合計を出す

table users as 利用者
  field id: 7 [key]
  field 名前: Alice

table orders as 注文
  field id: 1042 [key]
  field 利用者id: 7 [ref: users.id]
  field 合計: 未計算
  field 状態: 受付済み

table lines as 注文の明細
  field id: 1 [key]
  field 注文id: 1042 [ref: orders.id]
  field 商品id: P-3 [ref: products.id]
  field 数: 2

table products as 商品
  field id: P-3 [key]
  field 名前: マグカップ
  field 値段: 1,200

step 利用者を引く
  say 利用者の表から、idが7のAliceを引く。
  pick users.id

step 注文を引く
  say 利用者idが7の注文を引くと、注文#1042が見つかる。
  users.id -> orders.利用者id [tag: 7]
  pick orders.利用者id

step 明細を引く
  say 注文idが1042の明細を引く。商品P-3を2つ頼んでいる。
  orders.id -> lines.注文id [tag: 1042]
  pick lines.注文id

step 値段を引く
  say 明細の商品idから、商品P-3の値段1,200円を引く。
  lines.商品id -> products.id [tag: P-3]
  pick products.id

step 合計を書く
  say 数の2と値段の1,200を掛けて2,400円を出し、注文の合計に書く。
  pick lines.数
  pick products.値段
  note orders.合計: 2 × 1,200 = 2,400
  set orders.合計: 2,400
  pick orders.合計
`,Jn=`// Work out the total of an online shop order. Follow the links from the user to the order, its lines and the product to collect the price, then multiply the quantity by the price and write the total to the order.
er Work out an order total

table users as Users
  field id: 7 [key]
  field name: Alice

table orders as Orders
  field id: 1042 [key]
  field user_id: 7 [ref: users.id]
  field total: none
  field status: received

table lines as Order lines
  field id: 1 [key]
  field order_id: 1042 [ref: orders.id]
  field item_id: P-3 [ref: products.id]
  field qty: 2

table products as Products
  field id: P-3 [key]
  field name: Mug
  field price: 1,200

step Look up the user
  say Look up Alice, whose id is 7, in the users table.
  pick users.id

step Look up the order
  say Look up the orders whose user_id is 7 and find order #1042.
  users.id -> orders.user_id [tag: 7]
  pick orders.user_id

step Look up the lines
  say Look up the lines whose order_id is 1042. The order asks for 2 of product P-3.
  orders.id -> lines.order_id [tag: 1042]
  pick lines.order_id

step Look up the price
  say From the item_id of the line, look up the price of product P-3, 1,200.
  lines.item_id -> products.id [tag: P-3]
  pick products.id

step Write the total
  say Multiply the qty 2 by the price 1,200 to get 2,400 and write it to the order total.
  pick lines.qty
  pick products.price
  note orders.total: 2 × 1,200 = 2,400
  set orders.total: 2,400
  pick orders.total
`,Gn=`// 図書館で本を借りる。会員証と本のバーコードから会員と本を引き、貸し出しの行に結びを書いて、本の状態と会員の借りている数を書き換える。
er 図書館で本を借りる

table members as 会員
  field id: M-12 [key]
  field 名前: 佐藤
  field 借りている数: 1

table loans as 貸し出し
  field id: L-305 [key]
  field 会員id: M-12 [ref: members.id]
  field 本id: B-88 [ref: books.id]
  field 返す日: 未定

table books as 本
  field id: B-88 [key]
  field 題: 星の地図
  field 状態: 棚にある

step 会員を確かめる
  say 窓口で会員証を読み、会員M-12の佐藤さんを引く。
  pick members.id

step 本を確かめる
  say 本のバーコードを読み、本B-88が棚にあるかを引く。
  pick books.id

step 貸し出しを作る
  say 会員idと本idを貸し出しの行に書き、返す日を2週間後にする。
  members.id -> loans.会員id [tag: M-12]
  books.id -> loans.本id [tag: B-88]
  set loans.返す日: 11月25日
  pick loans.id

step 本の状態を変える
  say 本の状態を、棚にあるから貸し出し中に書き換える。
  set books.状態: 貸し出し中
  pick books.状態

step 借りている数を増やす
  say 佐藤さんの借りている数を1つ増やして2冊にする。
  note members.借りている数: 1 + 1 = 2
  set members.借りている数: 2
  pick members.借りている数
`,Vn=`// Borrow a book from a library. Read the member card and the book barcode to look up the member and the book, write the links into a loan row, then rewrite the book status and the number of books the member has.
er Borrow a library book

table members as Members
  field id: M-12 [key]
  field name: Sato
  field on_loan: 1

table loans as Loans
  field id: L-305 [key]
  field member_id: M-12 [ref: members.id]
  field book_id: B-88 [ref: books.id]
  field due: none

table books as Books
  field id: B-88 [key]
  field title: Star Map
  field status: on shelf

step Check the member
  say Read the member card at the desk and look up Sato, member M-12.
  pick members.id

step Check the book
  say Read the barcode and look up whether book B-88 is on the shelf.
  pick books.id

step Make the loan
  say Write the member_id and the book_id into a loan row and set the due date two weeks ahead.
  members.id -> loans.member_id [tag: M-12]
  books.id -> loans.book_id [tag: B-88]
  set loans.due: Nov 25
  pick loans.id

step Change the book status
  say Rewrite the book status from on shelf to on loan.
  set books.status: on loan
  pick books.status

step Count the loan
  say Add one to the books Sato has, making it 2.
  note members.on_loan: 1 + 1 = 2
  set members.on_loan: 2
  pick members.on_loan
`,zn=`// NFTを売り買いする。出品からトークンを引き、買い手が買うと売買の行を書き、トークンの持ち主を買い手に書き換えて、買い手の持っている数を増やす。
er NFTを売り買いする

table owners as 持ち主
  field id: 0xB2 [key]
  field 名前: Bob
  field 持っている数: 0

table tokens as トークン
  field id: #42 [key]
  field 名前: Dragon #42
  field 持ち主: 0xA1 [ref: owners.id]

table listings as 出品
  field id: L-7 [key]
  field トークン: #42 [ref: tokens.id]
  field 値段: 0.5 ETH
  field 状態: 出品中

table sales as 売買
  field id: S-3 [key]
  field 出品: L-7 [ref: listings.id]
  field 買い手: 0xB2 [ref: owners.id]
  field 値段: 0.5 ETH

step 出品を見る
  say 出品L-7を見る。トークン#42が0.5 ETHで売りに出ている。
  pick listings.id

step トークンを引く
  say 出品のトークンから、トークン#42を引く。今の持ち主は0xA1。
  listings.トークン -> tokens.id [tag: #42]
  pick tokens.id

step 売買を書く
  say 0xB2が買うと、売買S-3に出品L-7と買い手を書き、出品を売れたにする。
  listings.id -> sales.出品 [tag: L-7]
  set listings.状態: 売れた
  pick sales.出品

step 持ち主を替える
  say 売買の買い手から持ち主0xB2を引き、トークン#42の持ち主を0xB2に書き換える。
  sales.買い手 -> owners.id [tag: 0xB2]
  set tokens.持ち主: 0xB2
  pick owners.id

step 持っている数を増やす
  say 0xB2の持っている数を1つ増やす。
  note owners.持っている数: 0 + 1 = 1
  set owners.持っている数: 1
  pick owners.持っている数
`,_n=`// Buy and sell an NFT. Look up the token from the listing, write a sale row when the buyer buys, rewrite the token owner to the buyer and add one to the tokens the buyer holds.
er Buy and sell an NFT

table owners as Owners
  field id: 0xB2 [key]
  field name: Bob
  field held: 0

table tokens as Tokens
  field id: #42 [key]
  field name: Dragon #42
  field owner: 0xA1 [ref: owners.id]

table listings as Listings
  field id: L-7 [key]
  field token: #42 [ref: tokens.id]
  field price: 0.5 ETH
  field status: listed

table sales as Sales
  field id: S-3 [key]
  field listing: L-7 [ref: listings.id]
  field buyer: 0xB2 [ref: owners.id]
  field price: 0.5 ETH

step See the listing
  say See listing L-7. Token #42 is for sale at 0.5 ETH.
  pick listings.id

step Look up the token
  say From the token of the listing, look up token #42. Its owner is 0xA1.
  listings.token -> tokens.id [tag: #42]
  pick tokens.id

step Write the sale
  say When 0xB2 buys, write listing L-7 and the buyer into sale S-3 and mark the listing sold.
  listings.id -> sales.listing [tag: L-7]
  set listings.status: sold
  pick sales.listing

step Change the owner
  say From the buyer of the sale, look up owner 0xB2 and rewrite the owner of token #42 to 0xB2.
  sales.buyer -> owners.id [tag: 0xB2]
  set tokens.owner: 0xB2
  pick owners.id

step Add to the holdings
  say Add one to the tokens 0xB2 holds.
  note owners.held: 0 + 1 = 1
  set owners.held: 1
  pick owners.held
`,Qn=`// トークンを送る。送金の行の送り手から口座を引き、口座から残高を引いて、送る額を残高から引き、送金を済みにする。
er トークンを送る

table transfers as 送金
  field id: T-9 [key]
  field 送り手: 0xA1 [ref: accounts.id]
  field 受け手: 0xC3
  field 額: 30 USDC
  field 状態: 待ち

table accounts as 口座
  field id: 0xA1 [key]
  field 名前: Alice

table balances as 残高
  field id: B-1 [key]
  field 口座: 0xA1 [ref: accounts.id]
  field 残高: 100 USDC

step 送金を受け付ける
  say 0xA1から0xC3へ30 USDCを送る送金T-9を受け付ける。
  pick transfers.id

step 送り手を引く
  say 送金の送り手から、口座0xA1のAliceを引く。
  transfers.送り手 -> accounts.id [tag: 0xA1]
  pick accounts.id

step 残高を引く
  say 口座0xA1の残高を引くと、100 USDCある。
  accounts.id -> balances.口座 [tag: 0xA1]
  pick balances.口座

step 残高を減らす
  say 残高から送る額の30を引いて70 USDCにする。
  note balances.残高: 100 - 30 = 70
  set balances.残高: 70 USDC
  pick balances.残高

step 送金を済ませる
  say 送金の状態を済みにする。
  set transfers.状態: 済み
  pick transfers.状態
`,Yn=`// Send tokens. Look up the account from the sender of the transfer row, look up its balance, take the amount sent from the balance and mark the transfer done.
er Send tokens

table transfers as Transfers
  field id: T-9 [key]
  field from: 0xA1 [ref: accounts.id]
  field to: 0xC3
  field amount: 30 USDC
  field status: pending

table accounts as Accounts
  field id: 0xA1 [key]
  field name: Alice

table balances as Balances
  field id: B-1 [key]
  field account: 0xA1 [ref: accounts.id]
  field balance: 100 USDC

step Take the transfer
  say Take transfer T-9, which sends 30 USDC from 0xA1 to 0xC3.
  pick transfers.id

step Look up the sender
  say From the sender of the transfer, look up Alice, account 0xA1.
  transfers.from -> accounts.id [tag: 0xA1]
  pick accounts.id

step Look up the balance
  say Look up the balance of account 0xA1. It holds 100 USDC.
  accounts.id -> balances.account [tag: 0xA1]
  pick balances.account

step Lower the balance
  say Take the 30 sent from the balance, leaving 70 USDC.
  note balances.balance: 100 - 30 = 70
  set balances.balance: 70 USDC
  pick balances.balance

step Finish the transfer
  say Mark the transfer done.
  set transfers.status: done
  pick transfers.status
`,Kn=`// 今週の仕事を、急ぎと大事さの2つの軸で4つに分ける。
// ステップごとに1つのマスへ仕事を置き、置いたマスで何をするかを決める。
matrix 今週の仕事を急ぎと大事さで分ける

axis 急ぎ [from: 低い, to: 高い]
axis 大事さ [from: 低い, to: 高い]

box plan as 予定を立てる
box now as すぐやる
box drop as やめる
box ask as 人に任せる

item report as 明日締めの報告書
item trouble as 客先の不具合
item study as 資格の勉強
item health as 健康診断の予約
item call as 急ぎの取り次ぎ
item room as 定例会の会場取り
item feed as 何となく見るSNS

step 並べる
  say 今週の仕事を左に並べる。まだどのマスにも置いていない。

step すぐやる
  say 急ぎで大事な仕事は、ほかより先に今日のうちに片付ける。
  line now: report, trouble

step 予定を立てる
  say 大事だが急がない仕事は、後回しにならないよう先に日を決める。
  line plan: study, health

step 人に任せる
  say 急ぐが大事さの低い仕事は、ほかの人に頼んで手を空ける。
  line ask: call, room

step やめる
  say 急ぎでも大事でもない仕事は、今週はやめる。
  line drop: feed
`,$n=`// Sort this week's tasks into four areas by two axes: urgency and importance.
// Each step places tasks into one area and decides what to do with them there.
matrix Sort this week's tasks by urgency and importance

axis Urgency [from: low, to: high]
axis Importance [from: low, to: high]

box plan as Schedule it
box now as Do it now
box drop as Drop it
box ask as Hand it off

item report as Report due tomorrow
item trouble as Client bug
item study as Exam study
item health as Book a checkup
item call as Urgent call
item room as Book the meeting room
item feed as Idle social feed

step Line up
  say Line up this week's tasks on the left. None of them sits in an area yet.

step Do it now
  say Tasks that are urgent and important get done today, before anything else.
  line now: report, trouble

step Schedule it
  say Important tasks that are not urgent get a date now so they do not slip.
  line plan: study, health

step Hand it off
  say Urgent tasks of low importance go to someone else to free up time.
  line ask: call, room

step Drop it
  say Tasks that are neither urgent nor important are dropped this week.
  line drop: feed
`,Xn=`// 店を開く前に、起こりうる困りごとを起きやすさと影響の2つの軸で4つに分ける。
// ステップごとに1つのマスへ困りごとを置き、マスごとに打つ手を決める。
matrix 店を開く前の困りごとを分ける

axis 起きやすさ [from: 低い, to: 高い]
axis 影響 [from: 小さい, to: 大きい]

box plan as 備えを決める
box act as すぐ手を打つ
box accept as 受け入れる
box watch as 見張る

item staff as 人手が足りない
item quake as 地震で棚が倒れる
item fire as 厨房の火事
item rain as 雨で客が減る
item stock as 品切れ
item wifi as 店のWi-Fiが切れる

step 並べる
  say 思い付く困りごとを左に並べる。まだどのマスにも置いていない。

step すぐ手を打つ
  say 起きやすく影響も大きい困りごとは、開く前に手を打つ。
  line act: staff

step 備えを決める
  say 起きにくいが影響の大きい困りごとは、起きた時の備えを決めておく。
  line plan: quake, fire

step 見張る
  say 起きやすいが影響の小さい困りごとは、数を見張って早めに気付く。
  line watch: rain, stock

step 受け入れる
  say 起きにくく影響も小さい困りごとは、起きた時に直せばよい。
  line accept: wifi
`,Zn=`// Before opening a shop, sort the things that could go wrong by two axes: likelihood and impact.
// Each step places risks into one area and decides how to handle that area.
matrix Sort the risks before opening a shop

axis Likelihood [from: low, to: high]
axis Impact [from: small, to: large]

box plan as Plan ahead
box act as Act now
box accept as Accept it
box watch as Keep watch

item staff as Short of staff
item quake as Shelves fall in a quake
item fire as Kitchen fire
item rain as Rain keeps people away
item stock as Out of stock
item wifi as Shop Wi-Fi goes down

step Line up
  say Line up every risk that comes to mind on the left. None of them sits in an area yet.

step Act now
  say Risks that are likely and have a large impact get handled before opening.
  line act: staff

step Plan ahead
  say Unlikely risks with a large impact get a plan ready for when they happen.
  line plan: quake, fire

step Keep watch
  say Likely risks with a small impact are watched in the numbers to catch them early.
  line watch: rain, stock

step Accept it
  say Unlikely risks with a small impact can be fixed when they happen.
  line accept: wifi
`,et=`// 次に作る機能を、手間と効き目の点数で点に打つ。
// ステップごとに機能を1つ置き、点が入ったマスで着手の順を決める。
matrix 次に作る機能を手間と効き目の点数で打つ [shape: scatter]

axis 手間 [from: 小さい, to: 大きい]
axis 効き目 [from: 小さい, to: 大きい]

box now as 今やる
box plan as 計画する
box spare as 手が空いたら
box drop as やらない

item search as 検索を速く [x: 2, y: 8.5]
item pay as 決済を足す [x: 8, y: 7]
item copy as 文言の直し [x: 1.5, y: 3]
item export as 書き出しを足す [x: 5, y: 5]
item legacy as 古い画面を作り直す [x: 9, y: 1.5]

step 並べる
  say 次に作る機能と点数を左の表に並べる。まだ点を打っていない。

step 検索
  say 手間が小さく効き目の大きい機能は、今週のうちに作る。
  line: search

step 決済
  say 効き目も手間も大きい機能は、期日を決めて計画に入れる。
  line: pay

step 文言
  say 手間も効き目も小さい機能は、手が空いた時に片付ける。
  line: copy

step 書き出し
  say 真ん中の5点は大きい側に数えるので、書き出しは「計画する」のマスに入る。
  line: export

step 古い画面
  say 手間が大きく効き目の小さい機能は、今は作らない。
  line: legacy
`,nt=`// Plot the next features as dots by their effort and impact scores.
// Each step plots one feature, and the area it lands in decides when to build it.
matrix Plot the next features by effort and impact [shape: scatter]

axis Effort [from: small, to: large]
axis Impact [from: small, to: large]

box now as Do it now
box plan as Plan it
box spare as When free
box drop as Skip it

item search as Faster search [x: 2, y: 8.5]
item pay as Add payments [x: 8, y: 7]
item copy as Fix the wording [x: 1.5, y: 3]
item export as Add export [x: 5, y: 5]
item legacy as Rebuild old UI [x: 9, y: 1.5]

step Line up
  say Line up the next features and their scores in the table on the left. No dot is plotted yet.

step Search
  say A feature with small effort and large impact gets built this week.
  line: search

step Payments
  say A feature with large impact and large effort gets a date in the plan.
  line: pay

step Wording
  say A feature with small effort and small impact waits until someone is free.
  line: copy

step Export
  say A score of 5 counts as the large side, so export lands in Plan it.
  line: export

step Old screens
  say A feature with large effort and small impact is not built for now.
  line: legacy
`,tt=`// 取引所に上場を頼まれたトークンを、取引の量と信頼の2つの軸で4つに分ける。
// ステップごとに1つのマスへトークンを置き、マスごとに上場の扱いを決める。
matrix 取引の量と信頼でトークンの上場を分ける

axis 取引の量 [from: 少ない, to: 多い]
axis 信頼 [from: 低い, to: 高い]

box wait as 様子を見る
box list as 上場する
box reject as 断る
box check as 調べ直す

item stable as 監査済みのステーブルコイン
item vote as 大手DAOの投票トークン
item gas as 新しいL2のガストークン
item game as ゲームの中の通貨
item meme as 急に伸びたミームトークン
item copy as 有名な名前を真似たトークン

step 並べる
  say 上場を頼まれたトークンを左に並べる。まだどのマスにも置いていない。

step 上場する
  say 取引が多く、監査や持ち主の分散で信頼できるトークンは上場する。
  line list: stable, vote

step 様子を見る
  say 信頼できるが取引のまだ少ないトークンは、量が育つのを待つ。
  line wait: gas, game

step 調べ直す
  say 取引は多いが信頼の低いトークンは、コントラクトと持ち主の偏りを調べ直す。
  line check: meme

step 断る
  say 取引も信頼も低いトークンは断る。
  line reject: copy
`,ot=`// Sort the tokens an exchange was asked to list by two axes: trading volume and trust.
// Each step places tokens into one area and decides how that area is handled.
matrix Sort token listings by volume and trust

axis Trading volume [from: low, to: high]
axis Trust [from: low, to: high]

box wait as Wait and see
box list as List it
box reject as Turn it down
box check as Look again

item stable as Audited stablecoin
item vote as Large DAO vote token
item gas as New L2 gas token
item game as In-game coin
item meme as Sudden meme token
item copy as Copycat name token

step Line up
  say Line up the tokens asked to be listed on the left. None of them sits in an area yet.

step List it
  say Tokens with high volume that earn trust through audits and spread-out holders get listed.
  line list: stable, vote

step Wait and see
  say Trusted tokens with little trading yet wait for their volume to grow.
  line wait: gas, game

step Look again
  say Tokens with high volume but low trust get their contract and holder spread checked again.
  line check: meme

step Turn it down
  say Tokens low on both volume and trust are turned down.
  line reject: copy
`,at=`// アプリを載せるチェーンの候補を、手数料の安さと速さの2つの軸で4つに分ける。
// ステップごとに1つのマスへ候補を置き、マスごとにどんな時に使うかを決める。
matrix 手数料と速さでチェーンを選ぶ

axis 手数料の安さ [from: 高い, to: 安い]
axis 速さ [from: 遅い, to: 速い]

box rush as 急ぐ時だけ
box first as 最初に選ぶ
box big as 大きな額だけ
box idle as 待てる時に

item fast as 速さを売りにするL1
item rollup as ロールアップのL2
item app as アプリ専用のチェーン
item main as Ethereumメインネット
item side as 古いサイドチェーン

step 並べる
  say 載せる先の候補を左に並べる。まだどのマスにも置いていない。

step 最初に選ぶ
  say 手数料が安く速い候補を、日々の操作の載せ先に選ぶ。
  line first: rollup, app

step 急ぐ時だけ
  say 速いが手数料の高い候補は、待てない操作の時だけ使う。
  line rush: fast

step 待てる時に
  say 安いが遅い候補は、急がない送金をまとめて流す時に使う。
  line idle: side

step 大きな額だけ
  say 高く遅いが最も守りの固いメインネットは、大きな額を確かめる時だけ使う。
  line big: main
`,st=`// Sort the candidate chains for an app by two axes: how cheap the fees are and how fast it is.
// Each step places candidates into one area and decides when to use that area.
matrix Choose a chain by fees and speed

axis Low fees [from: costly, to: cheap]
axis Speed [from: slow, to: fast]

box rush as Only when rushed
box first as First choice
box big as Large sums only
box idle as When it can wait

item fast as Speed-first L1
item rollup as Rollup L2
item app as App-only chain
item main as Ethereum mainnet
item side as Old sidechain

step Line up
  say Line up the candidate chains on the left. None of them sits in an area yet.

step First choice
  say Cheap and fast candidates carry the everyday actions.
  line first: rollup, app

step Only when rushed
  say Fast candidates with high fees are used only for actions that cannot wait.
  line rush: fast

step When it can wait
  say Cheap but slow candidates carry batched transfers that are in no hurry.
  line idle: side

step Large sums only
  say The mainnet is costly and slow but the most secure, so it settles large sums only.
  line big: main
`,rt=`// ウォレットの利用者が、送金と交換とステーキングのどれを使ったかを円の重なりで数える。
// 値は形を見せるための見本の数で、実際の調べた数ではない。
venn ウォレットの使い方の重なり

item send as 送金
item swap as 交換
item stake as ステーキング

step 送金
  say 1か月に送金した利用者は8,200人いる。
  set send: 8200

step 交換
  say 交換した利用者は5,400人で、そのうち3,100人は送金もした。
  set swap: 5400
  set send & swap: 3100

step ステーキング
  say 預けた利用者は2,600人。送金もした人は1,500人、交換もした人は1,200人いる。
  set stake: 2600
  set send & stake: 1500
  set swap & stake: 1200

step 3つ全て
  say 送金と交換とステーキングの3つ全てを使った利用者は900人いる。
  set send & swap & stake: 900

step どれも使わない
  say 残高を持つだけで、どれも使わなかった利用者は700人いる。
  set none: 700
`,it=`// Count which of send, swap and stake the users of a wallet used, with overlapping circles.
// The values are sample numbers to show the shape, not numbers from a real survey.
venn How a wallet is used

item send as Send
item swap as Swap
item stake as Stake

step Send
  say 8,200 users sent tokens in a month.
  set send: 8200

step Swap
  say 5,400 users swapped, and 3,100 of them also sent.
  set swap: 5400
  set send & swap: 3100

step Stake
  say 2,600 users staked. 1,500 of them also sent, and 1,200 also swapped.
  set stake: 2600
  set send & stake: 1500
  set swap & stake: 1200

step All three
  say 900 users used all three of send, swap and stake.
  set send & swap & stake: 900

step None
  say 700 users only held a balance and used none of them.
  set none: 700
`,lt=`// 1か月にBaseとArbitrumで取引したアドレスの数を、2つの円の重なりで比べる。
// 値は形を見せるための見本の数で、実際の調べた数ではない。
venn L2の使われ方の重なり

item base as Base
item arb as Arbitrum

step Base
  say Baseで取引したアドレスは12,000ある。
  set base: 12000

step Arbitrum
  say Arbitrumで取引したアドレスは9,000ある。
  set arb: 9000

step 両方
  say 両方で取引したアドレスは3,500あり、残りはどちらか1つだけを使った。
  set base & arb: 3500
`,ct=`// Compare the number of addresses that traded on Base and Arbitrum in a month, with two overlapping circles.
// The values are sample numbers to show the shape, not numbers from a real survey.
venn How L2 chains are used

item base as Base
item arb as Arbitrum

step Base
  say 12,000 addresses traded on Base.
  set base: 12000

step Arbitrum
  say 9,000 addresses traded on Arbitrum.
  set arb: 9000

step Both
  say 3,500 addresses traded on both, and the rest used only one of them.
  set base & arb: 3500
`,ht=`// 100人に聞いた趣味の読書と運動と料理が、どう重なるかを円で数える。
// 値は形を見せるための見本の数で、実際の調べた数ではない。
venn 趣味の重なり

item read as 読書
item sport as 運動
item cook as 料理

step 読書
  say 100人のうち、読書が趣味の人は48人いる。
  set read: 48

step 運動
  say 運動が趣味の人は36人で、そのうち14人は読書も趣味にしている。
  set sport: 36
  set read & sport: 14

step 料理
  say 料理が趣味の人は30人。読書もする人は12人、運動もする人は9人いる。
  set cook: 30
  set read & cook: 12
  set sport & cook: 9

step 3つ全て
  say 3つ全てが趣味の人は5人いる。
  set read & sport & cook: 5

step どれでもない
  say 3つのどれも趣味でない人は16人いる。
  set none: 16
`,pt=`// Count how reading, sports and cooking overlap as hobbies of 100 people, with circles.
// The values are sample numbers to show the shape, not numbers from a real survey.
venn Overlapping hobbies

item read as Reading
item sport as Sports
item cook as Cooking

step Reading
  say Of 100 people, 48 have reading as a hobby.
  set read: 48

step Sports
  say 36 have sports as a hobby, and 14 of them also like reading.
  set sport: 36
  set read & sport: 14

step Cooking
  say 30 have cooking as a hobby. 12 also read, and 9 also do sports.
  set cook: 30
  set read & cook: 12
  set sport & cook: 9

step All three
  say 5 people have all three hobbies.
  set read & sport & cook: 5

step None
  say 16 people have none of the three hobbies.
  set none: 16
`,dt=`// 開発者の得意がフロントエンドとバックエンドのどちらか、両方かを、2つの円の重なりで数える。
// 値は形を見せるための見本の数で、実際の調べた数ではない。
venn 開発者の得意の重なり

item front as フロントエンド
item back as バックエンド

step フロントエンド
  say 70人の開発者のうち、フロントエンドが得意な人は42人いる。
  set front: 42

step バックエンド
  say バックエンドが得意な人は35人いる。
  set back: 35

step 両方
  say 両方が得意な人は15人いる。
  set front & back: 15

step どちらでもない
  say どちらも得意でない人は8人で、設計や試験を受け持つ。
  set none: 8
`,ut=`// Count whether developers are good at the frontend, the backend or both, with two overlapping circles.
// The values are sample numbers to show the shape, not numbers from a real survey.
venn What developers are good at

item front as Frontend
item back as Backend

step Frontend
  say Of 70 developers, 42 are good at the frontend.
  set front: 42

step Backend
  say 35 are good at the backend.
  set back: 35

step Both
  say 15 are good at both.
  set front & back: 15

step Neither
  say 8 are good at neither and take on design and testing.
  set none: 8
`,mt=`// 1,000人に聞いた、いちばんよく使う端末を、1点を10人の点で数えて比べる。
// 値は形を見せるための見本の数で、実際の調べた数ではない。
chart 1,000人に聞いた端末 [shape: dots]

item i as iPhone
item a as Android
item w as Windows
item m as Mac

step iPhone
  say いちばんよく使う端末がiPhoneの人は412人で、点41個になる。
  set i: 412

step Android
  say Androidの人は287人で、iPhoneの次に多い。
  set a: 287

step Windows
  say Windowsのパソコンの人は158人だった。
  set w: 158

step Mac
  say Macの人は93人で、点9個になる。
  set m: 93

step どれも使わない
  say どれも使わない50人は、点が灰色のまま全体の箱に残る。
  set none: 50
`,bt=`// Compare the devices 1,000 people use most, counting them in dots of 10 people each.
// The values are sample numbers to show the shape, not numbers from a real survey.
chart Devices of 1,000 people [shape: dots]

item i as iPhone
item a as Android
item w as Windows
item m as Mac

step iPhone
  say 412 people use an iPhone most, which makes 41 dots.
  set i: 412

step Android
  say 287 people use Android, the second most after iPhone.
  set a: 287

step Windows
  say 158 people use a Windows computer.
  set w: 158

step Mac
  say 93 people use a Mac, which makes 9 dots.
  set m: 93

step None of them
  say The 50 people who use none of them stay grey in the box of the whole.
  set none: 50
`,ft=`// 調べたウォレットのアドレス10,000件を、NFTとDeFiとDAOのどれに使ったかで、1点を100件の点で数えて分ける。
// 値は形を見せるための見本の数で、実際の調べた数ではない。
venn 調べたアドレス [shape: dots]

item n as NFT
item d as DeFi
item v as DAO

step NFT
  say NFTを持つアドレスは4,220件で、点42個になる。
  set n: 4220

step DeFi
  say DeFiを使うアドレスは5,120件で、そのうち1,520件はNFTも持つ。
  set d: 5120
  set n & d: 1520

step DAO
  say DAOで投票したアドレスは2,020件で、NFTと重なるアドレスとDeFiと重なるアドレスへ点が分かれる。
  set v: 2020
  set n & v: 620
  set d & v: 820

step 3つ全て
  say 3つ全てに入るアドレスは320件で、点を3色の扇形で塗る。
  set n & d & v: 320

step どれにも
  say どれにも入らない1,280件は、点が灰色のまま全体の箱に残る。
  set none: 1280
`,yt=`// Split 10,000 checked wallet addresses by NFT, DeFi and DAO use, counting them in dots of 100 addresses each.
// The values are sample numbers to show the shape, not numbers from a real survey.
venn Checked addresses [shape: dots]

item n as NFT
item d as DeFi
item v as DAO

step NFT
  say 4,220 addresses hold NFTs, which makes 42 dots.
  set n: 4220

step DeFi
  say 5,120 addresses use DeFi, and 1,520 of them also hold NFTs.
  set d: 5120
  set n & d: 1520

step DAO
  say 2,020 addresses voted in a DAO, and the dots split into the overlaps with NFT and DeFi.
  set v: 2020
  set n & v: 620
  set d & v: 820

step All three
  say 320 addresses are in all three, painted as slices in three colors.
  set n & d & v: 320

step None
  say The 1,280 addresses in none stay grey in the box of the whole.
  set none: 1280
`,gt=`// 受け取った写真を縮め、近くの置き場から見る人へ配る仕組み。
// アイコンは見本のために作った物で、事業者が配るアイコンではない。事業者のアイコンは、配る元の最新の物をdragon iconで定義に変えて使う。
architecture 写真を受け取って縮めて配る

blocks 1
block +phone
  base icon
  view 0 0 24 24
  paint #1E3A8A "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-16a2 2 0 0 1 2 -2z"
  paint #BFDBFE "M7 5h10v12h-10z"
  paint #10B981 "M8 16l3 -4l2 2.5l1.5 -2l2.5 3.5z"
  paint #F59E0B "M13.6 8a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0z"
end
block +resize
  base icon
  view 0 0 24 24
  paint #7C3AED evenodd "M3 3h18v18h-18z M5 5v14h14v-14z"
  paint #F472B6 "M7 12h6v6h-6z"
  paint #7C3AED "M13 6h5v5l-1.8 -1.8l-2.8 2.8l-1.4 -1.4l2.8 -2.8z"
end
block +cloud
  base icon
  view 0 0 24 24
  paint #0EA5E9 "M7 19a4.5 4.5 0 0 1 -.6 -8.96a6 6 0 0 1 11.4 -.84a5 5 0 0 1 -.3 9.8z"
  paint #FFFFFF "M11 9h2v4h2.5l-3.5 3.5l-3.5 -3.5h2.5z"
end

box app as スマホのアプリ [note: 撮った写真を送る, color: blue, icon: +phone]
box shrink as 縮める処理 [note: 3つの大きさに縮める, color: violet, icon: +resize]
box cdn as 配る置き場 [note: 近い所から配る, color: green, icon: +cloud]
box viewer as 見る人 [note: 縮めた写真を見る, color: amber, icon: user]

step 受け取る
  say スマホのアプリが、撮った写真を縮める処理へ送る。
  app -> shrink: 写真

step 縮める
  say 縮める処理が写真を3つの大きさに縮め、配る置き場に置く。
  shrink -> cdn: 縮めた写真

step 配る
  say 見る人は、近い配る置き場から縮めた写真を受け取る。
  cdn -> viewer: 写真
`,wt=`// Receives photos, shrinks them, and delivers them from a nearby store.
// The icons were made for this sample and are not icons a provider hands out. Convert the latest icons from the provider with dragon icon and use those.
architecture Receive, shrink and deliver photos

blocks 1
block +phone
  base icon
  view 0 0 24 24
  paint #1E3A8A "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-16a2 2 0 0 1 2 -2z"
  paint #BFDBFE "M7 5h10v12h-10z"
  paint #10B981 "M8 16l3 -4l2 2.5l1.5 -2l2.5 3.5z"
  paint #F59E0B "M13.6 8a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0z"
end
block +resize
  base icon
  view 0 0 24 24
  paint #7C3AED evenodd "M3 3h18v18h-18z M5 5v14h14v-14z"
  paint #F472B6 "M7 12h6v6h-6z"
  paint #7C3AED "M13 6h5v5l-1.8 -1.8l-2.8 2.8l-1.4 -1.4l2.8 -2.8z"
end
block +cloud
  base icon
  view 0 0 24 24
  paint #0EA5E9 "M7 19a4.5 4.5 0 0 1 -.6 -8.96a6 6 0 0 1 11.4 -.84a5 5 0 0 1 -.3 9.8z"
  paint #FFFFFF "M11 9h2v4h2.5l-3.5 3.5l-3.5 -3.5h2.5z"
end

box app as Phone app [note: Sends the photo taken, color: blue, icon: +phone]
box shrink as Shrinker [note: Makes 3 sizes, color: violet, icon: +resize]
box cdn as Delivery store [note: Serves from nearby, color: green, icon: +cloud]
box viewer as Viewer [note: Sees the small photo, color: amber, icon: user]

step Receive
  say The phone app sends the photo it took to the shrinker.
  app -> shrink: photo

step Shrink
  say The shrinker makes 3 sizes of the photo and puts them in the delivery store.
  shrink -> cdn: small photos

step Deliver
  say The viewer gets the small photo from a nearby delivery store.
  cdn -> viewer: photo
`,kt=`// 新しく作ったトークンを、仲間と作った人と出資した人と運営の蓄えへどれだけ配るかを、全量から分かれる帯で追う。
// 割合は形を見せるための見本の値で、実際のトークンの配り方ではない。
sankey トークンの配り先

box total as 全量1億トークン [color: slate]
box comm as 仲間に配る [color: green]
box team as 作った人 [color: blue]
box inv as 出資した人 [color: violet]
box treas as 運営の蓄え [color: amber]
box rew as 使った人への報酬 [color: green]
box don as 寄付 [color: rose]

step 作る
  say 1億トークンを作る。

step 仲間に配る
  say 全量の40%を、仲間に配る枠へ回す。
  total -> comm: 40%

step 作った人と出資した人へ
  say 20%を作った人へ、18%を出資した人へ回す。
  total -> team: 20%
  total -> inv: 18%

step 運営の蓄えへ
  say 残りの22%を運営の蓄えへ回す。
  total -> treas: 22%

step 仲間の分を分ける
  say 仲間の40%を、使った人への報酬の25%と寄付の15%に分ける。
  comm -> rew: 25%
  comm -> don: 15%
`,vt=`// Follow how much of a newly minted token goes to the community, the team, the investors and the treasury, with bands that split off the total.
// The shares are sample values to show the shape, not how a real token is handed out.
sankey Where the tokens go

box total as Total 100M tokens [color: slate]
box comm as Community pool [color: green]
box team as Team [color: blue]
box inv as Investors [color: violet]
box treas as Treasury [color: amber]
box rew as User rewards [color: green]
box don as Donations [color: rose]

step Mint
  say Mint 100 million tokens.

step Community pool
  say Send 40% of the total to the community pool.
  total -> comm: 40%

step Team and investors
  say Send 20% to the team and 18% to the investors.
  total -> team: 20%
  total -> inv: 18%

step Treasury
  say Send the remaining 22% to the treasury.
  total -> treas: 22%

step Split the community pool
  say Split the community 40% into 25% for user rewards and 15% for donations.
  comm -> rew: 25%
  comm -> don: 15%
`,xt=`// 交換所の取引の手数料が、流動性を預けた人と運営の蓄えと買い戻しへどれだけ分かれるかを追う。
// 額は形を見せるための見本の値で、実際の交換所の数ではない。
sankey 取引の手数料の分け先

box fee as 1日の手数料 [color: slate]
box lp as 流動性を預けた人 [color: blue]
box protocol as 交換所の取り分 [color: violet]
box treasury as 運営の蓄え [color: amber]
box burn as 買い戻して燃やす [color: rose]

step 集める
  say 1日の取引で、手数料が1,000 USDC集まる。

step 預けた人へ
  say 手数料の8割の800 USDCを、流動性を預けた人へ配る。
  fee -> lp: 800 USDC

step 交換所の取り分
  say 残りの200 USDCが交換所の取り分になる。
  fee -> protocol: 200 USDC

step 取り分を分ける
  say 取り分のうち120 USDCを運営の蓄えへ回し、80 USDCで交換所のトークンを買い戻して燃やす。
  protocol -> treasury: 120 USDC
  protocol -> burn: 80 USDC
`,Tt=`// Follow how the trading fees of an exchange split between the liquidity providers, the treasury and buybacks.
// The amounts are sample values to show the shape, not numbers from a real exchange.
sankey Where the trading fees go

box fee as Fees in a day [color: slate]
box lp as Liquidity providers [color: blue]
box protocol as Exchange share [color: violet]
box treasury as Treasury [color: amber]
box burn as Buy back and burn [color: rose]

step Collect
  say A day of trading collects 1,000 USDC in fees.

step Liquidity providers
  say Pay 80% of the fees, 800 USDC, to the liquidity providers.
  fee -> lp: 800 USDC

step Exchange share
  say The remaining 200 USDC is the share of the exchange.
  fee -> protocol: 200 USDC

step Split the share
  say Send 120 USDC of the share to the treasury and use 80 USDC to buy back the exchange token and burn it.
  protocol -> treasury: 120 USDC
  protocol -> burn: 80 USDC
`,St=`// 1か月の手取りの給料が、決まった出費と食費と遊びと貯金へどれだけ分かれるかを追う。
// 額は形を見せるための見本の値で、実際の家計の数ではない。
sankey 給料の行き先

box pay as 手取り [color: slate]
box fixed as 決まった出費 [color: blue]
box food as 食費 [color: amber]
box fun as 遊び [color: rose]
box save as 貯金 [color: green]
box rent as 家賃 [color: blue]
box bills as 光熱費と通信費 [color: violet]

step 受け取る
  say 1か月の手取りの給料は30万円。

step 決まった出費
  say 毎月決まって出ていく分に13万円を回す。
  pay -> fixed: 13万円

step 食費と遊び
  say 食費に6万円、遊びに3万円を使う。
  pay -> food: 6万円
  pay -> fun: 3万円

step 貯金
  say 残りの8万円を貯金へ回す。
  pay -> save: 8万円

step 決まった出費の中身
  say 決まった出費の13万円は、家賃の10万円と、光熱費と通信費の3万円に分かれる。
  fixed -> rent: 10万円
  fixed -> bills: 3万円
`,Ct=`// Follow how a month of take-home pay splits into fixed costs, food, fun and savings.
// The amounts are sample values to show the shape, not numbers from a real household.
sankey Where the pay goes

box pay as Take-home pay [color: slate]
box fixed as Fixed costs [color: blue]
box food as Food [color: amber]
box fun as Fun [color: rose]
box save as Savings [color: green]
box rent as Rent [color: blue]
box bills as Utilities and phone [color: violet]

step Get paid
  say A month of take-home pay is 300k yen.

step Fixed costs
  say Set aside 130k yen for the costs that come every month.
  pay -> fixed: 130k yen

step Food and fun
  say Spend 60k yen on food and 30k yen on fun.
  pay -> food: 60k yen
  pay -> fun: 30k yen

step Savings
  say Put the remaining 80k yen into savings.
  pay -> save: 80k yen

step Inside the fixed costs
  say The 130k yen of fixed costs splits into 100k yen of rent and 30k yen for utilities and the phone.
  fixed -> rent: 100k yen
  fixed -> bills: 30k yen
`,At=`// お店の1年の売上が、仕入れと人件費と家賃と利益へどれだけ分かれ、利益がどこへ行くかを追う。
// 額は形を見せるための見本の値で、実際のお店の数ではない。
sankey 売上の行き先

box sales as 1年の売上 [color: slate]
box cost as 仕入れ [color: amber]
box staff as 人件費 [color: blue]
box rent as 家賃 [color: violet]
box profit as 利益 [color: green]
box tax as 税 [color: rose]
box keep as 手元に残す [color: green]

step 売る
  say 1年の売上は5,000万円。

step 仕入れ
  say 売上の4割の2,000万円が仕入れに出ていく。
  sales -> cost: 2,000万円

step 人件費と家賃
  say 人件費に1,500万円、家賃に600万円を払う。
  sales -> staff: 1,500万円
  sales -> rent: 600万円

step 利益
  say 残りの900万円が利益になる。
  sales -> profit: 900万円

step 利益の行き先
  say 利益のうち270万円を税で納め、630万円を手元に残す。
  profit -> tax: 270万円
  profit -> keep: 630万円
`,Dt=`// Follow how a year of sales at a shop splits into stock, staff, rent and profit, and where the profit goes.
// The amounts are sample values to show the shape, not numbers from a real shop.
sankey Where the sales go

box sales as Sales in a year [color: slate]
box cost as Stock [color: amber]
box staff as Staff [color: blue]
box rent as Rent [color: violet]
box profit as Profit [color: green]
box tax as Tax [color: rose]
box keep as Kept [color: green]

step Sell
  say A year of sales comes to 50M yen.

step Stock
  say 40% of the sales, 20M yen, goes out on stock.
  sales -> cost: 20M yen

step Staff and rent
  say Pay 15M yen for staff and 6M yen in rent.
  sales -> staff: 15M yen
  sales -> rent: 6M yen

step Profit
  say The remaining 9M yen is the profit.
  sales -> profit: 9M yen

step Where the profit goes
  say Pay 2.7M yen of the profit in tax and keep 6.3M yen.
  profit -> tax: 2.7M yen
  profit -> keep: 6.3M yen
`,Et=`// 1日の24時間を、寝る時間と起きている時間に分け、起きている時間を仕事と家のことと自由な時間に分けていく流れを追う。
// 時間は形を見せるための見本の値で、誰かの実際の1日ではない。
sankey 1日24時間の使い方 [shape: rows]

box day as 1日 [color: slate]
box sleep as 寝る [color: blue]
box awake as 起きている [color: amber]
box work as 仕事 [color: violet]
box home as 家のこと [color: green]
box free as 自由な時間 [color: rose]
box move as 通う [color: violet]
box desk as 働く [color: violet]

step 1日
  say 1日は24時間。

step 寝る
  say 24時間のうち8時間を寝る。
  day -> sleep: 8時間

step 起きている
  say 残りの16時間は起きている。
  day -> awake: 16時間

step 起きている時間を分ける
  say 起きている16時間を、仕事の10時間と家のことの3時間と自由な時間の3時間に分ける。
  awake -> work: 10時間
  awake -> home: 3時間
  awake -> free: 3時間

step 仕事の時間を分ける
  say 仕事の10時間を、通う2時間と働く8時間に分ける。
  work -> move: 2時間
  work -> desk: 8時間
`,Pt=`// Follow how the 24 hours of a day split into sleep and awake time, and how the awake time splits into work, home and free time, one row per step.
// The hours are sample values to show the shape, not anyone's real day.
sankey How a day's 24 hours are spent [shape: rows]

box day as One day [color: slate]
box sleep as Sleep [color: blue]
box awake as Awake [color: amber]
box work as Work [color: violet]
box home as Home [color: green]
box free as Free time [color: rose]
box move as Commute [color: violet]
box desk as Desk work [color: violet]

step One day
  say A day has 24 hours.

step Sleep
  say Sleep 8 of the 24 hours.
  day -> sleep: 8h

step Awake
  say The other 16 hours are awake time.
  day -> awake: 16h

step Split the awake time
  say Split the 16 awake hours into 10 hours of work, 3 hours at home and 3 hours of free time.
  awake -> work: 10h
  awake -> home: 3h
  awake -> free: 3h

step Split the work time
  say Split the 10 hours of work into a 2-hour commute and 8 hours at the desk.
  work -> move: 2h
  work -> desk: 8h
`,Rt=`// 残高を証書で持つ送金。Aliceは1000 USDCの証書を使い切り、900 USDCのおつりの証書とBobへの100 USDCの証書に替える。
// 額は形を見せるための見本の値。
cards 証書で100 USDCを送る

box alice as Alice [note: 送る人]
box bob as Bob [note: 受け取る人]
box carol as Carol [note: まだ証書がない]
box usdc as USDCの台帳 [mark: 署名]

item n1 as 証書#1 in alice, usdc [amount: 1000 USDC, mark: usdc]
item n2 as 証書#2 in bob, usdc [amount: 200 USDC, mark: usdc]

step AliceがBobへ100を送る
  say 証書#1を使い切り、新しい証書2枚に替わる。台帳の合計は変わらない。
  alice -> n1: 100を送る
  delete n1
  item n3 as 証書#3 in alice, usdc [amount: 900 USDC, mark: usdc]
  item n4 as 証書#4 in bob, usdc [amount: 100 USDC, mark: usdc]

step Bobが500を送ろうとする
  say 証書の額が足りないので、何も変わらない。
  bob -> n2: 500を送る
  refuse n2: 残高が足りない

step Carolへ送ろうとする
  say Carolは台帳に口座を開いていないので、証書を受け取れない。
  refuse carol: 口座がない
`,Bt=`// A transfer where balances are held as notes. Alice spends her 1000 USDC note and gets a 900 USDC change note, and Bob gets a new 100 USDC note.
// The amounts are sample values that show the shape.
cards Send 100 USDC with notes

box alice as Alice [note: Sender]
box bob as Bob [note: Receiver]
box carol as Carol [note: No notes yet]
box usdc as USDC ledger [mark: Signed]

item n1 as Note #1 in alice, usdc [amount: 1000 USDC, mark: usdc]
item n2 as Note #2 in bob, usdc [amount: 200 USDC, mark: usdc]

step Alice sends 100 to Bob
  say Note #1 is spent and replaced by two new notes. The ledger total stays the same.
  alice -> n1: Send 100
  delete n1
  item n3 as Note #3 in alice, usdc [amount: 900 USDC, mark: usdc]
  item n4 as Note #4 in bob, usdc [amount: 100 USDC, mark: usdc]

step Bob tries to send 500
  say His note is too small, so nothing changes.
  bob -> n2: Send 500
  refuse n2: Not enough balance

step Someone tries to pay Carol
  say Carol has no account on the ledger, so she cannot receive a note.
  refuse carol: No account
`,Ht=`// 読書会で本を貸し借りする。本棚と会員ごとの列に本のカードを載せ、借りると本が会員の列へ動き、借りられる冊数を越える貸し出しは断る。
cards 読書会の本の貸し借り

box shelf as 本棚 [note: 読書会]
box aki as Aki [note: 会員]
box ben as Ben [note: 会員]

item b1 as 星の王子さま in shelf [amount: 1冊]
item b2 as 坊っちゃん in shelf [amount: 1冊]
item b3 as 銀河鉄道の夜 in aki [amount: 1冊]

step 借りる
  say Akiが本棚から星の王子さまを借りる。
  aki -> b1: 借りる
  item b1 in aki

step 上限を越える
  say Akiは2冊を借りているので、3冊目は貸さない。
  aki -> b2: 借りる
  refuse b2: 借りられるのは2冊まで

step 返して借りる
  say Akiが銀河鉄道の夜を返し、Benが坊っちゃんを借りる。
  item b3 in shelf
  ben -> b2: 借りる
  item b2 in ben

step 本を入れ替える
  say 傷んだ銀河鉄道の夜を外し、寄贈された本を本棚に足す。
  delete b3
  item b4 as 吾輩は猫である in shelf [amount: 1冊]
`,Ut=`// A book club lends books. Book cards sit in the shelf and member columns, a loan moves a book to the member, and a loan over the limit is refused.
cards Book club loans

box shelf as Shelf [note: Book club]
box aki as Aki [note: Member]
box ben as Ben [note: Member]

item b1 as The Little Prince in shelf [amount: 1 vol.]
item b2 as Botchan in shelf [amount: 1 vol.]
item b3 as Night Train in aki [amount: 1 vol.]

step Borrow
  say Aki borrows The Little Prince from the shelf.
  aki -> b1: Borrow
  item b1 in aki

step Over the limit
  say Aki already has two books, so a third is not lent.
  aki -> b2: Borrow
  refuse b2: Two books at most

step Return and borrow
  say Aki returns Night Train, and Ben borrows Botchan.
  item b3 in shelf
  ben -> b2: Borrow
  item b2 in ben

step Swap books
  say The worn copy of Night Train is removed, and a donated book goes on the shelf.
  delete b3
  item b4 as I Am a Cat in shelf [amount: 1 vol.]
`,Wt=`// 喫茶店のポイントと割引券。ポイントは客ごとの合計に足し、割引券は使うまで見せるが合計には足さない。
cards 喫茶店のポイントと割引券

box shop as 喫茶店 [note: 発行する]
box mina as Mina [note: 会員]
box ken as Ken [note: 会員でない]

item p1 as スタンプ in mina [amount: 120 pt]
item c1 as 次回の割引券 in mina [amount: 200円, total: none]

step ポイントを使う
  say Minaが100 ptでコーヒーを1杯もらう。残りの20 ptは新しいカードに移る。
  shop -> p1: 100 pt引く
  delete p1
  item p2 as スタンプ in mina [amount: 20 pt]

step 割引券を使う
  say 割引券は使うと消える。合計に足していないので、Minaの合計は変わらない。
  mina -> c1: 使う
  delete c1

step Kenに割引券を送る
  say Kenは会員でないので、割引券を受け取れない。
  refuse ken: 会員でない
`,It=`// Points and coupons at a coffee shop. Points add up to each customer's total, and a coupon is shown until used but not added to the total.
cards Coffee shop points and coupons

box shop as Coffee shop [note: Issuer]
box mina as Mina [note: Member]
box ken as Ken [note: Not a member]

item p1 as Stamps in mina [amount: 120 pt]
item c1 as Next-visit coupon in mina [amount: 200 yen, total: none]

step Use points
  say Mina spends 100 pt on a coffee. The other 20 pt move to a new card.
  shop -> p1: Take 100 pt
  delete p1
  item p2 as Stamps in mina [amount: 20 pt]

step Use the coupon
  say A used coupon is gone. It was not in the total, so Mina's total stays the same.
  mina -> c1: Use
  delete c1

step Send Ken a coupon
  say Ken is not a member, so he cannot receive a coupon.
  refuse ken: Not a member
`,Ot=`// NFTのチケットを預かりのコントラクトに預けて売る。チケットは出品すると預かりのコントラクトと出品の一覧に載り、代金を払うと買い手へ動く。
// 額は形を見せるための見本の値。
cards NFTのチケットを預けて売る

box seller as 売り手 [note: Aoi]
box escrow as 預かりのコントラクト [mark: 預かり中]
box buyer as 買い手 [note: Sora]
box market as 出品の一覧 [mark: 出品中]

item t7 as チケット#7 in seller [amount: 1枚, mark: escrow, mark: market]
item u1 as 代金 in buyer [amount: 50 USDC]

step 出品する
  say 売り手がチケットを預かりのコントラクトへ渡すと、出品の一覧にも載る。
  seller -> t7: 預ける
  item t7 in escrow, market

step 買う
  say 買い手が50 USDCを払ってチケットを受け取り、代金は売り手へ動く。
  buyer -> t7: 買う
  item t7 in buyer
  item u1 in seller

step 取り下げる
  say 売れた後のチケットは、売り手が取り下げられない。
  refuse t7: 売れた後は取り下げられない
`,Lt=`// Selling an NFT ticket through an escrow contract. A listed ticket sits in the escrow contract and the listings, and moves to the buyer once paid.
// The amounts are sample values that show the shape.
cards Sell an NFT ticket through escrow

box seller as Seller [note: Aoi]
box escrow as Escrow contract [mark: Held]
box buyer as Buyer [note: Sora]
box market as Listings [mark: Listed]

item t7 as Ticket #7 in seller [amount: 1 NFT, mark: escrow, mark: market]
item u1 as Payment in buyer [amount: 50 USDC]

step List
  say The seller hands the ticket to the escrow contract, and it shows up in the listings.
  seller -> t7: Deposit
  item t7 in escrow, market

step Buy
  say The buyer pays 50 USDC and gets the ticket, and the payment moves to the seller.
  buyer -> t7: Buy
  item t7 in buyer
  item u1 in seller

step Withdraw
  say Once sold, the ticket cannot be withdrawn by the seller.
  refuse t7: Sold tickets cannot be withdrawn
`,qt=`// スマホの128GBの保存領域を、写真とアプリと動画と空きに分け、アプリをさらに遊びと仕事に分けていく流れを、面積で割る四角で追う。
// 容量は形を見せるための見本の値で、誰かの実際のスマホではない。
sankey スマホの保存領域の内訳 [shape: treemap]

box all as 保存領域 [color: slate]
box photo as 写真 [color: blue]
box app as アプリ [color: green]
box video as 動画 [color: violet]
box free as 空き [color: amber]
box game as 遊び [color: rose]
box work as 仕事 [color: blue]

step 保存領域
  say スマホの保存領域は128GB。

step 写真
  say 128GBのうち48GBを写真が使う。
  all -> photo: 48GB

step アプリと動画
  say アプリが32GB、動画が16GBを使う。
  all -> app: 32GB
  all -> video: 16GB

step 空き
  say 残りの32GBは空き。
  all -> free: 32GB

step アプリの内訳
  say アプリの32GBを、遊びの20GBと仕事の12GBに分ける。
  app -> game: 20GB
  app -> work: 12GB
`,Ft=`// Follow how a phone's 128GB of storage splits into photos, apps, videos and free space, and how the apps split into games and work, as one square cut by area.
// The sizes are sample values to show the shape, not anyone's real phone.
sankey What fills a phone's storage [shape: treemap]

box all as Storage [color: slate]
box photo as Photos [color: blue]
box app as Apps [color: green]
box video as Videos [color: violet]
box free as Free space [color: amber]
box game as Games [color: rose]
box work as Work [color: blue]

step Storage
  say The phone has 128GB of storage.

step Photos
  say Photos use 48 of the 128GB.
  all -> photo: 48GB

step Apps and videos
  say Apps use 32GB and videos use 16GB.
  all -> app: 32GB
  all -> video: 16GB

step Free space
  say The other 32GB is free space.
  all -> free: 32GB

step Inside the apps
  say Split the 32GB of apps into 20GB of games and 12GB of work.
  app -> game: 20GB
  app -> work: 12GB
`,Mt=`// 送金の決まりを列に、試す送金を行に並べ、決まりを1つずつ照らしてどの送金を止めるかを出す。
// 外れる送金の下に、外れた決まりと値を書く。
judge どの送金を止めるのか

rule chain as チェーン [value: 31337のUSDC]
rule to as 宛先 [value: 0x2222…]
rule once as 1回 [value: 30まで]
rule day as 1日 [value: 計100まで]
rule until as 期限 [value: 12/31まで]

case 0x2222…へ20 USDC [note: 11/24、その日1件目]
case 0x9999…へ20 USDC [note: 11/24、宛先が違う]
  fail to: 0x9999
case 0x2222…へ35 USDC [note: 11/24、額が大きい]
  fail once: 35
case 0x2222…へ20 USDC [note: 11/24、その日6件目]
  fail day: 計120
case 0x2222…へ20 USDC [note: 2027/1/5、期限の後]
  fail until: 1/5
case 読み解けないTx [note: 何をするか分からない]
  fail chain: ? [stop]
`,Nt=`// Put the transfer rules in columns and the trial transfers in rows, check the rules one by one, and show which transfers to block.
// Under a failing transfer, write the rule it fails and the value.
judge Which transfers to block

rule chain as Chain [value: USDC on 31337]
rule to as Recipient [value: 0x2222…]
rule once as Per transfer [value: up to 30]
rule day as Per day [value: up to 100 in total]
rule until as Valid until [value: Dec 31]

case 20 USDC to 0x2222… [note: first of the day on Nov 24]
case 20 USDC to 0x9999… [note: wrong recipient on Nov 24]
  fail to: 0x9999
case 35 USDC to 0x2222… [note: amount too large on Nov 24]
  fail once: 35
case 20 USDC to 0x2222… [note: sixth of the day on Nov 24]
  fail day: 120 in total
case 20 USDC to 0x2222… [note: after the limit on Jan 5 2027]
  fail until: Jan 5
case Unreadable Tx [note: unknown action]
  fail chain: ? [stop]
`,jt=`// 会員登録の入力の決まりを列に、登録の申し込みを行に並べ、決まりを1つずつ照らしてどの申し込みを断るかを出す。
// 外れる申し込みの下に、外れた決まりと入力の値を書く。
judge どの会員登録を断るのか

rule mail as メール [value: @を含む]
rule pw as パスワード [value: 8字以上]
rule age as 年齢 [value: 13歳以上]
rule terms as 利用規約 [value: 同意する]

case 佐藤さん [note: 全て入力した]
case 鈴木さん [note: パスワードが短い]
  fail pw: 5字
case 高橋さん [note: メールの打ち間違い]
  fail mail: takahashi.example.jp
case 田中さん [note: 12歳で同意していない]
  fail age: 12歳
  fail terms: 未同意
`,Jt=`// Put the sign-up rules in columns and the sign-up forms in rows, check the rules one by one, and show which forms to refuse.
// Under a failing form, write the rule it fails and the value typed in.
judge Which sign-ups to refuse

rule mail as Email [value: has @]
rule pw as Password [value: 8 or more letters]
rule age as Age [value: 13 or over]
rule terms as Terms [value: agreed]

case Sato [note: everything filled in]
case Suzuki [note: short password]
  fail pw: 5 letters
case Takahashi [note: typo in the email]
  fail mail: takahashi.example.jp
case Tanaka [note: 12 and did not agree]
  fail age: 12
  fail terms: not agreed
`,Gt=`// 返品の決まりを列に、持ち込まれた返品を行に並べ、決まりを1つずつ照らしてどの返品を受け付けるかを出す。
// 判定の語は受け付けると断るにし、レシートのない返品はその後の決まりを照らさない。
judge どの返品を受け付けるのか [pass: 受け付ける, block: 断る]

rule receipt as レシート [value: 持っている]
rule days as 期間 [value: 買って30日以内]
rule used as 状態 [value: 使っていない]
rule item as 品目 [value: 返品できる品]

case 靴 [note: 買って3日]
case シャツ [note: 着て洗った]
  fail used: 洗濯済み
case 下着 [note: 買って5日]
  fail item: 衛生用品
case 鞄 [note: レシートをなくした]
  fail receipt: 無し [stop]
case 時計 [note: 買って45日]
  fail days: 45日
`,Vt=`// Put the refund rules in columns and the returned items in rows, check the rules one by one, and show which refunds to accept.
// The verdict words are accept and refuse, and a return with no receipt is not checked past it.
judge Which refunds to accept [pass: accept, block: refuse]

rule receipt as Receipt [value: has one]
rule days as Period [value: within 30 days]
rule used as Condition [value: not used]
rule item as Item [value: can be returned]

case Shoes [note: bought 3 days ago]
case Shirt [note: worn and washed]
  fail used: washed
case Underwear [note: bought 5 days ago]
  fail item: hygiene item
case Bag [note: lost the receipt]
  fail receipt: none [stop]
case Watch [note: bought 45 days ago]
  fail days: 45 days
`,zt=`// エアドロップを受け取れる決まりを列に、申し込んだアドレスを行に並べ、決まりを1つずつ照らしてどのアドレスに配らないかを出す。
// 外れるアドレスの下に、外れた決まりとそのアドレスの値を書く。
judge どのアドレスに配らないのか

rule hold as 保有 [value: 100 DRG以上]
rule since as 保有の時期 [value: 3/1より前から]
rule sign as 署名 [value: 本人の署名]
rule once as 受け取り [value: まだ受け取っていない]

case 0xa1…f3 [note: 250 DRGを2月から]
case 0xb2…07 [note: 40 DRGしかない]
  fail hold: 40 DRG
case 0xc3…9e [note: 3/5に買った]
  fail since: 3/5から
case 0xd4…2c [note: 署名が別の鍵]
  fail sign: 0x77…41の署名
case 0xa1…f3 [note: 同じアドレスの2回目]
  fail once: 受け取り済み
`,_t=`// Put the airdrop rules in columns and the addresses that applied in rows, check the rules one by one, and show which addresses get nothing.
// Under a failing address, write the rule it fails and the value of that address.
judge Which addresses get no airdrop

rule hold as Holding [value: 100 DRG or more]
rule since as Held since [value: before Mar 1]
rule sign as Signature [value: by the owner]
rule once as Claim [value: not claimed yet]

case 0xa1…f3 [note: 250 DRG since February]
case 0xb2…07 [note: only 40 DRG]
  fail hold: 40 DRG
case 0xc3…9e [note: bought on Mar 5]
  fail since: from Mar 5
case 0xd4…2c [note: signed with another key]
  fail sign: signed by 0x77…41
case 0xa1…f3 [note: same address again]
  fail once: already claimed
`,Qt=`// 取引が出力を使い切って新しい出力を作り、UTXOの集合の中身が入れ替わる。
// 額は形を見せるための見本の値。
stock 取引がUTXOの集合を入れ替える

pool utxo as UTXOの集合 [note: 台帳の今の状態]

item a as a1f3:0 in utxo [amount: 0.5 BTC, lock: Aliceの鍵]
item b as c9d2:1 in utxo [amount: 0.3 BTC, lock: Aliceの鍵]
item c as 9e41:0 in utxo [amount: 0.4 BTC, lock: Carolの鍵]

event tx as 取引b7c2

step 今の集合
  say 集合の中の3つの出力が、台帳の今の状態になる。

step 入力の出力を使い切る
  say 取引b7c2はAliceの2つの出力を丸ごと使い、使った出力は集合の外へ出る。
  use tx: a, b

step 新しい出力を加える
  say 取引b7c2はBobへの出力とAliceへのお釣りの出力を作り、空いた所に入る。
  make tx: d as b7c2:0 [amount: 0.6 BTC, lock: Bobの鍵]
  make tx: e as b7c2:1 [amount: 0.19 BTC, lock: Aliceの鍵]

step Aliceの残高を数える
  say Aliceの残高は、Aliceの鍵で使える出力を拾って足した額になる。
  pick e [sum: Aliceの鍵で使える出力]
`,Yt=`// A transaction spends whole outputs and creates new ones, so the contents of the UTXO set change.
// The amounts are sample values that show the shape.
stock A transaction changes the UTXO set

pool utxo as UTXO set [note: The ledger as it stands]

item a as a1f3:0 in utxo [amount: 0.5 BTC, lock: Alice's key]
item b as c9d2:1 in utxo [amount: 0.3 BTC, lock: Alice's key]
item c as 9e41:0 in utxo [amount: 0.4 BTC, lock: Carol's key]

event tx as Tx b7c2

step The set now
  say The three outputs in the set are the state of the ledger.

step Spend the inputs
  say Tx b7c2 spends both of Alice's outputs whole, and they leave the set.
  use tx: a, b

step Add the new outputs
  say Tx b7c2 creates an output for Bob and a change output for Alice, and they fill the free places.
  make tx: d as b7c2:0 [amount: 0.6 BTC, lock: Bob's key]
  make tx: e as b7c2:1 [amount: 0.19 BTC, lock: Alice's key]

step Count what Alice holds
  say Alice holds the sum of the outputs her key can spend.
  pick e [sum: Outputs Alice's key can spend]
`,Kt=`// 倉庫の棚のロットを出荷で丸ごと使い、余りを新しいロットとして棚に戻す。
// 箱の数と期限は形を見せるための見本の値。
stock 出荷が棚のロットを組み替える

pool shelf as 棚Aの在庫 [note: 出荷できるロット]

item l1 as ロットL-101 in shelf [amount: 120箱, lock: 3月末まで]
item l2 as ロットL-102 in shelf [amount: 80箱, lock: 4月末まで]
item l3 as ロットL-103 in shelf [amount: 50箱, lock: 5月末まで]

event ship as 出荷#2041 [note: 150箱を出す]

step 棚の在庫
  say 棚Aには3つのロットがあり、どれも箱の数と出せる期限を持つ。
  pick l1, l2, l3 [sum: 棚Aの在庫]

step 期限の早いロットから使う
  say 出荷は期限の早いL-101とL-102を丸ごと棚から出す。
  use ship: l1, l2

step 余りを新しいロットにする
  say 出荷で使わなかった50箱は、新しいロットL-104として棚に戻る。
  make ship: l4 as ロットL-104 [amount: 50箱, lock: 4月末まで]

step 棚の在庫を数え直す
  say 棚Aの在庫は、残ったロットを足した数になる。
  pick unused [sum: 棚Aの在庫]
`,$t=`// A shipment takes whole lots off a warehouse shelf and puts the rest back as a new lot.
// The box counts and dates are sample values that show the shape.
stock A shipment regroups the lots on a shelf

pool shelf as Shelf A stock [note: Lots ready to ship]

item l1 as Lot L-101 in shelf [amount: 120 boxes, lock: Ships by end of Mar]
item l2 as Lot L-102 in shelf [amount: 80 boxes, lock: Ships by end of Apr]
item l3 as Lot L-103 in shelf [amount: 50 boxes, lock: Ships by end of May]

event ship as Shipment 2041 [note: Sends 150 boxes]

step The shelf now
  say Shelf A holds three lots, each with a box count and a date to ship by.
  pick l1, l2, l3 [sum: Shelf A stock]

step Use the oldest lots first
  say The shipment takes L-101 and L-102, the lots that expire first, off the shelf whole.
  use ship: l1, l2

step Put the rest back as a new lot
  say The 50 boxes the shipment did not need go back on the shelf as the new lot L-104.
  make ship: l4 as Lot L-104 [amount: 50 boxes, lock: Ships by end of Apr]

step Count the shelf again
  say The stock of shelf A is the sum of the lots that remain.
  pick unused [sum: Shelf A stock]
`,Xt=`// Damlのコントラクトは作られた後に変わらず、choiceを実行するとアーカイブされて、新しいコントラクトが作られる。
// 額は形を見せるための見本の値。
stock Damlのactive contract setが入れ替わる [look: zones]

pool acs as active contract set [note: 今有効なコントラクト]

item iou1 as Iou#1 in acs [amount: 100 USD, lock: ownerはAlice]
item iou2 as Iou#2 in acs [amount: 40 USD, lock: ownerはCarol]

event transfer as Transferの実行 [note: AliceからBobへ]

step 有効なコントラクト
  say active contract setには、Bankが出したIouのコントラクトが2つある。

step choiceがコントラクトをアーカイブする
  say AliceがIou#1のTransferを実行すると、Iou#1はアーカイブされて有効なコントラクトから外れる。
  use transfer: iou1

step 新しいコントラクトが作られる
  say 同じ取引で、ownerがBobのIou#3が作られる。
  make transfer: iou3 as Iou#3 [amount: 100 USD, lock: ownerはBob]

step 有効なコントラクトを数える
  say 有効なコントラクトの額を足すと、取引の前と同じ140 USDになる。
  pick unused [sum: 有効なIouの合計]
`,Zt=`// A Daml contract never changes after it is created. Exercising a choice archives it and creates a new contract.
// The amounts are sample values that show the shape.
stock The Daml active contract set changes [look: zones]

pool acs as Active contract set [note: Contracts active now]

item iou1 as Iou#1 in acs [amount: 100 USD, lock: Owner Alice]
item iou2 as Iou#2 in acs [amount: 40 USD, lock: Owner Carol]

event transfer as Exercise Transfer [note: Alice to Bob]

step The active contracts
  say The active contract set holds two Iou contracts issued by the bank.

step The choice archives a contract
  say When Alice exercises Transfer on Iou#1, Iou#1 is archived and leaves the active contracts.
  use transfer: iou1

step A new contract is created
  say In the same transaction, Iou#3 is created with Bob as the owner.
  make transfer: iou3 as Iou#3 [amount: 100 USD, lock: Owner Bob]

step Count the active contracts
  say The active contracts add up to 140 USD, the same as before the transaction.
  pick unused [sum: Active Iou total]
`,eo=`// 1回だけ使えるクーポンを2つの注文が同時に使おうとし、先に通った注文だけが使える。
// 額と日付は形を見せるための見本の値。
stock 1回だけ使えるクーポン

queue order as 注文の順番

pool valid as 使えるクーポン

rule r1 as クーポンが使える側にある
rule r2 as 期限が切れていない

item c1 as SPRING10 in valid [amount: 1,000円, lock: 4月30日まで]

event o1 as 注文#18 [note: 3,200円の注文]
event o2 as 注文#19 [note: 5,800円の注文]

step 2つの注文が届く
  say 2つの注文が、同じクーポンを指して届く。
  point o1: c1
  point o2: c1

step 順番が付く
  say 注文#18が先、注文#19が後に並ぶ。
  line order: o1, o2

step 注文#18を確かめる
  say 注文#18は2つの規則を通り、クーポンを使い切る。
  check o1
  use o1: c1

step 注文#19を確かめる
  say クーポンはもう使える側にないので、注文#19は1つ目の規則で止まって断られる。
  check o2
  fail r1: SPRING10は使用済み [stop]
  refuse o2: 二重の使用
`,no=`// Two orders try to use the same single-use coupon at once, and only the order checked first gets it.
// The amounts and dates are sample values that show the shape.
stock A coupon that works once

queue order as Order queue

pool valid as Usable coupons

rule r1 as The coupon is still usable
rule r2 as The coupon has not expired

item c1 as SPRING10 in valid [amount: 10 USD, lock: Until Apr 30]

event o1 as Order 18 [note: 32 USD order]
event o2 as Order 19 [note: 58 USD order]

step Two orders arrive
  say Both orders arrive pointing at the same coupon.
  point o1: c1
  point o2: c1

step They get an order
  say Order 18 goes first and order 19 goes second.
  line order: o1, o2

step Check order 18
  say Order 18 passes both rules and uses up the coupon.
  check o1
  use o1: c1

step Check order 19
  say The coupon is no longer usable, so order 19 stops at the first rule and is refused.
  check o2
  fail r1: SPRING10 is used [stop]
  refuse o2: Used twice
`,to=`// 出力は作った取引から出て、使った取引へ入る線になる。まだ使われていない端の出力がUTXOの集合になる。
// 額は形を見せるための見本の値。
stock 出力が取引をつなぐ [shape: chain]

pool utxo as UTXOの集合

event g as 取引a1f3 [from: earlier]
event t1 as 取引b7c2
event t2 as 取引f6a7

step 前の取引が出力を出す
  say 取引a1f3が、Aliceへの出力を2つ出す。
  make g: o1 as a1f3:0 [amount: 0.5 BTC]
  make g: o2 as a1f3:1 [amount: 0.3 BTC]

step 取引b7c2が2つを受ける
  say 取引b7c2は2つの出力を使い、Bobへの出力とお釣りの出力を出す。
  use t1: o1, o2
  make t1: o3 as b7c2:0 [amount: 0.6 BTC]
  make t1: o4 as b7c2:1 [amount: 0.19 BTC]

step Bobが使う
  say Bobは取引f6a7でb7c2:0を使い、Carolへの出力を出す。
  use t2: o3
  make t2: o5 as f6a7:0 [amount: 0.59 BTC]

step 端の出力が集合になる
  say どの取引にも入っていない端の出力が、集合の中身と1つずつ一致する。
  pick unused
`,oo=`// Each output is a line from the transaction that created it to the transaction that spent it. The open ends form the UTXO set.
// The amounts are sample values that show the shape.
stock Outputs chain transactions together [shape: chain]

pool utxo as UTXO set

event g as Tx a1f3 [from: earlier]
event t1 as Tx b7c2
event t2 as Tx f6a7

step An earlier transaction creates outputs
  say Tx a1f3 creates two outputs for Alice.
  make g: o1 as a1f3:0 [amount: 0.5 BTC]
  make g: o2 as a1f3:1 [amount: 0.3 BTC]

step Tx b7c2 takes both
  say Tx b7c2 spends both outputs and creates one for Bob and one for change.
  use t1: o1, o2
  make t1: o3 as b7c2:0 [amount: 0.6 BTC]
  make t1: o4 as b7c2:1 [amount: 0.19 BTC]

step Bob spends his output
  say Bob spends b7c2:0 in tx f6a7, which creates an output for Carol.
  use t2: o3
  make t2: o5 as f6a7:0 [amount: 0.59 BTC]

step The open ends are the set
  say The outputs no transaction has spent match the contents of the set one by one.
  pick unused
`,ao=`// UTXOの部品とDamlの部品を、同じ役どうしで1組ずつ結び、最後に違う所を2つ並べる。
pairs UTXOの部品とDamlの部品

side utxo as UTXO(Bitcoin)
side daml as Daml(Canton)

part out as 出力 in utxo
part lock as 使える条件 in utxo [note: pubkey script]
part spend as 入力として使うこと in utxo
part uset as UTXOの集合 in utxo
part urule as 使用済みの出力を断る規則 in utxo
part contract as コントラクト in daml
part party as signatoryとcontroller in daml
part exercise as 消費するchoiceの実行 in daml
part acs as active contract set in daml
part crule as 消費されたコントラクトを使えない規則 in daml

step 出力とコントラクト
  say 出力は1度だけ使え、コントラクトは作られた後に変えられずアーカイブだけができる。
  pair out = contract: 作られた後は変わらず、使うと消える

step 条件と当事者
  say 出力の条件を満たせる者がその出力を使え、Damlではcontrollerがchoiceを実行する。
  pair lock = party: 誰が動かせるかを決める

step 使うことと消費するchoice
  say 入力として使うことは、消費するchoiceの実行と同じ形で、使った物が消え新しい物が作られる。
  pair spend = exercise: 使った物は消え、同じ取引で新しい物が作られる
  example exercise: AliceのIOU -> BobのIOU

step 集合とactive contract set
  say まだ使われていない出力の集まりは、今有効なコントラクトの集まりと同じ形になる。
  pair uset = acs: 台帳で今有効な物の集まり

step 規則と規則
  say 使用済みの出力を使う取引を断る規則は、消費されたコントラクトを使えない規則と同じ形になる。
  pair urule = crule: 使い終えた物を使わせない

step 違う所1 物の中身
  say 出力は金額と条件付きのpubkey scriptを持ち、コントラクトのdataはtemplateが決める。
  differ 物の中身 [left: 金額と条件付きのpubkey script, right: templateが決めるdata, of: out]

step 違う所2 誰が状態を持つか
  say Bitcoinのfull nodeは検証したブロックチェーンを持ち、Cantonの参加者のnodeは関わるdataだけを持つ。
  differ 誰が状態を持つか [left: full nodeは検証したブロックチェーンを持つ, right: 参加者のnodeは関わる当事者のdataだけを持つ, of: uset]
`,so=`// Join the parts of UTXO and Daml that play the same role one pair at a time, then list two differences.
pairs UTXO parts and Daml parts

side utxo as UTXO (Bitcoin)
side daml as Daml (Canton)

part out as Output in utxo
part lock as Spending condition in utxo [note: pubkey script]
part spend as Spending as an input in utxo
part uset as UTXO set in utxo
part urule as Rule refusing spent outputs in utxo
part contract as Contract in daml
part party as Signatory and controller in daml
part exercise as Exercising a consuming choice in daml
part acs as Active contract set in daml
part crule as Rule refusing consumed contracts in daml

step Outputs and contracts
  say An output can be spent once, and a contract cannot change after it is created and can only be archived.
  pair out = contract: Never changes, and goes away once used

step Conditions and parties
  say Whoever meets the output's condition can spend it, and in Daml the controller exercises the choice.
  pair lock = party: Decides who can act

step Spending and consuming choices
  say Spending as an input has the same shape as exercising a consuming choice: the used thing goes away and a new one is created.
  pair spend = exercise: The used thing goes away and the same transaction creates a new one
  example exercise: Alice's IOU -> Bob's IOU

step The set and the active contract set
  say The outputs not spent yet have the same shape as the contracts active now.
  pair uset = acs: What is active on the ledger now

step Rule and rule
  say The rule refusing transactions that spend used outputs has the same shape as the rule refusing consumed contracts.
  pair urule = crule: Nothing used can be used again

step Difference 1 What a thing holds
  say An output holds an amount and a pubkey script with conditions, and a template decides the data of a contract.
  differ What a thing holds [left: An amount and a pubkey script with conditions, right: Data the template decides, of: out]

step Difference 2 Who holds the state
  say A Bitcoin full node holds the whole chain it checked, and a Canton participant node holds only the data of its parties.
  differ Who holds the state [left: A full node holds the whole chain it checked, right: A participant node holds only the data of its parties, of: uset]
`,ro=`// 表の形のデータベースと文書の形のデータベースの用語を、同じ役どうしで結ぶ。
pairs SQLとNoSQLの用語

side sql as SQL
side nosql as NoSQL

part table as 表 in sql
part row as 行 in sql
part column as 列 in sql [note: 型が決まる]
part collection as collection in nosql
part document as document in nosql
part field as field in nosql [note: 型は文書ごと]

step 表とcollection
  say どちらも同じ種類の記録を集めた物。
  pair table = collection: 同じ種類の記録の集まり

step 行とdocument
  say どちらも1件の記録。
  pair row = document: 1件の記録
  example document: 1つの行 -> 入れ子の文書

step 列とfield
  say どちらも記録の中の1つの値。
  pair column = field: 記録の中の1つの値

step 違う所 形の決まり
  say SQLは表を作る時に列の形を決め、NoSQLは文書ごとに違う欄を持てる。
  differ 形の決まり [left: 表を作る時に列の形を決める, right: 文書ごとに違う欄を持てる, of: column]
`,io=`// Join the terms of a table database and a document database that play the same role.
pairs SQL and NoSQL terms

side sql as SQL
side nosql as NoSQL

part table as Table in sql
part row as Row in sql
part column as Column in sql [note: Fixed type]
part collection as Collection in nosql
part document as Document in nosql
part field as Field in nosql [note: Type per document]

step Table and collection
  say Both gather records of the same kind.
  pair table = collection: A set of records of one kind

step Row and document
  say Both are one record.
  pair row = document: One record
  example document: A flat row -> A nested document

step Column and field
  say Both are one value inside a record.
  pair column = field: One value in a record

step Difference The shape rules
  say SQL fixes the shape of the columns when the table is made, and NoSQL lets each document have different fields.
  differ The shape rules [left: Column shapes are fixed with the table, right: Each document can have its own fields, of: column]
`,lo=`// RESTとGraphQLで、読む入口と書く入口と返す形の決め方を結ぶ。
pairs RESTとGraphQLの部品

side rest as REST
side gql as GraphQL

part resource as リソースのURL in rest [note: GET /users/42]
part verb as 書き換えのメソッド in rest [note: POST / PUT]
part shape as サーバーが返す形を決める in rest
part query as query in gql [note: user(id 42)]
part mutation as mutation in gql
part select as クライアントが欄を選ぶ in gql

step 読む入口
  say RESTはURLで読む物を指し、GraphQLはqueryで読む物を指す。
  pair resource = query: 読む物を指す

step 書く入口
  say RESTはPOSTやPUTで書き、GraphQLはmutationで書く。
  pair verb = mutation: 書き換えを頼む
  example mutation: POST /users -> createUser

step 返す形
  say 返す欄を決めるのは、RESTではサーバー、GraphQLではクライアントになる。
  pair shape = select: 返す欄の決め方

step 違う所 入口の数
  say RESTはリソースごとにURLを持ち、GraphQLは1つの入口で全てを受ける。
  differ 入口の数 [left: リソースごとにURLを持つ, right: 1つの入口で全てを受ける, of: resource]
`,co=`// Join how REST and GraphQL read, write, and decide the shape of a response.
pairs REST and GraphQL parts

side rest as REST
side gql as GraphQL

part resource as Resource URL in rest [note: GET /users/42]
part verb as Write method in rest [note: POST / PUT]
part shape as The server shapes the reply in rest
part query as Query in gql [note: user(id 42)]
part mutation as Mutation in gql
part select as The client picks the fields in gql

step Reading
  say REST names what to read with a URL, and GraphQL names it with a query.
  pair resource = query: Names what to read

step Writing
  say REST writes with POST or PUT, and GraphQL writes with a mutation.
  pair verb = mutation: Asks for a change
  example mutation: POST /users -> createUser

step The shape of the reply
  say The server decides the fields in REST, and the client decides them in GraphQL.
  pair shape = select: Who decides the fields

step Difference The number of endpoints
  say REST has a URL for each resource, and GraphQL takes everything at one endpoint.
  differ The number of endpoints [left: A URL for each resource, right: One endpoint for everything, of: resource]
`,ho=`// GitとSubversionの命令を、同じ役どうしで結び、記録する場所の違いを並べる。
pairs GitとSubversionの命令

side git as Git
side svn as Subversion

part clone as git clone in git
part commit as git commit in git
part pull as git pull in git
part checkout as svn checkout in svn
part svncommit as svn commit in svn
part update as svn update in svn

step 手元に持つ
  say どちらも、リポジトリの中身を手元に持ってくる。
  pair clone = checkout: 手元に作業の場を作る

step 変更を記録する
  say どちらも、変更を1つの記録にまとめる。
  pair commit = svncommit: 変更を1つの記録にする

step 他の人の変更を取り込む
  say どちらも、他の人が記録した変更を手元に取り込む。
  pair pull = update: 他の人の変更を取り込む

step 違う所 記録する場所
  say Gitのcommitは手元のリポジトリに記録し、Subversionのcommitはサーバーのリポジトリに記録する。
  differ 記録する場所 [left: 手元のリポジトリに記録する, right: サーバーのリポジトリに記録する, of: commit]
`,po=`// Join the Git and Subversion commands that play the same role, and show where each one records a change.
pairs Git and Subversion commands

side git as Git
side svn as Subversion

part clone as git clone in git
part commit as git commit in git
part pull as git pull in git
part checkout as svn checkout in svn
part svncommit as svn commit in svn
part update as svn update in svn

step Get a local copy
  say Both bring the contents of a repository to your machine.
  pair clone = checkout: Sets up a local working copy

step Record a change
  say Both bundle changes into one record.
  pair commit = svncommit: Turns changes into one record

step Take in other changes
  say Both bring in the changes other people recorded.
  pair pull = update: Takes in other people's changes

step Difference Where the record goes
  say A Git commit records in the local repository, and a Subversion commit records in the server repository.
  differ Where the record goes [left: Records in the local repository, right: Records in the server repository, of: commit]
`,uo=`// 靴の店のページを支える物を、上から順に積む。
layers 靴の店のページを支える物
box look as 見た目 [note: 写真と文字とボタン, icon: image]
box cart as 注文の仕組み [note: かごと支払い, color: green, icon: shopping-cart]
box data as 品物のデータ [note: 名前と値段と残り, icon: database]
box machine as 動かす機械 [note: 借りているサーバー, icon: server]
box power as 電気と回線 [note: 借りている会社が持つ, icon: globe]

about look: お客さんが見て、触る所。写真を替えても、下の仕組みは変わらない。
about cart: かごに入れた靴を覚え、代金を計算する。見た目から呼ばれ、データを読む。
about data: 1つの場所に置き、売り場にも倉庫にも同じ数を見せる。
about machine: 上の3つを動かすサーバー。人が増える夜は、自動で台数が増える。
about power: サーバーの建物が使う電気と回線。片方の建物が止まっても、もう片方で続ける。

info look 技術: Next.js, React
info look 渡し方: 押されたボタンを、注文の仕組みへ伝える。
info look 停止時: ページが開かなくなる。前に開いたページは、写しから見せる。
info cart 技術: Node.js, Stripe
info cart データ: かごの中身, 代金, 支払いの控え
info cart 停止時: 注文だけを止め、ページは見られるままにする。
info data 技術: PostgreSQL
info data データ: 靴の名前, 値段, 残りの数
info data 停止時: 写しの置き場に切り替える。30秒ほど注文を待ってもらう。
info machine 技術: Docker, Kubernetes
info machine 停止時: 止まった1台を外し、残りの台で続ける。
info power 技術: Amazon Web Services
info power 停止時: 別の建物のサーバーへ切り替える。
`,mo=`// What holds up the shoe shop's page, stacked from top to bottom.
layers What holds up the shoe shop's page
box look as Look [note: photos and buttons, icon: image]
box cart as Orders [note: cart and payment, color: green, icon: shopping-cart]
box data as Product data [note: name price and stock, icon: database]
box machine as Servers [note: rented machines, icon: server]
box power as Power and network [note: run by the hosting company, icon: globe]
about look: The part customers see and touch. Swapping a photo changes nothing below it.
about cart: Remembers the shoes in the cart and works out the price. The look calls it, and it reads the data.
about data: Kept in one place, so the shop and the warehouse see the same number.
about machine: More machines start on their own on busy evenings.
about power: If one building stops, the other keeps going.

info look Tech: Next.js, React
info look Passes on: Tells the orders layer which button was pressed.
info look If it stops: The page does not open. Pages opened before are shown from a copy.
info cart Tech: Node.js, Stripe
info cart Data: cart, price, payment receipts
info cart If it stops: Only orders stop. The page can still be read.
info data Tech: PostgreSQL
info data Data: shoe names, prices, stock
info data If it stops: Switches to the copy. Orders wait about 30 seconds.
info machine Tech: Docker, Kubernetes
info machine If it stops: Drops the stopped machine and goes on with the rest.
info power Tech: Amazon Web Services
info power If it stops: Switches to machines in another building.
`,bo=`// 通信の4つの層を手紙にたとえる。
layers 手紙にたとえた、通信の4つの層
box app as アプリの層 [note: 手紙の中身を書く, color: green, icon: mail]
box tcp as 届け方の層 [note: 番号を付けて抜けを直す, icon: clipboard-check]
box ip as 道を選ぶ層 [note: 住所を見て次へ渡す, icon: map]
box wire as 線と電波の層 [note: 光と電波で運ぶ, icon: tabler:wifi]

about app: ページを見る、メールを送る、動画を見る、などの中身を決める。
about tcp: 中身を小さく分けて番号を付ける。届かなかった番号だけ、もう一度送る。
about ip: 封筒の住所を見て、次にどの中継所へ渡すかを決める。
about wire: 家の中の電波、町の光の線、海の底の線が、信号を運ぶ。

info app 技術: HTTP, SMTP, DNS
info app 渡し方: 送りたい中身を、相手の住所と一緒に下の層へ渡す。
info app 失敗時: 「ページが開けません」と画面に出す。
info tcp 技術: TCP, UDP, QUIC
info tcp 渡し方: 分けた中身に番号を付け、順にそろえて上の層へ戻す。
info tcp 失敗時: 届いた返事がない番号だけを、もう一度送る。
info ip 技術: IPv4, IPv6
info ip 渡し方: 住所を見て、近い中継所へ1つずつ渡す。
info ip 失敗時: 混んだ道や切れた道を避けて、別の道を選ぶ。
info wire 技術: Wi-Fi, 光ファイバー, 5G
info wire 渡し方: 0と1を、光と電波の強さに変えて送る。
info wire 失敗時: 壊れた信号を捨てる。送り直しは上の層が受け持つ。
`,fo=`// The four layers of the network, told as a letter.
layers Four network layers, told as a letter
box app as Application [note: writes the letter, color: green, icon: mail]
box tcp as Transport [note: numbers pages and fixes gaps, icon: clipboard-check]
box ip as Internet [note: reads the address, icon: map]
box wire as Link [note: carries it by light and radio, icon: tabler:wifi]
about app: Decides the content, such as opening a page, sending mail, or watching a video.
about tcp: Splits the content and numbers each piece. Only the missing numbers are sent again.
about ip: Reads the address on the envelope and picks the next relay.
about wire: Radio at home, fiber in town, and cables under the sea carry the signal.

info app Tech: HTTP, SMTP, DNS
info app Passes on: Hands the content and the address to the layer below.
info app If it fails: Shows a page that says it cannot open.
info tcp Tech: TCP, UDP, QUIC
info tcp Passes on: Numbers the pieces and puts them back in order.
info tcp If it fails: Sends only the numbers that got no reply.
info ip Tech: IPv4, IPv6
info ip Passes on: Reads the address and hands it to the nearest relay.
info ip If it fails: Picks another way around busy or broken routes.
info wire Tech: Wi-Fi, Fiber, 5G
info wire Passes on: Turns 0 and 1 into light and radio.
info wire If it fails: Drops the broken signal. The layer above sends it again.
`,yo=`// 問い合わせの種類ごとに受ける係を結ぶ。
match 問い合わせをだれが受けるか
group asks as お客さんの困り事
  box late as 荷物が届かない [icon: truck, note: 月に12件]
  box wrong as 違う色が届いた [icon: package-open, note: 月に5件]
  box size as 大きさが合わない [icon: tabler:ruler-2, note: 月に31件]
  box twice as 代金を2回払った [icon: credit-card, note: 月に3件]
  box paper as 領収書が欲しい [icon: receipt, note: 月に9件]
end
group teams as 受ける係
  box ship as 配送の係 [icon: tabler:phone, note: 配送会社に聞く]
  box back as 返品の係 [icon: undo, note: 替えの靴を送る]
  box pay as お金の係 [icon: coins, note: 記録を見て返す]
end
about late: 送ってから3日たっても届かない時の問い合わせ。
about wrong: 箱に詰める時の間違い。写真を送ってもらう。
about size: いちばん多い問い合わせ。履いて外に出ていなければ替えられる。
about twice: 画面を2回押した時に起きる。片方をその日のうちに取り消す。
about paper: 注文の画面からも出せるので、やり方を知らせる。
about ship: 配送会社に電話で聞き、今どこにあるかを答える。
about back: 送り返しの送り状を作り、替えの靴を送る。
about pay: 決済のサービスの記録を見て、返金する。
step 振り分ける
  say 困り事ごとに、受ける係を決める。
  late -> ship
  wrong -> back
  size -> back
  twice -> pay
  paper -> pay
`,go=`// Connect each kind of request to the team that takes it.
match Who answers each request
group asks as Customer trouble
  box late as Parcel is late [icon: truck, note: 12 a month]
  box wrong as Wrong color arrived [icon: package-open, note: 5 a month]
  box size as Wrong size [icon: tabler:ruler-2, note: 31 a month]
  box twice as Charged twice [icon: credit-card, note: 3 a month]
  box paper as Needs a receipt [icon: receipt, note: 9 a month]
end
group teams as Team
  box ship as Shipping team [icon: tabler:phone, note: asks the carrier]
  box back as Returns team [icon: undo, note: sends a new pair]
  box pay as Payments team [icon: coins, note: checks and refunds]
end
about late: Asked when nothing arrives three days after shipping. About 12 a month.
about wrong: A packing mistake. Ask for a photo.
about size: The most common request. Shoes can be swapped if they were not worn outside.
about twice: Happens when the button is pressed twice. One charge is cancelled the same day.
about paper: The order page can print one, so tell them how.
about ship: Calls the carrier and tells the customer where the parcel is.
about back: Makes a return label and sends the new pair.
about pay: Checks the payment service's record and refunds.
step Hand out
  say Each kind of trouble goes to one team.
  late -> ship
  wrong -> back
  size -> back
  twice -> pay
  paper -> pay
`,wo=`// 料理ごとに合う飲み物を結ぶ。
match どの料理に、どの飲み物が合うか
group foods as 料理
  box fish as 焼いた魚 [icon: tabler:fish]
  box meat as 牛のステーキ [icon: tabler:meat]
  box curry as 辛いカレー [icon: tabler:pepper]
  box cake as いちごのケーキ [icon: tabler:cake]
  box nabe as とうふの鍋 [icon: tabler:soup]
  box cheese as チーズ [icon: tabler:cheese]
end
group drinks as 飲み物
  box tea as 温かい緑茶 [icon: tabler:mug]
  box wine as 赤ワイン [icon: tabler:glass-full]
  box milk as ヨーグルトの飲み物 [icon: tabler:milk]
  box black as 紅茶 [icon: tabler:teapot]
end
about fish: 塩だけで焼いた物。
about meat: 油が多い所ほど、渋い飲み物が合う。
about curry: 乳の入った飲み物が、辛さをやわらげる。
about cake: 甘いので、甘くない飲み物にする。
about nabe: 味が薄いので、香りの弱い飲み物にする。
about cheese: 塩が強い物ほど、赤ワインが合う。
about tea: 魚の油を流して、口をさっぱりさせる。
about wine: 渋さが、肉とチーズの油に合う。
about milk: 冷やして出す。
about black: 砂糖を入れずに出す。
step 合わせる
  say 油の多い料理には、渋い飲み物を合わせる。
  fish -> tea
  meat -> wine
  curry -> milk
  cake -> black
  nabe -> tea
  cheese -> wine
`,ko=`// Connect each dish to the drink that suits it.
match Which drink goes with which dish
group foods as Dish
  box fish as Grilled fish [icon: tabler:fish]
  box meat as Beef steak [icon: tabler:meat]
  box curry as Hot curry [icon: tabler:pepper]
  box cake as Strawberry cake [icon: tabler:cake]
  box nabe as Tofu hot pot [icon: tabler:soup]
  box cheese as Cheese [icon: tabler:cheese]
end
group drinks as Drink
  box tea as Hot green tea [icon: tabler:mug]
  box wine as Red wine [icon: tabler:glass-full]
  box milk as Yogurt drink [icon: tabler:milk]
  box black as Black tea [icon: tabler:teapot]
end
about fish: Grilled with salt only.
about meat: The fattier the cut, the better a dry drink suits it.
about curry: A milk drink softens the heat.
about cake: It is sweet, so pick a drink that is not.
about nabe: The taste is light, so pick a drink with a mild smell.
about cheese: The saltier the cheese, the better red wine suits it.
about tea: Washes the fish oil away.
about wine: Its dryness suits the fat in meat and cheese.
about milk: Serve it cold.
about black: Serve it without sugar.
step Pair up
  say Rich dishes go with dry drinks.
  fish -> tea
  meat -> wine
  curry -> milk
  cake -> black
  nabe -> tea
  cheese -> wine
`,vo=`// 送料が変わる範囲を、広い所から狭い所へ入れ子にする。
nest 送料が変わる範囲
box world as 外国 [amount: 2,800円, icon: globe]
box jp as 日本 [in: world, amount: 800円, icon: map]
box kanto as 関東 [in: jp, amount: 500円, icon: map]
box tokyo as 東京23区 [in: kanto, amount: 0円, color: blue, icon: building-2]
about world: 飛行機で送る。届くまで7日から10日掛かる。
about jp: 沖縄と離れた島は、さらに600円掛かる。
about kanto: 東京、神奈川、千葉、埼玉、茨城、栃木、群馬。
about tokyo: 倉庫があるので、送料は店が払う。
`,xo=`// Shipping zones nested from the widest to the smallest.
nest Where the shipping fee changes
box world as Overseas [amount: $28, icon: globe]
box jp as Japan [in: world, amount: $8, icon: map]
box kanto as Kanto [in: jp, amount: $5, icon: map]
box tokyo as Central Tokyo [in: kanto, amount: $0, color: blue, icon: building-2]
about world: Sent by air. Takes 7 to 10 days.
about jp: Okinawa and remote islands cost $6 more.
about kanto: Tokyo and the six prefectures around it.
about tokyo: The warehouse is here, so the shop pays the fee.
`,To=`// 会社の情報を見られる人の範囲を入れ子にする。
nest 会社の情報を見られる人の範囲
box all as だれでも [amount: ページと値段, icon: globe]
box staff as 働く人 [in: all, amount: 予定と連絡先, icon: user]
box team as 担当のチーム [in: staff, amount: お客さんの記録, icon: files]
box boss as 責任者2人 [in: team, amount: 給料と鍵, color: blue, icon: lock]
about all: 外の人も見てよい物。直す時は広報の人が見る。
about staff: 入社した日から見られる。辞めた日に見られなくなる。
about team: 受け持ちの人だけが見る。見た時刻が残る。
about boss: 2人がそろわないと開けられない。
`,So=`// Who can see which company information, nested.
nest Who can see company information
box all as Everyone [amount: Pages and prices, icon: globe]
box staff as Employees [in: all, amount: Schedules and contacts, icon: user]
box team as Account team [in: staff, amount: Customer records, icon: files]
box boss as Two managers [in: team, amount: Salaries and keys, color: blue, icon: lock]
about all: People outside may see these. The press team checks every change.
about staff: Open from the first day at work, and closed on the last day.
about team: Only the people in charge can look. Each look is logged.
about boss: Opens only when both managers are present.
`,Co=`// 一緒に買われた物を、回数の多さで結ぶ。
net 靴と一緒に買われる物
box shoe as 運動靴 [main, icon: tabler:shoe, note: 1か月に320足]
box sock as 靴下 [icon: tabler:sock]
box sole as 中敷き [icon: layers]
box lace as 靴ひも [icon: tabler:needle-thread]
box spray as 防水の薬 [icon: tabler:umbrella]
box brush as 靴の洗い道具 [icon: tabler:brush]
box bag as 靴の袋 [icon: package]
about shoe: 1か月に320足売れた。買う人の半分が、ほかの物も一緒に買う。
about sock: 靴といちばん一緒に買われる。3足組がよく出る。
about sole: 大きさが少し合わない時に買われる。
about lace: 色を替えて楽しむ人が買う。
about spray: 雨の多い6月に増える。
about brush: 防水の薬と一緒に買われる事が多い。
about bag: 旅行や部活で使う人が買う。
step 一緒に買われた回数を数える
  say 1か月の注文から、一緒に買われた回数を数える。
  shoe -> sock: 96回
  shoe -> sole: 58回
  shoe -> lace: 31回
  shoe -> spray: 44回
  spray -> brush: 27回
  shoe -> bag: 18回
`,Ao=`// Things bought together, joined by how often it happens.
net What sells together with shoes
box shoe as Running shoes [main, icon: tabler:shoe, note: 320 pairs a month]
box sock as Socks [icon: tabler:sock]
box sole as Insoles [icon: layers]
box lace as Laces [icon: tabler:needle-thread]
box spray as Rain spray [icon: tabler:umbrella]
box brush as Cleaning kit [icon: tabler:brush]
box bag as Shoe bag [icon: package]
about shoe: 320 pairs sold in a month. Half of the buyers add something else.
about sock: The most common extra. The three-pair pack sells well.
about sole: Bought when the size is slightly off.
about lace: Bought to change the color.
about spray: Sells more in rainy June.
about brush: Often bought with the rain spray.
about bag: Bought for travel and sports clubs.
step Count what sells together
  say Count the pairs in one month of orders.
  shoe -> sock: 96
  shoe -> sole: 58
  shoe -> lace: 31
  shoe -> spray: 44
  spray -> brush: 27
  shoe -> bag: 18
`,Do=`// 靴を返して代金を受け取るまでの手順。
steps 靴を返品して代金を受け取るまで
box apply as 返品を申し込む [note: 注文の画面から, icon: clipboard-list]
box pack as 箱に詰める [note: 届いた時の箱を使う, icon: package]
box label as 送り状を貼る [note: メールで届いた物, icon: tag]
box send as 荷物を渡す [note: 近くの店か集荷で, icon: truck]
box refund as 代金を受け取る [note: 3日以内にカードへ, icon: hand-coins, color: blue]
about apply: 注文の画面で「返品する」を押し、理由を選ぶ。届いてから14日以内に申し込む。
about pack: 靴と付いていた紙を全部入れる。箱がない時は、同じ位の大きさの箱でよい。
about label: 申し込むとメールで届く送り状を印刷して、箱の上に貼る。
about send: 近くの店に持って行くか、家まで取りに来てもらう。控えは代金が戻るまで取っておく。
about refund: 靴が店に着いてから3日以内に、払った時と同じカードへ戻る。
step 用意する
  say 申し込んでから、箱に詰めて送り状を貼る。
  apply -> pack
  pack -> label
step 送る
  say 荷物を渡すと、代金が戻る。
  label -> send
  send -> refund
`,Eo=`// The steps from returning shoes to getting the money back.
steps Return shoes and get your money back
box apply as Request a return [note: on the order page, icon: clipboard-list]
box pack as Pack the box [note: use the original box, icon: package]
box label as Attach the label [note: sent by email, icon: tag]
box send as Hand it over [note: at a store or by pickup, icon: truck]
box refund as Get the refund [note: to your card in 3 days, icon: hand-coins, color: blue]
about apply: Press Return on the order page and pick a reason. Apply within 14 days of delivery.
about pack: Put in the shoes and all the paper that came with them. Any box of a similar size will do.
about label: Print the label that arrives by email and stick it on top of the box.
about send: Take it to a nearby store or have it picked up. Keep the receipt until the refund arrives.
about refund: The money goes back to the same card within 3 days of the shoes reaching the shop.
step Get ready
  say Apply, pack the box, and attach the label.
  apply -> pack
  pack -> label
step Send
  say Hand over the parcel and the money comes back.
  label -> send
  send -> refund
`,Po=`// コーヒーを1杯いれるまでの手順。
steps おいしいコーヒーを1杯いれるまで
box water as お湯を沸かす [note: 90度まで冷ます, icon: tabler:flame]
box grind as 豆をひく [note: 1杯に15グラム, icon: tabler:grain]
box wet as 少しだけ注ぐ [note: 30秒待つ, icon: tabler:droplet]
box pour as 3回に分けて注ぐ [note: 全部で240ミリ, icon: tabler:filter]
box drink as 温めた器で飲む [note: 2分より前に, icon: tabler:coffee, color: blue]
about water: 沸いてすぐは熱すぎて苦くなる。ふたを開けて1分待つ。
about grind: ざらめ位の粗さにする。細かいと苦く、粗いと薄くなる。
about wet: 粉がふくらんで、中の空気が抜ける。ここを飛ばすと味が薄くなる。
about pour: 真ん中から外へ、円を描くように注ぐ。紙に直接かけない。
about drink: 器をお湯で温めておくと、香りが長く残る。
step 用意する
  say お湯と豆を用意する。
  water -> grind
step いれる
  say 少しだけ注いで待ち、3回に分けて注ぐ。
  grind -> wet
  wet -> pour
step 飲む
  say 香りがあるうちに飲む。
  pour -> drink
`,Ro=`// The steps for brewing one good cup of coffee.
steps Brew one good cup of coffee
box water as Boil water [note: let it cool to 90°C, icon: tabler:flame]
box grind as Grind the beans [note: 15 g per cup, icon: tabler:grain]
box wet as Pour a little [note: wait 30 seconds, icon: tabler:droplet]
box pour as Pour in 3 rounds [note: 240 ml in all, icon: tabler:filter]
box drink as Serve it warm [note: within 2 minutes, icon: tabler:coffee, color: blue]
about water: Water straight off the boil makes coffee bitter. Open the lid and wait a minute.
about grind: Aim for coarse sugar. Too fine is bitter, too coarse is weak.
about wet: The grounds swell and let the air out. Skip this and the taste is weak.
about pour: Pour in circles from the center. Do not pour on the paper.
about drink: A cup warmed with hot water keeps the smell longer.
step Get ready
  say Prepare the water and the beans.
  water -> grind
step Brew
  say Pour a little, wait, then pour in 3 rounds.
  grind -> wet
  wet -> pour
step Drink
  say Drink it while it still smells good.
  pour -> drink
`,Bo=`// 注文の画面を直す前と後の数字を並べる。
compare 注文の画面を直す前と後
column before as 直す前
column after as 直した後 [color: blue]
about 書く欄の数: 住所を郵便番号から自動で入れて、書く欄を減らした。
about 終わるまでの時間: 100人に試してもらった平均の時間。
about 途中でやめる人: かごに入れたのに買わなかった人の割合。
about 問い合わせ: 画面の使い方を聞く問い合わせの、1か月の数。
step 前と後
  row 書く欄の数: 12個, 4個
  row 終わるまでの時間: 5分, 1分
  row 途中でやめる人: 40%, 15%
  row 問い合わせ: 38件, 9件
`,Ho=`// The order page's numbers before and after a fix.
compare The order page before and after
column before as Before
column after as After [color: blue]
about Fields to fill: The address now fills in from the postcode.
about Time to finish: The average time of 100 testers.
about Gave up: Shoppers who filled the cart but did not buy.
about Questions: Requests a month asking how the page works.
step Before and after
  row Fields to fill: 12, 4
  row Time to finish: 5 min, 1 min
  row Gave up: 40%, 15%
  row Questions: 38, 9
`,Uo=`// 家を借りる場合と買う場合を左右に並べる。
compare 家を借りるか、買うか [shape: side]
column rent as 借りる [icon: tabler:key]
column buy as 買う [color: blue, icon: tabler:home]
about 最初に要るお金: 借りる時は家賃の4か月分ほど。買う時は頭金と手数料が要る。
about 毎月払うお金: 同じ広さの部屋で比べた数。買うと、直すための積み立ても要る。
about 引っ越しやすさ: 借りる時は1か月前に言えば出られる。買うと売れるまで動けない。
about 壊れた時に直す人: 借りる時は大家さんに電話する。買うと自分で頼んで払う。
about 30年後に残る物: 買うと、払い終わった家が残る。
step 比べる
  row 最初に要るお金: 40万円, 350万円
  row 毎月払うお金: 10万円, 11万円
  row 引っ越しやすさ: 1か月で動ける, 半年は掛かる
  row 壊れた時に直す人: 大家さん, 自分
  row 30年後に残る物: ない, 家が残る
`,Wo=`// Renting and buying a home, side by side.
compare Rent or buy a home [shape: side]
column rent as Rent [icon: tabler:key]
column buy as Buy [color: blue, icon: tabler:home]
about Cash up front: Renting takes about 4 months of rent. Buying takes a down payment and fees.
about Monthly cost: For the same floor space. Buying also needs savings for repairs.
about Moving out: Renters leave with one month's notice. Owners stay until the home sells.
about Who fixes it: Renters call the landlord. Owners arrange and pay for it.
about After 30 years: Owners keep a paid-off home.
step Compare
  row Cash up front: $4,000, $35,000
  row Monthly cost: $1,000, $1,100
  row Moving out: 1 month, half a year
  row Who fixes it: Landlord, You
  row After 30 years: Nothing, A home
`,Io=`// 靴の送り方4つを、行ごとに比べる。
table 靴の送り方を比べる
column mail as 普通便 [icon: mail]
column fast as 速達 [main, icon: bolt]
column parcel as 宅配便 [icon: truck]
column shop as 店で受け取る [icon: tabler:building-store]
about mail: 郵便受けに入る。急がない人向け。
about fast: いちばん早く届く。贈り物に選ぶ人が多い。
about parcel: 手渡しで届く。時間を選べる。
about shop: 駅前の店で受け取る。その場で履いて確かめられる。
about 追跡: 荷物が今どこにあるかを、番号で見られるか。
step 比べる
  row 届くまで: 3日, 1日, 2日, 当日
  row 送料: 500円, 900円, 800円, 0円
  row 追跡: いいえ, はい, はい, いいえ
  row 時間を選べる: いいえ, いいえ, はい, はい
  row 手渡し: いいえ, はい, はい, はい
`,Oo=`// Four ways to ship shoes, compared row by row.
table Ways to ship the shoes
column mail as Standard [icon: mail]
column fast as Express [main, icon: bolt]
column parcel as Courier [icon: truck]
column shop as Store pickup [icon: tabler:building-store]
about mail: Goes in the mailbox. For people who are not in a hurry.
about fast: The quickest. Many people pick it for gifts.
about parcel: Handed over in person. You can pick the time.
about shop: Collect at the store by the station and try them on there.
about Tracking: Whether you can see where the parcel is.
step Compare
  row Arrives in: 3 days, 1 day, 2 days, Today
  row Fee: $5, $9, $8, $0
  row Tracking: No, Yes, Yes, No
  row Pick the time: No, No, Yes, Yes
  row In person: No, Yes, Yes, Yes
`,Lo=`// トークンの3つの規格を、行ごとに比べる。
table トークンの3つの規格を比べる
column a as ERC-20
column b as ERC-721
column c as ERC-1155 [main]
about a: お金やポイントに使う。1枚ずつの区別はない。
about b: 1つずつ番号が付く。アートやチケットに使う。
about c: 1つのコントラクトで、お金の形も番号の形も持てる。ゲームのアイテムに向く。
about まとめて送る: 1回の取引で、いくつもの種類を送れるか。
step 比べる
  row 向く物: お金, アートとチケット, ゲームのアイテム
  row 1つずつの区別: いいえ, はい, 選べる
  row 1つのコントラクトに何種類も: いいえ, はい, はい
  row まとめて送る: いいえ, いいえ, はい
`,qo=`// Three token standards, compared row by row.
table Three token standards compared
column a as ERC-20
column b as ERC-721
column c as ERC-1155 [main]
about a: For money and points. No unit differs from another.
about b: Each token has its own number. For art and tickets.
about c: One contract holds both kinds. Suits game items.
about Send many at once: Whether one transaction can send several kinds.
step Compare
  row Good for: Money, Art and tickets, Game items
  row Each one is unique: No, Yes, You choose
  row Many kinds per contract: No, Yes, Yes
  row Send many at once: No, No, Yes
`,Fo=`// 新しい靴を売り出すまでの予定を日付に並べる。
plan 新しい運動靴を売り出すまで
scale 2027-01-01 2027-06-30
task design as 形を決める 2027-01-10 2027-02-10
task sample as 試しに作る 2027-02-05 2027-03-10
task test as 20人に履いてもらう 2027-03-10 2027-04-05
task make as 工場で作る 2027-04-05 2027-05-25
task photo as 写真を撮る 2027-04-20 2027-05-05
task page as 売り場のページを作る 2027-05-01 2027-06-05
point ok as 作ると決める at 2027-04-05
point open as 売り出す at 2027-06-15 [color: blue]
about design: 重さを200グラム以下にする。色は3つ用意する。
about sample: 工場で10足だけ作り、固さと重さを量る。
about test: 走る人と歩く人に2週間ずつ履いてもらい、痛い所を聞く。
about make: 最初は600足。大きさごとの数は、去年の売れ方で決める。
about photo: 履いた所と底の写真を、3つの色で撮る。
about page: 写真、大きさの表、履いた人の感想を載せる。
about ok: 履いてもらった結果を見て、作るかを決める日。
about open: 朝10時に売り場のページを開く。
step 今日
  say 今は工場で作っている所。
  now -> 2027-04-28
`,Mo=`// The dates until a new shoe goes on sale.
plan Until the new running shoes go on sale
scale 2027-01-01 2027-06-30
task design as Design 2027-01-10 2027-02-10
task sample as Make samples 2027-02-05 2027-03-10
task test as Try on by 20 people 2027-03-10 2027-04-05
task make as Factory run 2027-04-05 2027-05-25
task photo as Photos 2027-04-20 2027-05-05
task page as Build the page 2027-05-01 2027-06-05
point ok as Go decision at 2027-04-05
point open as On sale at 2027-06-15 [color: blue]
about design: Under 200 grams, in three colors.
about sample: The factory makes 10 pairs. Measure the firmness and the weight.
about test: Runners and walkers wear them for two weeks each and report sore spots.
about make: 600 pairs at first. Last year's sales decide how many per size.
about photo: Shots of each color, worn and from below.
about page: Photos, a size chart, and comments from the testers.
about ok: The day to decide, based on the test.
about open: The page opens at 10 in the morning.
step Today
  say The factory run is under way.
  now -> 2027-04-28
`,No=`// 新しいコントラクトを公開するまでの予定を日付に並べる。
plan 新しいコントラクトを公開するまで
scale 2027-02-01 2027-05-31
task idea as 仕様を書く 2027-02-01 2027-02-14
task code as コントラクトを書く 2027-02-15 2027-03-20
task test as テストを足す 2027-02-22 2027-03-31
task try as テストネットで動かす 2027-03-22 2027-04-11
task check as 外部監査を受ける 2027-04-05 2027-05-02
task fix as 指摘を直す 2027-04-19 2027-05-09
point stop as コードを固める日 at 2027-04-05
point open as 公開する at 2027-05-17 [color: blue]
about idea: だれが何をできるかと、お金の動きを紙に書く。
about code: 使い慣れた部品を使い、自分で書く所を減らす。
about test: わざと変な順番で呼んで、お金が減らない事を確かめる。
about try: お金の要らないチェーンで、画面までつないで動かす。
about check: 2つの会社に頼む。早めに予約する。
about fix: 直した所は、もう一度見てもらう。
about stop: この日から後は、見つかった間違いの直しだけにする。
about open: 最初の1週間は、預けられる額に上限を置く。
step 今日
  say 今はテストを足している所。
  now -> 2027-03-15
`,jo=`// The dates until a new contract is released.
plan Until the new contract is released
scale 2027-02-01 2027-05-31
task idea as Write the spec 2027-02-01 2027-02-14
task code as Write the contract 2027-02-15 2027-03-20
task test as Add tests 2027-02-22 2027-03-31
task try as Run on a testnet 2027-03-22 2027-04-11
task check as Outside audit 2027-04-05 2027-05-02
task fix as Fix the findings 2027-04-19 2027-05-09
point stop as Code freeze at 2027-04-05
point open as Release at 2027-05-17 [color: blue]
about idea: Put on paper who can do what and how the money moves.
about code: Use proven parts and write as little as possible yourself.
about test: Call it in odd orders and confirm no money is lost.
about try: Runs with the screen on a chain where money is free.
about check: Ask two firms. Book early.
about fix: Every fix is reviewed again.
about stop: After this day, only fixes for findings go in.
about open: Deposits are capped for the first week.
step Today
  say Tests are being added.
  now -> 2027-03-15
`,Jo=`// 払う代金を、足し算と引き算で見せる。
sum 払う代金の出し方
about shoe: 白い運動靴1足の値段。消費税が入っている。
about ship: 東京から大阪までの送料。1万円を超えると0円になる。
about off: 初めて買う人だけの割引。2回目からは付かない。
about total: カードに請求する金額。
step 足して引く
  say 靴の値段に送料を足し、割引を引く。
  term shoe as 靴: 8,500円 [icon: shopping-bag]
  term ship as 送料: 800円 [op: +, icon: truck]
  term off as 初めての割引: 500円 [op: −, icon: tag]
  term total as 払う代金: 8,800円 [op: =, main, icon: wallet]
`,Go=`// The price to pay, shown as adding and subtracting.
sum How the price is worked out
about shoe: The price of one pair of white running shoes, tax included.
about ship: From Tokyo to Osaka. Free when the order is over $100.
about off: For the first order only.
about total: The amount charged to the card.
step Add and subtract
  say Add shipping to the shoes, then take the discount off.
  term shoe as Shoes: $85 [icon: shopping-bag]
  term ship as Shipping: $8 [op: +, icon: truck]
  term off as First order: $5 [op: −, icon: tag]
  term total as You pay: $88 [op: =, main, icon: wallet]
`,Vo=`// 夕食の代金を3人で割る計算。
sum 夕食を3人で割る
about food: 料理と飲み物の合計。
about tax: 店で食べる時は10パーセント。
about coupon: 予約した人が持っていた券。
about people: お酒を飲まない人がいる時は、先に飲み物の分を分ける。
about each: 端数が出た時は、予約した人が払う。
step 足して引いて割る
  say 税を足し、券を引いて、3人で割る。
  term food as 料理: 12,000円 [icon: tabler:soup]
  term tax as 税: 1,200円 [op: +, icon: receipt]
  term coupon as 割引の券: 1,200円 [op: −, icon: tag]
  term people as 人数: 3人 [op: ÷, icon: user]
  term each as 1人の分: 4,000円 [op: =, main, icon: wallet]
`,zo=`// Splitting a dinner bill three ways.
sum Split a dinner bill three ways
about food: Food and drinks together.
about tax: 10 percent when you eat in.
about coupon: The coupon belonged to the person who booked.
about people: If someone did not drink, take the drinks out first.
about each: The person who booked pays any remainder.
step Add, subtract, divide
  say Add the tax, take off the coupon, and split by three.
  term food as Food: $120 [icon: tabler:soup]
  term tax as Tax: $12 [op: +, icon: receipt]
  term coupon as Coupon: $12 [op: −, icon: tag]
  term people as People: 3 [op: ÷, icon: user]
  term each as Each pays: $40 [op: =, main, icon: wallet]
`,_o=`// 残りの数が足りているかを目盛りで見せる。
scale 白い運動靴の残り [unit: 足]
range 0 100
band 足りない: 0 20 [color: rose]
band ちょうどよい: 20 70 [color: green]
band 多すぎる: 70 100 [color: amber]
about 足りない: 20足を切ったら、その日のうちに工場へ頼む。届くまで2週間掛かる。
about ちょうどよい: 2週間で売れる数を、いつも置いておく。
about 多すぎる: 倉庫の場所を取るので、割引にして減らす。
step 今の数
  say 今は12足で、足りない。
  set now: 12
`,Qo=`// Whether the stock is enough, shown on a scale.
scale White running shoes in stock [unit: pairs]
range 0 100
band Too few: 0 20 [color: rose]
band Just right: 20 70 [color: green]
band Too many: 70 100 [color: amber]
about Too few: Under 20 pairs, order from the factory that day. Delivery takes two weeks.
about Just right: Always keep enough to sell for two weeks.
about Too many: They take up space, so sell them at a discount.
step Now
  say 12 pairs are left. That is too few.
  set now: 12
`,Yo=`// 寝た時間が足りているかを目盛りで見せる。
scale 昨日の夜に寝た時間 [unit: 時間]
range 3 12
band 足りない: 3 6 [color: rose]
band ちょうどよい: 6 9 [color: green]
band 寝すぎ: 9 12 [color: amber]
about 足りない: 続くと、昼に眠くなり、間違いが増える。
about ちょうどよい: 朝に目覚ましより前に起きられれば、足りている。
about 寝すぎ: 休みの日だけ長く寝ると、月曜の朝がつらくなる。
step 今の数
  say 昨日は5時間で、足りない。
  set now: 5
`,Ko=`// Whether last night's sleep was enough, shown on a scale.
scale Hours slept last night [unit: hours]
range 3 12
band Too little: 3 6 [color: rose]
band Just right: 6 9 [color: green]
band Too much: 9 12 [color: amber]
about Too little: After a few nights you get sleepy at noon and make more mistakes.
about Just right: If you wake before the alarm, it is enough.
about Too much: Sleeping late only on days off makes Monday morning hard.
step Now
  say 5 hours last night. That is too little.
  set now: 5
`,$o=`// 先月の店の数字を4つのカードで見せる。
stat 先月の靴の店
about sales: 送料を除いた、靴とほかの品物の代金の合計。
about orders: 取り消された注文は入れていない。
about back: 大きさが合わない物が28件で、いちばん多い。
about wait: 注文を受けた日から、家に届いた日までの平均。
step まとめる
  say 売上は先月より2割増えた。
  metric sales as 売上: 728万円 [main, note: 前の月より20%増えた, past: 480 510 498 562 607 728, icon: banknote]
  metric orders as 注文: 827件 [note: 前の月より96件増えた, past: 590 640 612 688 731 827, icon: clipboard-list]
  metric back as 返品: 41件 [note: 前の月より6件減った, past: 38 44 41 52 47 41, icon: undo]
  metric wait as 届くまで: 3.2日 [note: 前の月と同じ, past: 4.1 3.8 3.9 3.4 3.2 3.2, icon: truck]
`,Xo=`// Last month's shop figures on four cards.
stat The shoe shop last month
about sales: Shoes and other items, without shipping.
about orders: Cancelled orders are not counted.
about back: 28 were the wrong size, the most common reason.
about wait: The average from order to delivery.
step Sum up
  say Sales grew 20 percent from the month before.
  metric sales as Sales: $72,800 [main, note: 20% more than last month, past: 480 510 498 562 607 728, icon: banknote]
  metric orders as Orders: 827 [note: 96 more than last month, past: 590 640 612 688 731 827, icon: clipboard-list]
  metric back as Returns: 41 [note: 6 fewer than last month, past: 38 44 41 52 47 41, icon: undo]
  metric wait as Delivery: 3.2 days [note: same as last month, past: 4.1 3.8 3.9 3.4 3.2 3.2, icon: truck]
`,Zo=`// 今月のページの数字を6つのカードで見せる。
stat 今月のサイトの数字
about visit: 同じ人が2回来ても、1人と数える。
about read: 最後まで読んだ人の割合。長い記事ほど下がる。
about speed: ページが見えるまでの時間。2秒を超えると帰る人が増える。
about error: 開けなかった回数。先月の夜に1回、機械が止まった。
about mail: 新しい記事を知らせるメールに登録した人。
about cost: 機械と名前の代金の合計。
step まとめる
  say 来た人は増え、待つ時間は短くなった。
  metric visit as 来た人: 18,420人 [main, note: 先月より12%増えた, icon: user]
  metric read as 最後まで読んだ人: 46% [note: 先月より3%増えた, icon: doc]
  metric speed as 見えるまで: 1.4秒 [note: 先月より0.6秒早い, icon: bolt]
  metric error as 開けなかった: 7回 [note: 先月より21回減った, icon: x]
  metric mail as メールの登録: 312人 [note: 先月より40人増えた, icon: mail]
  metric cost as 掛かったお金: 2,900円 [note: 先月と同じ, icon: yen]
`,ea=`// This month's page figures on six cards.
stat This month on the site
about visit: Someone who comes twice counts once.
about read: The share who read to the end. Longer posts score lower.
about speed: How long until the page shows. People leave after 2 seconds.
about error: Times the page did not open. The machine stopped once one night last month.
about mail: People who get an email about new posts.
about cost: The machine and the domain name together.
step Sum up
  say More visitors, and a shorter wait.
  metric visit as Visitors: 18,420 [main, note: 12% more than last month, icon: user]
  metric read as Read to the end: 46% [note: 3% more than last month, icon: doc]
  metric speed as Page shows in: 1.4 s [note: 0.6 s faster, icon: bolt]
  metric error as Failed to open: 7 [note: 21 fewer than last month, icon: x]
  metric mail as Subscribers: 312 [note: 40 more than last month, icon: mail]
  metric cost as Cost: $29 [note: same as last month, icon: coins]
`,na=`// 靴の品番を、意味ごとに分けて読む。
parts 靴の品番の読み方
code RN-240-W-26
about 種類: 靴の種類。RNは走る靴、WKは歩く靴、KDは子ども靴。
about 大きさ: ミリの長さを10で割らずに書く。240は24cm。
about 色: 色の頭の字。Wは白、Bは黒、Nは紺。
about 作った年: 西暦の下の2けた。26は2026年。
step 分ける
  part 1-2 as 種類: 走る靴 [icon: tag]
  part 4-6 as 大きさ: 24cm [icon: layers]
  part 8-8 as 色: 白 [icon: image]
  part 10-11 as 作った年: 2026年 [icon: calendar]
`,ta=`// Read the number on a shoe tag, part by part.
parts How to read a shoe tag
code RN-240-W-26
about Type: RN is running, WK is walking, and KD is kids.
about Size: The length in millimeters. 240 is 24 cm.
about Color: The first letter. W is white, B is black, and N is navy.
about Year: The last two digits. 26 means 2026.
step Split
  part 1-2 as Type: Running [icon: tag]
  part 4-6 as Size: 24 cm [icon: layers]
  part 8-8 as Color: White [icon: image]
  part 10-11 as Year: 2026 [icon: calendar]
`,oa=`// IPアドレスを、意味ごとに分けて読む。
parts IPアドレスの読み方
code 192.168.10.25/24
about プライベート: 192.168で始まるアドレスは、家や会社の中だけで使う。外からは見えない。
about ネットワーク: 同じネットワークの端末は、ここまでが同じ。直接話せる。
about 端末: ネットワークの中の何番目か。1から254まで使える。
about 長さ: 前から24ビットまでがネットワークを表す、という印。
step 分ける
  part 1-7 as プライベート: 家か会社の中 [icon: tabler:home]
  part 9-10 as ネットワーク: 10番 [icon: map]
  part 12-13 as 端末: 25番 [icon: laptop]
  part 15-16 as 長さ: 前から24ビット [icon: tag]
`,aa=`// Read an IP address, part by part.
parts How to read an IP address
code 192.168.10.25/24
about Private: Addresses starting with 192.168 work only at home or in the office. They cannot be seen from outside.
about Network: Devices on the same network share everything up to here and talk directly.
about Device: Which device on the network. 1 to 254 can be used.
about Length: The first 24 bits stand for the network.
step Split
  part 1-7 as Private: Home or office [icon: tabler:home]
  part 9-10 as Network: No. 10 [icon: map]
  part 12-13 as Device: No. 25 [icon: laptop]
  part 15-16 as Length: 24 bits [icon: tag]
`,sa=`// よく売れた靴を横の棒で比べる。
chart 靴ごとに売れた数 [shape: bar, unit: 足]
item run as 走る靴 [color: green]
item walk as 歩く靴
item kids as 子ども靴
item rain as 雨の靴
item leather as 革靴
about run: 新しい色が出たので、前の月より80足増えた。
about walk: いつもと同じ位の数。60代の人がよく買う。
about kids: 新学期の前なので、前の月より多い。
about rain: 雨が少なく、あまり動かなかった。
about leather: 高い靴なので数は少ないが、代金では2番目になる。
step 比べる
  say 走る靴がいちばん売れた。
  set run: 320
  set walk: 210
  set kids: 145
  set rain: 90
  set leather: 62
`,ra=`// Best-selling shoes compared with sideways bars.
chart Shoes sold by type [shape: bar, unit: pairs]
item run as Running [color: green]
item walk as Walking
item kids as Kids
item rain as Rain
item leather as Leather
about run: A new color came out, so 80 more pairs sold than the month before.
about walk: About the same as always. Popular with people in their 60s.
about kids: More than last month, just before the new school term.
about rain: It rained little, so few were sold.
about leather: Few pairs, but second in sales because of the price.
step Compare
  say Running shoes sold the most.
  set run: 320
  set walk: 210
  set kids: 145
  set rain: 90
  set leather: 62
`,ia=`// 会員の数の5年の動きを折れ線で見せる。
chart 会員の数 [shape: line, unit: 人]
item n as 会員
step 2021年
  say 2021年の終わりの数。
  set n: 1200
step 2022年
  say 2022年の終わりの数。
  set n: 3400
step 2023年
  say 2023年の終わりの数。
  set n: 5200
step 2024年
  say 2024年の終わりの数。
  set n: 9800
step 2025年
  say 2025年の終わりの数。
  set n: 15600
`,la=`// Five years of member numbers as a line.
chart Members [shape: line, unit: people]
item n as Members
step 2021
  say The number at the end of 2021.
  set n: 1200
step 2022
  say The number at the end of 2022.
  set n: 3400
step 2023
  say The number at the end of 2023.
  set n: 5200
step 2024
  say The number at the end of 2024.
  set n: 9800
step 2025
  say The number at the end of 2025.
  set n: 15600
`,ca=`// 何で見ているかの割合を、年ごとの輪で比べる。
chart 何で見ているかの移り変わり [shape: donut]
item phone as スマホ
item pc as パソコン
item tab as タブレット
item tv as テレビ
about tv: 大きな画面で動画を見る人が増えた。
step 2018年
  say 2018年の割合。
  set phone: 48
  set pc: 41
  set tab: 9
  set tv: 2
step 2022年
  say 2022年の割合。
  set phone: 63
  set pc: 26
  set tab: 7
  set tv: 4
step 2026年
  say 2026年の割合。
  set phone: 71
  set pc: 16
  set tab: 5
  set tv: 8
`,ha=`// What people watch on, compared as one ring per year.
chart What people watch on, over the years [shape: donut]
item phone as Phone
item pc as Computer
item tab as Tablet
item tv as TV
about tv: More people watch videos on a big screen.
step 2018
  say The share in 2018.
  set phone: 48
  set pc: 41
  set tab: 9
  set tv: 2
step 2022
  say The share in 2022.
  set phone: 63
  set pc: 26
  set tab: 7
  set tv: 4
step 2026
  say The share in 2026.
  set phone: 71
  set pc: 16
  set tab: 5
  set tv: 8
`,pa=`// 見た人が買うまでに減る数を、上から細くなる形で見せる。
chart 見た人が買うまでに減る数 [shape: funnel, unit: 人]
item visit as 売り場を見た [color: blue]
item shoe as 靴のページを開いた
item cart as かごに入れた
item buy as 買った [color: green]
about visit: 1日に売り場へ来た人の数。
about shoe: 写真か名前を押して、靴のページまで来た人。
about cart: 大きさと色を選んで、かごに入れた人。ここまでで大きく減る。
about buy: 支払いまで終えた人。かごに入れた人の3人に1人。
step 来た人
  say 1日に8,400人が売り場へ来た。
  set visit: 8400
step 開いた人
  say そのうち3,600人が靴のページを開いた。
  set shoe: 3600
step 入れた人
  say 840人がかごに入れた。
  set cart: 840
step 買った人
  say 280人が買った。
  set buy: 280
`,da=`// How many visitors stay until they buy, as a narrowing shape.
chart From visit to purchase [shape: funnel, unit: people]
item visit as Saw the shop [color: blue]
item shoe as Opened a shoe page
item cart as Added to cart
item buy as Bought [color: green]
about visit: People who came to the shop in a day.
about shoe: People who pressed a photo or a name.
about cart: People who picked a size and a color. The biggest drop is here.
about buy: People who paid. One in three of those with a cart.
step Visits
  say 8,400 people came in a day.
  set visit: 8400
step Opened
  say 3,600 of them opened a shoe page.
  set shoe: 3600
step Added
  say 840 people added a pair to the cart.
  set cart: 840
step Bought
  say 280 people bought.
  set buy: 280
`,ua=`// 売上から残るお金までを、引いていく順に見せる。
chart 売上から残るお金 [shape: waterfall, unit: 万円]
item sales as 売上 [color: blue, icon: tabler:building-store]
item buy as 仕入れ [icon: tabler:package]
item ship as 送料 [icon: tabler:truck]
item pay as 人の給料 [icon: tabler:users]
item ad as 広告 [icon: tabler:speakerphone]
item left as 残り [color: green, icon: tabler:pig-money]
about sales: 先月に靴とほかの品物で受け取った代金。
about buy: 売れた靴を工場から買った時の代金。
about ship: お客さんへ送る分と、返品で戻る分。
about pay: 店の2人と、手伝いの1人の分。
about ad: 検索の画面に出す広告の代金。
about left: 次の月の仕入れと、貯めておく分に回す。
step 引いていく
  say 728万円の売上から、154万円が残る。
  set sales: 728
  set buy: -380
  set ship: -84
  set pay: -70
  set ad: -40
  set left: 154
`,ma=`// From sales to what is left, one cost at a time.
chart What is left of the sales, in $1000s [shape: waterfall]
item sales as Sales [color: blue, icon: tabler:building-store]
item buy as Stock [icon: tabler:package]
item ship as Shipping [icon: tabler:truck]
item pay as Wages [icon: tabler:users]
item ad as Ads [icon: tabler:speakerphone]
item left as Left over [color: green, icon: tabler:pig-money]
about sales: Money received for shoes and other items last month.
about buy: What the shop paid the factory for the shoes it sold.
about ship: Parcels to customers and returns.
about pay: Two shop staff and one helper.
about ad: Ads on the search page.
about left: Goes to next month's stock and to savings.
step Take away
  say Of 728 in sales, 154 is left.
  set sales: 728
  set buy: -380
  set ship: -84
  set pay: -70
  set ad: -40
  set left: 154
`,ba=`// 100人が何で払ったかを、人の形を並べて見せる。
chart 100人が何で払ったか [shape: dots, unit-label: 人, mark: person]
item card as カード [color: blue]
item phone as スマホの支払い
item store as コンビニ
item bank as 銀行の振り込み
about card: 100人のうち58人。分けて払う人もここに入る。
about phone: 20代と30代に多い。
about store: 夜に頼んで、次の日に払う人が使う。
about bank: 会社で買う人が使う。
step 数える
  say カードで払う人が半分より多い。
  set card: 58
  set phone: 24
  set store: 13
  set bank: 5
`,fa=`// How 100 people paid, one figure per person.
chart How 100 people paid [shape: dots, unit-label: people, mark: person]
item card as Card [color: blue]
item phone as Phone
item store as Store
item bank as Bank transfer
about card: 58 of 100. Includes paying in parts.
about phone: Common among people in their 20s and 30s.
about store: For people who order at night and pay the next day.
about bank: For people buying for a company.
step Count
  say More than half pay by card.
  set card: 58
  set phone: 24
  set store: 13
  set bank: 5
`,ya=`// 100件の注文が、どこへ何件分かれたか。
sankey 100件の注文がどうなったか
box all as 注文 [icon: tabler:shopping-cart]
box done as そのまま届いた [color: green, icon: tabler:circle-check]
box swap as 大きさを替えた [icon: tabler:refresh]
box back as 返品した [icon: tabler:arrow-back-up]
box stop as 取り消した [color: rose, icon: tabler:circle-x]
about all: 先月の注文を100件にならした数。
about done: 1回で届いて、そのまま使われている。
about swap: 大きさが合わず、替えの靴を送った。送り直しに1件800円掛かる。
about back: 靴を返してもらい、代金を返した。
about stop: 支払いが済まなかったか、お客さんがやめた。
step 分ける
  say 100件のうち82件は、そのまま届いた。
  all -> done: 82件
  all -> swap: 9件
  all -> back: 5件
  all -> stop: 4件
`,ga=`// Where 100 orders ended up.
sankey What happened to 100 orders
box all as Orders [icon: tabler:shopping-cart]
box done as Delivered [color: green, icon: tabler:circle-check]
box swap as Size swapped [icon: tabler:refresh]
box back as Returned [icon: tabler:arrow-back-up]
box stop as Cancelled [color: rose, icon: tabler:circle-x]
about all: Last month's orders scaled to 100.
about done: Arrived once and still in use.
about swap: The size was wrong, so a new pair was sent. Each one costs $8.
about back: The shoes came back and the money was refunded.
about stop: The payment failed or the customer changed their mind.
step Split
  say 82 of 100 were simply delivered.
  all -> done: 82
  all -> swap: 9
  all -> back: 5
  all -> stop: 4
`,wa=`// 注文が多い曜日と時間を、色の濃さで見せる。
heat 注文が多い曜日と時間
column mon as 月
column tue as 火
column wed as 水
column thu as 木
column fri as 金
column sat as 土
column sun as 日
row morning as 朝
row noon as 昼
row evening as 夕方
row night as 夜
about night: 仕事や学校が終わってから見る人が多い。
about sat: 昼から夜まで、ずっと多い。
about morning: 通勤の電車の中で見る人がいる。
step 数える
  say 土曜の夜がいちばん多い。
  set morning.mon: 8
  set morning.tue: 7
  set morning.wed: 9
  set morning.thu: 7
  set morning.fri: 11
  set morning.sat: 19
  set morning.sun: 20
  set noon.mon: 13
  set noon.tue: 10
  set noon.wed: 14
  set noon.thu: 16
  set noon.fri: 17
  set noon.sat: 31
  set noon.sun: 28
  set evening.mon: 20
  set evening.tue: 19
  set evening.wed: 17
  set evening.thu: 23
  set evening.fri: 25
  set evening.sat: 37
  set evening.sun: 30
  set night.mon: 32
  set night.tue: 30
  set night.wed: 33
  set night.thu: 31
  set night.fri: 37
  set night.sat: 57
  set night.sun: 41
`,ka=`// When orders come in, shown by depth of color.
heat When orders come in
column mon as Mon
column tue as Tue
column wed as Wed
column thu as Thu
column fri as Fri
column sat as Sat
column sun as Sun
row morning as Morning
row noon as Noon
row evening as Evening
row night as Night
about night: Many people look after work or school.
about sat: Busy from noon until night.
about morning: Some people look on the train.
step Count
  say Saturday night is the busiest.
  set morning.mon: 8
  set morning.tue: 7
  set morning.wed: 9
  set morning.thu: 7
  set morning.fri: 11
  set morning.sat: 19
  set morning.sun: 20
  set noon.mon: 13
  set noon.tue: 10
  set noon.wed: 14
  set noon.thu: 16
  set noon.fri: 17
  set noon.sat: 31
  set noon.sun: 28
  set evening.mon: 20
  set evening.tue: 19
  set evening.wed: 17
  set evening.thu: 23
  set evening.fri: 25
  set evening.sat: 37
  set evening.sun: 30
  set night.mon: 32
  set night.tue: 30
  set night.wed: 33
  set night.thu: 31
  set night.fri: 37
  set night.sat: 57
  set night.sun: 41
`,va=`// よく売れた靴を縦の棒で比べる。
chart 先月よく売れた靴 [shape: column, unit: 足]
item run as 走る靴 [color: green]
item walk as 歩く靴
item kids as 子ども靴
item rain as 雨の靴
item leather as 革靴
about run: 新しい色が出たので、前の月より80足増えた。
about walk: いつもと同じ位の数。60代の人がよく買う。
about kids: 新学期の前なので、前の月より多い。
about rain: 雨が少なく、あまり動かなかった。
about leather: 高い靴なので数は少ないが、代金では2番目になる。
step 比べる
  say 走る靴がいちばん売れた。
  set run: 320
  set walk: 210
  set kids: 145
  set rain: 90
  set leather: 62
`,xa=`// Best-selling shoes compared with upright bars.
chart Best-selling shoes last month [shape: column, unit: pairs]
item run as Running [color: green]
item walk as Walking
item kids as Kids
item rain as Rain
item leather as Leather
about run: A new color came out, so 80 more pairs sold than the month before.
about walk: About the same as always. Popular with people in their 60s.
about kids: More than last month, just before the new school term.
about rain: It rained little, so few were sold.
about leather: Few pairs, but second in sales because of the price.
step Compare
  say Running shoes sold the most.
  set run: 320
  set walk: 210
  set kids: 145
  set rain: 90
  set leather: 62
`,e={"purchase-shoes":{ja:c,en:h},"purchase-standard":{ja:p,en:d},"purchase-quantity":{ja:u,en:m},"purchase-retry":{ja:b,en:f},api:{ja:L,en:q},retry:{ja:$,en:X},intro:{ja:o,en:a},oauth:{ja:s,en:r},ccip:{ja:i,en:l},wallet:{ja:se,en:re},bridge:{ja:ie,en:le},order:{ja:_,en:Q},rebase:{ja:Y,en:K},merge:{ja:J,en:G},finality:{ja:N,en:j},withdraw:{ja:ce,en:he},"release-plan":{ja:pe,en:de},merkle:{ja:V,en:z},auction:{ja:F,en:M},"tx-block":{ja:Z,en:ee},"canton-network":{ja:ne,en:te},"canton-checks":{ja:oe,en:ae},swap:{ja:y,en:g},"swap-revert":{ja:w,en:k},"swap-two-hops":{ja:v,en:x},"swap-retry":{ja:T,en:S},"vault-proxy":{ja:C,en:A},aggregator:{ja:D,en:E},"os-share":{ja:P,en:R},tickets:{ja:B,en:H},"login-check":{ja:U,en:W},"login-all-paths":{ja:I,en:O},shop:{ja:ue,en:me},video:{ja:be,en:fe},"tx-status":{ja:ye,en:ge},subscription:{ja:we,en:ke},"support-ticket":{ja:ve,en:xe},hotfix:{ja:Te,en:Se},squash:{ja:Ce,en:Ae},"shop-opening":{ja:De,en:Ee},tournament:{ja:Pe,en:Re},sitemap:{ja:Be,en:He},"org-chart":{ja:Ue,en:We},"hd-wallet":{ja:Ie,en:Oe},clinic:{ja:Le,en:qe},kanban:{ja:Fe,en:Me},"release-flow":{ja:Ne,en:je},"contract-audit":{ja:Je,en:Ge},"rollup-batch":{ja:Ve,en:ze},"l2-finality":{ja:_e,en:Qe},"web-request":{ja:Ye,en:Ke},"video-publish":{ja:$e,en:Xe},"checkout-lanes":{ja:Ze,en},"stock-reserve":{ja:nn,en:tn},multisig:{ja:on,en:an},"reply-ways":{ja:sn,en:rn},"gas-fee":{ja:ln,en:cn},"staking-rewards":{ja:hn,en:pn},"shop-funnel":{ja:dn,en:un},"wallet-onboarding":{ja:mn,en:bn},"bakery-sales":{ja:fn,en:yn},"approve-deposit":{ja:gn,en:wn},"return-check":{ja:kn,en:vn},"eth-slot":{ja:xn,en:Tn},sprint:{ja:Sn,en:Cn},pdca:{ja:An,en:Dn},restake:{ja:En,en:Pn},"focus-clock":{ja:Rn,en:Bn},"farm-year":{ja:Hn,en:Un},"budget-app":{ja:Wn,en:In},"trip-plan":{ja:On,en:Ln},"dao-proposal":{ja:qn,en:Fn},"wallet-ux":{ja:Mn,en:Nn},"order-total":{ja:jn,en:Jn},"library-loan":{ja:Gn,en:Vn},"nft-sale":{ja:zn,en:_n},"token-transfer":{ja:Qn,en:Yn},"task-priority":{ja:Kn,en:$n},"risk-matrix":{ja:Xn,en:Zn},"feature-scores":{ja:et,en:nt},"token-listing":{ja:tt,en:ot},"chain-choice":{ja:at,en:st},"wallet-usage":{ja:rt,en:it},"l2-chains":{ja:lt,en:ct},hobbies:{ja:ht,en:pt},skills:{ja:dt,en:ut},"token-allocation":{ja:kt,en:vt},"fee-split":{ja:xt,en:Tt},salary:{ja:St,en:Ct},revenue:{ja:At,en:Dt},"day-hours":{ja:Et,en:Pt},"phone-storage":{ja:qt,en:Ft},"device-dots":{ja:mt,en:bt},"wallet-dots":{ja:ft,en:yt},"photo-delivery":{ja:gt,en:wt},"transfer-check":{ja:Mt,en:Nt},"signup-check":{ja:jt,en:Jt},"refund-check":{ja:Gt,en:Vt},"airdrop-check":{ja:zt,en:_t},"note-transfer":{ja:Rt,en:Bt},"book-club":{ja:Ht,en:Ut},"cafe-points":{ja:Wt,en:It},"nft-escrow":{ja:Ot,en:Lt},"utxo-set":{ja:Qt,en:Yt},"warehouse-lots":{ja:Kt,en:$t},"daml-acs":{ja:Xt,en:Zt},"coupon-double":{ja:eo,en:no},"utxo-chain":{ja:to,en:oo},"utxo-daml":{ja:ao,en:so},"sql-nosql":{ja:ro,en:io},"rest-graphql":{ja:lo,en:co},"git-svn":{ja:ho,en:po},"page-layers":{ja:uo,en:mo},"net-layers":{ja:bo,en:fo},"ask-match":{ja:yo,en:go},"drink-match":{ja:wo,en:ko},"fee-nest":{ja:vo,en:xo},"secret-nest":{ja:To,en:So},"buy-net":{ja:Co,en:Ao},"return-steps":{ja:Do,en:Eo},"coffee-steps":{ja:Po,en:Ro},"cart-compare":{ja:Bo,en:Ho},"rent-compare":{ja:Uo,en:Wo},"ship-table":{ja:Io,en:Oo},"token-table":{ja:Lo,en:qo},"launch-plan":{ja:Fo,en:Mo},"chain-plan":{ja:No,en:jo},"price-sum":{ja:Jo,en:Go},"bill-sum":{ja:Vo,en:zo},"stock-scale":{ja:_o,en:Qo},"sleep-scale":{ja:Yo,en:Ko},"month-stat":{ja:$o,en:Xo},"site-stat":{ja:Zo,en:ea},"code-parts":{ja:na,en:ta},"ip-parts":{ja:oa,en:aa},"sales-bar":{ja:sa,en:ra},"member-line":{ja:ia,en:la},"device-donut":{ja:ca,en:ha},"buy-funnel":{ja:pa,en:da},"profit-waterfall":{ja:ua,en:ma},"pay-dots":{ja:ba,en:fa},"return-sankey":{ja:ya,en:ga},"busy-heat":{ja:wa,en:ka},"sales-column":{ja:va,en:xa}};async function Ta(n){return await Promise.all(Object.values(e).flatMap(t=>Object.values(t).map(n))),e}export{e as LATER_EXAMPLES,Ta as withReadings};

const WORDS = {
  yen: {
    ja: "{0}円",
    en: "{0} JPY",
  },
  taxIncluded: {
    ja: " / {0}・税込み",
    en: " / {0}, tax included",
  },
  quantityLimit: {
    ja: "最大{0}",
    en: "Up to {0}",
  },
  decreaseQuantity: {
    ja: "数量を{0}減らす",
    en: "Decrease quantity by {0}",
  },
  increaseQuantity: {
    ja: "数量を{0}増やす",
    en: "Increase quantity by {0}",
  },
  currency: {
    ja: "円",
    en: "JPY",
  },
  transferIdle: {
    ja: "条件を変えると購入に関わるやり取りがここに現れます。",
    en: "Change the terms to see how the parties communicate.",
  },
  sendChanges: {
    ja: "数量・配送の変更を伝える",
    en: "Send quantity and delivery changes",
  },
  requestTotal: {
    ja: "新しい合計を問い合わせる",
    en: "Request a new total",
  },
  returnQuote: {
    ja: "再計算した購入条件を返す",
    en: "Return the updated quote",
  },
  showTotal: {
    ja: "最新の合計を提示する",
    en: "Show the latest total",
  },
  approveQuote: {
    ja: "この購入条件を承認する",
    en: "Approve these purchase terms",
  },
  requestPermit: {
    ja: "支払いの委任を要求",
    en: "Request payment authorization",
  },
  returnToken: {
    ja: "上限付きトークンを返す",
    en: "Return a limited token",
  },
  sendToken: {
    ja: "トークンを渡す",
    en: "Pass the token",
  },
  requestCharge: {
    ja: "決済を要求",
    en: "Request the charge",
  },
  returnDecline: {
    ja: "決済の拒否を返す",
    en: "Return the payment refusal",
  },
  returnSuccess: {
    ja: "決済の成功を返す",
    en: "Return payment success",
  },
  returnOrder: {
    ja: "成立した注文を返す",
    en: "Return the completed order",
  },
  notifyOrder: {
    ja: "注文成立を知らせる",
    en: "Notify the buyer of the order",
  },
  requestExistingOrder: {
    ja: "同じ購入の結果を問い合わせる",
    en: "Check this purchase's result",
  },
  returnExistingOrder: {
    ja: "既存の注文を返す",
    en: "Return the existing order",
  },
  buyerApproved: {
    ja: "あなたが承認したのは{0}・{1}です。予算を増やしても、承認した金額が自動で増えるわけではありません。",
    en: "You approved {0} with {1}. Raising the budget does not raise the approved amount.",
  },
  buyerBudget: {
    ja: "あなたの予算は{0}です。予算内でも、購入条件を確認して承認するまでは購入を進めません。",
    en: "Your budget is {0}. Even within budget, the purchase waits for your approval.",
  },
  agentNoResponse: {
    ja: "店からの応答が届いていません。新しい購入を送るのではなく、同じ購入の状態を確認します。",
    en: "The seller's reply did not arrive. Check this purchase before trying another.",
  },
  agentChecking: {
    ja: "同じ購入の最新状態を販売事業者に問い合わせています。追加の決済は行いません。",
    en: "Asking the seller for the current status of this purchase. No additional payment is made.",
  },
  agentOrderSeen: {
    ja: "店が返した注文を購入者へ伝えました。注文の確認と配送の完了は別です。",
    en: "The buyer received the seller's order confirmation. Delivery is a separate step.",
  },
  agentSending: {
    ja: "数量や配送の変更を販売事業者へ伝えています。販売事業者の新しい返答を待ち、手元の古い金額で確定しません。",
    en: "The seller has the quantity or delivery change. Wait for a new quote before confirming.",
  },
  agentOverBudget: {
    ja: "返された合計が予算を超えているため、購入の完了を要求しません。条件の変更を待っています。",
    en: "The quoted total exceeds the budget. The agent waits for the terms to change.",
  },
  agentCanPrepare: {
    ja: "最新の購入条件が承認されています。この購入に使う支払い情報を用意できます。",
    en: "The latest quote is approved. The agent can prepare payment for this purchase.",
  },
  agentAwaiting: {
    ja: "販売事業者が返した最新の購入内容を示し、購入者の承認を待っています。",
    en: "The agent shows the seller's latest quote and waits for the buyer to approve it.",
  },
  sellerHasOrder: {
    ja: "店側では{0}の注文が1件成立しています。エージェントへ応答が届いたかどうかとは別の状態です。",
    en: "The seller has one order for {0}. The agent might not have received the reply.",
  },
  sellerCalculating: {
    ja: "変更を受けて販売条件を計算し直しています。この例では商品{0}×数量に、選んだ配送方法の送料を加えます。",
    en: "The seller is recalculating the quote. It adds the chosen delivery fee to {0} per item.",
  },
  sellerQuote: {
    ja: "商品と配送方法を確認し、合計{0}を返しています。正式な購入内容を計算するのは販売事業者です。",
    en: "The seller checked the items and delivery method and returned a total of {0}.",
  },
  processorToken: {
    ja: "今回の購入・{0}・上限{1}という条件で支払いを扱います。トークンの発行と決済の成功は別です。",
    en: "The payment covers this purchase at {0}, up to {1}. Issuing a token does not mean the charge succeeded.",
  },
  processorDeclined: {
    ja: "この決済は拒否しました。購入者が承認していても、決済が成功したことにはなりません。",
    en: "The payment was refused. Approval from the buyer does not guarantee payment.",
  },
  processorIdle: {
    ja: "まだ支払いは要求されていません。購入者の承認を得た後にこの購入に限った支払いを処理します。",
    en: "Payment has not been requested. It is processed for this purchase after the buyer approves.",
  },
  phaseUpdating: {
    ja: "購入条件を更新",
    en: "Updating the quote",
  },
  phaseReview: {
    ja: "購入条件を確認",
    en: "Review the quote",
  },
  phaseAwaiting: {
    ja: "購入者の承認待ち",
    en: "Awaiting buyer approval",
  },
  phaseApproved: {
    ja: "最新条件を承認済み",
    en: "Latest terms approved",
  },
  phaseProcessing: {
    ja: "支払いを処理",
    en: "Processing payment",
  },
  phaseDeclined: {
    ja: "決済が失敗",
    en: "Payment failed",
  },
  phaseUnknown: {
    ja: "購入結果は未確認",
    en: "Purchase result unknown",
  },
  phaseChecking: {
    ja: "注文結果を確認中",
    en: "Checking the order",
  },
  phaseOrdered: {
    ja: "注文成立",
    en: "Order confirmed",
  },
  updating: {
    ja: "更新中",
    en: "Updating",
  },
  latest: {
    ja: "最新",
    en: "Latest",
  },
  recalculating: {
    ja: "再計算中",
    en: "Recalculating",
  },
  currencyMarkup: {
    ja: "{0}<small>円</small>",
    en: "{0}<small> JPY</small>",
  },
  awaitingReply: {
    ja: "最新の返答を待っています",
    en: "Waiting for the latest reply",
  },
  quoteDetail: {
    ja: "{0}・{1}・税込み",
    en: "{0} · {1} · Tax included",
  },
  sendingChanges: {
    ja: "エージェントが変更を伝えています",
    en: "The agent is sending your changes",
  },
  budgetExceeded: {
    ja: "予算を{0}超えています",
    en: "Over budget by {0}",
  },
  budgetExact: {
    ja: "送料込みで予算ちょうどです",
    en: "Exactly on budget, including delivery",
  },
  budgetRemaining: {
    ja: "予算まで{0}あります",
    en: "{0} below budget",
  },
  approvedAmount: {
    ja: "{0}の条件を承認済み",
    en: "Approved terms for {0}",
  },
  approvalNeeded: {
    ja: "最新の購入条件はまだ未承認",
    en: "The latest terms still need approval",
  },
  approvedMark: {
    ja: "✓ 承認済み",
    en: "✓ Approved",
  },
  waitingMark: {
    ja: "承認待ち",
    en: "Awaiting approval",
  },
  approvalDetail: {
    ja: "{0}・{1}を承認しています。数量や配送を変えると承認が無効になります。",
    en: "You approved {0} with {1}. Changing quantity or delivery cancels this approval.",
  },
  waitingQuote: {
    ja: "販売事業者が返す新しい購入条件を待っています。",
    en: "Waiting for the seller's updated quote.",
  },
  checkBeforeApproval: {
    ja: "合計{0}・{1}を確認して承認します。",
    en: "Review the total of {0} and the delivery method, {1}, before approving.",
  },
  termsApproved: {
    ja: "✓ この購入条件は承認済み",
    en: "✓ These terms are approved",
  },
  termsUpdating: {
    ja: "購入条件を更新しています",
    en: "Updating purchase terms",
  },
  cannotApprove: {
    ja: "予算を超えるため承認できません",
    en: "Approval is unavailable because the total exceeds your budget",
  },
  approveAmount: {
    ja: "{0}の条件を承認する",
    en: "Approve the terms for {0}",
  },
  processingPayment: {
    ja: "支払いを処理しています",
    en: "Processing the payment",
  },
  retryTerms: {
    ja: "同じ購入条件でもう一度試す",
    en: "Try again with the same terms",
  },
  approveTerms: {
    ja: "この条件で承認する",
    en: "Approve these terms",
  },
  purchaseLimit: {
    ja: "この購入・上限{0}",
    en: "This purchase · limit {0}",
  },
  limitedPayment: {
    ja: "この購入に限った支払い",
    en: "Payment for this purchase only",
  },
  permitDetail: {
    ja: "{0}で有効期限内に使えるトークンです。会話の予算{1}とは別の制約です。",
    en: "The token works at {0} until it expires. This limit is separate from the {1} budget.",
  },
  prepareApprovedPayment: {
    ja: "承認した{0}に限定した支払いを用意します。",
    en: "Prepare payment limited to the approved {0}.",
  },
  prepareAfterApproval: {
    ja: "購入条件が承認された後に支払いに使う情報を用意します。",
    en: "Payment is prepared after the purchase terms are approved.",
  },
  checkingPaymentTerms: {
    ja: "利用条件を照合して決済しています",
    en: "Checking the terms and processing payment",
  },
  preparingPayment: {
    ja: "支払いを準備しています",
    en: "Preparing payment",
  },
  buyAmount: {
    ja: "{0}で購入を試す",
    en: "Try purchasing for {0}",
  },
  approveAndBuy: {
    ja: "承認して購入を試す",
    en: "Approve and try the purchase",
  },
  checkingResult: {
    ja: "注文の結果を確認しています",
    en: "Checking the order result",
  },
  checkResult: {
    ja: "同じ購入の結果を確認する",
    en: "Check this purchase's result",
  },
  oneOrder: {
    ja: "注文が1件成立しました",
    en: "One order was confirmed",
  },
  deliveryLater: {
    ja: "発送と配達はこの後です。",
    en: "Shipping and delivery come next.",
  },
  traceTitle: { ja: "送受信", en: "Send and receive" },
  traceDescription: { ja: "購入条件と注文の情報を伝える", en: "Share the purchase terms and order information" },
  resultDetail: {
    ja: "{0}。発送と配達はこの後です。",
    en: "{0}. Shipping and delivery come next.",
  },
  paymentRefused: {
    ja: "支払いが断られました",
    en: "Payment was refused",
  },
  resultUnknown: {
    ja: "結果がまだ分かりません",
    en: "The result is still unknown",
  },
  orderDetail: {
    ja: "{0}・{1} / 決済の成立は{2}回",
    en: "{0} · {1} / Successful payments: {2}",
  },
  noExtraCharge: {
    ja: "結果を確認しても追加の決済は行いません。",
    en: "Checking the result does not charge you again.",
  },
  resetHint: {
    ja: "「最初の条件に戻す」を押すと、別の条件を試せます。",
    en: "Choose Reset to try another scenario.",
  },
  resetTopHint: {
    ja: "別の条件を試す時は右上から最初に戻せます。",
    en: "Use Reset at the top to try another scenario.",
  },
  lockedHint: {
    ja: "処理中は数量や配送を変更できません。",
    en: "Quantity and delivery are locked while payment is processing.",
  },
  approvalChangedHint: {
    ja: "条件を変えたら改めて承認します。",
    en: "Approve again after changing the terms.",
  },
  approvalGate: {
    ja: "予算内でも承認なしには購入を進めません。",
    en: "Approval is required even within budget.",
  },
  actorOrderConfirmed: {
    ja: "注文を確認済み",
    en: "Order confirmed",
  },
  actorOverBudget: {
    ja: "予算を超過",
    en: "Over budget",
  },
  actorReview: {
    ja: "条件を確認",
    en: "Review terms",
  },
  actorSendTerms: {
    ja: "条件を伝える",
    en: "Send terms",
  },
  actorStopPurchase: {
    ja: "購入を止める",
    en: "Pause purchase",
  },
  actorWaitApproval: {
    ja: "承認を待つ",
    en: "Await approval",
  },
  actorPreparePurchase: {
    ja: "購入の準備",
    en: "Prepare purchase",
  },
  actorRequestPayment: {
    ja: "支払いを依頼",
    en: "Request payment",
  },
  actorReportFailure: {
    ja: "失敗を伝える",
    en: "Report failure",
  },
  actorResultUnknown: {
    ja: "結果は未確認",
    en: "Result unknown",
  },
  actorCheckOrder: {
    ja: "注文を確認中",
    en: "Check order",
  },
  actorReportOrder: {
    ja: "注文を伝える",
    en: "Report order",
  },
  actorOneOrder: {
    ja: "注文が1件成立",
    en: "One order confirmed",
  },
  actorNewTotal: {
    ja: "合計を再計算",
    en: "Recalculate total",
  },
  actorTotal: {
    ja: "合計{0}",
    en: "Total: {0}",
  },
  actorPaid: {
    ja: "決済済み",
    en: "Paid",
  },
  actorRefused: {
    ja: "決済を拒否",
    en: "Refused payment",
  },
  actorCheckTerms: {
    ja: "利用条件を照合",
    en: "Check terms",
  },
  actorIssueToken: {
    ja: "トークンを発行",
    en: "Issue token",
  },
  actorWaiting: {
    ja: "まだ呼ばれない",
    en: "Not contacted yet",
  },
  seller: {
    ja: "販売事業者",
    en: "Seller",
  },
  logInitialQuote: {
    ja: "商品{0}円＋送料{1}円。合計{2}円を返しました。",
    en: "Items {0} JPY plus delivery {1} JPY. Returned a total of {2} JPY.",
  },
  noticeBudget: {
    ja: "承認した金額より予算が低くなったため、前の承認は使えません。",
    en: "The budget fell below the approved amount. The previous approval is no longer valid.",
  },
  noticeChanged: {
    ja: "購入条件が変わったため、前の承認は使えません。",
    en: "The terms changed. The previous approval is no longer valid.",
  },
  logUpdatedQuote: {
    ja: "{0}・{1}で再計算。最新の合計は{2}円です。",
    en: "Recalculated for {0} and {1}. The new total is {2} JPY.",
  },
  buyer: {
    ja: "購入者",
    en: "Buyer",
  },
  logApproval: {
    ja: "{0}円・{1}の条件を承認しました。",
    en: "Approved {0} JPY with {1}.",
  },
  noticeRevoked: {
    ja: "承認を取り消しました。購入するにはもう一度承認してください。",
    en: "Approval was withdrawn. Approve again before purchasing.",
  },
  logRevoked: {
    ja: "購入条件の承認を取り消しました。",
    en: "Withdrew approval for these terms.",
  },
  agent: {
    ja: "エージェント",
    en: "Agent",
  },
  logRequestedPermit: {
    ja: "承認済みの購入内容で支払い委任を要求しました。",
    en: "Requested payment authorization for the approved purchase.",
  },
  processor: {
    ja: "決済事業者",
    en: "Payment provider",
  },
  logToken: {
    ja: "{0}・今回の購入・上限{1}円に限定したトークンを発行しました。",
    en: "Issued a token for this purchase at {0}, limited to {1} JPY.",
  },
  logRefused: {
    ja: "決済を拒否しました。注文は作成されていません。",
    en: "Payment was refused. No order was created.",
  },
  logOrdered: {
    ja: "{0}円の決済成功を確認し、注文を1件作成しました。",
    en: "Confirmed payment of {0} JPY and created one order.",
  },
  logLost: {
    ja: "注文完了の応答が届かず、購入結果を確認できません。",
    en: "The order confirmation did not arrive, so the purchase result is unknown.",
  },
  logNotified: {
    ja: "成立した注文を購入者へ伝えました。",
    en: "Passed the order confirmation to the buyer.",
  },
  logChecking: {
    ja: "同じ購入の最新状態を販売事業者に問い合わせています。",
    en: "Asking the seller for this purchase's current status.",
  },
  logExisting: {
    ja: "同じ購入の最新状態を取得しました。既存の注文を確認し、追加の決済はしていません。",
    en: "Confirmed the existing order. No additional payment was made.",
  },
  viewOverBudget: {
    ja: "送料を含めると予算を超えています",
    en: "The total including delivery exceeds your budget",
  },
  viewAdjust: {
    ja: "配送方法や数量を変えるか、予算を調整してください。",
    en: "Change the delivery method or quantity, or adjust your budget.",
  },
  viewQuoting: {
    ja: "販売事業者が購入条件を再計算しています",
    en: "The seller is recalculating the quote",
  },
  viewWaiting: {
    ja: "変更を販売事業者に伝えました。最新の購入条件が返るのを待っています。",
    en: "The seller received the changes. Waiting for the latest quote.",
  },
  viewReapprove: {
    ja: "条件が変わりました。もう一度承認してください",
    en: "The terms changed. Please approve them again",
  },
  viewReady: {
    ja: "予算内です。購入はまだ確定していません",
    en: "The total is within budget. The purchase is not confirmed yet",
  },
  viewReview: {
    ja: "合計と配送方法を確認して、この条件で購入するか決めてください。",
    en: "Review the total and delivery method before deciding.",
  },
  viewApproved: {
    ja: "購入者がこの条件を承認しました",
    en: "The buyer approved these terms",
  },
  viewLimit: {
    ja: "支払いの上限は今回承認した金額です。",
    en: "The payment limit is the amount you approved.",
  },
  viewProcessing: {
    ja: "承認した範囲で決済を処理しています",
    en: "Processing payment within the approved amount",
  },
  viewPreparing: {
    ja: "この購入に限った支払いを準備しています",
    en: "Preparing payment for this purchase only",
  },
  viewSimulation: {
    ja: "購入の仕組みを説明するための処理です。実際の課金は行いません。",
    en: "This is a demonstration. No real payment is made.",
  },
  viewDeclined: {
    ja: "決済が拒否されました。注文はありません",
    en: "Payment was refused. There is no order",
  },
  viewRetry: {
    ja: "購入条件の承認と決済の成功は別です。上のケースを切り替えて再度試せます。",
    en: "Approval and payment are separate. Switch scenarios above to try again.",
  },
  viewUnknown: {
    ja: "購入結果をまだ確認できません",
    en: "The purchase result cannot be confirmed yet",
  },
  viewReconcile: {
    ja: "店側では注文が作成済みです。新たに購入を送り直さず、同じ購入の状態を確認してください。",
    en: "The seller has created the order. Check the existing purchase before sending another.",
  },
  viewChecking: {
    ja: "販売事業者に注文の結果を確認しています",
    en: "The agent is checking the order result with the seller",
  },
  viewNoRetry: {
    ja: "同じ購入の最新状態を問い合わせています。決済は繰り返しません。",
    en: "The agent checks the same purchase. Payment will not be repeated.",
  },
  viewOrdered: {
    ja: "購入条件の確認から注文成立まで進みました",
    en: "The purchase has been confirmed",
  },
  viewOneOrder: {
    ja: "注文は1件です。購入の完了と発送・配達の完了は別です。",
    en: "There is one order. Shipping and delivery are separate from purchase confirmation.",
  },
  templateHeading: {
    ja: "条件を変える。",
    en: "Change the terms.",
  },
  templateHeadingSecond: {
    ja: "購入の判断が変わる。",
    en: "See how the purchase changes.",
  },
  templateIntro: {
    ja: "配送や数量を変えて最新の購入条件を承認してみてください。",
    en: "Change delivery or quantity, then approve the new purchase terms.",
  },
  reset: {
    ja: "最初の条件に戻す",
    en: "Reset",
  },
  scenarios: {
    ja: "試すケース",
    en: "Scenarios",
  },
  normal: {
    ja: "通常の購入",
    en: "Standard purchase",
  },
  decline: {
    ja: "決済拒否",
    en: "Payment refused",
  },
  lost: {
    ja: "応答不達",
    en: "Reply lost",
  },
  boardName: {
    ja: "購入条件と購入の状態を操作する図",
    en: "Interactive purchase terms and order status",
  },
  flow: {
    ja: "注文フロー",
    en: "Order flow",
  },
  flowNote: {
    ja: "条件の変更が誰の処理につながるか",
    en: "Who acts when the terms change",
  },
  you: {
    ja: "あなた",
    en: "You",
  },
  buyerRole: {
    ja: "購入の判断",
    en: "Decide whether to buy",
  },
  agentRole: {
    ja: "情報をつなぐ",
    en: "Relay information",
  },
  sellerRole: {
    ja: "条件と注文",
    en: "Quote and fulfill",
  },
  processorRole: {
    ja: "支払いの処理",
    en: "Process payments",
  },
  sellerTitle: {
    ja: "販売事業者が返す購入条件",
    en: "Quote from the seller",
  },
  exampleShop: {
    ja: "シューズ店A",
    en: "Example shoe shop",
  },
  exampleShoes: {
    ja: "白いランニングシューズ",
    en: "White running shoes",
  },
  exampleTax: {
    ja: " / 1足・税込み",
    en: " / 1 item, tax included",
  },
  quantity: {
    ja: "数量",
    en: "Quantity",
  },
  exampleDecrease: {
    ja: "数量を1足減らす",
    en: "Decrease quantity by 1 item",
  },
  exampleOne: {
    ja: "1足",
    en: "1 item",
  },
  exampleIncrease: {
    ja: "数量を1足増やす",
    en: "Increase quantity by 1 item",
  },
  exampleMax: {
    ja: "最大3足",
    en: "Up to 3 items",
  },
  delivery: {
    ja: "配送方法を変える",
    en: "Choose delivery",
  },
  product: {
    ja: "商品",
    en: "Items",
  },
  shipping: {
    ja: "送料",
    en: "Delivery",
  },
  sellerTotal: {
    ja: "販売事業者が返した合計",
    en: "Total from the seller",
  },
  sellerOrder: {
    ja: "販売事業者側では注文が1件できています",
    en: "The seller has created one order",
  },
  illustrativePrices: {
    ja: "価格は説明用の設定です。販売事業者は変更を受けて最新の合計を返します。",
    en: "Prices are for illustration. The seller returns a new total after each change.",
  },
  buyerTitle: {
    ja: "あなたが決める予算と承認",
    en: "Your budget and approval",
  },
  budget: {
    ja: "送料込みの予算",
    en: "Budget including delivery",
  },
  rangeMin: {
    ja: "15,000円",
    en: "15,000 JPY",
  },
  rangeMax: {
    ja: "60,000円",
    en: "60,000 JPY",
  },
  revoke: {
    ja: "承認を取り消す",
    en: "Withdraw approval",
  },
  simulation: {
    ja: "この図は購入の仕組みを学ぶためのモデルです。実際の注文・カード認証・課金は行いません。",
    en: "This diagram models how buying works. It does not place orders, authorize cards, or charge you.",
  },
  keyboard: {
    ja: "動きを減らす設定とキーボード操作に対応しています。",
    en: "Supports reduced motion and keyboard controls.",
  },
};

export function checkoutWords(lang = "ja") {
  return {
    label(key, ...values) {
      return (WORDS[key][lang] ?? WORDS[key].ja).replace(/\{(\d+)\}/gu, (_, i) =>
        String(values[i]),
      );
    },
  };
}

export function checkoutQuantity(count, unit, lang) {
  if (lang === "ja" || !unit) return `${count}${unit}`;
  const singular = { items: "item", pairs: "pair", units: "unit" }[unit];
  return `${count} ${count === 1 && singular ? singular : unit}`;
}

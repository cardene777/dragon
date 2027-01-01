/**
 * 後から読む見本の記法 (#3246)。
 *
 * `examples.ts` がこの file を `import()` で読み、build はこの file を見本の記法だけを持つ 1 つの塊にする。
 * 編集画面の最初の見本は待たずに出すので、ここに置かず `examples.ts` が最初に読む。
 */
import introJa from "../../../packages/dragon/examples/intro.dragon?raw";
import introEn from "../../../packages/dragon/examples/intro.en.dragon?raw";
import oauthJa from "../../../packages/dragon/examples/oauth.dragon?raw";
import oauthEn from "../../../packages/dragon/examples/oauth.en.dragon?raw";
import ccipJa from "../../../packages/dragon/examples/ccip.dragon?raw";
import ccipEn from "../../../packages/dragon/examples/ccip.en.dragon?raw";
import purchase0Ja from "../../../packages/dragon/examples/purchase-shoes.dragon?raw";
import purchase0En from "../../../packages/dragon/examples/purchase-shoes.en.dragon?raw";
import purchase1Ja from "../../../packages/dragon/examples/purchase-standard.dragon?raw";
import purchase1En from "../../../packages/dragon/examples/purchase-standard.en.dragon?raw";
import purchase2Ja from "../../../packages/dragon/examples/purchase-quantity.dragon?raw";
import purchase2En from "../../../packages/dragon/examples/purchase-quantity.en.dragon?raw";
import purchase3Ja from "../../../packages/dragon/examples/purchase-retry.dragon?raw";
import purchase3En from "../../../packages/dragon/examples/purchase-retry.en.dragon?raw";
import swapJa from "../../../packages/dragon/examples/swap.dragon?raw";
import swapEn from "../../../packages/dragon/examples/swap.en.dragon?raw";
import swapRevertJa from "../../../packages/dragon/examples/swap-revert.dragon?raw";
import swapRevertEn from "../../../packages/dragon/examples/swap-revert.en.dragon?raw";
import swapTwoHopsJa from "../../../packages/dragon/examples/swap-two-hops.dragon?raw";
import swapTwoHopsEn from "../../../packages/dragon/examples/swap-two-hops.en.dragon?raw";
import swapRetryJa from "../../../packages/dragon/examples/swap-retry.dragon?raw";
import swapRetryEn from "../../../packages/dragon/examples/swap-retry.en.dragon?raw";
import vaultProxyJa from "../../../packages/dragon/examples/vault-proxy.dragon?raw";
import vaultProxyEn from "../../../packages/dragon/examples/vault-proxy.en.dragon?raw";
import aggregatorJa from "../../../packages/dragon/examples/aggregator.dragon?raw";
import aggregatorEn from "../../../packages/dragon/examples/aggregator.en.dragon?raw";
import osShareJa from "../../../packages/dragon/examples/os-share.dragon?raw";
import osShareEn from "../../../packages/dragon/examples/os-share.en.dragon?raw";
import ticketsJa from "../../../packages/dragon/examples/tickets.dragon?raw";
import ticketsEn from "../../../packages/dragon/examples/tickets.en.dragon?raw";
import loginCheckJa from "../../../packages/dragon/examples/login-check.dragon?raw";
import loginCheckEn from "../../../packages/dragon/examples/login-check.en.dragon?raw";
import loginAllPathsJa from "../../../packages/dragon/examples/login-all-paths.dragon?raw";
import loginAllPathsEn from "../../../packages/dragon/examples/login-all-paths.en.dragon?raw";
import apiJa from "../../../packages/dragon/examples/api.dragon?raw";
import apiEn from "../../../packages/dragon/examples/api.en.dragon?raw";
import auctionJa from "../../../packages/dragon/examples/auction.dragon?raw";
import auctionEn from "../../../packages/dragon/examples/auction.en.dragon?raw";
import finalityJa from "../../../packages/dragon/examples/finality.dragon?raw";
import finalityEn from "../../../packages/dragon/examples/finality.en.dragon?raw";
import mergeJa from "../../../packages/dragon/examples/merge.dragon?raw";
import mergeEn from "../../../packages/dragon/examples/merge.en.dragon?raw";
import merkleJa from "../../../packages/dragon/examples/merkle.dragon?raw";
import merkleEn from "../../../packages/dragon/examples/merkle.en.dragon?raw";
import orderJa from "../../../packages/dragon/examples/order.dragon?raw";
import orderEn from "../../../packages/dragon/examples/order.en.dragon?raw";
import rebaseJa from "../../../packages/dragon/examples/rebase.dragon?raw";
import rebaseEn from "../../../packages/dragon/examples/rebase.en.dragon?raw";
import retryJa from "../../../packages/dragon/examples/retry.dragon?raw";
import retryEn from "../../../packages/dragon/examples/retry.en.dragon?raw";
import txBlockJa from "../../../packages/dragon/examples/tx-block.dragon?raw";
import txBlockEn from "../../../packages/dragon/examples/tx-block.en.dragon?raw";
import cantonNetworkJa from "../../../packages/dragon/examples/canton-network.dragon?raw";
import cantonNetworkEn from "../../../packages/dragon/examples/canton-network.en.dragon?raw";
import cantonChecksJa from "../../../packages/dragon/examples/canton-checks.dragon?raw";
import cantonChecksEn from "../../../packages/dragon/examples/canton-checks.en.dragon?raw";
import walletJa from "../../../packages/dragon/examples/wallet.dragon?raw";
import walletEn from "../../../packages/dragon/examples/wallet.en.dragon?raw";
import bridgeJa from "../../../packages/dragon/examples/bridge.dragon?raw";
import bridgeEn from "../../../packages/dragon/examples/bridge.en.dragon?raw";
import withdrawJa from "../../../packages/dragon/examples/withdraw.dragon?raw";
import withdrawEn from "../../../packages/dragon/examples/withdraw.en.dragon?raw";
import releasePlanJa from "../../../packages/dragon/examples/release-plan.dragon?raw";
import releasePlanEn from "../../../packages/dragon/examples/release-plan.en.dragon?raw";
import shopJa from "../../../packages/dragon/examples/shop.dragon?raw";
import shopEn from "../../../packages/dragon/examples/shop.en.dragon?raw";
import videoJa from "../../../packages/dragon/examples/video.dragon?raw";
import videoEn from "../../../packages/dragon/examples/video.en.dragon?raw";
import txStatusJa from "../../../packages/dragon/examples/tx-status.dragon?raw";
import txStatusEn from "../../../packages/dragon/examples/tx-status.en.dragon?raw";
import subscriptionJa from "../../../packages/dragon/examples/subscription.dragon?raw";
import subscriptionEn from "../../../packages/dragon/examples/subscription.en.dragon?raw";
import supportTicketJa from "../../../packages/dragon/examples/support-ticket.dragon?raw";
import supportTicketEn from "../../../packages/dragon/examples/support-ticket.en.dragon?raw";
import hotfixJa from "../../../packages/dragon/examples/hotfix.dragon?raw";
import hotfixEn from "../../../packages/dragon/examples/hotfix.en.dragon?raw";
import squashJa from "../../../packages/dragon/examples/squash.dragon?raw";
import squashEn from "../../../packages/dragon/examples/squash.en.dragon?raw";
import shopOpeningJa from "../../../packages/dragon/examples/shop-opening.dragon?raw";
import shopOpeningEn from "../../../packages/dragon/examples/shop-opening.en.dragon?raw";
import tournamentJa from "../../../packages/dragon/examples/tournament.dragon?raw";
import tournamentEn from "../../../packages/dragon/examples/tournament.en.dragon?raw";
import sitemapJa from "../../../packages/dragon/examples/sitemap.dragon?raw";
import sitemapEn from "../../../packages/dragon/examples/sitemap.en.dragon?raw";
import organizationJa from "../../../packages/dragon/examples/org-chart.dragon?raw";
import organizationEn from "../../../packages/dragon/examples/org-chart.en.dragon?raw";
import hdWalletJa from "../../../packages/dragon/examples/hd-wallet.dragon?raw";
import hdWalletEn from "../../../packages/dragon/examples/hd-wallet.en.dragon?raw";
import clinicJa from "../../../packages/dragon/examples/clinic.dragon?raw";
import clinicEn from "../../../packages/dragon/examples/clinic.en.dragon?raw";
import kanbanJa from "../../../packages/dragon/examples/kanban.dragon?raw";
import kanbanEn from "../../../packages/dragon/examples/kanban.en.dragon?raw";
import releaseFlowJa from "../../../packages/dragon/examples/release-flow.dragon?raw";
import releaseFlowEn from "../../../packages/dragon/examples/release-flow.en.dragon?raw";
import contractAuditJa from "../../../packages/dragon/examples/contract-audit.dragon?raw";
import contractAuditEn from "../../../packages/dragon/examples/contract-audit.en.dragon?raw";
import rollupBatchJa from "../../../packages/dragon/examples/rollup-batch.dragon?raw";
import rollupBatchEn from "../../../packages/dragon/examples/rollup-batch.en.dragon?raw";
import l2FinalityJa from "../../../packages/dragon/examples/l2-finality.dragon?raw";
import l2FinalityEn from "../../../packages/dragon/examples/l2-finality.en.dragon?raw";
import webRequestJa from "../../../packages/dragon/examples/web-request.dragon?raw";
import webRequestEn from "../../../packages/dragon/examples/web-request.en.dragon?raw";
import videoPublishJa from "../../../packages/dragon/examples/video-publish.dragon?raw";
import videoPublishEn from "../../../packages/dragon/examples/video-publish.en.dragon?raw";
import checkoutLanesJa from "../../../packages/dragon/examples/checkout-lanes.dragon?raw";
import checkoutLanesEn from "../../../packages/dragon/examples/checkout-lanes.en.dragon?raw";
import stockReserveJa from "../../../packages/dragon/examples/stock-reserve.dragon?raw";
import stockReserveEn from "../../../packages/dragon/examples/stock-reserve.en.dragon?raw";
import multisigJa from "../../../packages/dragon/examples/multisig.dragon?raw";
import multisigEn from "../../../packages/dragon/examples/multisig.en.dragon?raw";
import replyWaysJa from "../../../packages/dragon/examples/reply-ways.dragon?raw";
import replyWaysEn from "../../../packages/dragon/examples/reply-ways.en.dragon?raw";
import gasFeeJa from "../../../packages/dragon/examples/gas-fee.dragon?raw";
import gasFeeEn from "../../../packages/dragon/examples/gas-fee.en.dragon?raw";
import stakingRewardsJa from "../../../packages/dragon/examples/staking-rewards.dragon?raw";
import stakingRewardsEn from "../../../packages/dragon/examples/staking-rewards.en.dragon?raw";
import shopFunnelJa from "../../../packages/dragon/examples/shop-funnel.dragon?raw";
import shopFunnelEn from "../../../packages/dragon/examples/shop-funnel.en.dragon?raw";
import walletOnboardingJa from "../../../packages/dragon/examples/wallet-onboarding.dragon?raw";
import walletOnboardingEn from "../../../packages/dragon/examples/wallet-onboarding.en.dragon?raw";
import bakerySalesJa from "../../../packages/dragon/examples/bakery-sales.dragon?raw";
import bakerySalesEn from "../../../packages/dragon/examples/bakery-sales.en.dragon?raw";
import approveDepositJa from "../../../packages/dragon/examples/approve-deposit.dragon?raw";
import approveDepositEn from "../../../packages/dragon/examples/approve-deposit.en.dragon?raw";
import returnCheckJa from "../../../packages/dragon/examples/return-check.dragon?raw";
import returnCheckEn from "../../../packages/dragon/examples/return-check.en.dragon?raw";
import ethSlotJa from "../../../packages/dragon/examples/eth-slot.dragon?raw";
import ethSlotEn from "../../../packages/dragon/examples/eth-slot.en.dragon?raw";
import sprintJa from "../../../packages/dragon/examples/sprint.dragon?raw";
import sprintEn from "../../../packages/dragon/examples/sprint.en.dragon?raw";
import pdcaJa from "../../../packages/dragon/examples/pdca.dragon?raw";
import pdcaEn from "../../../packages/dragon/examples/pdca.en.dragon?raw";
import restakeJa from "../../../packages/dragon/examples/restake.dragon?raw";
import restakeEn from "../../../packages/dragon/examples/restake.en.dragon?raw";
import focusClockJa from "../../../packages/dragon/examples/focus-clock.dragon?raw";
import focusClockEn from "../../../packages/dragon/examples/focus-clock.en.dragon?raw";
import farmYearJa from "../../../packages/dragon/examples/farm-year.dragon?raw";
import farmYearEn from "../../../packages/dragon/examples/farm-year.en.dragon?raw";
import budgetAppJa from "../../../packages/dragon/examples/budget-app.dragon?raw";
import budgetAppEn from "../../../packages/dragon/examples/budget-app.en.dragon?raw";
import tripPlanJa from "../../../packages/dragon/examples/trip-plan.dragon?raw";
import tripPlanEn from "../../../packages/dragon/examples/trip-plan.en.dragon?raw";
import daoProposalJa from "../../../packages/dragon/examples/dao-proposal.dragon?raw";
import daoProposalEn from "../../../packages/dragon/examples/dao-proposal.en.dragon?raw";
import walletUxJa from "../../../packages/dragon/examples/wallet-ux.dragon?raw";
import walletUxEn from "../../../packages/dragon/examples/wallet-ux.en.dragon?raw";
import orderTotalJa from "../../../packages/dragon/examples/order-total.dragon?raw";
import orderTotalEn from "../../../packages/dragon/examples/order-total.en.dragon?raw";
import libraryLoanJa from "../../../packages/dragon/examples/library-loan.dragon?raw";
import libraryLoanEn from "../../../packages/dragon/examples/library-loan.en.dragon?raw";
import nftSaleJa from "../../../packages/dragon/examples/nft-sale.dragon?raw";
import nftSaleEn from "../../../packages/dragon/examples/nft-sale.en.dragon?raw";
import tokenTransferJa from "../../../packages/dragon/examples/token-transfer.dragon?raw";
import tokenTransferEn from "../../../packages/dragon/examples/token-transfer.en.dragon?raw";
import taskPriorityJa from "../../../packages/dragon/examples/task-priority.dragon?raw";
import taskPriorityEn from "../../../packages/dragon/examples/task-priority.en.dragon?raw";
import riskMatrixJa from "../../../packages/dragon/examples/risk-matrix.dragon?raw";
import riskMatrixEn from "../../../packages/dragon/examples/risk-matrix.en.dragon?raw";
import featureScoresJa from "../../../packages/dragon/examples/feature-scores.dragon?raw";
import featureScoresEn from "../../../packages/dragon/examples/feature-scores.en.dragon?raw";
import tokenListingJa from "../../../packages/dragon/examples/token-listing.dragon?raw";
import tokenListingEn from "../../../packages/dragon/examples/token-listing.en.dragon?raw";
import chainChoiceJa from "../../../packages/dragon/examples/chain-choice.dragon?raw";
import chainChoiceEn from "../../../packages/dragon/examples/chain-choice.en.dragon?raw";
import walletUsageJa from "../../../packages/dragon/examples/wallet-usage.dragon?raw";
import walletUsageEn from "../../../packages/dragon/examples/wallet-usage.en.dragon?raw";
import l2ChainsJa from "../../../packages/dragon/examples/l2-chains.dragon?raw";
import l2ChainsEn from "../../../packages/dragon/examples/l2-chains.en.dragon?raw";
import hobbiesJa from "../../../packages/dragon/examples/hobbies.dragon?raw";
import hobbiesEn from "../../../packages/dragon/examples/hobbies.en.dragon?raw";
import skillsJa from "../../../packages/dragon/examples/skills.dragon?raw";
import skillsEn from "../../../packages/dragon/examples/skills.en.dragon?raw";
import deviceDotsJa from "../../../packages/dragon/examples/device-dots.dragon?raw";
import deviceDotsEn from "../../../packages/dragon/examples/device-dots.en.dragon?raw";
import walletDotsJa from "../../../packages/dragon/examples/wallet-dots.dragon?raw";
import walletDotsEn from "../../../packages/dragon/examples/wallet-dots.en.dragon?raw";
import photoDeliveryJa from "../../../packages/dragon/examples/photo-delivery.dragon?raw";
import photoDeliveryEn from "../../../packages/dragon/examples/photo-delivery.en.dragon?raw";
import tokenAllocationJa from "../../../packages/dragon/examples/token-allocation.dragon?raw";
import tokenAllocationEn from "../../../packages/dragon/examples/token-allocation.en.dragon?raw";
import feeSplitJa from "../../../packages/dragon/examples/fee-split.dragon?raw";
import feeSplitEn from "../../../packages/dragon/examples/fee-split.en.dragon?raw";
import salaryJa from "../../../packages/dragon/examples/salary.dragon?raw";
import salaryEn from "../../../packages/dragon/examples/salary.en.dragon?raw";
import revenueJa from "../../../packages/dragon/examples/revenue.dragon?raw";
import revenueEn from "../../../packages/dragon/examples/revenue.en.dragon?raw";
import dayHoursJa from "../../../packages/dragon/examples/day-hours.dragon?raw";
import dayHoursEn from "../../../packages/dragon/examples/day-hours.en.dragon?raw";
import noteTransferJa from "../../../packages/dragon/examples/note-transfer.dragon?raw";
import noteTransferEn from "../../../packages/dragon/examples/note-transfer.en.dragon?raw";
import bookClubJa from "../../../packages/dragon/examples/book-club.dragon?raw";
import bookClubEn from "../../../packages/dragon/examples/book-club.en.dragon?raw";
import cafePointsJa from "../../../packages/dragon/examples/cafe-points.dragon?raw";
import cafePointsEn from "../../../packages/dragon/examples/cafe-points.en.dragon?raw";
import nftEscrowJa from "../../../packages/dragon/examples/nft-escrow.dragon?raw";
import nftEscrowEn from "../../../packages/dragon/examples/nft-escrow.en.dragon?raw";
import phoneStorageJa from "../../../packages/dragon/examples/phone-storage.dragon?raw";
import phoneStorageEn from "../../../packages/dragon/examples/phone-storage.en.dragon?raw";
import transferCheckJa from "../../../packages/dragon/examples/transfer-check.dragon?raw";
import transferCheckEn from "../../../packages/dragon/examples/transfer-check.en.dragon?raw";
import signupCheckJa from "../../../packages/dragon/examples/signup-check.dragon?raw";
import signupCheckEn from "../../../packages/dragon/examples/signup-check.en.dragon?raw";
import refundCheckJa from "../../../packages/dragon/examples/refund-check.dragon?raw";
import refundCheckEn from "../../../packages/dragon/examples/refund-check.en.dragon?raw";
import airdropCheckJa from "../../../packages/dragon/examples/airdrop-check.dragon?raw";
import airdropCheckEn from "../../../packages/dragon/examples/airdrop-check.en.dragon?raw";
import utxoSetJa from "../../../packages/dragon/examples/utxo-set.dragon?raw";
import utxoSetEn from "../../../packages/dragon/examples/utxo-set.en.dragon?raw";
import warehouseLotsJa from "../../../packages/dragon/examples/warehouse-lots.dragon?raw";
import warehouseLotsEn from "../../../packages/dragon/examples/warehouse-lots.en.dragon?raw";
import damlAcsJa from "../../../packages/dragon/examples/daml-acs.dragon?raw";
import damlAcsEn from "../../../packages/dragon/examples/daml-acs.en.dragon?raw";
import couponDoubleJa from "../../../packages/dragon/examples/coupon-double.dragon?raw";
import couponDoubleEn from "../../../packages/dragon/examples/coupon-double.en.dragon?raw";
import utxoChainJa from "../../../packages/dragon/examples/utxo-chain.dragon?raw";
import utxoChainEn from "../../../packages/dragon/examples/utxo-chain.en.dragon?raw";
import utxoDamlJa from "../../../packages/dragon/examples/utxo-daml.dragon?raw";
import utxoDamlEn from "../../../packages/dragon/examples/utxo-daml.en.dragon?raw";
import sqlNosqlJa from "../../../packages/dragon/examples/sql-nosql.dragon?raw";
import sqlNosqlEn from "../../../packages/dragon/examples/sql-nosql.en.dragon?raw";
import restGraphqlJa from "../../../packages/dragon/examples/rest-graphql.dragon?raw";
import restGraphqlEn from "../../../packages/dragon/examples/rest-graphql.en.dragon?raw";
import gitSvnJa from "../../../packages/dragon/examples/git-svn.dragon?raw";
import gitSvnEn from "../../../packages/dragon/examples/git-svn.en.dragon?raw";
import pageLayersJa from "../../../packages/dragon/examples/page-layers.dragon?raw";
import pageLayersEn from "../../../packages/dragon/examples/page-layers.en.dragon?raw";
import netLayersJa from "../../../packages/dragon/examples/net-layers.dragon?raw";
import netLayersEn from "../../../packages/dragon/examples/net-layers.en.dragon?raw";
import askMatchJa from "../../../packages/dragon/examples/ask-match.dragon?raw";
import askMatchEn from "../../../packages/dragon/examples/ask-match.en.dragon?raw";
import drinkMatchJa from "../../../packages/dragon/examples/drink-match.dragon?raw";
import drinkMatchEn from "../../../packages/dragon/examples/drink-match.en.dragon?raw";
import feeNestJa from "../../../packages/dragon/examples/fee-nest.dragon?raw";
import feeNestEn from "../../../packages/dragon/examples/fee-nest.en.dragon?raw";
import secretNestJa from "../../../packages/dragon/examples/secret-nest.dragon?raw";
import secretNestEn from "../../../packages/dragon/examples/secret-nest.en.dragon?raw";
import buyNetJa from "../../../packages/dragon/examples/buy-net.dragon?raw";
import buyNetEn from "../../../packages/dragon/examples/buy-net.en.dragon?raw";
import returnStepsJa from "../../../packages/dragon/examples/return-steps.dragon?raw";
import returnStepsEn from "../../../packages/dragon/examples/return-steps.en.dragon?raw";
import coffeeStepsJa from "../../../packages/dragon/examples/coffee-steps.dragon?raw";
import coffeeStepsEn from "../../../packages/dragon/examples/coffee-steps.en.dragon?raw";
import cartCompareJa from "../../../packages/dragon/examples/cart-compare.dragon?raw";
import cartCompareEn from "../../../packages/dragon/examples/cart-compare.en.dragon?raw";
import rentCompareJa from "../../../packages/dragon/examples/rent-compare.dragon?raw";
import rentCompareEn from "../../../packages/dragon/examples/rent-compare.en.dragon?raw";
import shipTableJa from "../../../packages/dragon/examples/ship-table.dragon?raw";
import shipTableEn from "../../../packages/dragon/examples/ship-table.en.dragon?raw";
import tokenTableJa from "../../../packages/dragon/examples/token-table.dragon?raw";
import tokenTableEn from "../../../packages/dragon/examples/token-table.en.dragon?raw";
import launchPlanJa from "../../../packages/dragon/examples/launch-plan.dragon?raw";
import launchPlanEn from "../../../packages/dragon/examples/launch-plan.en.dragon?raw";
import chainPlanJa from "../../../packages/dragon/examples/chain-plan.dragon?raw";
import chainPlanEn from "../../../packages/dragon/examples/chain-plan.en.dragon?raw";
import priceSumJa from "../../../packages/dragon/examples/price-sum.dragon?raw";
import priceSumEn from "../../../packages/dragon/examples/price-sum.en.dragon?raw";
import billSumJa from "../../../packages/dragon/examples/bill-sum.dragon?raw";
import billSumEn from "../../../packages/dragon/examples/bill-sum.en.dragon?raw";
import stockScaleJa from "../../../packages/dragon/examples/stock-scale.dragon?raw";
import stockScaleEn from "../../../packages/dragon/examples/stock-scale.en.dragon?raw";
import sleepScaleJa from "../../../packages/dragon/examples/sleep-scale.dragon?raw";
import sleepScaleEn from "../../../packages/dragon/examples/sleep-scale.en.dragon?raw";
import monthStatJa from "../../../packages/dragon/examples/month-stat.dragon?raw";
import monthStatEn from "../../../packages/dragon/examples/month-stat.en.dragon?raw";
import siteStatJa from "../../../packages/dragon/examples/site-stat.dragon?raw";
import siteStatEn from "../../../packages/dragon/examples/site-stat.en.dragon?raw";
import codePartsJa from "../../../packages/dragon/examples/code-parts.dragon?raw";
import codePartsEn from "../../../packages/dragon/examples/code-parts.en.dragon?raw";
import ipPartsJa from "../../../packages/dragon/examples/ip-parts.dragon?raw";
import ipPartsEn from "../../../packages/dragon/examples/ip-parts.en.dragon?raw";
import salesBarJa from "../../../packages/dragon/examples/sales-bar.dragon?raw";
import salesBarEn from "../../../packages/dragon/examples/sales-bar.en.dragon?raw";
import memberLineJa from "../../../packages/dragon/examples/member-line.dragon?raw";
import memberLineEn from "../../../packages/dragon/examples/member-line.en.dragon?raw";
import deviceDonutJa from "../../../packages/dragon/examples/device-donut.dragon?raw";
import deviceDonutEn from "../../../packages/dragon/examples/device-donut.en.dragon?raw";
import buyFunnelJa from "../../../packages/dragon/examples/buy-funnel.dragon?raw";
import buyFunnelEn from "../../../packages/dragon/examples/buy-funnel.en.dragon?raw";
import profitWaterfallJa from "../../../packages/dragon/examples/profit-waterfall.dragon?raw";
import profitWaterfallEn from "../../../packages/dragon/examples/profit-waterfall.en.dragon?raw";
import payDotsJa from "../../../packages/dragon/examples/pay-dots.dragon?raw";
import payDotsEn from "../../../packages/dragon/examples/pay-dots.en.dragon?raw";
import returnSankeyJa from "../../../packages/dragon/examples/return-sankey.dragon?raw";
import returnSankeyEn from "../../../packages/dragon/examples/return-sankey.en.dragon?raw";
import busyHeatJa from "../../../packages/dragon/examples/busy-heat.dragon?raw";
import busyHeatEn from "../../../packages/dragon/examples/busy-heat.en.dragon?raw";
import salesColumnJa from "../../../packages/dragon/examples/sales-column.dragon?raw";
import salesColumnEn from "../../../packages/dragon/examples/sales-column.en.dragon?raw";

import type { LaterExampleKey } from "./examples";
import type { Lang } from "./text";

export const LATER_EXAMPLES: Record<LaterExampleKey, Record<Lang, string>> = {
  "purchase-shoes": { ja: purchase0Ja, en: purchase0En },
  "purchase-standard": { ja: purchase1Ja, en: purchase1En },
  "purchase-quantity": { ja: purchase2Ja, en: purchase2En },
  "purchase-retry": { ja: purchase3Ja, en: purchase3En },
  api: { ja: apiJa, en: apiEn },
  retry: { ja: retryJa, en: retryEn },
  intro: { ja: introJa, en: introEn },
  oauth: { ja: oauthJa, en: oauthEn },
  ccip: { ja: ccipJa, en: ccipEn },
  wallet: { ja: walletJa, en: walletEn },
  bridge: { ja: bridgeJa, en: bridgeEn },
  order: { ja: orderJa, en: orderEn },
  rebase: { ja: rebaseJa, en: rebaseEn },
  merge: { ja: mergeJa, en: mergeEn },
  finality: { ja: finalityJa, en: finalityEn },
  withdraw: { ja: withdrawJa, en: withdrawEn },
  "release-plan": { ja: releasePlanJa, en: releasePlanEn },
  merkle: { ja: merkleJa, en: merkleEn },
  auction: { ja: auctionJa, en: auctionEn },
  "tx-block": { ja: txBlockJa, en: txBlockEn },
  "canton-network": { ja: cantonNetworkJa, en: cantonNetworkEn },
  "canton-checks": { ja: cantonChecksJa, en: cantonChecksEn },
  swap: { ja: swapJa, en: swapEn },
  "swap-revert": { ja: swapRevertJa, en: swapRevertEn },
  "swap-two-hops": { ja: swapTwoHopsJa, en: swapTwoHopsEn },
  "swap-retry": { ja: swapRetryJa, en: swapRetryEn },
  "vault-proxy": { ja: vaultProxyJa, en: vaultProxyEn },
  aggregator: { ja: aggregatorJa, en: aggregatorEn },
  "os-share": { ja: osShareJa, en: osShareEn },
  tickets: { ja: ticketsJa, en: ticketsEn },
  "login-check": { ja: loginCheckJa, en: loginCheckEn },
  "login-all-paths": { ja: loginAllPathsJa, en: loginAllPathsEn },
  shop: { ja: shopJa, en: shopEn },
  video: { ja: videoJa, en: videoEn },
  "tx-status": { ja: txStatusJa, en: txStatusEn },
  subscription: { ja: subscriptionJa, en: subscriptionEn },
  "support-ticket": { ja: supportTicketJa, en: supportTicketEn },
  hotfix: { ja: hotfixJa, en: hotfixEn },
  squash: { ja: squashJa, en: squashEn },
  "shop-opening": { ja: shopOpeningJa, en: shopOpeningEn },
  tournament: { ja: tournamentJa, en: tournamentEn },
  sitemap: { ja: sitemapJa, en: sitemapEn },
  "org-chart": { ja: organizationJa, en: organizationEn },
  "hd-wallet": { ja: hdWalletJa, en: hdWalletEn },
  clinic: { ja: clinicJa, en: clinicEn },
  kanban: { ja: kanbanJa, en: kanbanEn },
  "release-flow": { ja: releaseFlowJa, en: releaseFlowEn },
  "contract-audit": { ja: contractAuditJa, en: contractAuditEn },
  "rollup-batch": { ja: rollupBatchJa, en: rollupBatchEn },
  "l2-finality": { ja: l2FinalityJa, en: l2FinalityEn },
  "web-request": { ja: webRequestJa, en: webRequestEn },
  "video-publish": { ja: videoPublishJa, en: videoPublishEn },
  "checkout-lanes": { ja: checkoutLanesJa, en: checkoutLanesEn },
  "stock-reserve": { ja: stockReserveJa, en: stockReserveEn },
  multisig: { ja: multisigJa, en: multisigEn },
  "reply-ways": { ja: replyWaysJa, en: replyWaysEn },
  "gas-fee": { ja: gasFeeJa, en: gasFeeEn },
  "staking-rewards": { ja: stakingRewardsJa, en: stakingRewardsEn },
  "shop-funnel": { ja: shopFunnelJa, en: shopFunnelEn },
  "wallet-onboarding": { ja: walletOnboardingJa, en: walletOnboardingEn },
  "bakery-sales": { ja: bakerySalesJa, en: bakerySalesEn },
  "approve-deposit": { ja: approveDepositJa, en: approveDepositEn },
  "return-check": { ja: returnCheckJa, en: returnCheckEn },
  "eth-slot": { ja: ethSlotJa, en: ethSlotEn },
  sprint: { ja: sprintJa, en: sprintEn },
  pdca: { ja: pdcaJa, en: pdcaEn },
  restake: { ja: restakeJa, en: restakeEn },
  "focus-clock": { ja: focusClockJa, en: focusClockEn },
  "farm-year": { ja: farmYearJa, en: farmYearEn },
  "budget-app": { ja: budgetAppJa, en: budgetAppEn },
  "trip-plan": { ja: tripPlanJa, en: tripPlanEn },
  "dao-proposal": { ja: daoProposalJa, en: daoProposalEn },
  "wallet-ux": { ja: walletUxJa, en: walletUxEn },
  "order-total": { ja: orderTotalJa, en: orderTotalEn },
  "library-loan": { ja: libraryLoanJa, en: libraryLoanEn },
  "nft-sale": { ja: nftSaleJa, en: nftSaleEn },
  "token-transfer": { ja: tokenTransferJa, en: tokenTransferEn },
  "task-priority": { ja: taskPriorityJa, en: taskPriorityEn },
  "risk-matrix": { ja: riskMatrixJa, en: riskMatrixEn },
  "feature-scores": { ja: featureScoresJa, en: featureScoresEn },
  "token-listing": { ja: tokenListingJa, en: tokenListingEn },
  "chain-choice": { ja: chainChoiceJa, en: chainChoiceEn },
  "wallet-usage": { ja: walletUsageJa, en: walletUsageEn },
  "l2-chains": { ja: l2ChainsJa, en: l2ChainsEn },
  hobbies: { ja: hobbiesJa, en: hobbiesEn },
  skills: { ja: skillsJa, en: skillsEn },
  "token-allocation": { ja: tokenAllocationJa, en: tokenAllocationEn },
  "fee-split": { ja: feeSplitJa, en: feeSplitEn },
  salary: { ja: salaryJa, en: salaryEn },
  revenue: { ja: revenueJa, en: revenueEn },
  "day-hours": { ja: dayHoursJa, en: dayHoursEn },
  "phone-storage": { ja: phoneStorageJa, en: phoneStorageEn },
  "device-dots": { ja: deviceDotsJa, en: deviceDotsEn },
  "wallet-dots": { ja: walletDotsJa, en: walletDotsEn },
  "photo-delivery": { ja: photoDeliveryJa, en: photoDeliveryEn },
  "transfer-check": { ja: transferCheckJa, en: transferCheckEn },
  "signup-check": { ja: signupCheckJa, en: signupCheckEn },
  "refund-check": { ja: refundCheckJa, en: refundCheckEn },
  "airdrop-check": { ja: airdropCheckJa, en: airdropCheckEn },
  "note-transfer": { ja: noteTransferJa, en: noteTransferEn },
  "book-club": { ja: bookClubJa, en: bookClubEn },
  "cafe-points": { ja: cafePointsJa, en: cafePointsEn },
  "nft-escrow": { ja: nftEscrowJa, en: nftEscrowEn },
  "utxo-set": { ja: utxoSetJa, en: utxoSetEn },
  "warehouse-lots": { ja: warehouseLotsJa, en: warehouseLotsEn },
  "daml-acs": { ja: damlAcsJa, en: damlAcsEn },
  "coupon-double": { ja: couponDoubleJa, en: couponDoubleEn },
  "utxo-chain": { ja: utxoChainJa, en: utxoChainEn },
  "utxo-daml": { ja: utxoDamlJa, en: utxoDamlEn },
  "sql-nosql": { ja: sqlNosqlJa, en: sqlNosqlEn },
  "rest-graphql": { ja: restGraphqlJa, en: restGraphqlEn },
  "git-svn": { ja: gitSvnJa, en: gitSvnEn },
  "page-layers": { ja: pageLayersJa, en: pageLayersEn },
  "net-layers": { ja: netLayersJa, en: netLayersEn },
  "ask-match": { ja: askMatchJa, en: askMatchEn },
  "drink-match": { ja: drinkMatchJa, en: drinkMatchEn },
  "fee-nest": { ja: feeNestJa, en: feeNestEn },
  "secret-nest": { ja: secretNestJa, en: secretNestEn },
  "buy-net": { ja: buyNetJa, en: buyNetEn },
  "return-steps": { ja: returnStepsJa, en: returnStepsEn },
  "coffee-steps": { ja: coffeeStepsJa, en: coffeeStepsEn },
  "cart-compare": { ja: cartCompareJa, en: cartCompareEn },
  "rent-compare": { ja: rentCompareJa, en: rentCompareEn },
  "ship-table": { ja: shipTableJa, en: shipTableEn },
  "token-table": { ja: tokenTableJa, en: tokenTableEn },
  "launch-plan": { ja: launchPlanJa, en: launchPlanEn },
  "chain-plan": { ja: chainPlanJa, en: chainPlanEn },
  "price-sum": { ja: priceSumJa, en: priceSumEn },
  "bill-sum": { ja: billSumJa, en: billSumEn },
  "stock-scale": { ja: stockScaleJa, en: stockScaleEn },
  "sleep-scale": { ja: sleepScaleJa, en: sleepScaleEn },
  "month-stat": { ja: monthStatJa, en: monthStatEn },
  "site-stat": { ja: siteStatJa, en: siteStatEn },
  "code-parts": { ja: codePartsJa, en: codePartsEn },
  "ip-parts": { ja: ipPartsJa, en: ipPartsEn },
  "sales-bar": { ja: salesBarJa, en: salesBarEn },
  "member-line": { ja: memberLineJa, en: memberLineEn },
  "device-donut": { ja: deviceDonutJa, en: deviceDonutEn },
  "buy-funnel": { ja: buyFunnelJa, en: buyFunnelEn },
  "profit-waterfall": { ja: profitWaterfallJa, en: profitWaterfallEn },
  "pay-dots": { ja: payDotsJa, en: payDotsEn },
  "return-sankey": { ja: returnSankeyJa, en: returnSankeyEn },
  "busy-heat": { ja: busyHeatJa, en: busyHeatEn },
  "sales-column": { ja: salesColumnJa, en: salesColumnEn },
};

/**
 * 見本が使うブロックの読み方を `read` で読んでから記法を返す (#3349)。題と種類を引く所が待つ `LATER_EXAMPLES` だけが呼ぶ。
 * 処理をこの塊に置くのは、最初に読む script に入れないため (#3505)。
 * 読み方を読む処理を受け取るのは、この塊が軽い入口を直に読むと build が軽い入口を最初に読む別の script に分けるため
 */
export async function withReadings(read: (text: string) => Promise<unknown>): Promise<typeof LATER_EXAMPLES> {
  await Promise.all(Object.values(LATER_EXAMPLES).flatMap((texts) => Object.values(texts).map(read)));
  return LATER_EXAMPLES;
}

# Kept R1 / Kept R1+ Disjoint Evaluation Scoreboard & End-to-End Cost Ledger

Generated: 2026-12-02T09:29:26.953Z

## 1. Main Accuracy Comparison

| Run Tag | Split | Tier | Stores | Pres. ($E\to E'$) | LME Overall | LME Ans | LME Abs | LoCoMo All | LoCoMo Cat 1–4 | LoCoMo Cat 5 | Δ vs Kept 4.0 | Total USD | USD / Q |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `test_v2_r1plus_lme_run1` | test | r1plus | postfix_lossless | ON | 89.00% | 89.36% | 83.33% | — | — | — | +13 (+32/-19) | $0.5793 | $0.00145 |
| `test_v2_r1plus_lme_run2` | test | r1plus | postfix_lossless | ON | 89.75% | 89.89% | 87.50% | — | — | — | +16 (+34/-18) | $0.2944 | $0.00074 |
| `test_v2_r1plus_lme_run3` | test | r1plus | postfix_lossless | ON | 90.00% | 90.43% | 83.33% | — | — | — | +17 (+34/-17) | $0.2513 | $0.00063 |
| `test_v2_r1_lme_run1` | test | r1 | postfix_lossless | ON | 83.75% | 83.51% | 87.50% | — | — | — | -8 (+26/-34) | $0.0939 | $0.00023 |
| `test_v2_r1plus_locomo_run1` | test | r1plus | postfix_lossless | ON | — | — | — | 85.84% | 85.24% | 87.94% | +51 (+123/-72) | $1.8344 | $0.00097 |
| `test_r1plus_locomo_run1` | test | r1plus | postfix_lossless | ON | — | — | — | 85.84% | 85.17% | 88.18% | +51 (+118/-67) | $2.4300 | $0.00129 |
| `test_r1_locomo_run1` | test | r1 | postfix_lossless | ON | — | — | — | 82.40% | 80.25% | 89.83% | -14 (+122/-136) | $0.4358 | $0.00023 |
| `dev_v2_postfix_lme` | dev | r1plus | postfix_lossless | ON | 94.00% | 93.62% | 100.00% | — | — | — | +9 (+11/-2) | $0.1391 | $0.00139 |
| `dev_v2_postfix_r1_lme` | dev | r1 | postfix_lossless | ON | 82.00% | 80.85% | 100.00% | — | — | — | -3 (+10/-13) | $0.0260 | $0.00026 |
| `dev_v2b_r1_lme` | dev | r1 | legacy_pre_fix | ON | 72.00% | 71.28% | 83.33% | — | — | — | -13 (+12/-25) | $0.0185 | $0.00018 |
| `abl_v2_full_lme` | dev | r1plus | legacy_pre_fix | ON | 90.00% | 90.43% | 83.33% | — | — | — | +5 (+11/-6) | $0.0742 | $0.00074 |
| `abl_v2_no_arvb_lme` | dev | r1plus | legacy_pre_fix | ON | 85.00% | 84.04% | 100.00% | — | — | — | +0 (+10/-10) | $0.0937 | $0.00094 |
| `abl_v2_no_p1_lme` | dev | r1plus | legacy_pre_fix | ON | 90.00% | 89.36% | 100.00% | — | — | — | +5 (+9/-4) | $0.0650 | $0.00065 |
| `abl_v2_no_p2_lme` | dev | r1plus | legacy_pre_fix | ON | 93.00% | 92.55% | 100.00% | — | — | — | +8 (+10/-2) | $0.0638 | $0.00064 |
| `abl_v2_no_p3_lme` | dev | r1plus | legacy_pre_fix | ON | 91.00% | 90.43% | 100.00% | — | — | — | +6 (+9/-3) | $0.0634 | $0.00063 |
| `abl_v2_no_p5_lme` | dev | r1plus | legacy_pre_fix | ON | 95.00% | 94.68% | 100.00% | — | — | — | +10 (+11/-1) | $0.0857 | $0.00086 |
| `abl_v2_no_pres_lme` | dev | r1plus | legacy_pre_fix | OFF | 90.00% | 89.36% | 100.00% | — | — | — | +5 (+9/-4) | $0.0973 | $0.00097 |
| `dev_v2c_locomo` | dev | r1plus | postfix_lossless | ON | — | — | — | 86.00% | 84.42% | 91.30% | +0 (+5/-5) | $0.0943 | $0.00094 |
| `abl_v2_no_p1_loco` | dev | r1plus | postfix_lossless | ON | — | — | — | 83.00% | 81.82% | 86.96% | -3 (+4/-7) | $0.0827 | $0.00083 |
| `abl_v2_no_p4_loco` | dev | r1plus | postfix_lossless | ON | — | — | — | 85.00% | 84.42% | 86.96% | -1 (+5/-6) | $0.0687 | $0.00069 |
| `abl_v2_no_p5_loco` | dev | r1plus | postfix_lossless | ON | — | — | — | 86.00% | 83.12% | 95.65% | +0 (+6/-6) | $0.0740 | $0.00074 |
| `abl_v2_no_pres_loco` | dev | r1plus | postfix_lossless | OFF | — | — | — | 84.00% | 80.52% | 95.65% | -2 (+5/-7) | $0.0946 | $0.00095 |

## 2. End-to-End Multi-Stage Cost Breakdown (UsageLedger)

### `test_v2_r1plus_lme_run1`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 1065 | 1820672 | 1222563 | 51759 | ¥1.4660 | $0.2022 |
| `answering_deep` | 400 | 103680 | 2247985 | 120946 | ¥2.7338 | $0.3771 |
| **TOTAL** | **1465** | **1924352** | **3470548** | **172705** | **¥4.1999** | **$0.5793** |

### `test_v2_r1plus_lme_run2`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 1065 | 2673975 | 369362 | 51913 | ¥0.6305 | $0.0870 |
| `answering_deep` | 400 | 1282542 | 1056832 | 105423 | ¥1.5042 | $0.2075 |
| **TOTAL** | **1465** | **3956517** | **1426194** | **157336** | **¥2.1347** | **$0.2944** |

### `test_v2_r1plus_lme_run3`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 1061 | 2703653 | 324846 | 51518 | ¥0.5850 | $0.0807 |
| `answering_deep` | 400 | 1501415 | 823777 | 95798 | ¥1.2370 | $0.1706 |
| **TOTAL** | **1461** | **4205068** | **1148623** | **147316** | **¥1.8220** | **$0.2513** |

### `test_v2_r1_lme_run1`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `answering_tight` | 400 | 102400 | 399944 | 69608 | ¥0.6804 | $0.0939 |
| **TOTAL** | **400** | **102400** | **399944** | **69608** | **¥0.6804** | **$0.0939** |

### `test_v2_r1plus_locomo_run1`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 5098 | 12302974 | 3080934 | 243200 | ¥4.2998 | $0.5931 |
| `answering_deep` | 1886 | 4078720 | 7241388 | 419192 | ¥8.9997 | $1.2413 |
| **TOTAL** | **6984** | **16381694** | **10322322** | **662392** | **¥13.2995** | **$1.8344** |

### `test_r1plus_locomo_run1`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 5055 | 8948736 | 6189218 | 245016 | ¥7.3483 | $1.0136 |
| `answering_deep` | 1886 | 1882368 | 8691984 | 384940 | ¥10.2694 | $1.4165 |
| **TOTAL** | **6941** | **10831104** | **14881202** | **629956** | **¥17.6176** | **$2.4300** |

### `test_r1_locomo_run1`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `answering_tight` | 1886 | 572160 | 1850912 | 324365 | ¥3.1598 | $0.4358 |
| **TOTAL** | **1886** | **572160** | **1850912** | **324365** | **¥3.1598** | **$0.4358** |

### `dev_v2_postfix_lme`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 273 | 476160 | 307047 | 13453 | ¥0.3704 | $0.0511 |
| `answering_deep` | 100 | 25600 | 561300 | 19129 | ¥0.6383 | $0.0880 |
| **TOTAL** | **373** | **501760** | **868347** | **32582** | **¥1.0087** | **$0.1391** |

### `dev_v2_postfix_r1_lme`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `answering_tight` | 100 | 25600 | 99991 | 21933 | ¥0.1882 | $0.0260 |
| **TOTAL** | **100** | **25600** | **99991** | **21933** | **¥0.1882** | **$0.0260** |

### `dev_v2b_r1_lme`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `answering_tight` | 100 | 62080 | 61018 | 18037 | ¥0.1344 | $0.0185 |
| **TOTAL** | **100** | **62080** | **61018** | **18037** | **¥0.1344** | **$0.0185** |

### `abl_v2_full_lme`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 283 | 642283 | 90355 | 13304 | ¥0.1564 | $0.0216 |
| `answering_deep` | 100 | 312190 | 256640 | 29658 | ¥0.3815 | $0.0526 |
| **TOTAL** | **383** | **954473** | **346995** | **42962** | **¥0.5379** | **$0.0742** |

### `abl_v2_no_arvb_lme`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 283 | 597888 | 135912 | 13225 | ¥0.2008 | $0.0277 |
| `answering_deep` | 100 | 179584 | 379489 | 23795 | ¥0.4783 | $0.0660 |
| **TOTAL** | **383** | **777472** | **515401** | **37020** | **¥0.6790** | **$0.0937** |

### `abl_v2_no_p1_lme`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 283 | 662121 | 68769 | 13338 | ¥0.1354 | $0.0187 |
| `answering_deep` | 100 | 326399 | 240691 | 22215 | ¥0.3361 | $0.0464 |
| **TOTAL** | **383** | **988520** | **309460** | **35553** | **¥0.4714** | **$0.0650** |

### `abl_v2_no_p2_lme`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 282 | 649574 | 80199 | 13043 | ¥0.1454 | $0.0200 |
| `answering_deep` | 100 | 336381 | 212935 | 24435 | ¥0.3174 | $0.0438 |
| **TOTAL** | **382** | **985955** | **293134** | **37478** | **¥0.4628** | **$0.0638** |

### `abl_v2_no_p3_lme`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 281 | 647404 | 75516 | 13284 | ¥0.1416 | $0.0195 |
| `answering_deep` | 100 | 335613 | 224541 | 21647 | ¥0.3178 | $0.0438 |
| **TOTAL** | **381** | **983017** | **300057** | **34931** | **¥0.4594** | **$0.0634** |

### `abl_v2_no_p5_lme`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 283 | 667488 | 63289 | 13173 | ¥0.1293 | $0.0178 |
| `answering_deep` | 100 | 166397 | 394872 | 23453 | ¥0.4920 | $0.0679 |
| **TOTAL** | **383** | **833885** | **458161** | **36626** | **¥0.6213** | **$0.0857** |

### `abl_v2_no_pres_lme`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 284 | 658138 | 74956 | 12927 | ¥0.1398 | $0.0193 |
| `answering_deep` | 100 | 86784 | 465330 | 24570 | ¥0.5653 | $0.0780 |
| **TOTAL** | **384** | **744922** | **540286** | **37497** | **¥0.7052** | **$0.0973** |

### `dev_v2c_locomo`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 272 | 658688 | 165031 | 12725 | ¥0.2291 | $0.0316 |
| `answering_deep` | 100 | 226944 | 363672 | 21660 | ¥0.4549 | $0.0627 |
| **TOTAL** | **372** | **885632** | **528703** | **34385** | **¥0.6840** | **$0.0943** |

### `abl_v2_no_p1_loco`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 276 | 748778 | 88339 | 13161 | ¥0.1560 | $0.0215 |
| `answering_deep` | 100 | 256384 | 349641 | 22159 | ¥0.4434 | $0.0612 |
| **TOTAL** | **376** | **1005162** | **437980** | **35320** | **¥0.5994** | **$0.0827** |

### `abl_v2_no_p4_loco`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 274 | 714473 | 113061 | 12940 | ¥0.1791 | $0.0247 |
| `answering_deep` | 100 | 379638 | 212664 | 24594 | ¥0.3186 | $0.0439 |
| **TOTAL** | **374** | **1094111** | **325725** | **37534** | **¥0.4977** | **$0.0687** |

### `abl_v2_no_p5_loco`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 276 | 760682 | 81859 | 13566 | ¥0.1513 | $0.0209 |
| `answering_deep` | 100 | 304763 | 288604 | 22697 | ¥0.3855 | $0.0532 |
| **TOTAL** | **376** | **1065445** | **370463** | **36263** | **¥0.5368** | **$0.0740** |

### `abl_v2_no_pres_loco`

| Stage | Calls | Cached In | Uncached In | Output | RMB (¥) | USD ($) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `controller` | 278 | 746470 | 95393 | 13063 | ¥0.1626 | $0.0224 |
| `answering_deep` | 100 | 149632 | 455045 | 16359 | ¥0.5235 | $0.0722 |
| **TOTAL** | **378** | **896102** | **550438** | **29422** | **¥0.6860** | **$0.0946** |

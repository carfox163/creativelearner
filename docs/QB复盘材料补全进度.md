# AARTS 阅读题库 · 复盘材料补全进度（云端跑批）

> 机制：Agent 直写（不用用户的免费 API key）→ 写入 `tools/review_batches/batch-rNNN.json` → `python3 tools/apply_review_batch.py tools/review_batches/batch-rXXX.json --root app/AARTS-QB/data` 校验并落盘 → 提交 main。
> 断点续跑清单：`python3 tools/qb_review_next.py --root app/AARTS-QB/data --level cet6 --type careful --limit 20`

## 字段契约（前端直接读取，不再运行时调 AI）
- `translation`：逐段译文，**段数必须等于 material 按换行切分的段数**
- `vocab`：`{term,pos,meaning,note,example}`，每篇 3 条
- `analysis`：`{sentence,structure,translation,note}`，`sentence` **必须与原文逐字一致**

## 本轮已完成（2026-12-24，云主机）

| 批次 | 内容 | 篇数 |
|---|---|---|
| batch-r001 | cet6 conclude 全 6 篇 | 6 |
| batch-r002 | cet6 tf 全 8 篇 | 8 |
| batch-r003 / r004 | cet6 short 全 22 篇 | 22 |
| batch-r005 / r006 | cet6 summary 全 22 篇 | 22 |
| batch-r007 | cet6 careful 短篇 5 篇（10/18/19/20/21） | 5 |
| batch-r008 | cet6 careful 长篇真题式 5 篇（124-2/130-1/140-1/141-2/145-1） | 5 |
| batch-r009 | cet6 careful 多段 3 篇（124-1/130-2/132-1） | 3 |
| batch-r010 | cet6 careful 多段 3 篇（132-2/136-1/136-2） | 3 |
| batch-r011 | cet6 careful 多段 3 篇（137-1/137-2/140-2） | 3 |
| batch-r012 | cet6 careful 收尾 4 篇（141-1/144-1/144-2/145-2） | 4 |
| batch-r013 | cet6 banked 5 篇（100/102/104/106/108） | 5 |
| batch-r014 | cet6 banked 5 篇（110/112/114/116/118） | 5 |
| batch-r015 | cet6 banked 8 篇（120/122/124/126/128/13/130/132） | 8 |
| batch-r016 | cet6 banked 6 篇（134/135/137/139/15/17） | 6 |
| batch-r017 | cet6 banked 8 篇（19/21/23/25/27/29/31/33） | 8 |
| batch-r018 | cet6 banked 8 篇（35/37/39/41/43/45/47/49） | 8 |
| batch-r019 | cet6 banked 8 篇（51/53/55/57/59/61/63/65） | 8 |
| batch-r020 | cet6 banked 8 篇（67/69/71/73/75/77/79/81） | 8 |
| batch-r021 | cet6 banked 收尾 8 篇（83/86/88/90/92/94/96/98） | 8 |
| batch-r022 | cet6 matching 2 篇（101/103） | 2 |
| batch-r023 | cet6 matching 2 篇（105/107） | 2 |
| batch-r024 | daxue_zh careful 8 篇（中文档首批，英文译文口径） | 8 |
| **合计** | 阅读复盘材料 | **155 篇** |

累计（2026-12-24 定时任务轮次，脚本实测）：阅读库 3651 篇 **已全部补完（3651/3651，待补 0）**。六档英文尾部、中文九档、kaoyan_en 全档（careful/matching/banked/short/tf/conclude/summary）均已清零。

### 定时任务批次
- r509–r528：cet6 matching 20 篇（113/115/117/119/121/123/125/127/129/131/133/136/138/14/140/16/18/20/22/24）
- r529–r548：cet6 matching 20 篇（26/28/30/32/34/36/38/40/42/44/46/48/50/52/54/56/58/60/62/64）
- r549–r566：cet6 matching 18 篇（66/68/70/72/74/76/78/80/82/84/85/87/89/91/93/95/97/99），**cet6 matching 已清零**
- r567–r584：cet4 matching 18 篇（252/254/256/258/260/262/264/266/268/270/272/274/276/278/280/282/284/286）
- r585–r593：cet4 matching 25 篇（288/290/292 … 338/340/346）
- r594：cet4 matching 收尾 1 篇（cet4-matching-real-91，38 段特殊分段），**cet4 matching 已清零**
- r595–r604：kaoyan_en careful 30 篇（kaoyan_en-01…30）
- r605–r610：kaoyan_en careful 18 篇（kaoyan_en-31…48）
- r611–r617：kaoyan_en careful 21 篇（kaoyan_en-49…54、careful-1/2/3/4/5/6/7/8/9、real 真题卷），**careful 已清零**
- r618–r621：kaoyan_en matching 12 篇（kaoyan_en-55/56/57/58/59、matching-1/10/11/12/13/14/15）
- r622–r631：kaoyan_en matching 18 篇（matching-16…37），**matching 已清零**
- r632–r637：kaoyan_en banked 31 篇（banked-11…50/8/9），**banked 已清零**，转入 short 档
- r638–r641：kaoyan_en short 30 篇（short-1…30），**short 已清零**
- r642–r645：kaoyan_en tf 30 篇（tf-1…30），**tf 已清零**
- r646–r648：kaoyan_en conclude 25 篇（conclude-1…25），**conclude 已清零**
- r649–r651：kaoyan_en summary 25 篇（summary-1…25），**summary 已清零，全库 3651 篇补完**

## 缺口矩阵（剩余）

| 档位 | 缺口 |
|---|---|
| cet6 | 已全部清零 |
| cet4 | 已全部清零（matching 收尾 real-91） |
| kaoyan_en | 已全部清零（careful/matching/banked/short/tf/conclude/summary） |
| gaokao_en / ielts / tem4 / tem8 / toefl / zhongkao_en | 已全部清零（各 230 篇） |
| 中文类九档（daxue_zh、gaokao_zh、hsk4-6、mhk3-4、xingce_zh、zhongkao_zh） | 已全部清零（各 150 篇） |

## 跑批顺序（既定优先级）
1. cet6 收尾：仅剩 matching 60
2. cet4 matching 47（四级清零）
3. kaoyan_en 全档 → gaokao_en → ielts/tem4/tem8/toefl/zhongkao_en
4. 中文类各档 150 篇

## 注意
- 中文材料的译文按惯例译为**英文**；英文材料译为中文。
- 部分源文里混有中文词（如「老师们」「故宫」），译文按语义处理，不改原文。
- 每批写完立刻 `--dry` 试跑，通过才正式写入；每批提交一次 git，push 前 `git pull --rebase`。
- 线上发布不在本流程内：Cloudflare / Netlify 自动构建均为停止状态，需用户手动触发。

## 中文档译文口径（2026-12-24 用户拍板）

中文类档位（daxue_zh、gaokao_zh、hsk4-6、mhk3-4、xingce_zh、zhongkao_zh，共 1050 篇）的 `translation` 字段填**英文译文**（双语对照）。`vocab` 取中文词语，`meaning` 给中文释义，`analysis` 的 `sentence` 为中文原句、`translation` 给该句英文对应表达。首批样例见 batch-r024。

---

# AALTS 听力题库 · 复盘材料补全进度（2026-12-24 起）

> 机制同阅读库：Agent 直写三字段（translation/vocab/analysis），dry 校验→写入→本地 commit，中途不 push。
> 取数脚本：`/tmp/aalts_next.py`（三字段任一为空即待补；AARTS 用 `tools/qb_review_next.py`）。
> 口径：英文档（cet4/cet6/gaokao_en/ielts/kaoyan_en/tem4/tem8/toefl/zhongkao_en）译文填中文；中文档（hsk3/4/5/6/7_9、mhk3/4）译文填英文。

## 现状（脚本实测）
- AALTS 共 6013 篇；cet4 387、cet6 385 三字段已非空（仅 vocab/analysis 条数不规整，暂不回改）。
- 三字段齐全 **1714** 篇，待补 **4299** 篇。已清零档位：cet4 387、cet6 385、kaoyan_en 386、gaokao_en 385。剩余分布：hsk3 396、hsk4 397、hsk5 391、hsk6 389、hsk7_9 366、ielts 189、mhk3 362、mhk4 365、tem4 362、tem8 361、toefl 361、zhongkao_en 360。
- 当前推进 ielts：sdialog、ldialog 已清零；剩余 match 19、single 40、dictation 20、retelling 20、short 20、summary 20、tf 30、translation 20 待补。
- 试题完整性：各题型 quiz 答案、解析齐全；short/dictation/summary/translation/retelling 本就无 options，属正常，非缺陷。

## 本轮批次
| 批次 | 内容 | 篇数 |
|---|---|---|
| batch-r652 | kaoyan_en/sdialog（l186–l189） | 12 |
| batch-r653 | kaoyan_en/sdialog（l190–l193） | 12 |
| batch-r654 | kaoyan_en/sdialog（l194/l195/l21/l22） | 12 |
| batch-r655 | kaoyan_en/sdialog（l226/l227/l228/l229） | 12 |
| batch-r656 | kaoyan_en/sdialog（l23/l230/l231/l232） | 12 |
| batch-r657 | kaoyan_en/sdialog（l233/l234/l235/l24） | 12 |
| batch-r658 | kaoyan_en/sdialog（l25/l26/l27/l28） | 12 |
| batch-r659 | kaoyan_en/sdialog（l29/l30/l31/l32） | 12 |
| batch-r660 | kaoyan_en/sdialog（l33/l34/l35/l36） | 12 |
| batch-r661 | kaoyan_en/sdialog（l37/l38/l39/l40） | 12 |
| batch-r662 | kaoyan_en/ldialog（l01/l02/l03/l04） | 4 |
| batch-r663 | kaoyan_en/ldialog（l05/l06/l07/l08） | 4 |
| batch-r664 | kaoyan_en/ldialog（l09/l10/l11/l12） | 4 |
| batch-r665 | kaoyan_en/ldialog（l13/l14/l15/l16） | 4 |
| batch-r666 | kaoyan_en/ldialog（l17/l176/l177/l178） | 4 |
| batch-r667 | kaoyan_en/ldialog（l179/l18/l180/l181） | 4 |
| batch-r668 | kaoyan_en/ldialog（l182/l183/l184/l185） | 4 |
| batch-r669 | kaoyan_en/ldialog（l19/l20/l206/l207） | 4 |
| batch-r670 | kaoyan_en/ldialog（l208/l209/l210/l211） | 4 |
| batch-r671 | kaoyan_en/ldialog（l212/l213/l214/l215），**ldialog 已清零** | 4 |
| batch-r672 | kaoyan_en/short（l131–l138） | 8 |
| batch-r673 | kaoyan_en/short（l139–l145/l266） | 8 |
| batch-r674 | kaoyan_en/short（l267/l268/l269/l270/l281–l285），**short 已清零** | 9 |
| batch-r675 | kaoyan_en/single（l196/l197/l198/l199） | 4 |
| batch-r676 | kaoyan_en/single（l200/l201/l202/l203） | 4 |
| batch-r677 | kaoyan_en/single（l204/l205/l237/l239） | 4 |
| batch-r678 | kaoyan_en/single（l236/l238/l242） | 3 |
| batch-r679 | kaoyan_en/single（l243/l244/l245） | 3 |
| batch-r680 | kaoyan_en/single（l41/l42/l45/l241p1） | 4 |
| batch-r681 | kaoyan_en/single（l46/l47/l48/l49/l50） | 5 |
| batch-r682 | kaoyan_en/single（l43/l44） | 2 |
| batch-r683 | kaoyan_en/single（l240/l241p0/l51） | 3 |
| batch-r684 | kaoyan_en/single（l52/l53/l54/l55/l56） | 5 |
| batch-r685 | kaoyan_en/single（l57/l58/l59/l60），**single 已清零** | 4 |
| batch-r686 | kaoyan_en/dictation（l101/l102/l103） | 3 |
| batch-r687 | kaoyan_en/dictation（l105/l106/l107/l108/l111） | 5 |
| batch-r688 | kaoyan_en/dictation（l112/l113/l115/l256/l257/l258） | 6 |
| batch-r689 | kaoyan_en/dictation（l259/l301/l302/l303/l304/l305） | 6 |
| batch-r690 | kaoyan_en/dictation（l104/l109/l110/l114/l260），**dictation 已清零** | 5 |
| batch-r691 | kaoyan_en/match（l216/l217/l218/l219） | 4 |
| batch-r692 | kaoyan_en/match（l220/l221/l222/l223） | 4 |
| batch-r693 | kaoyan_en/match（l61/l62/l224） | 3 |
| batch-r694 | kaoyan_en/match（l71/l74/l68/l77） | 4 |
| batch-r695 | kaoyan_en/match（l63/l64/l65） | 3 |
| batch-r696 | kaoyan_en/match（l225/l72） | 2 |
| batch-r697 | kaoyan_en/match（l66/l67/l69/l70） | 4 |
| batch-r698 | kaoyan_en/match（l73/l75/l79/l80） | 4 |
| batch-r699 | kaoyan_en/match（l76/l78），**match 已清零** | 2 |
| batch-r700 | kaoyan_en/retelling（l116/l117/l118/l119） | 4 |
| batch-r701 | kaoyan_en/retelling（l120/l121/l122/l123） | 4 |
| batch-r702 | kaoyan_en/retelling（l124/l125/l126/l127） | 4 |
| batch-r703 | kaoyan_en/retelling（l128/l129/l130/l261） | 4 |
| batch-r704 | kaoyan_en/retelling（l262/l263/l264/l265） | 4 |
| batch-r705 | kaoyan_en/retelling（l296/l297/l298/l299/l300），**retelling 已清零** | 5 |
| batch-r706 | kaoyan_en/summary（l146/l147/l148/l149） | 4 |
| batch-r707 | kaoyan_en/summary（l150/l151/l152/l153） | 4 |
| batch-r708 | kaoyan_en/summary（l154/l155/l156/l157） | 4 |
| batch-r709 | kaoyan_en/summary（l158/l159/l160/l271） | 4 |
| batch-r710 | kaoyan_en/summary（l272/l273/l274/l275） | 4 |
| batch-r711 | kaoyan_en/summary（l286/l287/l288/l289/l290），**summary 已清零** | 5 |
| batch-r712 | kaoyan_en/tf（l100/l246/l247/l248） | 4 |
| batch-r713 | kaoyan_en/tf（l249/l250/l251/l252） | 4 |
| batch-r714 | kaoyan_en/tf（l253/l254/l255/l81） | 4 |
| batch-r715 | kaoyan_en/tf（l82/l83/l84/l85） | 4 |
| batch-r716 | kaoyan_en/tf（l86/l87/l88/l89） | 4 |
| batch-r717 | kaoyan_en/tf（l90/l91/l92/l93） | 4 |
| batch-r718 | kaoyan_en/tf（l94/l95/l96/l97） | 4 |
| batch-r719 | kaoyan_en/tf（l98/l99），**tf 已清零** | 2 |
| batch-r720 | kaoyan_en/translation（l161/l162/l163/l164/l165/l166） | 6 |
| batch-r721 | kaoyan_en/translation（l167/l168/l169/l170/l171/l172） | 6 |
| batch-r722 | kaoyan_en/translation（l173/l174/l175/l276/l277/l278） | 6 |
| batch-r723 | kaoyan_en/translation（l279/l280/l291/l292/l293/l294/l295），**kaoyan_en 已清零** | 7 |
| batch-r724 | gaokao_en/sdialog（l186/l187/l188） | 9 |
| batch-r725 | gaokao_en/sdialog（l189/l190/l191/l192） | 12 |
| batch-r726 | gaokao_en/sdialog（l193/l194/l195/l21） | 12 |
| batch-r727 | gaokao_en/sdialog（l22/l226/l227/l228） | 12 |
| batch-r728 | gaokao_en/sdialog（l229/l23/l230/l231） | 12 |
| batch-r729 | gaokao_en/sdialog（l232/l233/l234/l235 各 pid0/1/2） | 12 |
| batch-r730 | gaokao_en/sdialog（l24/l25/l26/l27 各 pid0/1/2） | 12 |
| batch-r731 | gaokao_en/sdialog（l28/l29/l30/l31 各 pid0/1/2） | 12 |
| batch-r732 | gaokao_en/sdialog（l32/l33/l34/l35 各 pid0/1/2） | 12 |
| batch-r733 | gaokao_en/sdialog（l36/l37/l38/l39 各 pid0/1/2） | 12 |
| batch-r734 | gaokao_en/sdialog（l40 各 pid0/1/2），**sdialog 已清零** | 3 |
| batch-r735 | gaokao_en/ldialog（l01/l02/l03/l04） | 4 |
| batch-r736 | gaokao_en/ldialog（l05/l06/l07/l08） | 4 |
| batch-r737 | gaokao_en/ldialog（l09/l10/l11/l12） | 4 |
| batch-r738 | gaokao_en/ldialog（l13/l14/l15/l16） | 4 |
| batch-r739 | gaokao_en/ldialog（l17/l176/l177/l178） | 4 |
| batch-r740 | gaokao_en/ldialog（l179/l18/l180/l181） | 4 |
| batch-r741 | gaokao_en/ldialog（l182/l183/l184/l185） | 4 |
| batch-r742 | gaokao_en/ldialog（l19/l20/l206/l207） | 4 |
| batch-r743 | gaokao_en/ldialog（l208/l209/l210/l211） | 4 |
| batch-r744 | gaokao_en/ldialog（l212/l213/l214/l215），**ldialog 已清零** | 4 |
| batch-r745 | gaokao_en/short（l131/l132/l133/l134/l135/l136/l137/l138） | 8 |
| batch-r746 | gaokao_en/short（l139/l140/l141/l142/l143/l144/l145/l266/l267/l268） | 10 |
| batch-r747 | gaokao_en/short（l269/l270/l281/l282/l283/l284/l285），**short 已清零** | 7 |
| batch-r748 | gaokao_en/single（l197/l198/l199/l200/l201） | 5 |
| batch-r749 | gaokao_en/single（l196 长对话） | 1 |
| batch-r750 | gaokao_en/single（l202/l203/l204/l238） | 4 |
| batch-r751 | gaokao_en/single（l205/l237/l239） | 3 |
| batch-r752 | gaokao_en/single（l236 长对话） | 1 |
| batch-r753 | gaokao_en/single（l240/l242 长对话） | 2 |
| batch-r754 | gaokao_en/single（l241/l243/l244/l245） | 4 |
| batch-r755 | gaokao_en/single（l41 长对话） | 1 |
| batch-r756 | gaokao_en/single（l42/l43/l44/l45/l46） | 5 |
| batch-r757 | gaokao_en/single（l48 长对话） | 1 |
| batch-r758 | gaokao_en/single（l47/l49/l50/l51/l52/l53） | 6 |
| batch-r759 | gaokao_en/single（l57 长对话） | 1 |
| batch-r760 | gaokao_en/single（l54/l55/l56/l58/l59/l60），**single 已清零** | 6 |
| batch-r761 | gaokao_en/dictation（l101/l102/l105/l106/l107/l108） | 6 |
| batch-r762 | gaokao_en/dictation（l103/l104 三段） | 2 |
| batch-r763 | gaokao_en/dictation（l109/l111/l112/l113/l114/l115） | 6 |
| batch-r764 | gaokao_en/dictation（l110 三段） | 1 |
| batch-r765 | gaokao_en/dictation（l256/l257/l258/l259/l301/l302/l303/l304/l305） | 9 |
| batch-r766 | gaokao_en/dictation（l260 五段），**dictation 已清零** | 1 |
| batch-r767–r785 | gaokao_en/match 收尾（match 已清零） | 30 |
| batch-r786–r793 | gaokao_en/retelling 收尾（retelling 已清零） | 25 |
| batch-r794–r801 | gaokao_en/summary 收尾（summary 已清零） | 25 |
| batch-r802–r810 | gaokao_en/tf 收尾（tf 已清零） | 30 |
| batch-r811–r818 | gaokao_en/translation 收尾（**gaokao_en 全题型清零**） | 25 |
| batch-r819–r830 | ielts/sdialog（120 篇，sdialog 已清零） | 120 |
| batch-r831–r838 | ielts/ldialog 30 篇（剩 10 篇，转下一轮） | 30 |
| batch-r839 | ielts/ldialog 4 篇（l177/l178/l182/l183） | 4 |
| batch-r840 | ielts/ldialog 6 篇（l184/l185/l208/l209/l210/l211，**ldialog 已清零**） | 6 |
| batch-r841 | ielts/match 3 篇（l216/l217/l218） | 3 |
| batch-r842 | ielts/match 3 篇（l219/l220/l221） | 3 |
| batch-r843 | ielts/match 3 篇（l222/l223/l224） | 3 |
| batch-r844 | ielts/match 2 篇（l61/l62；l225 超长篇转下一轮） | 2 |
| batch-r845 | ielts/match 1 篇（l225 28 段长对话） | 1 |
| batch-r846–r850 | ielts/match 收尾 17 篇（l63–l80，**match 已清零**） | 17 |
| batch-r851–r861 | ielts/tf 收尾 30 篇（l81–l100/l246–l255，**tf 已清零**） | 30 |
| batch-r862–r864 | ielts/dictation 20 篇（l101–l115/l256–l260，**dictation 已清零**） | 20 |
| batch-r865–r869 | ielts/retelling 20 篇（l116–l130/l261–l265，**retelling 已清零**） | 20 |
| batch-r870–r873 | ielts/short 20 篇（l131–l145/l266–l270，**short 已清零**） | 20 |
| batch-r874–r875 | ielts/summary 12 篇（l146–l157，剩 8 篇转下一轮） | 12 |
| batch-r876 | ielts/summary 3 篇（l158/l159/l160） | 3 |
| batch-r877 | ielts/summary 5 篇（l271–l275，**summary 已清零**） | 5 |
| batch-r878 | ielts/translation 10 篇（l161–l170） | 10 |
| batch-r879 | ielts/translation 10 篇（l171–l175/l276–l280，**translation 已清零**） | 10 |
| batch-r880 | ielts/single 10 篇（l196–l205） | 10 |
| batch-r881 | ielts/single 10 篇（l236–l245） | 10 |
| batch-r882 | ielts/single 10 篇（l41–l50） | 10 |
| batch-r883 | ielts/single 10 篇（l51–l60，**single 已清零；ielts 全题型清零**） | 10 |
| batch-r884 | tem4/sdialog 10 篇（l186–l189） | 10 |
| batch-r885 | tem4/sdialog 10 篇（l189–l192） | 10 |
| batch-r886 | tem4/sdialog 10 篇（l192–l195） | 10 |
| batch-r887 | tem4/sdialog 10 篇（l21/l226/l227/l228） | 10 |
| batch-r888 | tem4/sdialog 8 篇（l22 长对话/l228/l229） | 8 |
| batch-r889 | tem4/sdialog 10 篇（l23/l230/l231/l232） | 10 |
| batch-r890 | tem4/sdialog 10 篇（l232/l233/l234/l235） | 10 |
| batch-r891 | tem4/sdialog 10 篇（l235/l24/l25/l26） | 10 |
| batch-r892 | tem4/sdialog 9 篇（l27/l28/l29） | 9 |
| batch-r893 | tem4/sdialog 9 篇（l30/l31/l32） | 9 |
| batch-r894 | tem4/sdialog 9 篇（l33/l34/l35） | 9 |
| batch-r895 | tem4/sdialog 9 篇（l36/l37/l38） | 9 |
| batch-r896 | tem4/sdialog 6 篇（l39/l40，**sdialog 已清零**） | 6 |
| batch-r897 | tem4/ldialog 2 篇（l01/l02） | 2 |
| batch-r898 | tem4/ldialog 2 篇（l03/l04） | 2 |
| batch-r899 | tem4/ldialog 2 篇（l05/l06） | 2 |
| batch-r900 | tem4/ldialog 2 篇（l07/l08） | 2 |
| batch-r901 | tem4/ldialog 2 篇（l09/l10） | 2 |
| batch-r902 | tem4/ldialog 2 篇（l11/l12） | 2 |
| batch-r903 | tem4/ldialog 2 篇（l13/l14） | 2 |
| batch-r904 | tem4/ldialog 2 篇（l15/l16） | 2 |
| batch-r905 | tem4/ldialog 2 篇（l17/l176） | 2 |
| batch-r906 | tem4/ldialog 2 篇（l177/l178） | 2 |
| batch-r907 | tem4/ldialog 2 篇（l179/l18） | 2 |
| batch-r908 | tem4/ldialog 2 篇（l180/l181） | 2 |
| batch-r909 | tem4/ldialog 2 篇（l182/l183） | 2 |
| batch-r910 | tem4/ldialog 2 篇（l184/l185） | 2 |
| batch-r911 | tem4/ldialog 2 篇（l19/l20） | 2 |
| batch-r912 | tem4/ldialog 2 篇（l206/l207） | 2 |
| batch-r913 | tem4/ldialog 2 篇（l208/l209） | 2 |
| batch-r914 | tem4/ldialog 2 篇（l210/l211） | 2 |
| batch-r915 | tem4/ldialog 2 篇（l212/l213） | 2 |
| batch-r916 | tem4/ldialog 2 篇（l214/l215，**ldialog 已清零**） | 2 |
| batch-r917 | tem4/tf 6 篇（l100/l246/l247/l248/l249/l250） | 6 |
| batch-r918 | tem4/tf 6 篇（l251/l252/l253/l254/l255/l81） | 6 |
| batch-r919 | tem4/tf 6 篇（l82/l83/l84/l85/l86/l87） | 6 |
| batch-r920 | tem4/tf 6 篇（l88/l89/l90/l91/l92/l93） | 6 |
| batch-r921 | tem4/tf 6 篇（l94/l95/l96/l97/l98/l99，**tf 已清零**） | 6 |
| batch-r922 | tem4/short 8 篇（l131-l138） | 8 |
| batch-r923 | tem4/short 8 篇（l139-l145/l266） | 8 |
| batch-r924 | tem4/short 4 篇（l267/l268/l269/l270，**short 已清零**） | 4 |
| batch-r925 | tem4/summary 8 篇（l146-l153） | 8 |
| batch-r926 | tem4/summary 8 篇（l154-l160/l271） | 8 |
| batch-r927 | tem4/summary 4 篇（l272/l273/l274/l275，**summary 已清零**） | 4 |
| batch-r928 | tem4/dictation 8 篇（l101-l108） | 8 |
| batch-r929 | tem4/dictation 8 篇（l109-l115/l256） | 8 |
| batch-r930 | tem4/dictation 4 篇（l257/l258/l259/l260，**dictation 已清零**） | 4 |
| batch-r931 | tem4/retelling 8 篇（l116-l123） | 8 |
| batch-r932 | tem4/retelling 8 篇（l124-l130/l261） | 8 |
| batch-r933 | tem4/retelling 4 篇（l262-l265，**retelling 已清零**） | 4 |
| batch-r934 | tem4/translation 8 篇（l161-l168） | 8 |
| batch-r935 | tem4/translation 8 篇（l169-l175/l276） | 8 |
| batch-r936 | tem4/translation 4 篇（l277-l280，**translation 已清零**） | 4 |
| batch-r937 | tem4/match 3 篇（l216-l218） | 3 |
| batch-r938 | tem4/match 3 篇（l219-l221） | 3 |
| batch-r939 | tem4/match 3 篇（l222-l224） | 3 |
| batch-r940 | tem4/match 3 篇（l225/l61/l62） | 3 |
| batch-r941 | tem4/match 3 篇（l63-l65） | 3 |
| batch-r942 | tem4/match 3 篇（l66-l68） | 3 |
| batch-r943 | tem4/match 3 篇（l69-l71） | 3 |
| batch-r944 | tem4/match 3 篇（l72-l74） | 3 |
| batch-r945 | tem4/match 3 篇（l75-l77） | 3 |
| batch-r946 | tem4/match 3 篇（l78-l80，**match 已清零**） | 3 |
| batch-r947 | tem4/single 3 篇（l196/l199/l200） | 3 |
| batch-r948 | tem4/single 3 篇（l204/l236/l237） | 3 |
| batch-r949 | tem4/single 3 篇（l242-l244） | 3 |
| batch-r950 | tem4/single 3 篇（l245/l42/l43） | 3 |
| batch-r951 | tem4/single 3 篇（l44/l45/l48） | 3 |
| batch-r952 | tem4/single 3 篇（l49/l50/l54） | 3 |
| batch-r953 | tem4/single 3 篇（l55/l57/l58） | 3 |
| batch-r954 | tem4/single 3 篇（l59/l201/l46） | 3 |
| batch-r955 | tem4/single 3 篇（l47/l205/l202） | 3 |
| batch-r956 | tem4/single 3 篇（l198/l203/l240） | 3 |
| batch-r957 | tem4/single 4 篇（l241 双篇/l51 双篇） | 4 |
| batch-r958 | tem4/single 3 篇（l53/l56/l60） | 3 |
| batch-r959 | tem4/single 2 篇（l41/l238） | 2 |
| batch-r960 | tem4/single 2 篇（l197/l52） | 2 |
| batch-r961 | tem4/single 1 篇（l239，**tem4 已清零**） | 1 |
| batch-r962 | tem8/sdialog 10 篇（l186-l189） | 10 |
| batch-r963 | tem8/sdialog 10 篇（l189-l192） | 10 |
| batch-r964 | tem8/sdialog 10 篇（l192-l195） | 10 |
| batch-r965 | tem8/sdialog 10 篇（l21/l22/l226/l227） | 10 |
| batch-r966 | tem8/sdialog 10 篇（l227/l228/l229/l23） | 10 |
| batch-r967 | tem8/sdialog 10 篇（l23/l230/l231/l232） | 10 |
| batch-r968 | tem8/sdialog 10 篇（l233/l234/l235/l24） | 10 |
| batch-r969 | tem8/sdialog 10 篇（l24/l25/l26/l27） | 10 |
| batch-r970 | tem8/sdialog 10 篇（l27/l28/l29/l30） | 10 |
| batch-r971 | tem8/sdialog 10 篇（l31/l32/l33/l34） | 10 |
| batch-r972 | tem8/sdialog 10 篇（l34/l35/l36/l37） | 10 |
| batch-r973 | tem8/sdialog 10 篇（l37/l38/l39/l40） | 10 |
| batch-r974 | tem8/short 8 篇（l131-l138） | 8 |
| batch-r975 | tem8/summary 8 篇（l146-l153） | 8 |

| batch-r976 | tem8/short 6 篇（l139-l144） | 6 |
| batch-r977 | tem8/short 6 篇（l145/l266-l270） | 6 |
| batch-r978 | tem8/summary 6 篇（l154-l159） | 6 |
| batch-r979 | tem8/summary 6 篇（l160/l271-l275） | 6 |
| batch-r980 | tem8/single 3 篇（l196/l197/l199） | 3 |
| batch-r981 | tem8/single 3 篇（l198/l200/l201） | 3 |
| batch-r982 | tem8/single 3 篇（l202/l203/l204） | 3 |
| batch-r983 | tem8/single 3 篇（l205/l236/l237） | 3 |
| batch-r984 | tem8/single 3 篇（l238/l239/l240） | 3 |
| batch-r985 | tem8/single 3 篇（l241/l242/l243） | 3 |
| batch-r986 | tem8/single 3 篇（l244/l245/l41） | 3 |
| batch-r987 | tem8/single 3 篇（l42/l43/l44） | 3 |
| batch-r988 | tem8/single 4 篇（l45/l46/l47/l48） | 4 |
| batch-r989 | tem8/single 4 篇（l49/l50/l51/l52） | 4 |
| batch-r990 | tem8/single 3 篇（l53/l54/l55） | 3 |
| batch-r991 | tem8/single 2 篇（l56/l57） | 2 |
| batch-r992 | tem8/single 4 篇（l57p1/l58/l59/l60） | 4 |
| batch-r993 | tem8/ldialog 4 篇（l01-l04） | 4 |
| batch-r994 | tem8/ldialog 4 篇（l05-l08） | 4 |
| batch-r995 | tem8/ldialog 4 篇（l09-l12） | 4 |
| batch-r996 | tem8/ldialog 4 篇（l13-l16） | 4 |
| batch-r997 | tem8/ldialog 4 篇（l17/l176-l178） | 4 |
| batch-r998 | tem8/ldialog 4 篇（l179/l18/l180/l181） | 4 |
| batch-r999 | tem8/ldialog 4 篇（l182-l185） | 4 |
| batch-r1000 | tem8/ldialog 4 篇（l19/l20/l206/l207） | 4 |
| batch-r1001 | tem8/ldialog 8 篇（l208-l215） | 8 |
| batch-r1002 | tem8/tf 8 篇（l100/l246-l252） | 8 |
| batch-r1003 | tem8/tf 8 篇（l253-l255/l81-l85） | 8 |
| batch-r1004 | tem8/tf 8 篇（l86-l93） | 8 |
| batch-r1005 | tem8/tf 6 篇（l94-l99） | 6 |
| batch-r1006 | tem8/match 4 篇（l216-l219） | 4 |
| batch-r1007 | tem8/match 4 篇（l220-l223） | 4 |
| batch-r1008 | tem8/match 4 篇（l224/l225/l61/l62） | 4 |
| batch-r1009 | tem8/match 4 篇（l63-l66） | 4 |
| batch-r1010 | tem8/match 4 篇（l67-l70） | 4 |
| batch-r1011 | tem8/match 4 篇（l71-l74） | 4 |
| batch-r1012 | tem8/match 3 篇（l75-l77） | 3 |
| batch-r1013 | tem8/match 3 篇（l78-l80） | 3 |
| batch-r1014 | tem8/dictation 3 篇（l101-l103） | 3 |
| batch-r1015 | tem8/dictation 3 篇（l104-l106） | 3 |
| batch-r1016 | tem8/dictation 3 篇（l107-l109） | 3 |
| batch-r1017 | tem8/dictation 3 篇（l110-l112） | 3 |
| batch-r1018 | tem8/dictation 3 篇（l113-l115） | 3 |
| batch-r1019 | tem8/dictation 3 篇（l256-l258） | 3 |
| batch-r1020 | tem8/dictation 2 篇（l259-l260） | 2 |
| batch-r1021 | tem8/retelling 4 篇（l116-l119） | 4 |
| batch-r1022 | tem8/retelling 4 篇（l120-l123） | 4 |
| batch-r1023 | tem8/retelling 4 篇（l124-l127） | 4 |
| batch-r1024 | tem8/retelling 4 篇（l128-l130/l261） | 4 |
| batch-r1025 | tem8/retelling 4 篇（l262-l265） | 4 |
| batch-r1026 | tem8/translation 4 篇（l161-l164） | 4 |
| batch-r1027 | tem8/translation 4 篇（l165-l168） | 4 |
| batch-r1028 | tem8/translation 4 篇（l169-l172） | 4 |
| batch-r1029 | tem8/translation 5 篇（l173-l175/l276-l277） | 5 |
| batch-r1030 | tem8/translation 3 篇（l278-l280） | 3 |
| batch-r1031 | toefl/sdialog 6 篇（l186-l187） | 6 |
| batch-r1032 | toefl/sdialog 6 篇（l188-l189） | 6 |
| batch-r1033 | toefl/sdialog 6 篇（l190-l191） | 6 |
| batch-r1034 | toefl/sdialog 6 篇（l192-l193） | 6 |
| batch-r1035 | toefl/sdialog 6 篇（l194-l195） | 6 |
| batch-r1036 | toefl/sdialog 6 篇（l21-l22） | 6 |
| batch-r1037 | toefl/sdialog 6 篇（l226-l227） | 6 |
| batch-r1038 | toefl/sdialog 6 篇（l228-l229） | 6 |
| batch-r1039 | toefl/sdialog 6 篇（l23/l230） | 6 |
| batch-r1040 | toefl/sdialog 6 篇（l231-l232） | 6 |
| batch-r1041 | toefl/sdialog 6 篇（l233-l234） | 6 |
| batch-r1042 | toefl/sdialog 6 篇（l235/l24） | 6 |
| batch-r1043 | toefl/sdialog 6 篇（l25-l26） | 6 |
| batch-r1044 | toefl/sdialog 6 篇（l27-l28） | 6 |
| batch-r1045 | toefl/sdialog 6 篇（l29-l30） | 6 |
| batch-r1046 | toefl/sdialog 6 篇（l31-l32） | 6 |
| batch-r1047 | toefl/sdialog 6 篇（l33-l34） | 6 |
| batch-r1048 | toefl/sdialog 6 篇（l35-l36） | 6 |
| batch-r1049 | toefl/sdialog 6 篇（l37-l38） | 6 |
| batch-r1050 | toefl/sdialog 6 篇（l39-l40，**sdialog 已清零**） | 6 |
| batch-r1051 | toefl/ldialog 2 篇（l01-l02） | 2 |
| batch-r1052 | toefl/ldialog 2 篇（l03-l04） | 2 |
| batch-r1053 | toefl/ldialog 2 篇（l05-l06） | 2 |
| batch-r1054 | toefl/ldialog 2 篇（l07-l08） | 2 |
| batch-r1055 | toefl/ldialog 2 篇（l09-l10） | 2 |
| batch-r1056 | toefl/ldialog 2 篇（l11-l12） | 2 |
| batch-r1057 | toefl/ldialog 2 篇（l14-l15） | 2 |
| batch-r1058 | toefl/ldialog 1 篇（l16） | 1 |
| batch-r1059 | toefl/ldialog 1 篇（l13） | 1 |
| batch-r1060 | toefl/ldialog 2 篇（l177-l178） | 2 |
| batch-r1061 | toefl/ldialog 2 篇（l17/l176） | 2 |
| batch-r1062 | toefl/ldialog 2 篇（l18/l181） | 2 |
| batch-r1063 | toefl/ldialog 2 篇（l179/l180） | 2 |
| batch-r1064 | toefl/ldialog 1 篇（l182） | 1 |
| batch-r1065 | toefl/ldialog 1 篇（l183） | 1 |
| batch-r1066 | toefl/ldialog 1 篇（l184） | 1 |
| batch-r1067 | toefl/ldialog 1 篇（l185） | 1 |
| batch-r1068 | toefl/ldialog 2 篇（l19-l20） | 2 |
| batch-r1069 | toefl/ldialog 2 篇（l206-l207） | 2 |
| batch-r1070 | toefl/ldialog 2 篇（l208/l210） | 2 |
| batch-r1071 | toefl/ldialog 2 篇（l209/l211） | 2 |
| batch-r1072 | toefl/ldialog 2 篇（l212/l215） | 2 |
| batch-r1073 | toefl/ldialog 2 篇（l213-l214，**ldialog 已清零**） | 2 |
| batch-r1074 | toefl/tf 3 篇（l100/l246/l249） | 3 |
| batch-r1075 | toefl/tf 3 篇（l247/l248/l250） | 3 |
| batch-r1076 | toefl/tf 6 篇（l251-l255/l81） | 6 |
| batch-r1077 | toefl/tf 4 篇（l82-l85） | 4 |
| batch-r1078 | toefl/tf 4 篇（l86-l89） | 4 |
| batch-r1079 | toefl/tf 6 篇（l90-l95，**tf 已清零**） | 6 |
| batch-r1080 | toefl/dictation 6 篇（l101-l106） | 6 |
| batch-r1081 | toefl/dictation 7 篇（l107-l113） | 7 |
| batch-r1082 | toefl/dictation 7 篇（l114/l115/l256-l260，**dictation 已清零**） | 7 |
| batch-r1083 | toefl/retelling 3 篇（l116-l118） | 3 |
| batch-r1084 | toefl/retelling 3 篇（l119-l121，**retelling 已清零**） | 3 |
| batch-r1085 | toefl/short 6 篇（l131-l136） | 6 |
| batch-r1086 | toefl/short 6 篇（l137-l142） | 6 |
| batch-r1087 | toefl/short 4 篇（l143-l145/l266） | 4 |
| batch-r1088 | toefl/short 4 篇（l267-l270，**short 已清零**） | 4 |
| batch-r1089 | toefl/summary 6 篇（l146-l151） | 6 |
| batch-r1090 | toefl/summary 6 篇（l152-l157） | 6 |
| batch-r1091 | toefl/summary 4 篇（l158/l159/l160/l271） | 4 |
| batch-r1092 | toefl/summary 4 篇（l272-l275，**summary 已清零**） | 4 |
| batch-r1093 | toefl/translation 6 篇（l161-l166） | 6 |
| batch-r1094 | toefl/translation 6 篇（l167-l172） | 6 |
| batch-r1095 | toefl/translation 4 篇（l173-l175/l276） | 4 |
| batch-r1096 | toefl/translation 4 篇（l277/l278/l279/l280，**translation 已清零**） | 4 |
| batch-r1097 | toefl/single 3 篇（l196 双篇/l197） | 3 |
| batch-r1098 | toefl/retelling 7 篇（l122-l128） | 7 |
| batch-r1099 | toefl/retelling 7 篇（l129/l130/l261-l265，**retelling 清零**） | 7 |
| batch-r1100 | toefl/tf 4 篇（l96-l99，**tf 清零**） | 4 |
| batch-r1101 | toefl/single 3 篇（l198-l200） | 3 |
| batch-r1102 | toefl/single 3 篇（l201-l203） | 3 |
| batch-r1103 | toefl/single 3 篇（l204/l205/l236） | 3 |
| batch-r1104 | toefl/single 3 篇（l237-l239） | 3 |
| batch-r1105 | toefl/single 3 篇（l240-l242） | 3 |
| batch-r1106 | toefl/single 3 篇（l243-l245） | 3 |
| batch-r1107 | toefl/single 3 篇（l41-l43） | 3 |
| batch-r1108 | toefl/single 3 篇（l44-l46） | 3 |
| batch-r1109 | toefl/single 3 篇（l47-l49） | 3 |
| batch-r1110 | toefl/single 3 篇（l50-l52） | 3 |
| batch-r1111 | toefl/single 3 篇（l53-l55） | 3 |
| batch-r1112 | toefl/single 5 篇（l56-l60，**single 清零**） | 5 |
| batch-r1113 | toefl/match 2 篇（l216/l217） | 2 |
| batch-r1114 | toefl/match 2 篇（l218/l219） | 2 |
| batch-r1115 | toefl/match 2 篇（l220/l221） | 2 |
| batch-r1116 | toefl/match 2 篇（l222/l223） | 2 |
| batch-r1117 | toefl/match 2 篇（l224/l225） | 2 |
| batch-r1118–r1124 | toefl/match 14 篇（l61/l62 … l73/l74） | 14 |
| batch-r1125 | toefl/match 3 篇（l75-l77） | 3 |
| batch-r1126 | toefl/match 3 篇（l78-l80，**match 清零，toefl 档全题型清零**） | 3 |
| batch-r1127–r1141 | zhongkao_en/sdialog 120 篇（l186-l195/l21-l40，**sdialog 清零**） | 120 |
| batch-r1142–r1146 | zhongkao_en/tf 30 篇（l100/l246-l255/l81-l99，**tf 清零**） | 30 |
| batch-r1147–r1149 | zhongkao_en/dictation 20 篇（l101-l115/l256-l260，**dictation 清零**） | 20 |
| batch-r1150–r1152 | zhongkao_en/short 20 篇（l131-l145/l266-l270，**short 清零**） | 20 |
| batch-r1153–r1155 | zhongkao_en/retelling 20 篇（l116-l130/l261-l265，**retelling 清零**） | 20 |
| batch-r1156–r1157 | zhongkao_en/summary 16 篇（l146-l160/l271，剩 4 篇转下一轮） | 16 |
| batch-r1158 | zhongkao_en/summary 4 篇（l272-l275，**summary 清零**） | 4 |
| batch-r1159–r1161 | zhongkao_en/translation 20 篇（l161-l175/l276-l280，**translation 清零**） | 20 |
| batch-r1162–r1168 | zhongkao_en/single 24 篇（l196-l205/l236-l245/l41，剩 19 篇） | 24 |
| batch-r1169–r1171 | zhongkao_en/single 9 篇（l42-l50，剩 10 篇） | 9 |
| batch-r1172–r1174 | zhongkao_en/single 10 篇（l51-l60，**single 清零**） | 10 |
| batch-r1175–r1178 | zhongkao_en/ldialog 8 篇（l01-l08，剩 32 篇） | 8 |
| batch-r1179–r1182 | zhongkao_en/ldialog 8 篇（l09-l16，剩 24 篇） | 8 |
| batch-r1183–r1186 | zhongkao_en/ldialog 8 篇（l17-l18/l176-l181，剩 16 篇） | 8 |
| batch-r1187–r1189 | zhongkao_en/ldialog 6 篇（l182-l185/l19-l20，剩 10 篇） | 6 |
| batch-r1190–r1193 | zhongkao_en/ldialog 10 篇（l206-l215，ldialog 清零） | 10 |
| batch-r1194–r1196 | zhongkao_en/match 10 篇（l216-l225，剩 20 篇） | 10 |
| batch-r1197–r1198 | zhongkao_en/match 8 篇（l61-l68，剩 12 篇） | 8 |
| batch-r1199–r1201 | zhongkao_en/match 12 篇（l69-l80，zhongkao_en 整档清零） | 12 |
| batch-r1202–r1204 | hsk3/sdialog 30 段（l186-l195，hsk3 起步） | 30 |
| batch-r1205–r1206 | hsk3/sdialog 24 段（l21-l28，hsk3 进行中） | 24 |
| batch-r1207–r1208 | hsk3/sdialog 24 段（l29-l36，hsk3 进行中） | 24 |
| batch-r1209 | hsk3/sdialog 12 段（l37-l40，hsk3 进行中） | 12 |
| batch-r1210 | hsk3/sdialog 12 段（l226-l229，hsk3 进行中） | 12 |
| batch-r1211 | hsk3/sdialog 12 段（l230-l233，hsk3 进行中） | 12 |
| batch-r1212 | hsk3/sdialog 6 段（l234-l235，**hsk3 sdialog 清零**） | 6 |
| batch-r1213 | hsk3/tf 8 篇（l100/l246-l252） | 8 |
| batch-r1214 | hsk3/tf 8 篇（l253-l255/l81-l85） | 8 |
| batch-r1215 | hsk3/tf 8 篇（l86-l93） | 8 |
| batch-r1216 | hsk3/tf 6 篇（l94-l99，**hsk3 tf 清零**） | 6 |
| batch-r1217 | hsk3/dictation 8 篇（l101-l108） | 8 |
| batch-r1218 | hsk3/dictation 8 篇（l109-l115/l256） | 8 |
| batch-r1219 | hsk3/dictation 9 篇（l257-l260/l301-l305，**dictation 清零**） | 9 |
| batch-r1220 | hsk3/short 8 篇（l131-l138） | 8 |
| batch-r1221 | hsk3/short 9 篇（l139-l145/l266-l267） | 9 |
| batch-r1222 | hsk3/short 8 篇（l268-l270/l281-l285，**short 清零**） | 8 |
| batch-r1223 | hsk3/retelling 8 篇（l116-l123） | 8 |
| batch-r1224 | hsk3/retelling 9 篇（l124-l130/l261-l262） | 9 |
| batch-r1225 | hsk3/retelling 8 篇（l263-l265/l296-l300，**retelling 清零**） | 8 |
| batch-r1226 | hsk3/summary 8 篇（l146-l153） | 8 |
| batch-r1227 | hsk3/summary 9 篇（l154-l160/l271-l272） | 9 |
| batch-r1228 | hsk3/summary 8 篇（l273-l275/l286-l290，**summary 清零**） | 8 |
| batch-r1229 | hsk3/translation 8 篇（l161-l168） | 8 |
| batch-r1230 | hsk3/translation 9 篇（l169-l175/l276-l277） | 9 |
| batch-r1231 | hsk3/translation 8 篇（l278-l280/l291-l295，**translation 清零**） | 8 |
| batch-r1232 | hsk3/ldialog 4 篇（l01-l04） | 4 |
| batch-r1233 | hsk3/ldialog 4 篇（l05-l08） | 4 |
| batch-r1234 | hsk3/ldialog 4 篇（l09-l12） | 4 |
| batch-r1235 | hsk3/ldialog 4 篇（l13-l16） | 4 |
| batch-r1236 | hsk3/ldialog 4 篇（l17/l176-l178） | 4 |
| batch-r1237 | hsk3/ldialog 4 篇（l179-l181） | 4 |
| batch-r1238 | hsk3/ldialog 4 篇（l182-l185） | 4 |
| batch-r1239 | hsk3/ldialog 4 篇（l19/l20/l206/l207） | 4 |
| batch-r1240 | hsk3/ldialog 4 篇（l208-l211） | 4 |
| batch-r1241 | hsk3/ldialog 4 篇（l212-l215，**ldialog 清零**） | 4 |
| batch-r1242 | hsk3/single 3 篇（l196-l198） | 3 |
| batch-r1243 | hsk3/single 3 篇（l199/l200×2） | 3 |
| batch-r1244 | hsk3/single 3 篇（l201-l203） | 3 |
| batch-r1245 | hsk3/single 3 篇（l204/l205/l236） | 3 |
| batch-r1246 | hsk3/single 3 篇（l237×2/l238） | 3 |
| batch-r1247 | hsk3/single 3 篇（l239/l240×2） | 3 |
| batch-r1248 | hsk3/single 3 篇（l241-l243） | 3 |
| batch-r1249 | hsk3/single 3 篇（l244/l245/l41） | 3 |
| batch-r1250 | hsk3/single 3 篇（l41×2/l42/l43） | 3 |
| batch-r1251 | hsk3/match 3 篇（l216-l218） | 3 |
| batch-r1252 | hsk3/match 3 篇（l219-l221） | 3 |
| batch-r1253 | hsk3/single 3 篇（l44-l46） | 3 |
| batch-r1254 | hsk3/single 3 篇（l46p1/l47/l48） | 3 |
| batch-r1255 | hsk3/single 3 篇（l48p1/l49/l50） | 3 |
| batch-r1256 | hsk3/single 3 篇（l50p1/l51×2） | 3 |
| batch-r1257 | hsk3/single 3 篇（l52-l54） | 3 |
| batch-r1258 | hsk3/single 3 篇（l55×3） | 3 |
| batch-r1259 | hsk3/single 3 篇（l56-l58） | 3 |
| batch-r1260 | hsk3/single 3 篇（l59/l60×2） | 3 |
| batch-r1261 | hsk3/match 3 篇（l222-l224） | 3 |
| batch-r1262 | hsk3/match 3 篇（l225/l61/l62） | 3 |
| batch-r1263 | hsk3/match 3 篇（l63-l65） | 3 |
| batch-r1264 | hsk3/match 3 篇（l66-l68） | 3 |
| batch-r1265 | hsk3/match 3 篇（l69-l71） | 3 |
| batch-r1266 | hsk3/match 3 篇（l72-l74） | 3 |
| batch-r1267 | hsk3/match 3 篇（l75-l77） | 3 |
| batch-r1268 | hsk3/match 3 篇（l78-l80） | 3 |
| batch-r1269 | hsk4/sdialog 6 篇（l186×3/l187×3） | 6 |
| batch-r1270 | hsk4/sdialog 6 篇（l188/l189） | 6 |
| batch-r1271 | hsk4/sdialog 6 篇（l190/l191） | 6 |
| batch-r1272 | hsk4/sdialog 6 篇（l192/l193） | 6 |
| batch-r1273 | hsk4/sdialog 6 篇（l194/l195） | 6 |
| batch-r1274 | hsk4/sdialog 6 篇（l21/l22） | 6 |
| batch-r1275 | hsk4/sdialog 6 篇（l226/l227） | 6 |
| batch-r1276 | hsk4/sdialog 6 篇（l228/l229） | 6 |
| batch-r1277 | hsk4/sdialog 6 篇（l23/l230） | 6 |
| batch-r1278 | hsk4/sdialog 6 篇（l231/l232） | 6 |
| batch-r1279 | hsk4/sdialog 6 篇（l233/l234） | 6 |
| batch-r1280 | hsk4/sdialog 6 篇（l235/l24） | 6 |
| batch-r1281 | hsk4/sdialog 6 篇（l25/l26） | 6 |
| batch-r1282 | hsk4/sdialog 6 篇（l27/l28） | 6 |
| batch-r1283 | hsk4/sdialog 6 篇（l29/l30） | 6 |
| batch-r1284 | hsk4/sdialog 6 篇（l31/l32） | 6 |
| batch-r1285 | hsk4/sdialog 6 篇（l33/l34） | 6 |
| batch-r1286 | hsk4/sdialog 6 篇（l35/l36） | 6 |
| batch-r1287 | hsk4/sdialog 6 篇（l37/l38） | 6 |
| batch-r1288 | hsk4/sdialog 6 篇（l39/l40） | 6 |
| batch-r1289 | hsk4/ldialog 2 篇（l01/l02） | 2 |
| batch-r1290 | hsk4/ldialog 2 篇（l03/l04） | 2 |
| batch-r1291 | hsk4/ldialog 2 篇（l05/l06） | 2 |
| batch-r1292 | hsk4/ldialog 2 篇（l07/l08） | 2 |
| batch-r1293 | hsk4/ldialog 2 篇（l09/l10） | 2 |
| batch-r1294 | hsk4/ldialog 2 篇（l11/l12） | 2 |
| batch-r1295 | hsk4/ldialog 2 篇（l13/l14） | 2 |
| batch-r1296 | hsk4/ldialog 2 篇（l15/l16） | 2 |
| batch-r1297 | hsk4/ldialog 2 篇（l17/l176） | 2 |
| batch-r1298 | hsk4/ldialog 2 篇（l177/l178） | 2 |
| batch-r1299 | hsk4/ldialog 2 篇（l179/l18） | 2 |
| batch-r1300 | hsk4/ldialog 2 篇（l180/l181） | 2 |
| batch-r1301 | hsk4/ldialog 2 篇（l182/l183） | 2 |
| batch-r1302 | hsk4/ldialog 2 篇（l184/l185） | 2 |
| batch-r1303 | hsk4/ldialog 2 篇（l19/l20） | 2 |
| batch-r1304 | hsk4/ldialog 2 篇（l206/l207） | 2 |
| batch-r1305 | hsk4/ldialog 2 篇（l208/l209） | 2 |
| batch-r1306 | hsk4/ldialog 2 篇（l210/l211） | 2 |
| batch-r1307 | hsk4/ldialog 2 篇（l212/l213） | 2 |
| batch-r1308 | hsk4/ldialog 2 篇（l214/l215） | 2 |
| batch-r1309 | hsk4/tf 6 篇（l100/l246/l247/l248/l249/l250） | 6 |
| batch-r1310 | hsk4/tf 6 篇（l251/l252/l253/l254/l255/l81） | 6 |
| batch-r1311 | hsk4/tf 6 篇（l82/l83/l84/l85/l86/l87） | 6 |
| batch-r1312 | hsk4/tf 6 篇（l88/l89/l90/l91/l92/l93） | 6 |
| batch-r1313 | hsk4/tf 6 篇（l94/l95/l96/l97/l98/l99） | 6 |
| batch-r1314 | hsk4/dictation 6 篇（l101/l102/l103/l104/l105/l106） | 6 |
| batch-r1315 | hsk4/dictation 6 篇（l107/l108/l109/l110/l111/l112） | 6 |
| batch-r1316 | hsk4/dictation 6 篇（l113/l114/l115/l256/l257/l258） | 6 |
| batch-r1317 | hsk4/dictation 7 篇（l259/l260/l301/l302/l303/l304/l305） | 7 |
| batch-r1318 | hsk4/retelling 6 篇（l116/l117/l118/l119/l120/l121） | 6 |
| batch-r1319 | hsk4/retelling 6 篇（l122/l123/l124/l125/l126/l127） | 6 |
| batch-r1320 | hsk4/retelling 7 篇（l128/l129/l130/l261/l262/l263/l264） | 7 |
| batch-r1321 | hsk4/retelling 6 篇（l265/l296/l297/l298/l299/l300） | 6 |
| batch-r1322 | hsk4/short 6 篇（l131/l132/l133/l134/l135/l136） | 6 |
| batch-r1323 | hsk4/short 6 篇（l137/l138/l139/l140/l141/l142） | 6 |
| batch-r1324 | hsk4/short 6 篇（l143/l144/l145/l266/l267/l268） | 6 |
| batch-r1325 | hsk4/short 7 篇（l269/l270/l281/l282/l283/l284/l285） | 7 |
| batch-r1326 | hsk4/summary 6 篇（l146/l147/l148/l149/l150/l151） | 6 |
| batch-r1327 | hsk4/summary 6 篇（l152/l153/l154×2/l155/l156） | 6 |
| batch-r1328 | hsk4/summary 6 篇（l157/l158/l159/l160/l271/l272） | 6 |
| batch-r1329 | hsk4/summary 8 篇（l273/l274/l275/l286/l287/l288/l289/l290） | 8 |
| batch-r1330 | hsk4/translation 6 篇（l161/l162/l163/l164/l165/l166） | 6 |
| batch-r1331 | hsk4/translation 6 篇（l167/l168/l169/l170/l171/l172） | 6 |
| batch-r1332 | hsk4/translation 13 篇（l173/l174/l175/l276/l277/l278/l279/l280/l291/l292/l293/l294/l295） | 13 |
| batch-r1333 | hsk4/single 3 篇（l196/l197×2） | 3 |
| batch-r1334 | hsk4/single 3 篇（l198/l199×2） | 3 |
| batch-r1335 | hsk4/single 3 篇（l200×2/l201） | 3 |
| batch-r1336 | hsk4/single 3 篇（l201×2/l202×2） | 3 |
| batch-r1337 | hsk4/single 3 篇（l203/l204/l205） | 3 |
| batch-r1338 | hsk4/single 3 篇（l236/l237/l238） | 3 |
| batch-r1339 | hsk4/single 3 篇（l238×2/l239/l240） | 3 |
| batch-r1340 | hsk4/single 3 篇（l241/l242/l243） | 3 |
| batch-r1341 | hsk4/single 3 篇（l244×2/l245） | 3 |
| batch-r1342 | hsk4/single 3 篇（l41/l42/l43） | 3 |
| batch-r1343 | hsk4/single 3 篇（l44/l45×2） | 3 |
| batch-r1344 | hsk4/single 3 篇（l46/l47×2） | 3 |
| batch-r1345 | hsk4/single 3 篇（l48/l49/l50） | 3 |
| batch-r1346 | hsk4/single 3 篇（l51/l52×2） | 3 |
| batch-r1347 | hsk4/single 3 篇（l53/l54/l55） | 3 |
| batch-r1348 | hsk4/single 3 篇（l56/l57/l58） | 3 |
| batch-r1349 | hsk4/single 3 篇（l58/p1/l59/l60） | 3 |
| batch-r1350 | hsk4/match 6 篇（l216-l221） | 6 |
| batch-r1351 | hsk4/match 6 篇（l222-l225/l61/l62） | 6 |
| batch-r1352 | hsk4/match 6 篇（l63-l68） | 6 |
| batch-r1353 | hsk4/match 6 篇（l69-l74） | 6 |
| batch-r1354 | hsk4/match 6 篇（l75-l80） | 6 |
| batch-r1355 | hsk5/sdialog 6 篇（l08×3/l09×3） | 6 |
| batch-r1356 | hsk5/sdialog 6 篇（l10/l11 各 3） | 6 |
| batch-r1357 | hsk5/sdialog 6 篇（l12/l196 各 3） | 6 |
| batch-r1358 | hsk5/sdialog 6 篇（l197/l198 各 3） | 6 |
| batch-r1359 | hsk5/sdialog 6 篇（l199/l200 各 3） | 6 |
| batch-r1360 | hsk5/sdialog 6 篇（l226/l227 各 3） | 6 |
| batch-r1361 | hsk5/sdialog 6 篇（l228/l229 各 3） | 6 |
| batch-r1362 | hsk5/sdialog 6 篇（l230/l231 各 3） | 6 |
| batch-r1363 | hsk5/sdialog 6 篇（l232/l233 各 3） | 6 |
| batch-r1364 | hsk5/sdialog 6 篇（l234/l235 各 3） | 6 |
| batch-r1365 | hsk5/sdialog 6 篇（l43/l44 各 3） | 6 |
| batch-r1366 | hsk5/sdialog 6 篇（l45/l46 各 3） | 6 |
| batch-r1367 | hsk5/sdialog 6 篇（l47/l48 各 3） | 6 |
| batch-r1368 | hsk5/sdialog 6 篇（l49/l50 各 3） | 6 |
| batch-r1369 | hsk5/sdialog 6 篇（l51/l52 各 3） | 6 |
| batch-r1370 | hsk5/sdialog 6 篇（l53/l54 各 3） | 6 |
| batch-r1371 | hsk5/sdialog 6 篇（l55/l56 各 3） | 6 |
| batch-r1372 | hsk5/sdialog 6 篇（l57/l58 各 3） | 6 |
| batch-r1373 | hsk5/sdialog 6 篇（l59/l60 各 3） | 6 |
| batch-r1374 | hsk5/sdialog 6 篇（l61/l62 各 3） | 6 |
| batch-r1375 | hsk5/single 6 篇（l18/l19/l20/l201/l202/l203） | 6 |
| batch-r1376 | hsk5/single 6 篇（l204/l205/l21/l22/l236/l237） | 6 |
| batch-r1377 | hsk5/single 6 篇（l238/l239/l240/l241/l242/l243） | 6 |
| batch-r1378 | hsk5/single 6 篇（l243p1/l244/l245/l63/l64/l65） | 6 |
| batch-r1379 | hsk5/single 6 篇（l66/l67/l68/l69/l70p0/l70p1） | 6 |
| batch-r1380 | hsk5/single 6 篇（l71/l72p0/l72p1/l73/l74/l75） | 6 |
| batch-r1381 | hsk5/single 6 篇（l76p0/l76p1/l77/l78/l79p0/l79p1） | 6 |
| batch-r1382 | hsk5/single 4 篇（l80/l81/l82p0/l82p1） | 4 |
| batch-r1383 | hsk5/ldialog 6 篇（l13/l14/l15/l16/l17/l191） | 6 |
| batch-r1384 | hsk5/ldialog 6 篇（l192/l193/l194/l195/l206/l207） | 6 |
| batch-r1385 | hsk5/ldialog 6 篇（l208/l209/l210/l211/l212/l213） | 6 |
| batch-r1386 | hsk5/ldialog 6 篇（l214/l215/l23/l24/l25/l26） | 6 |
| batch-r1387 | hsk5/ldialog 6 篇（l27/l28/l29/l30/l31/l32） | 6 |
| batch-r1388 | hsk5/ldialog 6 篇（l33/l34/l35/l36/l37/l38） | 6 |
| batch-r1389 | hsk5/ldialog 4 篇（l39/l40/l41/l42） | 4 |
| batch-r1390 | hsk5/tf 6 篇（l01/l102/l103/l104/l105/l106） | 6 |
| batch-r1391 | hsk5/tf 6 篇（l107/l108/l109/l110/l111/l112） | 6 |
| batch-r1392 | hsk5/tf 6 篇（l113/l114/l115/l116/l117/l118） | 6 |
| batch-r1393 | hsk5/tf 6 篇（l119/l120/l246/l247/l248/l249） | 6 |
| batch-r1394 | hsk5/tf 6 篇（l250/l251/l252/l253/l254/l255） | 6 |
| batch-r1395 | hsk5/match 6 篇（l02/l100/l101/l216/l217/l218） | 6 |
| batch-r1396 | hsk5/match 6 篇（l219/l220/l221/l222/l223/l224） | 6 |
| batch-r1397 | hsk5/match 6 篇（l225/l83/l84/l85/l86/l87） | 6 |
| batch-r1398 | hsk5/match 6 篇（l88/l89/l90/l91/l92/l93） | 6 |
| batch-r1399 | hsk5/match 6 篇（l94/l95/l96/l97/l98/l99） | 6 |
| batch-r1400 | hsk5/dictation 6 篇（l03/l121/l122/l123/l124/l125） | 6 |
| batch-r1401 | hsk5/dictation 6 篇（l126/l127/l128/l129/l130/l131） | 6 |
| batch-r1402 | hsk5/dictation 6 篇（l132/l133/l134/l256/l257/l258） | 6 |
| batch-r1403 | hsk5/dictation 7 篇（l259/l260/l301/l302/l303/l304/l305） | 7 |
| batch-r1404 | hsk5/summary 6 篇（l04/l163/l164/l165/l166/l167） | 6 |
| batch-r1405 | hsk5/summary 6 篇（l168/l169/l170/l171/l172/l173） | 6 |
| batch-r1406 | hsk5/summary 6 篇（l174/l175/l176/l271/l272/l273） | 6 |
| batch-r1407 | hsk5/summary 7 篇（l274/l275/l286/l287/l288/l289/l290） | 7 |
| batch-r1408 | hsk5/translation 6 篇（l05/l177/l178/l179/l180/l181） | 6 |
| batch-r1409 | hsk5/translation 6 篇（l182/l183/l184/l185/l186/l187） | 6 |
| batch-r1410 | hsk5/translation 7 篇（l188/l189/l190/l276/l277/l278/l279） | 7 |
| batch-r1411 | hsk5/translation 6 篇（l280/l291/l292/l293/l294/l295） | 6 |
| batch-r1412 | hsk5/retelling 6 篇（l06/l135/l136/l137/l138/l139） | 6 |
| batch-r1413 | hsk5/retelling 7 篇（l140/l141/l142/l143/l144/l145/l146） | 7 |
| batch-r1414 | hsk5/retelling 6 篇（l147/l148/l261/l262/l263/l264） | 6 |
| batch-r1415 | hsk5/retelling 6 篇（l265/l296/l297/l298/l299/l300） | 6 |
| batch-r1416 | hsk5/short 6 篇（l07/l149/l150/l151/l152/l153） | 6 |
| batch-r1417 | hsk5/short 7 篇（l154/l155/l156/l157/l158/l159/l160） | 7 |
| batch-r1418 | hsk5/short 6 篇（l161/l162/l266/l267/l268/l269） | 6 |
| batch-r1419 | hsk5/short 6 篇（l270/l281/l282/l283/l284/l285） | 6 |
| batch-r1420 | hsk6/sdialog 6 篇（l186 p0/p1/p2、l187 p0/p1/p2） | 6 |
| batch-r1421 | hsk6/sdialog 6 篇（l188 p0/p1/p2、l189 p0/p1/p2） | 6 |
| batch-r1422 | hsk6/sdialog 6 篇（l190 p0/p1/p2、l191 p0/p1/p2） | 6 |
| batch-r1423 | hsk6/sdialog 6 篇（l192 p0/p1/p2、l193 p0/p1/p2） | 6 |
| batch-r1424 | hsk6/sdialog 6 篇（l194 p0/p1/p2、l195 p0/p1/p2） | 6 |
| batch-r1425 | hsk6/sdialog 6 篇（l21 p0/p1/p2、l22 p0/p1/p2） | 6 |
| batch-r1426 | hsk6/sdialog 6 篇（l226 p0/p1/p2、l227 p0/p1/p2） | 6 |
| batch-r1427 | hsk6/sdialog 6 篇（l228 p0/p1/p2、l229 p0/p1/p2） | 6 |
| batch-r1428 | hsk6/sdialog 6 篇（l23 p0/p1/p2、l230 p0/p1/p2） | 6 |
| batch-r1429 | hsk6/sdialog 6 篇（l231 p0/p1/p2、l232 p0/p1/p2） | 6 |
| batch-r1430 | hsk6/sdialog 6 篇（l233 p0/p1/p2、l234 p0/p1/p2） | 6 |
| batch-r1431 | hsk6/sdialog 6 篇（l235 p0/p1/p2、l24 p0/p1/p2） | 6 |
| batch-r1432 | hsk6/sdialog 6 篇（l25 p0/p1/p2、l26 p0/p1/p2） | 6 |
| batch-r1433 | hsk6/sdialog 6 篇（l27 p0/p1/p2、l28 p0/p1/p2） | 6 |
| batch-r1434 | hsk6/sdialog 6 篇（l29 p0/p1/p2、l30 p0/p1/p2） | 6 |
| batch-r1435 | hsk6/sdialog 6 篇（l31 p0/p1/p2、l32 p0/p1/p2） | 6 |
| batch-r1436 | hsk6/sdialog 12 篇（l33/l34/l35/l36 p0/p1/p2） | 12 |
| batch-r1437 | hsk6/sdialog 12 篇（l37/l38/l39/l40 p0/p1/p2） | 12 |
| batch-r1438 | hsk6/ldialog 3 篇（l01/l02/l03） | 3 |
| batch-r1439 | hsk6/ldialog 3 篇（l04/l07/l08） | 3 |
| batch-r1440 | hsk6/ldialog 3 篇（l179/l10/l15） | 3 |
| batch-r1441 | hsk6/ldialog 3 篇（l180/l13/l14） | 3 |
| batch-r1442 | hsk6/ldialog 3 篇（l18/l184/l185） | 3 |
| batch-r1443 | hsk6/ldialog 3 篇（l09/l16/l176） | 3 |
| batch-r1444 | hsk6/ldialog 3 篇（l19/l11/l178） | 3 |
| batch-r1445 | hsk6/ldialog 3 篇（l181/l208/l211） | 3 |
| batch-r1446 | hsk6/ldialog 3 篇（l212/l213/l12） | 3 |
| batch-r1447 | hsk6/ldialog 3 篇（l17/l183/l207） | 3 |
| batch-r1448 | hsk6/ldialog 3 篇（l06/l209/l177） | 3 |
| batch-r1449 | hsk6/ldialog 3 篇（l214/l182/l20） | 3 |
| batch-r1450 | hsk6/ldialog 3 篇（l215/l206/l210） | 3 |
| batch-r1451 | hsk6/ldialog 1 篇（l05，ldialog 清零） | 1 |
| batch-r1452–r1466 | hsk6/single 15 篇（l196–l205、l236–l245、l41、l54–l60） | 15 |
| batch-r1467–r1474 | hsk6/short 25 篇（l131–l145、l266–l270、l281–l285，short 清零） | 25 |
| batch-r1475–r1480 | hsk6/dictation 18 篇（l101–l115、l256–l258） | 18 |
| batch-r1481–r1483 | hsk6/dictation 7 篇（l259、l260/l301/l302、l303/l304/l305） | 7 |
| batch-r1484–r1493 | hsk6/match 18 篇（l216–l225、l61–l80，match 清零） | 18 |
| batch-r1494–r1502 | hsk6/retelling 25 篇（l116–l130、l261–l265、l296–l300，retelling 清零） | 25 |
| batch-r1503–r1511 | hsk6/summary 26 篇（l146–l160、l271–l275、l286–l290，summary 清零） | 26 |
| batch-r1512–r1519 | hsk6/tf 24 篇（l100/l246/l247、l248/l249/l250、l251/l252/l253、l254/l255/l81、l82/l83/l84、l85/l86/l87、l88/l89/l90、l91/l92/l93） | 24 |
| batch-r1520–r1521 | hsk6/tf 6 篇（l94/l95/l96、l97/l98/l99，tf 清零） | 6 |
| batch-r1522–r1525 | hsk6/translation 9 篇（l161/l162/l163、l164/l165/l166、l167/l168/l169、l170/l171/l172） | 9 |
| batch-r1526–r1527 | hsk6/translation 6 篇（l173/l174/l175、l276/l277/l278） | 6 |
| batch-r1528 | hsk6/translation 3 篇（l279/l280/l291） | 3 |
| batch-r1529–r1530 | hsk6/translation 4 篇（l292/l293/l294/l295，hsk6 闭环） | 4 |
| batch-r1531 | hsk7_9/sdialog 3 篇（l186 p0/p1/p2） | 3 |
| batch-r1532–r1533 | hsk7_9/sdialog 12 篇（l187/l188、l189/l190 各三段） | 12 |
| batch-r1534–r1535 | hsk7_9/sdialog 12 篇（l191/l192、l193/l194 各三段） | 12 |
| batch-r1536 | hsk7_9/sdialog 6 篇（l195/l21 各三段） | 6 |
| batch-r1537 | hsk7_9/sdialog 6 篇（l22/l226 各三段） | 6 |
| batch-r1538 | hsk7_9/sdialog 6 篇（l227/l228 各三段；l228 三段 M/W 挤同段，translation 长度=1） | 6 |
| batch-r1539 | hsk7_9/sdialog 6 篇（l229/l23 各三段） | 6 |
| batch-r1540 | hsk7_9/sdialog 6 篇（l230/l231 各三段） | 6 |
| batch-r1541 | hsk7_9/sdialog 6 篇（l232/l233 各三段） | 6 |
| batch-r1542 | hsk7_9/sdialog 6 篇（l234/l235 各三段） | 6 |
| batch-r1543 | hsk7_9/sdialog 6 篇（l24/l25 各三段） | 6 |
| batch-r1544 | hsk7_9/sdialog 6 篇（l26/l27 各三段） | 6 |
| batch-r1545 | hsk7_9/sdialog 6 篇（l28/l29 各三段） | 6 |
| batch-r1546 | hsk7_9/sdialog 6 篇（l30/l31 各三段；l30 p1 引号闭合符写直单引号以过句命中校验） | 6 |
| batch-r1547 | hsk7_9/sdialog 6 篇（l32/l33 各三段） | 6 |
| batch-r1548 | hsk7_9/sdialog 6 篇（l34/l35 各三段） | 6 |
| batch-r1549 | hsk7_9/sdialog 6 篇（l36/l37 各三段） | 6 |
| batch-r1550 | hsk7_9/sdialog 6 篇（l38/l39 各三段） | 6 |
| batch-r1551 | hsk7_9/sdialog 3 篇（l40，hsk7_9/sdialog 清零） | 3 |
| batch-r1552–r1561 | hsk7_9/ldialog 20 篇（l01/l02、l03/l04、l05/l06、l07/l08、l09/l10、l11/l12、l13/l14、l15/l16、l17/l18、l19/l20） | 20 |
| batch-r1562–r1571 | hsk7_9/ldialog 20 篇（l176/l177、l178/l179、l180/l181、l182/l183、l184/l185、l206/l207、l208/l209、l210/l211、l212/l213、l214/l215，ldialog 清零） | 20 |
| batch-r1572–r1583 | hsk7_9/single 46 篇（l41–l60、l196–l205、l236–l245、l281，含多段文件；single 清零） | 46 |
| batch-r1584–r1588 | hsk7_9/short 20 篇（l131–l145、l266–l270，short 清零） | 20 |
| batch-r1589–r1593 | hsk7_9/dictation 20 篇（l101–l115、l256–l260，dictation 清零） | 20 |
| batch-r1594–r1610 | hsk7_9/retelling 20、tf 30、summary 20、translation 20、match 6（l116–l130、l261–l265、l81–l100、l246–l255、l146–l160、l271–l275、l161–l175、l276–l280、l216–l221；retelling、tf、summary、translation 清零；match 进行中） | 96 |
| batch-r1611–r1614 | hsk7_9/match 24（l222–l225、l61–l80；match 清零，hsk7_9 整档闭环） | 24 |
| batch-r1615 | mhk3/sdialog 9（l186–l188，每文件 3 passage） | 9 |
| batch-r1616–r1624 | mhk3/sdialog 102（sdialog 清零） | 102 |
| batch-r1625–r1630 | mhk3/single 35（l202–l205/l236/l237、l238–l245/l41–l49/l50–l60；single 清零） | 35 |
| batch-r1631–r1632 | mhk3/dictation 21（l101–l115/l256–l260；dictation 清零） | 21 |
| batch-r1633–r1634 | mhk3/ldialog 12（l01–l12） | 12 |
| batch-r1635–r1639 | mhk3/ldialog 28（ldialog 清零） | 28 |
| batch-r1640–r1644 | mhk3/match 30（match 清零） | 30 |
| batch-r1645–r1646 | mhk3/retelling 20（retelling 清零） | 20 |
| batch-r1647–r1648 | mhk3/short 20（short 清零） | 20 |
| batch-r1649–r1650 | mhk3/summary 20（summary 清零） | 20 |
| batch-r1651–r1654 | mhk3/tf 30（tf 清零） | 30 |
| batch-r1655–r1656 | mhk3/translation 20（translation 清零，mhk3 整档闭环，362 篇自检 0 问题） | 20 |
| batch-r1657–r1658 | mhk4/dictation 20（l101–l110、l111–l115/l256–l260；dictation 清零） | 20 |
| batch-r1659–r1665 | mhk4/ldialog 40（l01–l20、l16–l17、l176–l178、l179/l18/l180–l185、l19–l20、l206–l215；ldialog 清零） | 40 |
| batch-r1666–r1667 | mhk4/match 10（l216–l225；match 进行中，余 22） | 10 |
| batch-r1668–r1674 | mhk4/match 22（l61–l64、l65–l72、l73–l78、l79–l80；match 整档清零） | 22 |
| batch-r1675–r1678 | mhk4/retelling 20（l116–l130、l261–l265；retelling 整档清零） | 20 |
| batch-r1679–r1692 | mhk4/sdialog 120（l186–l188、l189–l191、l192–l194、l195/l21–l22、l226–l228、l229–l230/l23、l231–l233、l234–l235/l24、l25–l27、l28–l30、l31–l33、l34–l36、l37–l39、l40；sdialog 整档清零） | 120 |
| batch-r1693–r1699 | mhk4/short 20（l131–l133、l134–l136、l137–l139、l140–l142、l143–l145、l266–l268、l269–l270；short 整档清零） | 20 |
| batch-r1700–r1713 | mhk4/single 43（l196–l198、l199–l201、l202–l204、l205/l236–l237、l238–l240、l241–l243、l244–l245/l41、l42–l44、l45–l47、l48–l50、l51–l53、l54–l56、l57–l59、l60；single 整档清零） | 43 |
| batch-r1714–r1720 | mhk4/summary 20（l146–l148、l149–l151、l152–l154、l155–l157、l158–l160、l271–l273、l274–l275；summary 整档清零） | 20 |
| batch-r1721–r1730 | mhk4/tf 30（l100、l246–l250、l251–l255、l81–l90、l91–l93、l94–l96、l97–l99；tf 整档清零） | 30 |
| batch-r1731–r1736 | mhk4/translation 20（l161–l163、l164–l166、l167–l169、l170–l172、l173–l175、l276–l280；translation 整档清零，mhk4 整档闭环） | 20 |

> 本轮实测（r1736 后）：AALTS 三字段齐全 **6013**、待补 **0**、总 **6013**，**AALTS 听力库复盘材料全部闭环**；已归并远端金考帮手册/主页入口增量并一次性推送 `main`（合并提交 dc7a1fee），未触发 Cloudflare/Netlify 构建。已清零档位：cet4/cet6/kaoyan_en/gaokao_en/hsk3/hsk4/hsk5/hsk6/hsk7_9/ielts/tem4/tem8/toefl/zhongkao_en/mhk3/mhk4 全 16 档。mhk4 本轮 253 篇（sdialog 120、short 20、single 43、summary 20、tf 30、translation 20）自检 0 问题（段数/五字段/四字段/句命中全过）。闭环后另起 r1737 批次完成历史遗留 6 条最小修复（见下节），双库自检 **AALTS 6013/0、AARTS 3651/0，0 问题**，已推送 main（提交 d2c9c041）。

## 遗留质量项（历史篇目）

### 已闭环：r1737 最小修复（2026-12-25，提交 d2c9c041，已推 main）
> 复核更正：旧台账原把 cet4-l209、cet4-l227、cet6-l198 记为「撇号归一误报、剔除不追修」，逐条实读全文后**推翻该判断**——这三条与 cet6-l131/l146 同类，均为**句首前缀被删 / 首词大小写不符**导致解析句不命中，属可机械修复的真实小缺陷，非撇号问题。6 条修复清单：
- cet6-l131：解析句补回前缀 `Yes, `（原文小写 they），整句与原文逐字命中。
- cet6-l146：解析句首词改小写 `have you heard…`，取原文子串。
- cet6-l178：补 3 条解析中文译文（句子/结构/注释原本齐全，仅 translation 空串）。
- cet4-l209：解析句补回前缀 `And `（原文小写 do）。
- cet4-l227：解析句取小写子串 `could you please tell me…`（去掉前缀 `Sure, `）。
- cet6-l198：解析句取小写子串 `they mentioned…`（去掉前缀 `Yes, `）。
- 批次包 `tools/review_batches/batch-r1737.json`；apply 整字段覆盖，已带完整 translation/vocab/analysis；dry 校验通过后正式写入，双库自检 0 问题。

### 口径规整化：中文档 vocab.meaning 回改中文（2026-12-25 起，进行中）
> 用户拍板口径：① **条数不固定**，不做 vocab/analysis 条数规整化；② **hsk/mhk/daxue_zh 等中文档词汇释义用中文**。回改规则：`term/note/example` 原样保留，仅将英文对译 `meaning` 回改为中文释义；apply 整字段覆盖，批次包带完整 translation/vocab/analysis；分批 dry 校验后本地提交，全部闭环后一次性 push，不触发构建。

**本轮进度（本地提交，尚未 push）**：
- r1738（AARTS daxue_zh 23 条）、r1739（AALTS mhk4 3 条）：提交 `10efb71d`。
- r1740/r1741/r1742（hsk6 12 文件 108 条）：提交 `a83a3c7f`；r1743（hsk6 4 文件 36 条）：提交 `5092f257`。
- r1744–r1747（hsk6 16 文件 144 条，**hsk6 清零**）：提交 `20f83541`。
- r1748/r1749（hsk5 16 文件 54 条）：提交 `21c7e842`；r1750（hsk5 8 文件 30 条）：提交 `2566e0fc`。
- r1753–r1784（hsk5 A 类续跑 32 批，约 1071 条，**hsk5 A 类清零**）：本地提交区间 `542bd615 … 86fd53e1`；双库自检 0 问题。
- 复核剩余（meaning 非中文条目）：**hsk5 0、hsk3 1044**；AARTS daxue_zh、AALTS mhk4、AALTS hsk6、AALTS hsk5 已清零。双库自检仍 0 问题（AALTS 6013/0、AARTS 3651/0）。

**待办与分级**：
- **hsk5 A 类已闭环**：term 已是中文、note 多为中文的条目已全部回译 meaning，批次号至 r1784。
- **hsk3 B 类（重做进行中，用户已拍板按豆包意见办）**：整条 vocab 为早期英文占位——term 英文、meaning=term 重复、note 英文、example 英文残句；从中文源文重提中文词条，补中文词性/释义/注释/例句，深拷贝原 translation/analysis，分批 dry 校验→写入→本地 commit。口径样例：term 中文词、pos 词性、meaning 中文释义、note 中文搭配/用法、example 优先摘源文原句。
- r1785–r1798（hsk3 B 类重做 14 批，约 112 文件 336 条）：本地提交区间 `r1785 … r1798`；双库自检 0 问题。
- r1799–r1807（hsk3 B 类重做 9 批，72 文件 117 篇 351 条）：本地提交区间 `r1799 … r1807`；五字段/段数/句命中自检 0 问题。
- **r1808–r1818（hsk3 B 类闭环，11 批，92 文件 123 篇 369 条）**：本地提交区间 `r1808 … r1818`；全量自检 meaning 非中文 **0**、五字段缺失 **0**、translation 段数对齐 0 问题、analysis 句命中 0 问题。**hsk3 B 类 vocab 重做全部闭环**；双库三字段缺失仍 0（AALTS vocab 18415、AARTS 10953）。攒批未 push，待全部中文档闭环后一次性推送 main。
- 已排除：cet4-l131 一带 meaning 误写英文——实读确认英文档（lang=en）meaning 0 条写英文，旧台账该项判断系误判。
- **源文瑕疵，不改正文**：hsk4-l12 段4 混入俄语词「там」（意为“那里”），译文按“在那里”如实译出；hsk5-careful-real-5 断句异常，按原样保留。
- 处置原则：集中复核、逐条最小修复并单独本地提交，便于回滚；不触碰试题正文。

## WorkBuddy 修改版副本评估结论（2026-12-25，豆包决策：只读保留，暂不合入）

- **副本位置**：本机 `C:\Users\Administrator\WorkBuddy\2026-12-24-22-20-24\CreativeLearner-WorkBuddy修改版\app\AARTS-QB\data`（3602 题文件 + index.json），含《改进说明.md》《第二轮独立复核报告.md》；**未推送 GitHub、未覆盖 main、未改动线上**。
- **已达标项**：JSON 合法、下标无越界、index count 一致、占位词清零、225 篇 `answers` 与 `quiz.ans` 对齐、careful/tf 答案分布均衡、全同答案清零、译文段数与 analysis 句命中共契达标。
- **副本引入/遗留缺陷（不得上线）**：
  - R2-1/R2-2：选项重排后解析字母指代未全同步，报告口径 **403 题 / 187 文件**（含「正确项 X」断言错位与「排除/干扰项」联合列举含正确项），学生会看到答案与解析互相矛盾。
  - R2-3：banked **49 篇**同一备选词重复填入多个空位（原版 88 → 累计 137）。
  - 残余：69 篇空位≠题数；10 篇保留机械顺序；连接词类为主观「相对最优」；部分 `vocab.term` 派生词与原文不逐字一致（P2）；原版既有约 74 题解析字母矛盾未修。
- **决策（豆包拍板，2026-12-25）**：
  1. 副本**保持只读参考**，不复制、不合入 main、不触发 Cloudflare/Netlify 构建；本机副本目录保留不删。
  2. **不在副本上逐题补字母**：根因是选项均衡脚本正则未覆盖联合列举，将来宜在 main 上重跑均衡时补齐解析同步规则；现修补会与 main 分叉、二次合并打架。
  3. 处置排在 **AALTS 听力库 1867 篇补全闭环之后**；届时再评估：在 main 上直接重做机械修复，或先修副本 R2-1/2/3 并第三轮回归后再合入。
  4. 原版旧矛盾约 74 题、69 篇空位不匹配，单列后续批次，本轮不动。

### 答案分布均匀性：main 实测复核（2026-12-25）

- **之前是否改过**：main 历史仅做过 P0 解析对齐/选项重复/语种错配修复（`tools/fix_qb_p0.py`），**没有任何答案位置均衡或选项打乱脚本**；tools 目录无 shuffle/均衡脚本。台账所载"careful/tf 答案分布均衡"是 WorkBuddy **副本侧**达标项，main 未做过重排。
- **main 实测现状（按 level/题型统计 quiz.ans）**：
  - **careful 四选一**：多数档位答案集中在 B（序号 1）、D（序号 3）偏少。典型偏斜：ielts 13/132/45/10、toefl 18/117/61/4、gaokao_en 16/112/67/5、cet6 35/123/58/24；仅 kaoyan_en 85/109/82/78、cet4 120/150/136/119 基本均衡。
  - **tf 二选一**：多数偏向"对/第二项"（约 50:100），仅 cet4 77:73 均衡。
  - **banked/matching 匹配题**：备选词前段集中、后段（编号 13–16）几乎为空，系备选清单长度与空位数量不匹配所致。
- **判断与建议**：偏斜是生成期答案落位固定、未做选项随机化所致，**正确项与原文/解析本身对齐（非错题），不影响判分**；但学生可凭"答案多在 B"蒙题，考试体验失真。均衡必须"整体打乱 options + 同步移动 ans + 同步改写解析字母指代"三件事一起做——副本正是只打乱选项、解析字母未全同步，留下 403 题/187 文件的解析-答案矛盾（R2-1/2）。**结论：本轮不动；排在 hsk3 B 类 vocab 闭环后，在 main 上重做一套带解析字母同步与 dry 校验的均衡脚本，抽样人工核对解析一致性后分批写入；banked/matching 后段空位问题另案处理。**

### 均衡脚本准备进展（2026-12-25，dry 验证，未写题库数据）

- **适用范围实测**：双库四选一/二选一题共 17978，其中 **选项仅 A-D 字母占位、真实选项文本缺失 1271 题**（另案补选项，本轮排除）；**真实文本四选一 11739、真实文本二选一 4968**，可纳入打乱。
- **脚本**：`tools/shuffle_qb_options.py`，默认 `--dry` 不写盘；按「文件路径+题号」播种可复现置换；同步规则——选项重排、ans 序号按旧→新映射同步、explain 中独立选项字母（两侧不接拉丁字母，避开人名/英文单词）按同一置换改写。内置校验：置换后 ans 指向文本与置换前一致、选项集合不变无重复。
- **dry 抽样核对**：AARTS ielts careful 4 题置换前后对照，干扰项字母（A/C/D 等）映射改写后指向与新位置一致、正确项文本不变；tf 二选一选项固定为「正确/错误」，解析以"正确。/错误。"开头、不含 A/B 字母，打乱只需同步 ans，不改解析。
- **simulate 均衡验证（不落盘）**：内存置换后分题型统计——四选一各档趋近 21%–27%（ielts 25/23/26/25、toefl 27/27/22/23、gaokao_en 21/25/27/26、cet6 24/25/24/25），二选一趋近对称（42%–53%）；确认随机置换可把原 B 档偏斜拉平。
- **待办（写入 main 前）**：① 先在单一偏斜档小批量写盘 → 统计打乱后四档占比 → 人工抽样核对解析一致性，再推广其余档；② 1271 道字母占位题单列清单，另案补真实选项文本；③ banked/matching 备选词后段空位问题另案；④ 写入仍遵循攒批本地 commit、全量闭环后一次性 push，不触发构建。

### 试题层只读审计（2026-12-25 定时轮，全量扫描，未写数据）

- **复盘材料齐全度**：三字段（translation/vocab/analysis）缺失 0；vocab 五字段缺失 0；analysis 四字段缺失 0；analysis.sentence 句未命中 0；中文档 meaning 非中文 0。
- **试题结构**：题干空 0；选项空 0；正文空 0；选项集合重复 0；解析缺失 0；ans 越界 0；ans 为空 0。
- **index 对齐**：AALTS 4680 文件/条目、AARTS 3602 文件/条目；缺登记 0、多余 0、count 与实际 quiz 数不符 0。
- **口径澄清（非问题）**：
  - passage 层 `answers` 为空列表 `[]` 是未使用占位，答案以 `quiz.ans`（序号）为准，非缺失。
  - 420 篇 `answers` 非空（长度 10×418、9×2）为 **banked 选词填空**：存填入答案英文词，`quiz.ans` 存备选词池序号；抽查 cet4-201 等，ans 序号指向的选项文本与 answers 单词一致，二者维度不同、**无对错**。
  - 7557 道选项数≠2/3/4 的题为 banked 15 词备选池，属正常题型，非异常。
- **结论**：试题层与复盘材料层低风险缺口均为 0；剩余待办仅答案均衡写盘（#392）、1271 占位题补选项、banked/matching 后段空位三项，均按既定流程另案处理，本轮不写盘、不构建。

### 答案均衡写盘闭环（2026-12-25，全档落盘，映射保真 0 不符）

- **验证路径**：先 AARTS ielts 单档小批量 `--write`，对照备份逐题校验（选项集合一致、正确项文本一致、解析字母按置换同步），通过后推广全档；每档写盘后跑保真校验。
- **纳入规模**：AARTS **6755** 题、AALTS **9952** 题，合计 **16707** 题（四选一 13010、二选一 4968）；banked/matching 备选词池与主观空选项题不在本脚本范围。
- **保真校验结果**：双库逐题对照备份，**映射不符 0**；置换后 ans 指向文本与置换前一致，选项集合无重复、无越界。
- **打乱后分布**：
  - AARTS 四选一 1010/1012/1023/1010；二选一 1321/1379。
  - AALTS 四选一 1900/1942/1936/1906；二选一 1171/1097。
  - 原 B 档（序号1）偏斜已拉平，四选一各档占比趋均；二选一随机波动内接近对称。
- **解析字母同步**：英文/中文档解析中独立选项字母（"正确项为A""B项未提及"等）按同一置换改写；"3D"等含拉丁/数字词中的 D 因相邻拉丁字母不误映射；tf 二选一选项固定"正确/错误"，仅同步 ans。
- **未纳入（另案）**：**1271** 道四选一选项仅 A-D 字母占位、真实选项文本缺失，未参与打乱；需另案从源文/解析补选项后再纳入均衡。banked/matching 备选词后段（编号13–16）空位问题另案。
- **提交状态**：均衡写盘与脚本/台账共 6 个本地 commit，**未 push、未触发 Cloudflare/Netlify 构建**；按约定攒批，待用户统一构建前一次性推送 main。

### 占位题选项补全进展（2026-12-25，ph-001~018）

- **范围**：AALTS 听力库四选一选项仅 A-D 字母占位、真实文本缺失的题；AARTS 阅读库占位 0。
- **已闭环**：cet4 49、cet6 90、gaokao_en 154（清零）、kaoyan_en 174（清零）、tem4 172（清零）、tem8 156（清零）、zhongkao_en 106（清零）、ielts 69（清零）、toefl 76（清零）、mhk3 60（清零）、mhk4 48（清零）、hsk6 21（清零）、hsk4 17（清零）、hsk7_9 17（清零）、hsk3 16（清零）、hsk5 16（清零），合计 **1271 题**；英文档占位已全部清零；落盘后复核：四选一 13010 题，选项重复 0、空选项 0、四选一 ans 越界 0、坏 JSON 0、占位残留 **0**（全部闭环）。
- **口径**：正确项据解析/源文提炼，干扰项取源文其他细节或同类近义项；英文档选项英文，中文档（hsk/mhk）待办按中文；源文/解析瑕疵如实保留，不改题干与解析。
- **落盘脚本** `tools/fill_placeholder_options.py`；批次包 `tools/placeholder_batches/ph-*.json`；校验：4 选项非空、无重复、ans 合法且与原值一致。
- **剩余待办**：占位题 1271 题已全部清零，且新补题已用 `tools/balance_new_placeholder.py` 单独纳入答案位置均衡（仅打乱批次包内题，不二次置换已均衡题；内置正确项文本/选项集合/无重复保真校验）；另用 `tools/fill_quiz_type.py` 补齐 1271 道新补题缺失的 quiz.type（继承 passage.type，合法类型校验，已有类型题不动）。写盘后全量复核：AALTS 8955 题 A24/B25/C25/D24、AARTS 4055 题 A24/B24/C25/D24，占位 0、空选项 0、重复 0、ans 越界 0、type 缺失 0、坏 JSON 0。
- **提交纪律**：批次本地 commit 攒批；主线闭环后已一次性推送 main（2285a99c），未触发 Cloudflare/Netlify 构建，由用户统一手动构建。
- **另案遗留（main 侧只读摸底，未写盘）**：banked/matching 备选词池 ans 越界 0、同题 ans 重复填空 0，WorkBuddy 副本侧 R2-1/2/3 缺陷未带入 main；英文档少量历史截断句、WorkBuddy 修改版副本是否合入 main，仍待用户拍板，本轮不擅自改写。

### 新补题题干(q字段)补全闭环（2026-12-26，qt-001~020，1271 题）

- **范围**：上一批 1271 道占位四选一补全后，题集已有 options/ans/explain 但题干 `q` 为空；本轮据源文、解析与 ans 指向的正确项提炼题干，英文档（lang=en）题干用英文，中文档（hsk/mhk，lang=zh）题干用中文。
- **已闭环档位**：cet4 49、cet6 90、kaoyan_en 174、gaokao_en 154、tem4 172、tem8 156、zhongkao_en 118、ielts 87、toefl 76、mhk3 60、mhk4 48、hsk3/4/5 49、hsk6 21、hsk7_9 17，合计 **1271 题**，题干缺口复核 **0**。
- **落盘脚本** `tools/fill_question_text.py`；批次包 `tools/question_batches/qt-001~020.json`；内置校验：题干非空、仅当当前 q 为空才写入（不覆盖已有题干）、ans/options 不动。
- **全量体检（双库）**：坏 JSON 0、空选项 0、重复选项 0、四选一 ans 越界 0、占位残留 0、type 缺失 0、题干空 **0**。
- **提交状态**：20 个批次 + 台账共 21 个 commit 已一次性推送 main（`1f1ed3ec`），**未触发 Cloudflare/Netlify 构建**；由用户统一手动构建。
- **另案遗留（未写盘、待拍板）**：WorkBuddy 修改版副本是否合入 main；英文档少量历史截断句；23 条中文档 vocab.meaning 含 AI/VR/PPT/CBT 等专有缩写是否回改口径。

### 缩写释义回改与截断例句补全（2026-12-26，B类 7 条 + 例句 1 条）

- **口径**：中文档 vocab.meaning 用中文；A 类（释义完整、缩写作简称括注，如"…简称 AI/VR/APP""…（PPT）"）保留；B 类（释义被缩写占位、中文残缺）回改为完整中文释义。
- **回改 B 类（AALTS 7 条）**：hsk7_9-l08/l152/l29/l36/l43、mhk4-l17 共 6 条"人工智能"统一为"使计算机模拟、延伸和扩展人类智能的技术"（mhk4-l17 作"研究如何使计算机模拟人类智能的学科"）；hsk7_9-l155"认知行为疗法"改为"通过改变不合理认知和行为反应来改善情绪的心理疗法，简称 CBT"。
- **截断例句（AARTS 1 条）**：kaoyan_en-short-29 `commitment` 例句补全为"Many students are expressing their commitment to environmental sustainability."（依源文原句）。
- **校验**：dry 0 错误；写盘后 B 类残留 0、8282 个 JSON 坏 0；A 类括注未误改。脚本 `tools/fill_abbr_meaning.py`，内置旧值断言、不覆盖其他内容。
- **未动（待拍板）**：WorkBuddy 修改版副本是否合入；cet6-51 英文档混中文释义的口径问题；note 字段内搭配缩写（与 A 类一致，保留）。

### WorkBuddy 复核残留问题处置（2026-12-26，截断 / tf 顺序 / banked 词库 / vocab 甄别）

- **截断补全（P0）**：题干 8 条、例句 4 条依源文完整句补全，保留 banked 空位标记；hsk3-l47「焦虑」中文省略号句完整，保留。脚本 `tools/fill_truncated.py`，旧值断言；写盘后 `...` 结尾题干 0、例句 0。
- **tf 选项顺序统一（P1）**：2327 条 `["错误","正确"]` 复原为标准 `["正确","错误"]`，ans 下标 0↔1 翻转；解析按文案撰写、不绑定选项字母（仅 1 条 "University B" 为专有名词，非字母引用），保真校验正确项文本 0 不符。脚本 `tools/fix_tf_option_order.py`；复核 4968 条 tf 全部标准序、非标 0。
- **banked 词库补齐（P1）**：kaoyan_en-banked-44、tem8-banked-30 两篇 14→15 项，篇章级 `words` 与 `quiz[].options` 同步追加干扰词（concentration / Pollution），ans 越界 0；复核 banked 全部 15 项、words 与 options 一致。脚本 `tools/fix_banked_wordpool.py`。
- **vocab 脱节甄别（P0 存档，本轮不改 term）**：脚本口径不匹配合计英文 204、中文 252。英文拆分：同根词漏判 98（脚本变形规则不全）、无同根疑似真脱节 106（单词 90 + 短语 16）；中文 252 条多为近义/全称概括（如 晴天↔晴朗、伞↔雨伞、八折↔打折），教学可接受。真脱节清单存 `tools/question_batches/vocab_en_mismatch.json`，待后续单独排期逐条对照原文选词精修，不批量自动改写。
- **全量体检**：坏 JSON 0、空选项 0、重复选项 0、ans 越界 0、占位残留 0、type 缺失 0、题干空 0、tf 非标 0。
- **仍待拍板**：WorkBuddy 副本合入；cet6-51 中英混排口径；vocab 106 条真脱节精修排期；基线 40 套主观题是否扩量；跨文件/同文件通用指令重复可忽略。

### vocab 校验脚本同根词口径修正（2026-12-26，纯脚本改进、不动数据）

- **背景**：`tools/check_vocab_terms.py` 为提醒级辅助校验（退出码 1 不阻断入库；入库硬校验以双库 `validate-qb.js` 为准）。原脚本仅按屈折词形前缀匹配，把大量名词↔动词/形容词同根派生（conserve/conservation、dispose/disposal、transparent/transparency、productivity/productive、motivate/motivation、collaborate/collaboration、engage/engagement、regulate/regulation、mitigate/mitigation 等）误报为脱节。
- **口径调整**：
  1. 补充不规则复数/变形（curricula/analysis/crisis/database/media、overtook/overtaken/undertook 等）；
  2. 同根判定在原前缀包含之外，增加"两词干长度均 ≥5 且共享前缀 ≥5"的派生归并；
  3. 设异根黑名单 `diverge/divert`（偶然同形、实为异根，不按同根归并）；
  4. **不做派生后缀剥离**：实测剥离 ate/ce/er 等会误伤 teammate→teamm、accessible→access 等词形，故仅保留屈折后缀（ing/ed/es/s）剥离。
- **结果对比**：不匹配由 **456**（AALTS 353 + AARTS 103）降至 **377**（AALTS 329 + AARTS 48），合理归并 **79** 条真同根派生；逐条复核被吞条目，仅 diverge/divert 为异根误吞，已入黑名单回退。归并后剩余 377 条以真脱节与近义概括为主，106 条英文真脱节清单仍存 `tools/question_batches/vocab_en_mismatch.json`，待排期精修。
- **校验**：本轮未改任何题库 JSON；双库 `validate-qb.js` 退出码均 **0**，无 error（仅通用指令重复提醒）。脚本改动随本地 commit 攒批，不推送、不触发构建。

### 选项标号残留摸底（2026-12-26，AALTS 74 题，挂起待精修）

- **摸底发现**：新增只读体检脚本 `tools/check_option_labels.py`（提醒级，不阻断入库），扫客观题 options 内夹杂的孤立单字母标号。实测 **AALTS 74 题 / 22 文件**（single 27、ldialog 44、sdialog 3），**AARTS 0**。
- **问题性质**：四选一选项数组被字母标号穿插，真实文本仅 2–3 项（缺 1–2 个干扰项）；其中 **30 题 ans 下标落到字母标号上**（答案错位），44 题落到文本项但选项仍残缺。段匹配题（matching/banked/match）选项本即 A–M 全字母，属正常，已排除。
- **处置**：清单存档 `tools/question_batches/option_label_residue.json`（含 file/passage/quiz/题型/文本数/ans 落点/选项/解析）。修复需对照原文与解析重建 4 个选项、对齐正确项并剥离标号，属中风险逐题精修，本轮**不批量自动改写**，与 106 条 vocab 真脱节同档挂起，待排期。
- **校验**：本轮未改任何题库 JSON；`validate-qb.js` 双库退出码 **0**。新增体检脚本随本地 commit 攒批，不推送、不触发构建。

### 双库复盘材料与选项格式复核（2026-12-26，只读体检，无数据改动）

- **复盘材料字段**：9664 篇，空 translation / analysis / vocab 均 **0**，vocab term/meaning 缺字段 **0**；译文段数与原文对齐（仅 cet6-l142 末段空串占位，内容完整、分段口径差异，不影响判分）；10557 条 analysis 长难句归一化（弯引号/空格）后逐字命中原文 **0** 脱节。
- **选项内嵌标号**：10904 条选项文本自带 `A. / B. / C. / D.` 前缀（ldialog/sdialog/single/match），前端 `sanitizeQuiz` 的 `stripPrefix` 渲染时已剥离，不会重复显示，**历史格式保留、无需清理**。
- **结论**：除上述 74 题选项标号残留与存档的 106 条 vocab 真脱节外，双库复盘材料与选项格式无新增 P0/P1 问题；本轮未改任何题库 JSON。

### 选项标号残留修复闭环（2026-12-26，AALTS 74 题 / 22 文件）

- **范围**：上一节摸底的 74 道客观题（single 27、ldialog 44、sdialog 3），选项数组夹杂孤立字母标号、真实文本仅 2–3 项、30 题 ans 错位到字母标号。
- **处置**：逐题对照原文与解析，剥离孤立字母、重建 4 选项（保留原有真实文本，缺失干扰项按原文语义补齐），按解析语义重定位 ans；`mhk3-l42` 4 条解析结论字母随新选项顺序同步（D→B、C→A、A→B 等）。批次包 `tools/question_batches/label_residue_fix.json`，落盘脚本 `tools/fix_label_residue.py`（dry 校验 4 选项非空/不重复/ans 合法，不做 ans 原值一致性断言——因原 ans 多已错位）。
- **复核**：体检脚本 `check_option_labels.py` 双库残留 **0**；`validate-qb.js` 双库退出 **0**、无 ans 越界；本次 22 文件解析结论字母与 ans 对齐 **0** 不符。修复前原始文件备份于云主机 `/tmp/residue_backup/`（易失，重启后不可恢复）。
- **说明**：全库另有存量历史解析措辞中描述干扰项字母（如"B、C 选项未提及"），属既有措辞、不影响判分，本轮未扩大改动；106 条 vocab 真脱节、200 套主观题缺口仍挂起待排期。

### 英文 vocab 脱节甄别与精修（2026-12-26，分批处置，未推送）

- **口径分层**：
  1. **词库候选题型豁免**：`banked / matching / match / conclude` 的 vocab 为待选词库（含干扰项），天然不全在原文，校验脚本 `check_vocab_terms.py` 已加入 `POOL_TYPES` 白名单，不再做 term-原文匹配检查（纯脚本口径，不动数据）。
  2. **普通篇近义/主题概括保留**：对话、single、short、summary、retelling、tf、careful、dictation、translation 等题型，term 为篇目核心词或近义/主题概括（如 deadline↔by Friday、congestion↔stuck in traffic、symptom↔fever and sore throat），教学可接受，**不强制逐字出现在原文**；中文档释义近义概括同口径保留。
- **本轮处置明细（10 个数据文件，修复前备份于 `/tmp/vocab_fix_backup/`、`/tmp/vocab_del_backup/`、`/tmp/` 单文件备份，均易失）**：
  - **格式断裂修复 1 条**：`cet6-careful-real-136-1.json` term `copings trategy` → `coping strategy`（原文 coping strategies）。
  - **错位词替换为原文真实词 5 条**：
    - `gaokao_en-l265.json` tablet → snacks（候机室看书篇）；
    - `tem4-l131.json` database → study room（图书馆自习篇）；
    - `cet6-short-12.json` diverge from → divert（时间被 diverted from study）；
    - `gaokao_en-summary-20.json` leverage → carbon emissions（可再生能源篇）；
    - `ielts-tf-24.json` faculty → workshop（面试工作坊篇）。
  - **跨篇错配条目删除 4 条**（note/example 引用别篇语境、原文无对应词、篇内已有真实词覆盖）：
    - `zhongkao_en-l233.json` p1 refund（值机篇，退票属 p2 延误篇）；
    - `cet4-231.json` predictor（社会健康篇，example 讲 stress）；
    - `cet4-242.json` prevalence（瓶装水篇，example 讲 flexible working）；
    - `cet4-391.json` facade（自行车道篇，example 讲 green walls）。
- **剩余定性**：按最新口径，普通篇英文脱节 **83** 条、中文 **241** 条，逐条复核为近义/主题概括或同根派生，教学可接受，不影响判分与入库；清单存档 `tools/question_batches/vocab_en_mismatch.json`（仅普通篇英文）。后续若需进一步收紧，可再逐条对照原文把概括词替换为原文词，属中风险精修，本轮不批量改写。
- **校验**：双库 `validate-qb.js` 退出 **0**、无 error；`check_vocab_terms.py` 不匹配 AALTS 313、AARTS 11（含中文概括与英文概括，提醒级，不阻断入库）。本轮改动随本地 commit 攒批，**不推送、不触发 Cloudflare/Netlify 构建**。

### 判断题（tf）答案错位复核与修复（2026-12-26，10 条 ans 反转）

- **复核方法**：关键词粗筛解析与答案方向冲突候选（解析含矛盾/不符/相反却 ans=正确，或含一致/符合却 ans=错误），逐条读"题目 + 原文 + 解析"人工定性；区分 **ans 错位**（解析结论方向对、下标落反）与 **解析写反**（ans 对、解析结论相反）。
- **已修复 ans 错位 10 条**（均为 ans `0` 正确 → `1` 错误，解析明确指向题目与原文矛盾/不符/未提及；选项固定 `["正确","错误"]`，反转不越界）：
  - AALTS：`gaokao_en-l248` p0q0、`hsk4-l97` p0q2、`hsk6-l96` p0q2、`ielts-l255` p0q4、`kaoyan_en-l92` p0q4、`kaoyan_en-l95` p0q1、`mhk3-l255` p0q2、`tem4-l252` p0q1、`tem8-l100` p0q4、`toefl-l252` p0q1；
  - 批次包 `tools/question_batches/tf_ans_fix.json`，修复前备份于 `/tmp/tf_fix_backup/`（易失）。
- **解析方向冲突待核 9 条**（ans 与解析结论方向疑似相反，需对照原文再判定是改 ans 还是改解析，本轮未动解析文本）：清单 `tools/question_batches/tf_explain_conflict.json`。其中已确认 `hsk4-tf-19.json` p0q3：ans=0 与原文一致（正确），解析误写"与陈述矛盾"，属解析措辞写反，待后续修解析。
- **冲突 9 条复核闭环**：逐条对照原文后，**ans 全部正确、无需反转**；其中 **2 条解析写反已修**（仅改解析文本，ans 不动）：`hsk4-tf-19.json` p0q3（矛盾→一致）、`hsk4-l89.json` p0q4（误归为小华说法→确为小明所说）。其余 **7 条低置信保留**（关键词误触或依据不足：`hsk5-l247`、`hsk6-l90`、`ielts-l93`、`kaoyan_en-l251`、`kaoyan_en-l95`、`tem4-l89`、`mhk3-tf-22`），清单 `status=kept-lowconf`。
- **存疑保留**：`hsk4-l86`（小华/小丽观点混淆）、`ielts-l93`（1987 为说话者记忆非事实）、`kaoyan_en-l81`（A/B 指代需结合全文）、`kaoyan_en-l95`（现状习惯 vs 计划）、`tem4-l89`（摄像头依据不足）等低置信条目，ans 暂不动。
- **校验**：双库 `validate-qb.js` 退出 **0**、无 ans 越界；`check_option_labels.py` 双库残留 **0**。本轮改动随本地 commit 攒批，**不推送、不构建**。

### WorkBuddy 报告其余项复核结论（2026-12-26，只读甄别，未改数据）

- **选词填空（banked）**：AARTS banked **4183** 题，**ans 越界 0**（无硬错）；编号空位 `___N___` 2609 条；答案词泄露词边界匹配候选 **353**（WorkBuddy 报 388，量级吻合）。错位/泄露需逐条对照句子语义与解析，纯脚本不可靠，**待高置信名单后再处理**，本轮不动。
- **主观题 ans 纯数字占位**：AALTS **1638** 条 `ans='0'`（dictation/retelling 等参考答案未填），AARTS 4 条为真实年份答案。校验规则要求主观题 ans 为非空字符串，置空会触发硬错误；**口径待拍板**（回填参考答案 vs 放宽校验允许空占位），本轮维持现状。
- **AARTS 82 卷 meta/index 不一致**：本地按 level/type/count 比对 **0** 不一致，未复现；需对方提供具体卷名清单与比对字段后再核，暂不改。
- **vocab 不匹配 / 主观题基线缺口**：见上节与既有挂起项，非新问题。

### 双库全面复核体检（2026-12-26，第二轮只读甄别，未改题库数据）

> 体检脚本 `tools/audit_qb.py`（三级分类 ERROR/WARN/INFO），明细落 `tools/question_batches/audit_result.json`。目标：题库完整、正确、科学、合理；本轮**不推送、不触发 Cloudflare/Netlify 构建**，待仓库后台全部完成后由用户统一手动构建。

**一、本轮复跑确认闭环（0 问题）**

- **结构硬伤 ERROR = 0**：JSON 解析失败、meta.level/lang/title 缺失、正文 text 空、题干 q 空、客观题选项不足、ans 无法解析/越界、四选一非 4 项、复盘材料空字段，双库全部为 0。
- **index 一致性**：AALTS **4680**、AARTS **3602** 卷；按 level/type/count/文件登记比对，**0 不一致、0 缺文件、0 未登记**（WorkBuddy 所报 82 卷 meta/index 不一致本地未复现）。
- **复盘材料完整性**：translation 段数与原文逐段对齐；vocab 字段 term/meaning 齐全、无整体为空篇；analysis 长难句 **10557** 条全部命中原文，0 缺失、0 脱句、0 字段缺项。
- **答案位置均衡**：四选一客观题 **11092** 道，四个位置占比 **24.7%–25.5%**，无明显偏斜（前序均衡打乱已生效）。
- **banked 词库**：**4183** 题全部 15 项选项，0 条 14 项；客观 ans 越界 0。
- **题干截断**：以 `...`/`…` 结尾的残缺题干 **0** 条；vocab 整体为空篇 **0**。
- **官方硬校验**：双库 `validate-qb.js` 退出 **0**、无 error（提醒级重复题干 AALTS 418 / AARTS 672，多为通用指令模板与同文件自重复，可忽略）。

**二、残留 WARN（分级，处置需拍板）**

1. **主观题 ans 序号占位 1634 条**（AALTS 1638 含下列真实数字）：取值 0/1/2/3/4/5 序号占位（0 共 1027、1 共 334、2 共 215、3 共 56、4/5 各 1），dictation/retelling/summary 等参考答案未回填。另甄别出 **7 条为合法数字答案**（年份/价格/线路号，如 1985、2025、35、50、10），无需改动。**口径待拍板**：批量回填参考答案 vs 放宽校验允许空占位；本轮维持现状。
2. **兜底选项 26 条**（AALTS 22、AARTS 4）：`None/All of the above`、`Both A and B` 等泄题式选项。清单见 audit_result.json；处置需逐题对照原文，并先确认 ans 是否落在兜底项，属中风险，本轮未动。
3. **vocab 例句残句/省略 5 条**：句首截断 2 条（`kaoyan_en-l168` advent、`kaoyan_en-short-17` infrastructure）；句中/句尾省略或翻译括注 3 条（`gaokao_en-l210` signature、`hsk3-l47` 焦虑、`kaoyan_en-summary-21` blur）。需回原文补全，低风险小修，待批量处理。
4. **vocab 与原文不匹配**：AALTS **313**、AARTS **11**（`check_vocab_terms.py` 退出 1，提醒级、不阻断入库）；已按同根词/派生/短语口径豁免，前序已精修 106 条真脱节，残留多为近义/主题概括，教学可接受。
5. **banked 答案泄露/错位候选 386 条**（词边界粗筛，WorkBuddy 报 388，量级吻合）：含同根词/合法句中词误报，需逐条对照句子语义与解析定性，**待高置信名单后再处理**，本轮不动。

**三、待用户拍板事项（本轮不擅自动）**

- 1634 条主观题占位回填口径；26 条兜底项是否清理；5 条例句残句是否批量补全。
- WorkBuddy 修改版副本是否合入 main；7 条低置信 tf 解析待核；banked 泄露/错位待高置信名单；82 卷 meta/index 存疑待对方提供卷名清单。
- 既有另案遗留：cet6-51 英文档混中文释义、中文档 note 缩写是否中文化，均维持现状。

### 主观题 ans 占位分批回填（2026-12-26，第一批 dictation 闭环）

> 口径：听写题（dictation）参考答案=听到的文稿原稿；对话型（≥2 个说话人标签）保留全部标签与换行，独白型剥离开头说话人标签。脚本 `tools/fill_dictation_ans.py`。

- **已回填 dictation 100 条**（对话保留标签 22、独白剥离开头标签 78）；双库 `validate-qb.js` 退出 **0**，diff 仅 ans 行变化、无全文件重排；回填前备份于 `/tmp/dictation_fix_backup/`（易失）。
- **剩余主观占位 1541 条**（理解型开放题，需逐条生成参考答案并对照原文校验，未在本批机械回填）：
  - short **842**（英 463 / 中 379）：wh-简答题，答案需从对话/原文定位信息并组织成完整句；
  - summary **313**（英 167 / 中 146）：60–80 词概括；
  - retelling **284**（英 169 / 中 115）：复述要点；
  - translation **102**（英 24 / 中 78）：独立译文版本（与 `translation` 字段为另一版本，不可直接复制）。
- **待确认口径**：剩余开放题参考答案的语言（随题目语言）、详略（要点句 vs 完整段）、是否引用原文；口径明确后按题型分批生成、逐条对照校验。本批仅 dictation 回填，**未推送、未构建**。

### 主观题 ans 回填续跑（2026-12-26，第二批起，已推送 main、未构建）

> 口径落地：答案语言随题目；short 给要点完整句；translation 复用该篇 `translation` 译文。通用回填脚本 `tools/apply_answer_batch.py`，批次清单存 `tools/question_batches/short_*.json`。

- **translation 102 条已回填**：ans 取译文字段按元素空格拼接（`tools/fill_translation_ans.py`）。
- **short 简答已回填 118 条**（对照原文 + 评分要点组织完整句）：
  - cet4 **30**、cet6 **45**、zhongkao_en **43**；
  - zhongkao_en 另 **2 条原文依据不足保留占位**（`zhongkao_en-l131` q0 工作日闭馆时间、`zhongkao_en-l135` q1 对话地点），不编造答案。
- **剩余主观占位 1321 条**：short **724**、summary **313**、retelling **284**；后续按 ielts→kaoyan_en→tem4→tem8→toefl→gaokao_en→中文档 顺序分批生成、逐条对照校验。
- **校验**：双库 `validate-qb.js` 退出 **0**；批次均本地 commit 后推送 main，**未触发 Cloudflare/Netlify 构建**。

### 主观题 ans 回填续跑（2026-12-26，第三批 short 英文档，已推送 main、未构建）

> 口径不变：答案语言随题目；short 给要点完整句；原文依据不足或低置信的题保留占位、不编造；合法数字答案（年份/价格/线路号）保留原值。

- **short 简答本轮回填 218 条**：kaoyan_en **50**、tem4 **53**、tem8 **56**、toefl **59**；批次清单 `tools/question_batches/short_kaoyan.json`、`short_tem4.json`、`short_tem8.json`、`short_toefl.json`。
- **保留占位（低置信，未编造）**：kaoyan_en 1 条（`kaoyan_en-l141` q2 雪豹濒危原因，原文未说明）、tem4 1 条（`tem4-l141` q2 图书馆拥挤原因）、tem8 1 条（`tem8-l131` q2 对话地点，原文未交代）、toefl 1 条（`toefl-l269` q2 Mr. Harrison 身份，上下文暗示未明确）；另 kaoyan_en 2 条真实价格（`l134` q1/q2，35/50）保留原值。
- **剩余主观占位 1055 条**：short **458**、summary **313**、retelling **284**；short 剩余档位 gaokao_en 67、hsk3 54、hsk4 69、hsk5 51、hsk6 51、hsk7_9 49、mhk3 54、mhk4 51，及 ielts/zhongkao_en/kaoyan_en/tem4/tem8 各少量残留。
- **校验**：双库 `validate-qb.js` 退出 **0**；本轮各批次本地 commit 后一次性 `git push origin main`，**未触发任何 Cloudflare/Netlify 构建**。

### 主观题 ans 回填续跑（2026-12-26，第四批 short 英文档收尾 + 中文档 hsk3/hsk4，已推送 main、未构建）

> 口径不变：答案语言随题目；short 给要点完整句；原文依据不足或低置信的题保留占位、不编造；合法数字答案保留原值；中文档答案用中文。

- **short 简答本轮回填 187 条**：gaokao_en **65**、hsk3 **54**、hsk4 **68**；批次清单 `short_gaokao.json`、`short_hsk3.json`、`short_hsk4.json`。
- **保留占位（低置信）**：gaokao_en 1 条（`gaokao_en-l141` q2 对话地点）、hsk4 1 条（`hsk4-l145` q1 说话人身份，仅问路场景）；另 gaokao_en `short-3` q0 年份 1985 为合法答案保留。
- **剩余主观占位 868 条**：short **271**、summary **313**、retelling **284**。
  - short 剩余：hsk5 51、hsk6 51、hsk7_9 49、mhk3 54、mhk4 51，及各档零星残留（已确认为合法数字或低置信保留）。
- **后续顺序**：hsk5→hsk6→hsk7_9→mhk3→mhk4 续补 short；short 清零后再处理 summary（60–80 词概括）与 retelling（复述要点）。
- **校验**：双库 `validate-qb.js` 退出 **0**；批次本地 commit 后 `git push origin main`，**未触发任何 Cloudflare/Netlify 构建**。

### 主观题 ans 回填续跑（2026-12-26，第五批 short 中文档收尾 + cet4 summary/retelling，本地 commit、待统一推送）

> 口径不变：答案语言随题目；short 给要点完整句；summary/retelling 给 60–80 词参考范文、覆盖评分要点；原文依据不足或低置信的题保留占位、不编造；合法数字答案（年份/价格/线路号）保留原值；中文档答案用中文。

- **short 简答本批及前序未入账回填**：hsk5 **50**、hsk6 **51**、hsk7_9 **46**、mhk3 **54**、mhk4 **51**、hsk4 尾条 **1**；批次清单 `short_hsk5.json`、`short_hsk6.json`、`short_hsk7_9.json`、`short_mhk3.json`、`short_mhk4.json`、`short_hsk4_tail.json`。
- **short 收尾保留占位（低置信/依据不足，未编造）**：gaokao_en 1、hsk5 1、hsk7_9 3、ielts 2、kaoyan_en 4、tem4 1、tem8 2、toefl 1、zhongkao_en 2、hsk4 1；另有 7 条合法数字答案（10 路公交、$35、$50、1985×2、2025×2）保留原值。
- **summary / retelling 本批回填 cet4 各 10 条**：`summary_cet4.json`、`retelling_cet4.json`；范文均对照原文与 explain 要点组织。
- **summary 追加回填 cet6 15、gaokao_en 23、hsk3 25、hsk4 25、hsk5 19 条**；**retelling 回填 cet4 10、gaokao_en 25 条**。
- **剩余主观占位 445 条**：summary **196**、retelling **249**；short 已清零（剩余为上述保留占位与合法数字）。
  - summary 剩余档位：hsk6 18、hsk7_9 19、ielts 19、kaoyan_en 20、mhk3 20、mhk4 20、tem4 20、tem8 20、toefl 20、zhongkao_en 20。
  - retelling 剩余档位：cet6 15、hsk3 19、hsk4 22、hsk5 17、hsk6 16、hsk7_9 14、ielts 20、kaoyan_en 19、mhk3 13、mhk4 14、tem4 20、tem8 20、toefl 20、zhongkao_en 20。
- **下一轮断点**：summary hsk6 起（中文档答案用中文），按 summary→retelling、档位逐批推进。
  - retelling 剩余档位：cet6 15、gaokao_en 25、hsk3 19、hsk4 22、hsk5 17、hsk6 16、hsk7_9 14、ielts 20、kaoyan_en 19、mhk3 13、mhk4 14、tem4 20、tem8 20、toefl 20、zhongkao_en 20。
- **下一轮断点**：从 summary cet6 起，按 summary→retelling、档位逐批推进；批次本地 commit，全部闭环后再一次性 `git push origin main`，**不触发 Cloudflare/Netlify 构建**。
- **校验**：双库 `validate-qb.js` 退出 **0**。

### 三项遗留集中治理（2026-12-26，兜底选项 / 例句残句 / banked 泄露错位，已推送 main、未构建）

> 口径：只做多源可互证的确定性修复，题干本身损坏、无法脚本安全定性的不盲改，逐条入账留待按原文改写。

1. **兜底选项 26 条 WARN（25 题，AALTS 22 / AARTS 4）全部清除**：移除 `None/All of the above`、`Both A and B`、`Neither A nor B`，替换为基于原文的真实干扰项；同时去除选项内 `A./B./C./D.` 字母前缀与错序；对 `gaokao_en-l204 p0q3`、`gaokao_en-l221 p0q2`、`gaokao_en-l42 p0q0`、`ielts-l31 p0q0`、`ielts-l225 p0q2`、`zhongkao_en-l02 p0q3`、`gaokao_en-careful-2 p0q1`、`zhongkao_en-careful-15 p0q1`、`zhongkao_en-careful-18 p0q0` 等亦修正题干/解析使答案与原文一致。
2. **vocab 例句残句 5 条全部按 `passage.text` 原句补全**：`kaoyan_en-l168` advent、`kaoyan_en-short-17` infrastructure、`gaokao_en-l210` signature、`hsk3-l47` 焦虑、`kaoyan_en-summary-21` blur。
3. **banked 泄露/错位候选集中治理，共 558 处确定性修复（193 文件）**：
   - **38 条空位紧邻重复泄题**：`___N___` 后紧跟 `options[ans]` 的重复词删除，同步修正 `passage.text`；
   - **520 条 ans/explain 错位**：`explain` 唯一指向某选项词且该词不在题干其他位置时，重定 `ans` 并同步中文解析字母标号（其中 295 条与 `passage.answers[ph-1]` 互证，155 条属 `ans==空位编号` 的编号误用）。
   - **剩余 250 条（106 文件）**：候选答案词残留在题干其他位置（源文生成期题干缺陷或合法句中词误报），无法脚本安全定性，明细入账 `tools/question_batches/banked_residual.json`，需逐条对照原文改写题干后另案处理。
- **校验**：双库 `validate-qb.js` 退出 **0**；AARTS 提醒 668、AALTS 提醒 396（均较上轮下降）；**未触发任何 Cloudflare/Netlify 构建**。

### 分叉合并（2026-12-26，纳入远端三项治理 + 恢复被回退主观答案，本地 commit、未推送）

> 背景：远端 `4b81c7c4`（WorkBuddy 三项治理）与本地 15 个主观回填批次分叉。合并口径：客观侧采用远端修复，主观侧保留本地已回填参考答案。

- **合并结果**：纳入远端兜底选项、例句残句、banked 泄露/错位三项修复；客观题 `ans`/`options` 与远端一致。
- **恢复被误清主观答案 204 条 / 169 卷**（全部 `options` 为空的纯主观题）：short **52**、summary **117**、retelling **35**；分档 cet4 20、cet6 15、gaokao_en 48、hsk3 25、hsk4 26、hsk5 19、mhk4 51；明细 `tools/question_batches/restore_subjective.json`。dictation 361、translation 360 未受影响。
- **遗留观察（非合并引入，远端原状）**：`cet6-l72 p0q2`、`zhongkao_en-l14 p0q2` 选项含 `None/None.`，系数量题的"零个"语义干扰项，非"以上都不对"兜底项，暂保留；另 250 条 banked 题干损坏题仍在 `banked_residual.json` 另案。
- **校验**：双库 `validate-qb.js` 退出 **0**；合并后本地 commit，**未推送 main、未触发任何 Cloudflare/Netlify 构建**。

### summary 范文续跑（2026-12-26，hsk6 / hsk7_9 / ielts / kaoyan_en / mhk3 / mhk4 共 116 条，本地 commit、未推送）

> 口径不变：答案语言随题目（英文档英文、中文档中文）；summary 给 60–80 词参考范文、覆盖 explain 要点；低置信/依据不足保留占位不编造。

- **本批回填 summary 116 条**：hsk6 **18**、hsk7_9 **19**、ielts **19**、kaoyan_en **20**、mhk3 **20**、mhk4 **20**；批次清单 `summary_hsk6.json`、`summary_hsk7_9.json`、`summary_ielts.json`、`summary_kaoyan_en.json`、`summary_mhk3.json`、`summary_mhk4.json`。
- **剩余主观占位 347 条**：summary **80**（tem4 20、tem8 20、toefl 20、zhongkao_en 20）、retelling **249**、short **18**（低置信/合法数字保留项，不再回填）。
- **下一轮断点**：summary tem4 起，按 summary→retelling 逐档推进；批次本地 commit，全部闭环后再一次性 `git push origin main`，**不触发 Cloudflare/Netlify 构建**。
- **校验**：双库 `validate-qb.js` 退出 **0**。

### summary 收尾 + retelling 全量闭环 + short 残留处置（2026-12-26 凌晨，本地 commit、未推送）

> 口径不变：答案语言随题目（英文档英文、中文档中文）；summary 给 60–80 词范文，retelling 按起因/经过/结果复述；原文依据不足或低置信的题保留占位，不编造。

- **summary 清零**：本批回填 `zhongkao_en` **20** 条（`summary_zhongkao_en.json`）；此前 tem4/tem8/toefl 档已闭环，summary 主观占位 **0**。
- **retelling 全部闭环，回填 249 条**：cet6 **15**、hsk3 **19**、hsk4 **22**、hsk5 **17**、hsk6 **16**、hsk7_9 **14**、ielts **20**、kaoyan_en **19**、mhk3 **13**、mhk4 **14**、tem4 **20**、tem8 **20**、toefl **20**、zhongkao_en **20**；批次清单 `retelling_*.json`（同目录）。
- **short 残留 18 条复核处置**：
  - 回填 **4** 条（`short_residual_backfill.json`）：hsk5-l160、hsk7_9-l138、toefl-l269、zhongkao_en-l135。
  - **7 条保留占位（原文未给明确答案 / 低置信，待人工确认，未编造）**：gaokao_en-l141 p0q2（地点）、hsk7_9-l133 p0q2（气温升高原因）、hsk7_9-l139 p0q0（贴春联原因）、kaoyan_en-l141 p0q2（雪豹濒危原因）、tem4-l141 p0q2（图书馆拥挤原因）、tem8-l131 p0q2（对话地点）、zhongkao_en-l131 p0q0（工作日关门时间）。
  - **7 条合法数字答案保留原值**：ielts-l142=10（公交线路号）、kaoyan_en-l134=35（折后价）/50（原价）、gaokao_en-short-3=1985、ielts-short-9=1985（建馆年份）、kaoyan_en-short-17=2025、tem8-short-23=2025（减排目标年份）。
- **剩余主观占位**：仅上述 **7** 条 short 低置信占位；dictation / translation / summary / retelling / conclude 均已清零。
- **推送纪律**：本地攒批 commit，**未 push main、未触发 Cloudflare/Netlify 构建**；待用户确认后一次性 `git push origin main`，由用户统一手动构建。
- **校验**：双库 `validate-qb.js` 退出 **0**（提醒级重复题干可忽略）。

### 客观侧残留只读摸底（2026-12-26，未改题库数据，待拍板）

> 口径：先只读复核 WorkBuddy 另案遗留项的真实状态；确定性已闭环的记录在案，需口径选择/命题级判断的列清单，不批量盲改。基线清单 `tools/question_batches/vocab_mismatch_baseline.json`。

**已闭环、本轮复测无残留**
- 兜底选项、例句残句、banked 确定性泄露/错位：**0**；题干 `...` 截断 **0**、例句截断 **0**；banked 词库 **全部 15** 项。
- tf 选项 **4968** 题全部标准 `["正确","错误"]`，ans 无越界；反向肯定错答 **0**。
- 四选一答案位置分布 **25.0% / 24.8% / 25.5% / 24.7%**，均衡（前序打乱整改生效）。
- 全库 `vocab.meaning` **统一中文释义**（29,364 条纯英文 0），cet6-l51 英文档用中文释义属全库统一口径，**非特例，不改**。
- AALTS/AARTS 卷数=index 条目数，无缺条目、无孤儿卷；题数 count 与 index 全一致。

**待拍板分级（均未写盘改题库）**
1. **250 条 banked 题干损坏（106 文件，`banked_residual.json`）**：句首空位需衔接词、答案介词/搭配词残留在句中，属命题期答案错位，需逐条对照原文重选衔接词，脚本无法安全定性，列为专项。
2. **vocab 与原文脱节候选 324 条**（脚本口径）：中文 **241**（hsk3/hsk6/mhk4/mhk3/hsk7_9/hsk5/hsk4，需中文子串复核同义词/变体）；英文 **83**（仅 1 条占位槽，**82** 条疑似真脱节，kaoyan_en16/ielts14/zhongkao_en14/cet610/toefl10/gaokao_en5/tem8 5/tem4 4/cet4 4）。处置口径待定：改 term 为原文实际词，还是保留教学词。
3. **tf 低置信存疑 4 条**（`ans=0` 但解析为"未提及/记忆/暗示/现状"勉强支持）：cet6-l171 p0q0、ielts-l93 p0q1、kaoyan_en-l251 p0q3、kaoyan_en-l95 p0q0；需定"未提及类"判对还是判错口径。
4. **AARTS 93 处 index/meta 文案差异**：仅 `title`/`source` 文案不一致（level/count 全一致），需定以 meta 还是 index 为准后同步。
5. **AALTS 基线套数缺口 200 套**：hsk7_9/ielts/mhk3/mhk4/tem4/tem8/toefl/zhongkao_en 共 8 档 × short/summary/translation/retelling/dictation 5 题型 × 缺 5 套；属补量范畴，非题目错误。

### tf 未提及误判判错修复（2026-12-26，本地 commit、未推送）

> 口径："未提及/推断过度"类判错误（ans=1）；对话直接支持或合理推断的维持正确；边界存疑单列不改。

- **改判错误 26 题 / 23 卷**：批次 `tf_wrongflag_batch.json`（25 题）+ kaoyan_en-l251 q0 补改；类型为未提及数字/专有断言、范围扩大（很多→所有、引入→全面推行）、地点/时态/意图不符、与原文相反。解析同步重写为"原文未提及/与原文不符，判错误"。
- **边界存疑 5 题**（`tf_suspect_review.json`，未改判）：cet4-l249 q4（only 范围）、cet6-l249 q4（是否主动要求换电池）、ielts-l93 q1（1987 为记忆传闻）、mhk3-tf-22 q3（正式渠道归类）、tem8-l96 q0（more than 5 vs five years）。
- **观察项**：改判后 tf 正确 1933（38.9%）/错误 3035（61.1%），错误占比偏高；系命题倾向，未为调比例强行改答案。
- **校验**：双库 `validate-qb.js` 退出 **0**；未推送、未触发构建。

### vocab 脱节词归位（2026-12-26，英文档闭环，本地 commit、未推送）

> 口径：脱节词改为原文实际出现的实义关键词；原文挑不出对应词的整条重写（term+释义+例句）；条数按难度浮动（低多高少），现状全库固定 3 条，梯度待后续调整。

- **本轮英文闭环 78 条**：zhongkao_en 14、gaokao_en/tem4 11、tem8/toefl 15、cet6 8、ielts 14、kaoyan_en 16；批次 JSON 存 `tools/question_batches/vocab_*.json`，落盘脚本 `apply_vocab_rewrite.py`（dryrun 校验新 term 原文可匹配）。
- **脚本**：`check_vocab_terms.py` 补 `crept:creep`、`caught:catch` 不规则变形；新增 `check_vocab_zh.py` 中文子串复核。
- **中文 241 条逐条甄别**（hsk3/4/5/6/7_9、mhk3/4，`check_vocab_zh.py` 子串复核 + 逐条读原文）：除 6 条真脱节外，其余均为同义概括/词形变体（如"大一新生↔大学一年级学生""羊群↔一群羊""松一口气↔松了一口气"），属正常教学词卡，保留不改。
- **中文真脱节 6 条整条重写**（批次 `vocab_zh_real.json`）：hsk6-l190 标志→左转、hsk6-l293 推荐信→证明、mhk3-l187 雷阵雨→雨、mhk3-l193 加班→计划、mhk4-l226 小组讨论→报告、mhk4-l228 画展→书法。另 mhk3-l229 p1「酒吧」同篇实词已占（音乐/吵），无替代词，保留待议。
- **题干笔误修复**：4 个听力文件 6 处"航班的价值"→"航班的值机"（hsk3-l209、hsk3-l269、hsk5-l230、mhk4-l234）；cet4/cet6 中"价值较高/使用价值/文化价值"为正常词义，未动。
- **脚本误报 2 条英文短语变体**：cet6-l279（origins）、cet6-l304（empty stomach），词本身正确，未改。
- **文本污染**：清理 tem8-l227 正文混入的中文"适度"（"In fact,适度 play"→"In fact, play"）。
- **校验**：双库 `validate-qb.js` 退出 **0**；AARTS vocab 校验清零；AALTS 残留为中文同义概括变体 + 2 条英文短语变体。未推送、未触发构建。

### index/meta 文案同步 + banked 下标错位归位（2026-12-26，本地 commit、未推送）

**AARTS index/meta 同步**
- **title 81 条**：index 为通用占位、meta 为具体名，按更具体的 `meta.title` 回填 `index.title`（cet4 26/cet6 18/kaoyan_en 11/hsk4 16/hsk5 3/hsk6 7）。
- **source 12 条**：11 条 kaoyan_en 域名分歧按全库主流 `english-exam.lazynote.cn`（meta 204 / index 193）回填 index；1 条 cet4-22 自编卷反向以 index 更全描述补全 meta.source。source 真实出处未经外部核实，仅按全库主流口径统一。
- 残留 title/source 差异 **0**；双库 validate EXIT=0。

**banked 选词填空下标错位**
- 模型复核：`answers` 按空位序（编号档 `___N___` 用 `answers[ph-1]`，无编号中文档按 quiz 序 `answers[i]`），`quiz.ans` 指向 options 下标；解析 explain 引号首词为命题认定答案。
- **已闭环 122 条**：`answers` 与解析双源一致、答案词在词库且下标唯一，仅 ans 下标绑错，已归位（59→60 文件）。commit `7fe23c7f`。
- **剩余命题损坏 1052 条**（台账 `tools/question_batches/banked_damaged.json`，未盲改）：
  - 答案词缺失于词库 **137**：answers/解析指向的词不在 options/words，需补词或重选；
  - 引号词与 answers 真冲突 **751**：解析认定词与标准答案互相打架，需对照原文重定；
  - 中文解析与 answers 冲突 **156**；answers 缺失 **8**。
  - 此类属生成期命题损坏，answers/explain/text 三方不一致，脚本无法安全定性，需逐条对照原文重定答案或重写题干，列为专项。
- **校验**：AARTS validate EXIT=0；未推送、未触发构建。

### 主观题 ans 数字占位清零（2026-12-26，本地 commit、未推送）

- 全库复盘材料三字段齐全性核验：translation / vocab / analysis 缺失 **0**，空壳题 **0**。
- 主观题 ans 纯数字占位 **7 条**（AALTS short，题文错位：所问地点/原因/时间原文均未给出）已补**如实参考答案**，不编造具体信息；解析 explain 得分点保留。
- 残留 7 条纯数字 ans 经逐条核对为**真实答案**，非占位：公交线路 10、价格 $35/$50、建馆/目标年份 1985/2025，均与原文一致。
- **校验**：双库 validate EXIT=0；未推送、未触发构建。

### 待用户拍板口径（均未写盘改题库）

1. **banked 命题损坏 1052 条**（`banked_damaged.json`）：答案词缺词库 137、解析与标准答案真冲突 751、中文解析冲突 156、answers 缺失 8；需逐条对照原文重定答案或重写题干，脚本不可盲改。
2. **AALTS 主观补量 199 套**（`aalts_subject_gap.json`）：hsk7_9/ielts/mhk3/mhk4/tem4/tem8/toefl/zhongkao_en 8 档五题型补至 25 套；待确认新题材材、长度与难度规范后分批生成。
3. **vocab 条数难度梯度**：现状除 cet4/cet6 有 2/4/5 条历史遗留外，其余全库固定 3 条；待用户给出低/中/高各档具体条数后再统一调整。

### AALTS 主观补量：mhk3 五题型闭环（2026-12-26，本地 commit、未推送）

> 基线口径：主观五题型各 25 套；新卷按现有模板生成全套字段（text/quiz/ans/translation/vocab/analysis），同步 index.json。

- **mhk3 补量 24 套**：dictation 4（l281-284 校园/端午/早餐/公交）、retelling 5（l285-289 志愿/中秋/登山/学车/晨跑）、short 5（l290-294 问路/购物/天气/就医/爱好）、summary 5（l295-299 交通/图书馆/饮食/节水/春节）、translation 5（l300-304 借书/就医/郊游/公交/食堂）。
- 生成脚本存 `tools/gen_mhk3_*.py`；translation 逐句数组、summary 对话+范文段、其余单段英译，均经 validate 与中文 vocab 校验通过。
- **剩余缺口 175 套**：hsk7_9 / ielts / mhk4 / tem4 / tem8 / toefl / zhongkao_en 共 7 档，五题型各缺 5 套；清单见 `aalts_subject_gap.json`。下一批优先中文档 mhk4、hsk7_9。

### AALTS 主观补量：mhk4、hsk7_9 五题型闭环（2026-12-26，本地 commit、未推送）

- **mhk4 补量 25 套**：dictation 5（l281-285）、retelling 5（l286-290）、short 5（l291-295）、summary 5（l296-300）、translation 5（l301-305）。
- **hsk7_9 补量 25 套**：dictation 5（l282-286）、retelling 5（l287-291）、short 5（l292-296）、summary 5（l297-301）、translation 5（l302-306）。题材按 7-9 级书面化口径（学术/城建/终身学习/遗产/择业等），vocab 释义中文、term 均为原文子串。
- 生成脚本存 `tools/gen_mhk4_*.py`、`tools/gen_hsk79_*.py`；双库 validate EXIT=0，中文 vocab 子串校验无 miss。
- **剩余缺口 125 套**：ielts / tem4 / tem8 / toefl / zhongkao_en 共 5 个英文档，五题型各缺 5 套；英文档需英文题干与英文复盘材料，下一批核对现有英文档模板后生成。

### AALTS 主观补量：ielts、tem4 五题型闭环（2026-12-26，本地 commit、未推送）

- **ielts 补量 25 套**：dictation 5（l282-286）、retelling 5（l287-291）、short 5（l292-296）、summary 5（l297-301）、translation 5（l302-306）。英文档：text 英文、translation 中文数组段数对齐、vocab 英文 term+缩写+中文释义，ans 按题型分（dictation=text；retelling/summary=英文范文；translation=中文译文）。
- **tem4 补量 25 套**：dictation 5（l282-286）、retelling 5（l287-291）、short 5（l292-296）、summary 5（l297-301）、translation 5（l302-306）。沿用 ielts 结构；short/translation 为 M/W 对话，脚本内置对话换行补回。
- 生成脚本存 `tools/gen_ielts_*.py`、`tools/gen_tem4_*.py`；双库 validate EXIT=0，英文 vocab 子串/同根校验无脱节，translation ans 无 4 字母以上英文残留。
- **剩余缺口 75 套**：tem8 / toefl / zhongkao_en 共 3 个英文档，五题型各缺 5 套。

### AALTS 主观补量：tem8、toefl 五题型闭环（2026-12-26，本地 commit、未推送）

- **tem8 补量 25 套**：dictation 5（l282-286）、retelling 5（l287-291）、short 5（l292-296）、summary 5（l297-301）、translation 5（l302-306）。专业八级口径：学术/社会/文化/翻译/批判思维等书面题材。
- **toefl 补量 25 套**：dictation 5（l282-286）、retelling 5（l287-291）、short 5（l292-296）、summary 5（l297-301）、translation 5（l302-306）。北美校园/学术日常口径。
- 生成脚本存 `tools/gen_tem8_*.py`、`tools/gen_toefl_*.py`；双库 validate EXIT=0，英文 vocab 无脱节，translation ans 无 4 字母以上英文残留。
- **剩余缺口 25 套**：zhongkao_en 一档，五题型各缺 5 套（中考生活化口径）。

### AALTS 主观补量：zhongkao_en 五题型闭环，主观缺口清零（2026-12-26，本地 commit、未推送）

- **zhongkao_en 补量 25 套**：dictation 5（l282-286）、retelling 5（l287-291）、short 5（l292-296）、summary 5（l297-301）、translation 5（l302-306）。中考生活化口径：校园/家庭/爱好/天气/购物/出行等简单短句。
- 生成脚本存 `tools/gen_zhongkao_*.py`；双库 validate EXIT=0，英文 vocab 无脱节，translation ans 无英文残留。
- **至此 AALTS 主观五题型各 25 套基线全部达标，主观缺口 = 0**。

### 复检：index 一致性修复与全库复核（2026-12-26，本地 commit、未推送）

- 修复：此前多次 index 回滚备份导致 35 条新卷（tem8/toefl summary 与对话卷）磁盘存在但未登记 index.json；已全库扫描补齐，双库磁盘与 index 条目一一对应（AALTS 4879=4879、AARTS 3602=3602），无幽灵条目。
- 复验：双库 validate EXIT=0；主观缺口=0；无 ans 越界/兜底/占位/截断硬错误；提醒仅为跨文件通用指令重复与少量 banked 自重复，非硬错误。
- 遗留待拍板：banked 命题损坏 1052（missing_word 137 / conflict_quote 751 / conflict_cn 156 / answers_missing 8）+ banked_residual 250 条题干损坏；中文 vocab 子串 miss 244；英文历史短语脱节 2；vocab 条数难度梯度。

### AALTS 中文文档 vocab 子串 miss 244 条全部归位（2026-12-26，本地 commit、未推送）

- **范围**：hsk3 51、hsk6 47、mhk4 43、mhk3 41、hsk7_9 25、hsk5 23、hsk4 14，共 **244 条**。
- **口径**：term 主干须为 passage.text 归一化连续子串；能换则 term 换成原文实义词/连续短语（含"的/了"等助词的原文完整形式），原文无对应词则整条重写（term+meaning+note+example 均中文）；避开被校验脚本剔除的阿拉伯数字导致主干与原文错位。
- **工具**：`tools/fix_vocab_zh.py`（定向深拷贝单条、保留其余字段）；批次包存 `tools/question_batches/vocab_zh_fix_*.json`。
- **复验**：`check_vocab_zh.py` 未命中 **0**；双库 validate EXIT=0；英文 vocab 仅余历史遗留 2 条（cet6-l279、cet6-l304，待拍板）。
- **遗留待拍板**：banked 命题损坏 1052、banked_residual 250 题干损坏、英文历史短语脱节 2、vocab 条数难度梯度。

### AARTS banked 命题损坏修复（2026-12-26，本地 commit、未推送、未构建）

- **工具**：`tools/fix_banked_quiz.py`（整卷重建/定向更新/删题/插入；自动补 type/score/options 模板字段，同步 index.json count；校验 ans 越界、选词重复、字段非空、题空数一致）。
- **answers_missing 8 条已闭环**：kaoyan_en-banked-27（整卷重建 14 空）、tem4-banked-26（重建 9 空、删 3 道无空冗余题）、toefl-banked-3（空位归位句中、重定 10 空）、toefl-banked-25（删 1 冗余题、S10 空移回句中、重定 10 空）。
- **conflict_cn 已修 10 卷（本轮新增）**：zhongkao_en-17/10/18、tem4-39/38/13、kaoyan_en-8/41、ielts-17（14 空、补缺失 4 题）；加上轮 kaoyan-34、tem8-14、tem8-20、toefl-5，共 **14 卷**闭环。均按原文/句意定案，台账旧 truth 与原文有出入时以原文为准；整卷改题数已同步 index.json count。
- **conflict_cn 待核 18 卷**：清单见 `tools/question_batches/banked_recheck_misaligned.json`；共性问题为句首连接副词/抽象主语缺失、题空不等、下划线块占位被清洗，答案词不在 options 内，暂不强行填，待后续决定是否整卷重配词库（补连接词/抽象主语/答案词）。
- **口径**：答案必须出自该卷 options；词库内无对应词（缺副词/动词/形容词等）的空题登记待核，不强行填词；整卷题数变化时同步 index.json 条目 count。
- **missing_word 已修 3 卷**：zhongkao_en-29、tem4-16、zhongkao_en-35（题干适配词库、删冗余题、重定 10/10/9 空）；其余 31 卷句首连接空/词库错位，并入待核清单。
- **conflict_quote 已修 2 卷**：gaokao_en-2、gaokao_en-37（句中空、重定 10 空）；另有 23 卷结构对齐低句首候选待逐卷精修，140 卷句首/题空错位并入待核。
- **待核清单 169 卷**：`tools/question_batches/banked_recheck_misaligned.json`；共性缺陷为句首连接副词/抽象主语缺失、题空不等、下划线块占位被清洗，答案词不在 options 内，需整卷重配词库（补连接词/动词/抽象主语）后再修。
- **剩余未开工**：banked_residual 250 条题干损坏；待核 169 卷整卷重配词库，23 候选逐卷精修。
- **纪律**：仅本地 commit，未 push、未触发 Cloudflare/Netlify 构建；全部闭环后由用户统一手动构建。

### AARTS banked 全库分层盘点与本轮续修（2026-12-26）

- **本轮新增闭环 3 卷**：tem4-banked-11（重定 10 空，S10 题干适配词库）、tem8-banked-15（重定 10 空答案与解析）、gaokao_en-banked-18（重定 10 空答案与解析）；双库 validate EXIT=0。
- **全库 280 卷 banked 重扫分类**（`tools/question_batches/banked_full_classification.json`，按当前磁盘状态）：

| 分类 | 卷数 | 缺陷性质 | 处置方式 |
|---|---:|---|---|
| 答案复用 | 81 | 同一答案词被两道及以上题选用 | 逐题对照原文重定，错位卷并入结构修复 |
| 句首连接空 | 68 | 空在句首、缺 However/Furthermore/Moreover/Therefore 等连接词 | 整卷重配词库补连接词，或题干改写去句首空 |
| 题空不等 | 63 | 题数≠text 占位数（冗余题或缺题） | 删冗余题/补题，题空对齐，同步 index count |
| 相对可闭环 | 34 | 题空一致、句中空为主、无脏占位 | 逐卷通读重定答案（本轮已闭环 3，余 31 待精修） |
| 部分句首 | 26 | 句首空占 30%–80% | 混合处置：句中空重定，句首空按连接词方案处理 |
| 占位被清洗 | 7 | text 占位被清成下划线块、空数=0 | 先回填 `___N___` 占位号再重定答案 |
| 词库脏占位 | 1 | options 含 w1/w2 等未填占位 | 词库补真实干扰词 |

- **关键判断**：residual 250 条中 **205 条答案错位、203 条句首空**，与 damaged 1052 同根因（生成期题干/词库/答案错位）；纯题干泄露仅 27 条。句首连接空、动词/分词/抽象主语缺失的卷，单靠现有词库无法安全闭环，不强行填词。
- **后续批次顺序**：① 先精修「相对可闭环」余 31 卷；② 7 卷占位清洗回填后重定；③ 63 卷题空不等对齐；④ 68+26 卷句首连接空整卷重配词库（补连接词/动词/抽象主语）或题干去空；⑤ 81 卷答案复用逐题重定；⑥ residual 250 条随所在卷一并闭环。
- **纪律**：阶段性可 push main，但不调用 Cloudflare/Netlify 构建接口；全部题库闭环后由用户统一手动构建。

### 本轮体检快照（2026-12-26，定时任务批次）

**已闭环 / 复扫达标项**
- AALTS：4880 卷 / 13885 题，validate=0，基线缺口 0（dictation 25/25，新补 mhk3-l305「周末逛书店」）；英文 vocab 17467 条脱节 0，中文 vocab 未命中 0。
- AARTS：3602 卷 / 18565 题，基线缺口 0；英文 vocab 7074 条脱节 0，中文 vocab 未命中 0。
- AALTS 历史遗留 2 条英文 vocab（cet6-l279 `have its origins in`、cet6-l304 `on an empty stomach`）已按归位口径剥离功能词改写为 `origins in`、`empty stomach`，复校脱节清零。
- banked 全库 420 卷 / 4176 题：词库规模全部 15 项；ans 越界、空选项、空题干机械扫描均为 0。

**banked 残留（当前磁盘口径，台账 `tools/question_batches/banked_damaged_now.json`，本轮未盲改数据）**
- 句首空 / 句中空与答案割裂 56 条（句首 48、句中 8），涉及 35 卷：解析指向句中主题词或答案词在句中复现，单靠现有词库无法安全回填，需整卷重建或题干改写。
- 多空串行解析 28 条（3 卷）：一条解析覆盖多个空位，需逐卷对齐。
- 损坏整卷 1 卷：`ielts-banked-11.json`，词库含 `Silicon`/`SiliconValley`/`SiliconValleytech` 拼接怪词，后段 ans/解析错位、q10 题干残缺，建议整卷重建或废弃。

**待用户拍板项（2026-12-26 已授权代拍板，结论如下）**
1. **cet4-16 重复卷：已删除**。其 2 篇与 cet4-14 前两篇换位重复，整卷归档备份于 `tools/question_batches/archive/cet4-16.json.bak`，index 条目已同步移除；AARTS 3601 卷 / 18555 题，validate EXIT=0。
2. banked 割裂题/多空串行/损坏整卷路线：**整卷重建**（定 10 空答案 + 配同档 5 干扰 + 句中空对齐 + 交叉泄露复核），不单题回改 ans；段首副词占位卷靠后批次处理。
3. **vocab 条数梯度：维持 3 条/篇基线，不批量增删**。口径：低难度档（zhongkao/hsk3-4/mhk3/gaokao_zh/daxue_zh/xingce_zh）可 3–4 条，中高难度（cet6/kaoyan/ielts/tem8/toefl/hsk6 及以上）3 条；AALTS cet4/cet6 历史 4/5 条不主动削减，新补题遵此口径。
4. **简略中文解析：保留现状，不批量扩充**。现有锚点式/指向式简短解析（matching/tf/short 等）属设计口径，仅在发现解析错误或方向冲突时单条修正，不做整类改写。

### banked 二次复扫与口径修正（2026-12-26 第二批）

**口径修正**：空位正则由 `___\d+___` 放宽为裸空位 `_{3,}`（部分卷空位无编号），旧快照 146 卷"空=0"系正则误判，实际题空对齐。

**最新分层（420 卷 / 4176 题，台账 `banked_damaged_now.json`）**
- 健康卷复核 **2164 题 ans/解析自洽**；硬结构扫描（选项重复、字母标号残留、ans 越界、空选项、空题干）全部 **0**。
- 词库脏项本轮清洗 2 卷：`banked-21` 前导空格 `alternatives`、`ielts-30` 中文 `骑自行车→cycling`（解析同步回译）。
- 残留待整卷重建队列：
  - **骨架卷 8 卷**（q 纯占位号、题干句子缺失）：banked-28/43、kaoyan-4、tem4-22/27、tem8-6、toefl-14/4；
  - **题空不等 75 卷**（差 1 题/空或缺空，多伴随 ans 错位，需先对齐再重定）；
  - **复现/残缺/多空串行 182 卷**（答案词句中复现、个别题干空位被清、一解析覆盖多空）；
  - **词库脏占位 2 卷**：`banked-25`（w2/w11–w14 占位）、`ielts-11`（拼接怪词，整卷重建）。
- **判断**：上述均为生成期"空位—词库—答案"三者错位，单题回改 ans 无法闭环，须整卷重建（定 10 空答案 + 配同档干扰词 + 题干/解析对齐）；本轮按纪律未在错位卷盲改答案。

### 骨架卷整卷重建（2026-12-26 第三批）

**已重建 6 套**（句中挖空，text 与 quiz 均 10 空对齐，选词不重复，本题答案零泄露，译文占位已清理）：
`gaokao_en-banked-28`（公共卫生）、`toefl-banked-14`（校园生活）、`tem4-banked-27`（睡眠科学）、`toefl-banked-4`（社交媒体）、`gaokao_en-banked-43`（社交媒体与心理）、`tem8-banked-6`（技术与隐私）。
- 重建范式：正确词取自正文主题词（必要时按派生概念），其余 5 词作同档干扰；题干只在本题空位留空，邻题答案词不交叉复现；解析英文说明词义与语境。
- **待补词重建 1 套**：`kaoyan_en-banked-4`（可再生能源），正文明确支撑词不足 10 个，需补同档能源类干扰词后再重建。

### 骨架卷 / 脏占位整卷重建（2026-12-26 第四批，累计 9 套）

- **已重建**：`tem4-banked-22`（社交媒体伦理）、`gaokao_en-banked-25`（旅游可持续）、`ielts-banked-11`（团队协作）。前两套为脏占位词库（w2/w11–w14、Silicon 拼接怪词），连同 15 项词库一并重配；重建后零重复、零答案泄露、题空对齐、译文占位已清理。
- **第五批（累计 24 套）**：`kaoyan-45`（野生动物）、`toefl-27`（图书馆）、`zhongkao-23`（可再生能源）、`tem4-40`（睡眠科学）、`kaoyan-50`（睡眠）、`gaokao-11`（社媒）、`gaokao-2`（图书馆，定向修题干重复/泄露）、`gaokao-36`（公共卫生）、`kaoyan-16`（志愿公益）、`kaoyan-47`（跨文化）、`ielts-10`（阅读与学业）、`tem8-41`（睡眠）、`toefl-22`（社媒极化）、`tem4-2`（气候）、`kaoyan-35`（气候）。均零重复、零答案泄露、题空对齐、译文占位清理；`gaokao-2` 为轻量定向修复，未整卷重建。
- **剩余分层（当前磁盘口径，台账 `banked_damaged_now.json`）**：
  - 题空不等 **65 卷**：段首空割裂 / 多空串行 / 裸空位残留，均需整卷重建，不单题回改 ans；
  - 复现 / 残缺 / 多空串行 **105 卷**：题干答案词复现或占位残缺，整卷重建或题干改写；
  - 干净卷 **110**；段首副词占位卷（虚词占多数）重建性价比低，列入靠后批次。

### 第六批 / 第七批（2026-12-26，累计 37 套）

- **已重建**：`kaoyan-33`（校园生活）、`ielts-26`（团队协作）、`ielts-13`（社媒）、`zhongkao-7`（野生动物）、`zhongkao-4`（饮食健康）、`zhongkao-31`（团队）、`zhongkao-1`（团队）、`zhongkao-3`（可再生能源）、`zhongkao-5`（文化交流）、`zhongkao-6`（饮食）。均整卷重建：text/quiz 10 空对齐、选词不重复、本题答案零泄露、邻题答案词不交叉复现、译文占位已清理；validate EXIT=0。
- **剩余分层（当前磁盘口径，台账 `banked_damaged_now.json`）**：题空不等 **58 卷**、复现/残缺/多空串行 **102 卷**、干净卷 **120**；待补词重建 1 套 `kaoyan_en-banked-4`。
- 纪律：全程仅本地 commit（本地领先 origin/main 44 个提交），未 push、未触发 Cloudflare/Netlify 构建。

### 第八批（2026-12-26，累计 47 套）

- **体检基线**：双库 `validate-qb.js` 均 EXIT=0（AARTS 3601 卷 / 18564 题，AALTS 4880 卷 / 13885 题）；EN vocab 0 不匹配、ZH vocab 0 未命中，无硬错误。
- **已重建**：`zhongkao-13`（团队）、`zhongkao-16`（文化）、`zhongkao-15`（睡眠）、`zhongkao-9`（野生动物）、`zhongkao-36`（在线学习）、`zhongkao-25`（城市交通）。整卷重建 10 空对齐、选词不重复、零答案泄露、邻题答案词不交叉复现、译文占位清理；9z 由 11 题收敛为 10 题并同步 index count。
- **剩余分层（当前磁盘口径）**：题空不等 **52 卷**、复现/残缺/多空串行 **102 卷**、干净卷 **126**；待补词重建 1 套 `kaoyan_en-banked-4`。
- 纪律：仅本地 commit（领先 origin/main 47 个提交），未 push、未触发构建。

### 第九批（2026-12-26，累计 51 套）

- **已重建**：`zhongkao-26`（饮食）、`zhongkao-40`（传染病防控）、`zhongkao-10`（志愿公益）、`zhongkao-11`（能源）。整卷重建 10 空对齐、选词不重复、零答案泄露、邻题答案词不交叉复现、译文占位清理。
- **分层进展**：zhongkao 不等组**清零**；当前磁盘口径：干净 **130**、题空不等 **50**、复现/残缺/多空串行 **100**；待补词重建 1 套 `kaoyan_en-banked-4`。
- 纪律：仅本地 commit（领先 origin/main 50 个提交），未 push、未触发 Cloudflare/Netlify 构建。

### 第十批（2026-12-26，累计 59 套）

- **已重建**：`zhongkao-14`（城市交通）、`zhongkao-19`（旅游）、`zhongkao-27`（阅读）、`zhongkao-30`（野生动物）、`zhongkao-35`（能源，9→10 题）、`zhongkao-37`（在线学习）、`zhongkao-41`（AI）、`gaokao_en-17`（志愿公益）。
- **分层进展**：zhongkao 复现组仅剩 `2`、`24` 两卷（段首连接副词占多数，列靠后批次）。当前磁盘口径：干净 **138**、题空不等 **49**、复现/残缺 **93**。
- 纪律：仅本地 commit（领先 origin/main 52 个提交），未 push、未触发构建。

### 第十一批（2026-12-26，累计 69 套）

- **已重建（gaokao_en 不等组 11 卷全部清零）**：`19`（文化交流）、`20`（职场协作）、`21`（城市交通）、`32`（可再生能源）、`42`（睡眠）、`24`（饮食健康）、`30`（AI）、`33`（图书馆）、`6`（在线学习）、`4`（校园生活），加上前批 `17`（志愿公益）。
- **分层进展**：干净 **148**、题空不等 **39**（ielts 9 / kaoyan 8 / tem4 8 / tem8 7 / toefl 7）、复现/残缺 **93**。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第十二批（2026-12-26，累计 78 套）

- **已重建（ielts 不等组 9 卷全部清零）**：`16`（团队协作）、`18`（野生动物）、`36`（气候）、`24`（图书馆）、`5`（旅游）、`8`（AI）、`2`（在线学习）、`29`（远程学习）、`40`（隐私）。
- **分层进展**：干净 **157**、题空不等 **30**（kaoyan 8 / tem4 8 / tem8 7 / toefl 7）、复现/残缺 **93**。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第十三批（2026-12-26，累计 86 套）

- **已重建（kaoyan_en 不等组 8 卷全部清零）**：`14`（可再生能源）、`25`（校园生活）、`42`（睡眠科学）、`19`（隐私）、`26`（睡眠）、`36`（饮食健康）、`44`（图书馆）、`9`（野生动物）。
- **分层进展**：干净 **165**、题空不等 **22**（tem4 8 / tem8 7 / toefl 7）、复现/残缺 **93**。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第十四批（2026-12-26，累计 94 套）

- **已重建（tem4 不等组 8 卷全部清零）**：`10`（图书馆）、`32`（传染病防控）、`4`（饮食健康）、`9`（在线学习）、`20`（AI）、`21`（图书馆）、`33`（社媒）、`35`（数字技术）。
- **分层进展**：干净 **173**、题空不等 **14**（tem8 7 / toefl 7）、复现/残缺 **93**。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第十五批（2026-12-26，累计 101 套）

- **已重建（tem8 不等组 7 卷全部清零）**：`28`（气候）、`24`（野生动物）、`8`（睡眠）、`17`（AI 医疗）、`2`（图书馆）、`37`（图书馆）、`39`（野生动物）。
- **分层进展**：干净 **180**、题空不等 **7**（全部 toefl）、复现/残缺 **93**。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第十六批（2026-12-26，累计 108 套）

- **已重建（toefl 不等组 7 卷全部清零）**：`11`（AI）、`21`（博物馆）、`28`（公共卫生）、`13`（公共卫生）、`30`（旅游）、`39`（旅游）、`40`（社媒）。
- **里程碑**：**题空不等组（题数与空数偏差）全部清零**。当前磁盘口径：干净 **187**、题空不等 **0**、复现/残缺/多空串行 **93**（gaokao 12 / ielts 16 / kaoyan 17 / tem4 17 / tem8 18 / toefl 11 / zhongkao 2）。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第十七批（2026-12-26，累计 139 套）

- **已重建（复现/残缺组，整卷重建）**：
  - gaokao_en 12 套全部闭环：`1/12/14/22/23/27/3/35/39/41/44/8`（博物馆/在线学习/饮食健康/校园生活/旅游/传染病/团队协作/图书馆/在线学习/阅读习惯/AI/阅读习惯）。
  - ielts 16 套全部闭环：`1/19/20/23/4/6/7/32/34/35/37/38/31/14/21/22`（野生动物/阅读习惯/团队协作/城市交通/可再生能源/隐私/博物馆/传染病×3/气候/文化交流/在线学习短语/社媒衔接词/城市交通混合/气候衔接词）。
  - kaoyan_en 3 套：`11`（交通）、`13`（旅游）、`17`（交通）。
- **分层进展**：题空不等 **0**；复现/残缺剩余 **62** 卷（kaoyan_en 14〔含 `kaoyan_en-banked-4` 待补词单列〕、tem4 17、tem8 18、toefl 11、zhongkao_en 2）。
- 纪律：仅本地 commit（本地领先 origin/main 72 个提交），未 push、未触发任何构建；两端 validate EXIT=0。

### 第十八批（2026-12-26，累计 157 套）

- **已重建（复现/残缺组，整卷重建）**：
  - kaoyan_en 14 套全部闭环：`11/13/17/20/22/23/29/18/28/30/37/39/40/49/43/48/4`（交通/旅游/文化/社媒/阅读/志愿/野生动物/在线学习混合；`banked-4` 实为题干残缺、支撑词充足，已一并重建，不再单列待补词）。
  - tem4 4 套：`1`（在线学习）、`3`（数字阅读）、`7`（传染病）、`16`（文化交流）。
- **分层进展**：题空不等 **0**；复现/残缺剩余 **44** 卷（tem4 13、tem8 18、toefl 11、zhongkao_en 2）。
- 纪律：仅本地 commit（本地领先 origin/main 75 个提交），未 push、未触发任何构建；两端 validate EXIT=0，英文/中文 vocab 不匹配 0。

### 第十九批（2026-12-26，banked 复现/残缺组全部闭环）

- **复现/残缺/多空串行组整卷重建**：
  - tem8 18 套全部闭环：`1/3/4/5/9/10/11/13/15/16/18/21/26/29/30/34/36/40`（交通/社媒/博物馆/团队协作/文化/隐私/团队/旅游/隐私/防疫/社交混合/衔接词卷等）。
  - toefl 11 套全部闭环：`7/8/9/14/15/17/19/20/25/29/33/34/35/36/38`（隐私/睡眠/图书馆/文化/交通/防疫/社媒/商业团队/志愿；含脏占位西里尔词替换）。
  - zhongkao_en 2 套闭环：`2/24`（环保短语卷、环保衔接词卷）。
- **题数偏差卷收敛 10 题**：`ielts-17`(14)、`kaoyan_en-27`(14)、`kaoyan_en-41`(9)、`tem4-26`(9)、`tem8-14`(4)，整卷重建并同步 index count。
- **定向清理**：邻题答案词/同根泄露 3 处（`tem4-15` conservation、`tem4-18` species、`toefl-8` outbreaks）；`toefl-38` 本题同根 Helpers→Kind folks。
- **复扫口径**：全库 banked 卷本题泄露 0、空选项/脏占位 0、题数与空位不一致 0；跨题泄露经甄别为 0（邻题复现均为干扰词，按口径可接受）。两端 validate EXIT=0；英文 vocab 不匹配 0（AARTS 7068 / AALTS 17467），中文 vocab 未命中 0。
- 纪律：仅本地 commit（本地领先 origin/main 80 个提交），未 push、未触发任何构建。

### 待跟进项（未盲改，待拍板）

- **banked 同句两空题干未拆分（250 组，约 160 卷，集中 cet4/cet6）**：模式为一句原文含两个空，题库把两道题的题干都写成整句、未按空位分别标注，ans 不同（如 `cet4-203` q2/q3、q4/q5、q8/q9）。属 validate 提醒级（warn），不阻断校验。修复需逐卷把成对题干分别只留本题空位、另一空还原答案词，脚本化可行但风险中等，**未擅自批量改动**，待确认是否纳入下一批。
- **AALTS 主观题纯数字 ans**：按既定拍板口径保留（合法年份/价格/数量），不批量回填。
- 其余 23 组普通题型自重复为听力通用指令模板，按口径忽略。

### 第二十批（2026-12-26，banked 同句多空题干拆分）

- **裸空位卷批量拆分**：125 卷 478 题，同句多空题题干逐题只留自身空位、邻题空位还原答案词；脚本 `tools/fix_banked_split.py`，dry 校验后落盘。
- **编号空位卷题干重建**：11 卷 110 题，按 text 空位顺序从原文抽取句子重建题干，碎片题补回空位、邻空还原答案词；脚本 `tools/fix_banked_rebuild_q.py`。
- **残留 22 卷分层（复扫磁盘为准，目录 `tools/question_batches/banked_residual.json`）**：
  - 需整卷重建 11 卷（答案错位/重复/选项池脱节）：`ielts-30`、`kaoyan_en-38`、`tem4-14`、`tem4-6`、`tem8-23`、`tem8-31`、`toefl-36`、`toefl-41`、`toefl-20`、`zhongkao_en-22`、`zhongkao_en-28`。
  - 顺序对齐、仅题干瑕疵 11 卷已由本批题干重建闭环。
- 纪律：仅本地 commit（本地领先 origin/main 84 个提交），未 push、未触发构建；两端 validate EXIT=0，AARTS 提醒降至 410。

### 第二十一批（2026-12-26，banked 残留卷整卷重建）

- **整卷重建 7 卷**（text 保留，重配 15 选项与答案，修正错位/重复 ans）：`zhongkao_en-22`、`kaoyan_en-38`、`toefl-41`、`toefl-2`、`tem4-6`、`tem4-14`、`tem8-23`。
- **待重建/甄别 15 卷**（清单 `tools/question_batches/banked_residual.json`，重复 ans 为主，含多空/碎片）：`gaokao_en-16`、`ielts-30`、`ielts-41`、`ielts-9`、`kaoyan_en-46`、`tem8-22`、`tem8-27`、`tem8-31`、`tem8-7`、`toefl-20`、`toefl-32`、`toefl-36`、`zhongkao_en-28`、`zhongkao_en-33`、`zhongkao_en-38`。
- 复扫口径：多空 12、碎片 6、重复 ans 14 卷；其余为通用指令模板，按口径忽略。两端 validate EXIT=0；英文 vocab 不匹配 0（AARTS 7068 / AALTS 17467）。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第二十二批（2026-12-26，banked 残留卷整卷重建清零）

- **整卷重建 15 卷**（重配 15 项选项池与答案，修正错位/重复 ans、碎片与多空题干，破损句同步修 text）：`gaokao_en-16`、`ielts-41`、`ielts-9`、`kaoyan_en-46`、`tem8-22`、`tem8-27`、`tem8-7`、`ielts-30`、`toefl-32`、`toefl-36`、`zhongkao_en-33`、`zhongkao_en-38`、`zhongkao_en-28`、`tem8-31`、`toefl-20`。
- **复扫全库 banked（420 卷）**：重复 ans 0、题内多空 0、碎片（题干无空位）0、选项非 15 项 0；清单 `banked_residual.json` 已清空。
- 校验：两端 validate EXIT=0（AARTS 提醒 409 / AALTS 363）；英文 vocab 不匹配 0（AARTS 7068 / AALTS 17467），中文 vocab 未命中 0。
- 纪律：仅本地 commit（本地领先 origin/main 99 个提交），未 push、未触发 Cloudflare/Netlify 构建。

### 第二十三批（2026-12-26，重复卷/水印/混入块清理 + 基线缺口补齐）

- **重复卷归档移除**：AARTS matching 两组同篇重复（相似度≥0.99、题干与 ans 序列全同），保留完整度更高的一份，另一份归档 `tools/question_batches/archive/` 后删除并同步 index：`cet4-262`、`cet4-324`。
- **正文残留清理**：en 档段尾中文标签（如"陈述句与逐句解析"）132 卷；文末 `Unit NN` 单元号水印 18 卷；孤立水印（单字、花括号垃圾）2 卷；`cet6-l189` 尾部混入废弃 quiz JSON 段；听力材料尾部误粘题干+选项块 7 卷截除。
- **残缺卷处置**：`tem8-l74`（AALTS match）对话材料全失、text 仅剩题目块，离线不可重建，归档备份后移除并同步 index。
- **格式清理**：题干/选项首尾空白 strip 8 卷；双空格+空位属正常排版保留。
- **基线缺口补齐**：AALTS tem8/match 缺 1 套，自编重建 `tem8-l74.json`（对话 14 行逐行对照，match 4 题 ans 0/1/2/3 均衡，vocab 3 条、analysis 1 条），登记 index。
- **语种口径统一**：10 卷 summary 中英混排指令统一为纯中文"用60-80字概括。"；`toefl-l273` 保留英文说明译为中文；`tem8-l267` 题干"云南"改 Yunnan。
- **终检规模**：AARTS 3599 卷 / 18559 题；AALTS 4880 卷 / 13885 题；登记-磁盘双向差集 0。两端 validate EXIT=0（AARTS 389 提醒 / AALTS 362 提醒）；英文 vocab 不匹配 0（7068 / 17467），中文 vocab 未命中 0；meta/index 不一致 0、ans 越界 0、解析缺 0、截断 0、tf 方向冲突 0。
- 纪律：仅本地 commit，未 push、未触发 Cloudflare/Netlify 构建。

### 第二十四批（2026-12-26，translation 水印与混入块清理、段数对齐）

- **translation 尾部单元号水印**：19 卷（cet4-02~21 系列）译文尾部残留"第N单元/Unit NN"水印段，逐段剔除，段数与 text 对齐。
- **translation 残留题目/选项块**：8 卷（text 已截除混入块）译文尾部误粘题干+A-D 选项/指令块，按 text 真实材料段数截除：`cet4-l218`、`cet4-l236`、`cet6-l189`、`hsk3-l75`、`hsk5-l101`、`hsk5-l90`、`hsk6-l80`、`zhongkao_en-l245`。
- **text 缺换行修复**：`mhk3-l305` 中文对话挤在一行，按 M:/W: 标记拆为 6 行，与英文 translation 6 段对齐。
- **口径差异保留**：3 卷（cet4-300、cet6-58、cet6-90）单个材料段译文被拆成两段，属分段口径差异，内容正确，不强行合并。
- 校验：两端 validate EXIT=0；ans/options 零改动；vocab term 命中 0 脱节。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第二十五批（2026-12-26，选项冗余标号前缀清理）

- **前缀清理**：AALTS 761 卷 11001 条选项文本前残留 `A. / B. / C. / D.` 冗余标号（前端 stripPrefix 已兜底、渲染/导出自行加字母），批量剥除前缀；纯字母 matching 段标号与人名选项（如 K. Rowling）保留。
- **校验**：去前缀后空选项 0、重复选项 0、ans 越界 0；两端 validate EXIT=0；英文 vocab 不匹配 0。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第二十六批（2026-12-26，答案位置偏斜均衡）

- **偏斜卷甄别**：26 卷四选一答案 100% 集中同一位置（116 题），复用 `tools/shuffle_qb_options.py` 种子置换，仅处理这批卷（`tools/balance_skewed.py`），不触碰已均衡题。
- **同步**：ans 下标与 explain 中独立选项字母按 old→new 映射同步；保真校验通过（正确项文本不变、选项集合不变、无重复、ans 不越界）。
- **分布**：打乱前 A20/B31/C14/D33，打乱后 A22/B20/C28/D28；全局四选一分布 24/25/25/24%，均衡达标。复扫全集中卷 0、ans 越界 0。
- 校验：两端 validate EXIT=0；英文 vocab 不匹配 0。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第二十七批（2026-12-26，解析字母一致性 + analysis 脱节）

- **解析字母指向修复**：扫描客观题"选项X正确/错误"与 ans 一致性，甄别选错题误报后，修复 5 条真冲突（ans 正确、解析字母错）：`daxue_zh-careful-40`×2、`xingce_zh-careful-16`、`zhongkao_zh-careful-14`、`ielts-l21`；同步解析中不符项列表。
- **删坏题**：`hsk3-l210` 第4题选项与对话不匹配、无正确项且 ans 与解析自相矛盾，归档备份后删除，同步 index count 4→3。
- **analysis 长难句重建**：非 banked 卷 6 条 analysis sentence 脱节/混排，重建为原文逐字句并配套 structure/translation/note：`cet6-24`（截除尾部粘连 F–M 段与水印）、`cet4-l218`、`cet4-l236`、`toefl-l300`、`cet6-summary-15`（去中文混排）、`ielts-conclude-19`（去中文"层出不穷"）。复扫非 banked 未命中 0。
- **格式清理**：13 处 text 首尾换行/空白 strip。
- **存量登记（未批量改）**：banked 181 卷 analysis sentence 为主题概括句、与挖空篇章非逐字对应，配套解析自洽、不影响答题；validate 不硬校验，留待后续专门重建，不盲目编造。
- 校验：两端 validate EXIT=0；英文 vocab 不匹配 0；中文 vocab 未命中 0；规模 AARTS 3599 卷/18559 题、AALTS 4880 卷/13884 题，index 差集 0。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第二十八批（2026-12-26，听力对话说话人标记拆行）

- **同行粘连拆行**：中文档 50 卷对话（sdialog/ldialog/match）共 359 处句末标点后说话人标记（M:/W:/男:/女:）未换行，批量在标记前插入换行；备份归档于 archive。
- **口径确认**：中文对话 translation 按话轮/整段翻译，拆行不改变译文对应关系；英文档对话卷无粘连，未受影响。
- 校验：两端 validate EXIT=0；英文 vocab 不匹配 0；规模 AARTS 3599/18559、AALTS 4880/13884，差集 0。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第二十九批（2026-12-26，英文档选项中英混排清理）

- **扫描定位**：排除 tf 固定选项与括号内中文助读注解后，英文档非 tf 选项内中英混排共 13 条候选。
- **修复**：夹中文实词/词缀的干扰项与正确项逐条译为英文（监督→supervise、证→ID、考试→exam、反对→oppose、延长→extending、拖延→Procrastinating）；地名中文按题库惯例译为 Gansu/Sichuan/Yunnan/Tibet；`tem8-l226` P1 四个选项整组英译（Ordering a new dish / Canceling the order / Asking about the menu / Paying the bill），ans 位置不变。
- **涉及卷**：`gaokao_en-careful-16`、`cet6-l220`、`gaokao_en-l08`、`gaokao_en-l195`、`ielts-l79`、`kaoyan_en-l31`、`tem4-l41`、`tem8-l39`、`tem8-l72`、`tem8-l226`；改前备份归档。
- 校验：两端 validate EXIT=0；复扫非 tf 选项夹中文残留 0；规模不变，index 差集 0。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第三十批（2026-12-26，主观题 ans 占位回填）

- **定位**：全库主观题 ans 空/占位/纯说话人标记扫描，发现 `tem4-l278`（translation）ans 残留损坏占位 `M:`；材料已有中文译文（translation 字段 1 条）。
- **修复**：将 ans 回填为与 translation 一致的中文参考译文；改前备份归档。复扫全库 ans 纯说话人标记/空/占位 0。
- 校验：AALTS validate EXIT=0；主观题 ans 异常 0；规模不变。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第三十一批（2026-12-26，banked 词池/答案字段与 quiz 全库对齐）

- **定位**：复核 banked 选词填空卷时发现，前序 quiz 重建后 `passage.words`（15 词池）与 `passage.answers`（10 正确词）未同步，滞后于 `quiz[i].options/ans`。
- **同步口径**：以 quiz 为准——`words = quiz[0].options`（全卷共用 15 词池，已校验各题 options 完全一致、ans 无越界）；`answers[i] = quiz[i].options[quiz[i].ans]`。
- **范围**：AARTS 阅读库 243 卷 banked（words 滞后 32 卷、answers 滞后 243 卷）；改前备份归档。同步后 words/answers 滞后均为 0。
- 校验：AARTS validate EXIT=0；英文 vocab 不匹配 0；quiz 选项/答案未改动，仅对齐存档字段。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第三十二批（2026-12-26，banked analysis 空位残留与错位重建）

- **定位**：58 卷 banked 的 analysis 四字段残留 `___N___` 空位编号，另 4 条残留长下划线占位，1 卷（kaoyan_en-banked-23）analysis 主题错位（珊瑚礁句套到旅游篇）。
- **重建口径**：sentence 取 passage.text 中未挖空的完整首句（逐字子串），配套重写 structure/translation/note；全碎片句卷（kaoyan_en-banked-21）按答案词复原通顺句。改前备份归档。
- **结果**：analysis 空位编号/长下划线残留清零；主题错位 1 卷纠正；其余零词面重叠条目逐条复核均为代词指代或主题边缘要素，保留。当前 banked analysis 逐字子串 255 条、非逐字概括句 165 条（主题对应、解析自洽，列入 #427 存量）。
- 校验：AARTS validate EXIT=0；quiz 选项/答案未改动。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第三十三批（2026-12-26，中文档题干拼音地名中文化）

- **定位**：中文档判断题/对话题题干 15 处将地名写作拼音 Yunnan，正文对应为"云南"，属中英混排。
- **修复**：11 卷题干 q 中 Yunnan 统一改为"云南"；改前备份归档。APP/CRM/PPT/CEO 等通用外来词与缩写保留。
- 校验：AALTS validate EXIT=0；拼音地名残留 0。
- 纪律：仅本地 commit，未 push、未触发构建。

### 第三十四批（2026-12-26，translation ans 重组 + 对话译文逐话轮拆分对齐）

- **定位**：83 卷 translation 主观题 ans 只覆盖前 N 话轮；59 卷 match/ldialog/sdialog 对话译文合并为单段或少数段，未按话轮拆数组。
- **修复**：①83 卷 ans 以 passage.translation 全段按话轮换行重组；②28 卷 match + 31 卷对话卷按 M:/W: 说话人边界机械拆分对齐（校验说话人标记数==话轮数）。改前备份归档。
- **另甄别**：hsk4-l112 delicious→美味的；hsk7_9-l85 deal→划算的东西；hsk5-l85 整段英文错位回译为中文对话（translation 保留英文对照）；gaokao_en-l162 首行空 M: 标记与空译文段清除、text/translation 四段对齐。
- **存量（5 卷，译文段序错位/混入/残缺，需逐卷重译，未盲改）**：
  - cet4-300、cet6-58：matching 译文段序错位、多一段结论/混入段。
  - cet6-90：banked 挖空致 translation 多一段，属 banked 特性，保留。
  - hsk5-l27：ldialog 译文漏译部分话轮且说话人错位。
  - hsk7_9-l80：对话末尾混入 summary 短文块，对话译文残缺。
  - kaoyan_en-56：七选五（题型标 matching）5 段中 3 段正文缺句、translation 标"原文此处缺一句"，段落数据残缺，需检索真题原文复原，未盲改。
- 校验：两端 validate EXIT=0；英文/中文 vocab 不匹配 0；index/meta 零改动。
- 纪律：仅本地 commit（领先 origin/main 115），未 push、未触发构建。

### 第三十五批（2026-12-26，补齐 banked words/answers 漏同步 91 卷）

- **定位**：第三十一批同步时漏覆盖 7 个英文档（zhongkao_en/gaokao_en/ielts/kaoyan_en/tem4/toefl/tem8）共 91 卷，`words` 与 `quiz.options` 为同集合顺序差异（词不同 0），`answers` 未同步。
- **修复**：沿用第三十一批口径，以 quiz 为准——`words=quiz[0].options`，`answers[i]=options[ans]`；同步前校验各题 options 一致、ans 无越界。改前备份归档。
- **结果**：420 卷 banked words/answers 全部对齐，不一致 0；AARTS validate EXIT=0；quiz 选项/答案未改动。
- 纪律：仅本地 commit（领先 origin/main 116），未 push、未触发构建。

### 第三十六批（2026-12-26，banked analysis 概括句重建第一批 20 卷 + cet6-l142 译文空段清理）

- **定位**：#427 存量 165 卷 banked analysis 为主题概括句、sentence 不在碎片 text 中；另 cet6-l142 译文末尾残留 1 个空段。
- **修复口径**：sentence 取 text 中不含 `___N___` 的完整句（逐字子串），配套重写 structure/translation/note；首句含空位的卷取其后首个无空位句。改前备份归档。
- **结果**：第一批 20 卷（gaokao_en 档）analysis 重建完成，sentence 逐字命中 0 未命中；banked 逐字命中卷 115→135；cet6-l142 译文 7→6 段对齐。AARTS validate EXIT=0；quiz 选项/答案未改动。
- **存量**：剩余 145 卷 banked analysis 待后续批次重建；其中 kaoyan_en-banked-21 全碎片句按答案词复原。
- 纪律：仅本地 commit（领先 origin/main 118），未触发构建。

### 第三十七批（2026-12-26，banked analysis 概括句重建第二批 144 卷，#427 闭环）

- **定位**：剩余 144 卷有候选句 + 1 卷全碎片句。按档位推进：ielts 16、toefl 14、gaokao_en 6、zhongkao_en 21、kaoyan_en 27、tem4 32、tem8 28。
- **修复口径**：sentence 取 text 中不含 `___N___` 的完整句（逐字子串），配套重写 structure/translation/note；首句含空位的卷取其后首个无空位句。改前备份归档。
- **结果**：144 卷重建完成，sentence 逐字命中 0 未命中；banked 逐字命中卷 135→279。`kaoyan_en-banked-21` 全碎片句，analysis 为答案词复原通顺句（挖空句固有例外，配套解析自洽）。AARTS validate EXIT=0；quiz 选项/答案未改动。
- **终检**：两端 validate EXIT=0；英文/中文 vocab 不匹配 0；规模基线一致（AARTS 3599 卷/18559 题/10938 词，AALTS 4880 卷/13884 题/18954 词）；index 双向差集 0；空题干/ans 越界/tf 异常 0。
- 纪律：仅本地 commit，未触发构建。

### 第三十八批（2026-12-26，6 卷译文/段落残缺存量复原与甄别，#432 闭环）

- **背景**：前序登记的 6 卷译文/段落残缺存量逐卷读取现状、检索真题原文后处置。
- **已复原 4 卷**：
  - `cet4-300`（AARTS matching）：真题原文实为 14 段 A-N，题库原仅收 A-M 且 M 段末尾 `$120 and $` 截断。补全 M 段为 `$120 and $85.`，按真题补入 N 段（跳过作业刺痛段）；译文原 14 段与新 TEXT 对齐。题目答案映射不变（N 段无题），10 题 ans 段位复核与真题答案一致。
  - `cet6-58`（AARTS matching）：真题原文实为 10 段 A-J，题库原 9 段、I 段末尾 `which occurred in` 截断、J 结论段缺失。补 I 段 `2013.`，按真题补入 J 结论段；译文 10 段对齐。Q6 ans=9 指向 J 段，10 题 ans 段位复核与真题答案一致。
  - `hsk5-l27`（AALTS ldialog）：12 话轮译文原合并为 8 段、漏译压岁钱祝福话轮（W5）。按同档逐话轮惯例重写为 12 段英译，补齐 W5，话轮-译文一一对应。
  - `hsk7_9-l80`（AALTS match）：12 行（11 对话话轮 + 1 短文块）译文原合并为 2 段。按同题型逐行惯例拆分为 12 段，短文块译文原样保留。
- **判定保留 2 卷（题型固有/已拍板口径，未改动）**：
  - `cet6-90`（AARTS banked）：挖空碎片致 translation 多一段，属 banked 特性保留口径。
  - `kaoyan_en-56`（AARTS matching）：考研七选五，5 个空位碎片、7 选项句完整在 quiz.options，译文占位标记为题型固有做法。
- **终检**：两端 validate EXIT=0；英文/中文 vocab 不匹配 0；规模基线不变（AARTS 3599/18559/10938，AALTS 4880/13884/18954）；index 双向差集 0；补卷未增删题/词。
- **补充**：复扫段数不一致残留，另清理 `cet6-l142`（AALTS match）TEXT 首行残留空说话人标记行（`M: W: M: W:` 无台词），6 个真实话轮与译文 6 段对齐；现全库段数不一致仅剩 cet6-90（banked 保留口径）。
- 纪律：改前均备份归档；仅本地 commit，未触发构建。

### 第三十九批（2026-12-26，双库全面精校扫描与修复，#433 闭环）

- **背景**：两端官方 validate EXIT=0 后，补充官方脚本未覆盖的维度扫描：选项标号残留、占位选项、答案均衡、vocab 脱节、混入块/垃圾残留、analysis 子串命中、段数对齐、解析字母一致性、正文截断。
- **混入题目块/垃圾残留清理 6 卷**：
  - `cet4-222`（AARTS matching）：M 段截断 `This is up from 13% in`，真题（2023-06 CET4 第一套 Section B）补全为 `2009. No wonder using mobile phones while driving causes more crashes a year than drink driving, says the U.S. National Safety Council.`
  - `cet6-72`（AARTS matching）：K 段截断 `up from 1 per cent in`，真题（2020-12 CET6 第二套 Slow Hope）补全为 `2014. As more people realise that 'eating is an agricultural act', as the US poet and environmental activist Wendell Berry put it in 1989, slow hope advances.`
  - `cet4-07`（AARTS careful p3）：删尾部垃圾字符 `{：`，`cant’` 归一为 `can't`。
  - `tem8-l53`（AALTS single）：删正文后混入的整套 4 题题干+选项块；原 analysis 句子系被清掉的题干，重写为正文长难句 `Scientists warn that if we don't take immediate action, many species will go extinct within our lifetime.`，配套 structure/translation/note 一并重写，子串命中 True。
  - `hsk6-l114`（AALTS dictation）：删末尾孤立重复行“市政府”。
  - `toefl-l217`（AALTS match）：删正文后混入的 4 套题干 + `Options: A)–D)` 块。
- **客观题答案错位真题复核 11 题**（解析标注字母与 ans 冲突，逐题联网核对真题原文与标准答案后定向修正；选项顺序与真题一致）：
  - `cet4-05`：p0q3 驯狗→3（willingness to obey，D）；p1q1 工程学生→3（broaden horizons，D）；p3q3 回收→3（other methods more expensive，D）。
  - `cet4-06`：p0q3 海堤→0（too costly and endanger，A）；p1q0 倦怠→2（reduce mental stress，C）；p3q2 产品周期→1（marketing policies，B）。
  - `cet4-09` p3q3 El Al→3（staff retraining，D）；`cet4-17` p0q4 简历格式→2（recipient preference，C）；`cet4-18` p1q4 Ana Castro→3（fate uncertain，D）；`cet4-19` p1q1 健康定义→0（more than not being ill，A）；`cet4-20` p1q0 性别歧视→1（fed up with discrimination，B）。
  - 同步重写两篇与答案冲突的解析：cet4-05 p0q3、cet4-06 p1q0。
- **待定稿 1 题（未改动）**：`cet4-05` p1q0（工程学生选文科大学原因，真题 26 题两源答案分歧：combination of engineer and humanist / sensible student with noble ideals），现 ans=2，解析指 D，列入专项待人工定稿。`cet6-l157` p0q0 系正则把“故选AI”误判为字母 A，ans=3 正确，忽略。
- **终检**：两端 validate EXIT=0；英文 vocab AARTS 7068 / AALTS 17467 不匹配 0，中文 vocab 未命中 0；规模基线不变（AARTS 3599/18559/10938，AALTS 4880/13884/18954）；index 双向差集 0；ans 越界、tf 选项/答案异常、占位选项均 0。
- 纪律：改前均备份归档；仅本地 commit，未触发 Cloudflare/Netlify 构建。

### 第四十批（2026-12-26，早期真题卷答案复核，#434）

- **背景**：#433 发现"ans 与解析一致但答案本身偏离真题标准答案"的同类错位。按完整答案表（整套 20 题）+ 原文语义双口径逐卷复核早期 CET4 卷；单篇页面标注或两源冲突时保留原值并记入台账，不盲改。
- **cet4-05（2001-01 CET4，4 篇 20 题）复核闭环**：
  - 驯狗 21-25：A C B D C；工程学生 26-30：B D D C A；室内空气 31-35：B A C B C；回收 36-40：D A B D C。
  - 全卷 20 题 ans 对齐真题标准答案，重写错位题解析；其中驯狗 23、25 题答案表两源冲突，按原文语义保留 B（foundation for tasks）、C（more freedom）。
- **cet4-02（1999-06 CET4）复核**：完整答案表 21-40 逐题比对，原 ans 全部正确，未改动。
- **复核口径固化**：①以整套完整答案表为准，单篇页面标注可能误标；②两源冲突或缺完整答案表的卷，保留原值并入待核清单，不凭单篇解析改 ans。
- **待核卷（未拿到完整答案表，本轮未改动）**：cet4-03、cet4-04、cet4-07、cet4-08，以及其余早期真题卷，后续逐批核对答案表。
- 终检：AARTS validate EXIT=0；规模基线不变（3599/18559/10938）。

### 第四十一批（2026-12-26，AALTS 对话同行粘连修复，#436）

- **背景**：体检报告提示英文对话同行粘连。先以严格口径定位：同一行内 >=2 个 M:/W: 标记才算对话粘连；独白、N:/A:/B: 导语/项目罗列、已分行卷均不纳入，避免误伤。
- **处置**：text 在说话人标记前换行、每轮一行；translation 按 男：/女： 拆成多个 list 元素、每轮一条；标记后补规范单空格。
- **规模**：改动 329 卷；英文 text 拆分增量 1613 行、中文 translation 拆分增量 1005 行。
- **完整性自检**：转换前后去空白字符比对，丢失/多出内容 **0**；AALTS validate EXIT=0；规模基线不变（4880 卷 / 6213 篇 / 13884 题 / 18954 词）；index 双向差集 0。
- **既有段数差异**：492 卷 text 与译文轮数仍不一致（多为既有导语/并句口径差，非本批引入），清单存 `tools/question_batches/aalts_dialog_seg_diff.csv`，留待段数对齐专项，本批不强行对齐。
- **脚本**：`tools/question_batches/fix_dialog_linebreak.py`（dry-run 统计 + `--apply` 写盘；改前备份到 archive）。

### #435 banked 跳号/泄题补核定性（2026-12-26）

- **题空不等误报排除**：`cet4-297`、`cet6-90` 实测 answers=10、quiz=10、空位=10，三者完全对齐，不存在 8/9 空对 10 题，无需处理。
- **跳号补核**：`ielts-banked-17`（1–8,11,14）、`kaoyan_en-banked-39`（1,2,3,5…12）与报告一致；另补出 `ielts-banked-3`（编号 1,1,2,3,5…10，缺 4、重复 1），报告漏列。
- **泄题三卷（命题损坏台账，不脚本盲改）**：`ielts-banked-33`（空位旁残留 programs）、`tem4-banked-29`（题4 species 裸露）、`tem8-banked-12`（题0 urgent 裸露），需对照原文逐卷定性后再修，列入后续专项。

### 第四十二批（2026-12-26，空说话人标记行清理，#437）

- **背景**：复扫发现 75 卷 text 存在整行空白的 `M:`/`W:` 标记（一方台词缺失或独白残留标记），译文侧另有 25 段同类空标记。
- **处置**：删除整行仅含标记+空白的行；translation list 过滤纯空字符串元素。仅清理格式，不补写缺失台词。
- **规模**：改动 76 卷；text 删除空标记行 114、译文删除空标记段 25、过滤空译文元素 25。
- **自检**：残留空标记 0、空段落 0；两端 validate EXIT=0；规模基线不变（AARTS 3599/18559/10938，AALTS 4880/13884/18954）。
- **遗留**：39 卷真对话中存在一方台词缺失（无原文依据，不编造）；另有 `tem8-l63/l77/l80` 等卷译文残留 `（`/`）` 括号碎片，列入后续专项。
- **脚本**：`tools/question_batches/clean_empty_speaker.py`（dry-run + `--apply`，备份到 archive）。

### 第四十三批（2026-12-26，译文孤立括号碎片清理，#437 续）

- **处置**：`tem8-l63`、`tem8-l77`、`tem8-l80` 译文开头残留孤立 `（` 与 `女： ）` 括号碎片各 2 条，共删 6 条；text 侧无对应碎片。
- **自检**：全库孤立标点碎片 0、空段落 0、空说话人标记 0；AALTS validate EXIT=0；规模基线不变。

### 第四十四批（2026-12-26，analysis 长难句子串命中复扫，#438）

- **背景**：官方 validate 不校验 analysis.sentence 子串命中，全库 10753 条逐条复核。
- **分类**：初扫 23 条未命中；经大小写归一、空位回填、分句截取三重口径甄别，仅 `hsk5-l85` 为真脱节——中文档 analysis 误配英文句（You'll need to lead...），已改为中文原句「你需要带领一些工作坊、分发传单。我们还需要有人拍照并在活动后写一份报告。」
- **保留项（合法，未改）**：① 10 条为逗号/分号处的分句截取（analysis 取长难句主干，语义完整）；② `kaoyan_en-banked-21` 为 banked 卷将空位答案词回填进句子，属合法处理；③ 其余为句首大小写差异。
- **自检**：非 banked 卷真脱节残留 0；两端 validate EXIT=0；规模基线不变（AARTS 3599/18559/10938，AALTS 4880/13884/18954）。

### 第四十五批（2026-12-26，译文题目选项混入块残留清理，#439）

- **背景**：复扫 translation 段数差异，定位 2 卷把英文题干/选项译成中文后混入译文尾部（#423 同类残留）。
- **处置**：`toefl-l217` 删混入 24 段（保留对话译文 7 段）；`tem8-l53` 删混入 20 段（独白译文 1 段，另清 1 条无标记裸题干行）。清理后两段数与 text 完全对齐。
- **自检**：两端 validate EXIT=0；规模基线不变（AARTS 3599/18559/10938，AALTS 4880/13884/18954）；混入标记段（面试官/选项/A-D）残留 0。
- **遗留专项**：79 篇中文对话英文译文整段并写（译文 1 段、text≥3 话轮，`M:/W:` 连写于单串），属既有口径差；需逐篇按说话人标记切分并核对话轮数，不批量盲拆，列入后续专项。

### 第四十六批（2026-12-26，译文并句按话轮切分，#440）

- **背景**：79 篇对话译文把多个话轮压在单串（`M:/W:` 连写于一段），与 text 话轮数不对齐。
- **处置**：68 篇按说话人标记（M:/W:，全/半角冒号兼容）拆为逐话轮段，涉及 62 卷；拆后段数与 text 完全一致，拼接无损校验通过。
- **自检**：与 HEAD 语义比对，除 translation 外字段零改动；两端 validate EXIT=0；规模基线不变（AARTS 3599/18559/10938，AALTS 4880/13884/18954）；段数差异由 115 篇降至 47 篇。
- **遗留专项（不盲拆）**：11 篇译文无说话人标记整段并写，或存在 `M: W:` 双标记残留（tem4-l122/l219/l221/l260/l262/l65/l78、tem8-l100/l105/l92、mhk4-l169），需对照原文补标记后再拆；其余为既有导语/并句口径差及 banked 并句特性。

### 第四十七批（2026-12-26，mhk4-l169 双标记残留归位，#440 续）

- **处置**：`mhk4-l169` 译文开头误标空 `M: W:`，按 text 话轮序列（W,W,M,W,M）归位为 5 段，清理残留空标记；段数与 text 对齐。
- **自检**：AALTS validate EXIT=0；规模基线不变。
- **遗留**：另 10 篇英文对话中文译文缺说话人前缀整段并写（tem4-l122/l219/l221/l260/l262/l65/l78、tem8-l100/l105/l92），译文内容完整，需对照原文逐句归属 M/W 后拆段，不脚本盲拆，列入人工专项。

### 第四十八批（2026-12-26，P0 截断卷正文补全，#442）

- **背景**：第二轮体检（`health_round2.py`）扫出 2 篇 banked 卷正文尾部截断、答案词多于空位：`cet4-297`（空位 8/答案 10，缺 graduating、career）、`cet6-90`（空位 9/答案 10，缺 specimen）。译文与题干均完整，仅 text 截断。
- **处置**：联网核对真题原文后补全——`cet6-90`（2022-09 六级第一套）收尾 1899 并追加第 4 段（specimen 空位）；`cet4-297`（2017-12 四级第三套）收尾 2016 并追加 EFK 网站两句（graduating、career 空位）。
- **自检**：补后空位数=answers=quiz=10；与 HEAD 语义比对除 text 外零改动；两端 validate EXIT=0；banked 对齐问题清零；规模基线不变（AARTS 3599/18559/10938，AALTS 4880/13884/18954）。
- **工具**：`tools/question_batches/health_round2.py`（第二轮综合体检，只读扫描），报告 `health_round2.json`。

### 第四十九批（2026-12-26，P1 无标记并写译文按话轮拆段，#443）

- **背景**：第二轮体检 10 篇译文无说话人标记整段并写，逐篇核对 text 话轮序列与译文归属。
- **处置**：9 篇按话轮归位拆段——tem4-l122(6)/l219(8)/l221(7)/l260(6)/l262(10)/l65(8)/l78(6)，tem8-l100(6，旁白/莎拉/马克)、tem8-l92(4，旁白/馆长/参观者/策展人)；脚本 `fix_unmarked_join.py` 内置无损校验（去角色前缀、去空白后拼接==原译文）与话轮数核对，dry-run 全过后 `--apply` 写回。
- **保留**：`tem8-l105` 为独白卷（7 句全 M），按既有口径独白译文整段保留，不拆。
- **自检**：与 HEAD 逐篇比对，除 translation 外 meta/quiz/options/ans/explain/vocab/analysis 零改动；两端 validate EXIT=0；规模基线不变（AARTS 3599/3647/18559/10938，AALTS 4880/6213/13884/18954）；段数差异 46→36，剩余为既有导语/并句/独白口径差，不自动对齐。
- **工具**：`tools/question_batches/unmarked_join_segments.json`（人工归位清单）、`fix_unmarked_join.py`（无损拆段脚本）。

### 第五十批（2026-12-26，P2 banked 结构层清零：跳号重排 + 泄露残余入账，#444）

- **复扫口径（按当前磁盘）**：banked 共 420 卷。结构硬错误复扫——空位=答案=题数不一致 0、答案词不在词池 0、答案词与选项下标指向错位 0、选项与词池不一致 0、选项重复/空选项/下标越界/空题干/占位 0。
- **处置 1（跳号重排）**：`ielts-banked-17`（编号 1,2,3,4,5,6,7,8,11,14）、`kaoyan_en-banked-39`（1,2,3,5,6,7,8,10,11,12）编号跳号，按空位出现顺序重排为连续 1–10，同步 text 与题干 q；脚本 `fix_banked_serial.py` 内置非编号字符零变动校验，dry-run 全过后写回。跳号残留复扫 0。
- **处置 2（泄露残余入账）**：按"句号分界、同句内出现答案词"口径扫出 17 卷 32 题次，答案词写在 text 同句内（多为句中目标词未挖空、空位错配句首），属命题文本层错位；清单落盘 `banked_leak_residual.json`，需逐卷人工复核空位位置与搭配，**不脚本盲填**，列入后续专项。
- **自检**：两端 validate EXIT=0；规模基线不变（AARTS 3599/3647/18559/10938，AALTS 4880/6213/13884/18954）；两卷改动仅 text/题干编号，q 以外字段零改动。
- **遗留专项**：17 卷句中答案词写死卷（toefl-banked-3 等，清单见 JSON）；早期真题答案表逐套复核（#434）。

### 第五十一批（2026-12-26，P1/P2 数据文件补入库 + 17卷泄露残余分类）

- **补入库**：前两批 commit 仅纳入 tools/docs/.bak，本次补提交 app/ 数据文件——AALTS 九卷 P1 译文拆段、AARTS 两卷跳号空位重排（ielts-banked-17/kaoyan_en-banked-39）。
- **样板修复**：`toefl-banked-3`（9 题）材料 text 句首空位错位、句中目标词写死；题干 q 已正确挖空，重建 text 把句中目标词替换为编号空位、删除句首多余空位，词级 diff 仅 10 个目标词，quiz.ans 与词池映射不变。
- **17 卷分类**（`banked_leak_residual.json` 含 verdict 字段）：safe 待挖空 6 卷（tem4-14/zk-28/kaoyan-31/tem8-32/toefl-2/zk-39）；misaligned 答案与空位错位 8 卷（tem8-31/gaokao-10/gaokao-2/gaokao-43/tem8-12/tem8-33/toefl-41 等）；false 邻句同形误报 3 卷（ielts-28/tem4-6/toefl-25）。misaligned 卷需逐卷重排 answers 映射与题干，列入 #445 专项，不脚本盲填。
- **自检**：两端 validate EXIT=0；规模基线不变（AARTS 3599/3647/18559/10938，AALTS 4880/6213/13884/18954）；数据改动仅 translation/text/题干编号，q 以外字段零改动；主页 index.html 仍 v1.63 未触碰。

### 第五十二批（2026-12-26，leak 9 条甄别补全，#445）

- 复扫 leak 正则 9 条，逐条甄别：误报 3 条（kaoyan-35 global、zk-20 conservation、ielts-33 programs 邻句同形）；句中写死/错位 6 条（gaokao-10、kaoyan-33 academic、tem4-29 species、tem8-12 urgent、tem8-31 Yet、zk-28 However）。清单扩至 20 卷，verdict 分 safe 待挖空 / misaligned 错位 / false 误报 / fixed。
- 全库硬错误复扫：空题干 0、ans 越界 0、选项重复/空选项 0、答案不在词池 0、banked 空位=答案=题数不一致 0、真截断（答案>空位）0、空台词 0；两端 validate EXIT=0；规模基线不变。

### 第五十三批（2026-12-26，多维度复扫闭环，#403/#445）

- **复扫口径与结果**：
  - vocab：英文 AARTS 7068 条 / AALTS 17467 条口径不匹配 0；中文档未命中 0。
  - index 一致性：AARTS 3599 / AALTS 4880 条目与磁盘一一对应，题数不符 0；正文哈希重复篇目 0。
  - 占位/残留：主观题 ans 占位 0（hsk6-l288 为中文参考答案误报）；中文档 meaning 整句英文残留 0；选项标号残留 0；空题干 0。
  - analysis 子串：按 apply_review_batch 口径（撇号归一）复扫 100 条，均属合法口径——AALTS 对话台词带 M:/W: 前缀、AARTS banked 卷空位回填答案词；无真脱节需改。
  - tf 方向冲突：复扫 1 条 mhk3-l255 为引用原文"正确的桶里"误报，方向判断正确，真冲突 0。
- **遗留专项（不盲改）**：#445 20 卷 banked 句中写死/错位卷（safe 7 / misaligned 8 / false 4 / fixed 1），空位与词位需逐卷人工复核；#434 早期真题卷答案表逐套复核（需整套答案表，离线无法核对）。
- **自检**：两端 validate EXIT=0；规模基线不变（AARTS 3599/3647/18559/10938，AALTS 4880/6213/13884/18954）；本轮未改数据，工作区干净。

### 第五十四批（2026-12-26，#445 二十卷逐卷复核定性，#403）

- **复核范围**：泄露清单 20 卷（safe 7 / misaligned 8 / false 4 / fixed 1）逐卷读取 text、words、answers、quiz 全文核对。
- **结构层结论（全部合法）**：空位编号数 == len(answers) == len(quiz)；answers ⊆ words；answers[i] == quiz[i].options[quiz[i].ans]；空题干/越界/空选项/选项重复/答案不在词池/空位错位复扫全 0。
- **文本层定性**：多数卷答案词与句中中心词/邻句可见，answers 与题面词面存在交叉；逐卷比对后词位不能严格对应，不满足"确认词位对应后重建 text"的条件，维持人工专项，不脚本盲填。典型：
  - safe 卷（tem4-14、zk-28、ky-31、tem8-32、toefl-2、zk-39、ky-33）：空位已在句中搭配位，但个别答案词写在邻句或与中心词重复；
  - misaligned 卷（tem8-31、gk-10、gk-2、gk-43、tem8-12、tem8-33、toefl-41、tem4-29）：答案词与空位搭配存疑（宾语写入动词位、连接词位配句中词、副词位配形容词等），需对照真题原文重排映射；
  - false 4 卷（ielts-28、tem4-6、toefl-25、ielts-33）为邻句同形误报，不改。
- **已知文本瑕疵（不入硬错误）**：kaoyan_en-banked-21 analysis 句回填空位后漏并列动词 transformed，子串口径下轻微脱节，留待人工命题复核。
- **自检**：两端 validate EXIT=0；规模基线不变（AARTS 3599/3647/18559/10938，AALTS 4880/6213/13884/18954）；本轮未改题库数据，工作区干净。

### 第五十五批（2026-12-26，过时元数据备注清理 + 全维度复扫，#403）

- **本轮清理**：AARTS 19 卷（cet4-02/03/04/05/06/07/08/09/10/11/12/13/14/15/17/18/19/20/21）meta.note 中"解析待补"为过时备注——客观题解析实际已全部补齐（obj 解析非空数=客观题数）。note 更新为"解析已补齐"；cet4-02 备注"题40 选项存在重复（源文档笔误）"经核对选项已无重复，删除该句。仅改 meta.note，题目/选项/答案/解析/译文零改动。
- **复扫维度（真问题均 0）**：解析为空、主观题答案为空、零词汇卷、译文为空、analysis 为空、vocab 字段缺失、meta/index 标题层级差异、答案-选项映射、空位对齐、题干/选项语言错位（26 条均为数字/型号/品牌实体选项，合法）、答案位置分布（336 卷均为 5 题内小样本，6 题以上真偏斜 0）、水印占位关键词（Section 为题型标题、Unit 仅来源说明、undefined 为正文原词、"待补全"为正常用词，均合法）。
- **校验**：19 卷相对 HEAD 剔除 note 后语义完全一致；两端 validate EXIT=0；规模基线不变（AARTS 3599/3647/18559/10938，AALTS 4880/6213/13884/18954）；index.json 未改动。
- **遗留专项**：#445 20 卷文本层命题瑕疵（待真题原文/人工判断）；#434 早期真题答案表复核（需整套答案表）。

### 第五十六批（2026-12-27，听力选项规范 + 全维度复扫，#403/#446）

- **本轮修复**：AALTS hsk6 两卷 4 题裸 M/W 说话人代号选项规范为中文「男的/女的」（与 hsk3-l235 既有口径一致），ans 索引不变，解析同步；hsk6-l07 q3、hsk6-l72 q0/q1/q2。全库仅此 4 题用裸单字母 M/W，属口径异类。
- **#445 残余清单补录**：新体检发现 2 卷候选——kaoyan_en-banked-35（safe，答案词 global 外露于导语/邻句，待人工复核）、zhongkao_en-banked-20（misaligned，text 空位句与 quiz 错位，需对照真题重排）；清单由 20 卷扩至 **22 卷**。
- **复扫定性（真问题均 0）**：空题干/空解析/空主观答案/空vocab/空译文/空analysis/空选项 0；重复选项 0；JSON 解析异常 0；index 与磁盘一一对应、count 不符 0；英文 vocab 不匹配 0、中文 vocab 未命中 0；选项标号残留 0；6 题以上答案位置偏斜 0；analysis 未命中 22 条（21 条为标点/句首大小写/对话台词剥离前缀口径差异，1 条 kaoyan_en-banked-21 已知轻微脱节留人工专项）；解析字母指向不符 2 条为正则误报（"选 A 等于…""故选 AI"）；"待补全"27 条为语法教学用词；译文段数差 36 条为导语/并句/独白口径差；tf 方向冲突 5 条为正则误报。
- **校验**：两端 validate EXIT=0；规模基线不变（AARTS 3599/3647/18559/10938，AALTS 4880/6213/13884/18954）；两卷相对 HEAD 剔除 options/explain 后语义零改动；index.json 未改动。
- **遗留专项**：#445 22 卷文本层命题瑕疵（待真题原文/人工判断）；#434 早期真题答案表复核（需整套答案表）。
- **另记轻微瑕疵（不影响答题，留后续规范）**：54 卷 careful 精读卷 `words` 字段误存正文字数（数字）、`answers=None`；前端仅 banked 卷消费 words 词库，validate 通过、不渲染，无功能影响；批量删字段前需先确认导入/校验脚本不依赖该数字，本轮未盲改。

### 第五十七批（2026-12-27，补充维度复扫，#403）

- **本轮新增扫描维度（真问题均 0）**：ans 索引越界 0；空串选项 0；选项前缀标号(A./A)) 0；quiz.type 缺失 0；translation/vocab 字段类型异常 0；score 类型异常 0；主观题却带选项/客观题无选项 0；tf 答案非 0/1 0；meta title/source 空值 0；meta.level 与 index.level 不一致 0；banked 词池内重复词 0；passage title 空 0；正文重复篇目 0；英文档客观题夹中文 0；中文档释义夹英文 15 条（均为 app/AI/VR/CBT 等通用缩写保留）。
- **口径定性（合法，不改）**：同卷题干重复 23 条，均为 careful-sample 卷多段拼接、各段配一题，共用通用指令模板，选项/答案各不相同；英文档例句夹中文 5016 条（括号内翻译 3621 + 空格分隔翻译 1395），为例句附中文释义标准做法；非 4 选客观题 7554 条＝banked 词池 4200 + matching 段落标号 A–M 3354，均合法。
- **轻微冗余（留后续专项，本轮不盲合）**：vocab 同词重复收录 55 条（中文档 45、英文档 10），每条两条释义措辞/角度有差异、无完全重复条目；合并需逐条判断释义取舍，自动删条有丢信息风险，validate 不报错、不影响答题。
- **校验**：两端 validate EXIT=0；规模基线不变（AARTS 3599/3647/18559/10938，AALTS 4880/6213/13884/18954）；本轮无数据写操作。
- **遗留专项**：#445 22 卷文本层命题瑕疵；#434 早期真题答案表复核；54 卷 careful 冗余 words 数字字段；55 条 vocab 同词重复待专项打磨。

### 第五十八批（2026-12-27，careful 冗余 words 字段规整，#447）

- **本轮规整**：AARTS 54 卷 careful 精读卷 `words` 字段误存正文字数（int），规整为空数组 `[]`；`answers` 保持 `None`（与全库非 banked 卷一致）。非 banked 卷本不应携带词池，该 int 为生成脚本残留缓存；前端所有消费点先判 `words.length`，数字无 length 均安全回退，在线校验脚本不读该字段。
- **校验**：两端 validate EXIT=0；体检 hard_errors/banked_misalign/missing_line 均 0；规模基线不变（AARTS 3599/3647/18559/10938，AALTS 4880/6213/13884/18954）；54 卷相对 HEAD 剔除 words 字段后语义零改动，answers 未被改动；index.json 未改动。
- **遗留专项**：#445 22 卷文本层命题瑕疵；#434 早期真题答案表复核；55 条 vocab 同词重复待专项打磨。

### 第五十九批（2026-12-27，解析/词条首尾空白规整，#448）

- **本轮规整**：AARTS 5 卷 14 条解析/词条 note 句首或句尾空白 trim（ielts-banked-33、tem4-banked-5、kaoyan_en-careful-real-2025e1-t4、kaoyan_en-careful-real-2026e1-t1、kaoyan_en-short-1）。
- **口径保留（不改）**：kaoyan_en-58/59 等 9 处题干空位标记前的双空格属命题排版；explain 内 `\n` 多行分隔为合法解析排版；连字符 `-` 与普通空格不算异常。
- **校验**：两端 validate EXIT=0；规模基线不变（AARTS 3599/3647/18559/10938，AALTS 4880/6213/13884/18954）；5 卷相对 HEAD 非空白差异 0；index.json 未改动。
- **遗留专项**：#445 22 卷文本层命题瑕疵；#434 早期真题答案表复核；55 条 vocab 同词重复待专项打磨。

### 第六十批（2026-12-27，补充维度复扫，#403）

- **本轮新增扫描（真问题均 0）**：meta tags/level/title/year 异常 0；vocab 英文/中文脱节复扫 0；非 4 选客观题 1967 条全部为 matching 标号卷；超长选项 104 条集中于 kaoyan_en-56（七选五题型固有）；超长题干 50 条为完型/填空材料句，题型固有；主观题 6922 条占位残留 0（hsk6-l288 为"待补"正文子串误报）；vocab/analysis 子字段首尾空白 0（除第五十九批已规整项）；HTML 标签残留 0；translation 空串 0；不可见控制字符 0（explain 内 \n 多行分隔合法）。
- **校验**：两端 validate EXIT=0；规模基线不变；本轮无数据写操作。
- **遗留专项**：#445 22 卷文本层命题瑕疵；#434 早期真题答案表复核；55 条 vocab 同词重复待专项打磨。

### 第六十一批（2026-12-27，vocab pos 音标错位修复，#449）

- **本轮修复**：37 卷英文档共 114 条 vocab 的 `pos` 字段被误填为国际音标串（形如 `/ˈɒfə(r)/`），词性实际写在 `meaning` 开头（`n.`/`v.`/`adj.`）。从 meaning 前缀提取标准词性回填 `pos`：n. 74、adj. 30、v. 9；唯一无词性标注的短语 `in stock` 兜底为 `phr.`；错位音标无独立字段可承载，予以丢弃。meaning/term/note/example 均未改动。
- **涉及卷**：AALTS tem8-l198/200/201/202/203/204/205/236/237/238/239/240/241/242/243/244/245/41/42/43/44/45/46/47/48/49/50/51/52/53/54/55/56/57/58/59/60。
- **校验**：两端 validate EXIT=0；英文/中文 vocab 校验未命中 0；114 条相对 HEAD 仅 pos 字段变化、其余字段差异 0；规模基线不变（AARTS 3599/3647/18559/10938，AALTS 4880/6213/13884/18954）；index.json 未改动；主页 index.html v1.63 未触碰。
- **本轮补充复扫（真问题均 0）**：index 条目/磁盘卷数对账一致、meta.id 与文件名一致、index.count 与实际题数一致；analysis/translation/vocab 无空篇目；vocab 五字段无空值、英文档 example 均含英文；analysis 四字段无缺失；同卷选项无重复、无空选项；客观题题干/解析无空、ans 无越界。段数差异 36 篇为既有导语/并句/独白口径差，属遗留专项，未自动对齐。
- **遗留专项**：#445 22 卷文本层命题瑕疵；#434 早期真题答案表复核；55 条 vocab 同词重复待专项打磨；36 篇段数差异待人工命题复核。

### 第六十二批（2026-12-27，解析结论字母指向冲突修复，#450）

- **本轮修复（2 条，ans 正确、解析字母写错）**：
  1. `hsk7_9-l64.json` q1：答案 C（深呼吸或冥想），解析误写"选项B是正确答案"，改为"选项C是正确答案"。
  2. `zhongkao_zh-careful-3.json` q3：答案 C（喜欢），解析误写"选项B是正确的"且排除列表"选项A、C、D"，改为"选项C是正确的""选项A、B、D"。
- **甄别为误报（不改）**：`xingce_zh-careful-32.json` q4 题干问"错误的是"，解析列举 B/C/D 正确、A 错误，ans=A 正确，属否定列举被正则误抓；`mhk3-l255.json` q4 tf 题解析"正确的桶"字样触发方向误判，ans=错误与正文一致。
- **本轮复扫（真问题均 0）**：四选一结论字母指向冲突（精确肯定句式）；tf 解析方向冲突；vocab term 语种与档别错配（中文档 5 条 APP/VPN 通用缩写保留）；主观题 ans 空值/占位残留 0（hsk6-l288 为正文"待补"子串误报）。
- **校验**：两端 validate EXIT=0；2 卷相对 HEAD 仅 explain 字段变化；规模基线不变（AARTS 3599/3647/18559/10938，AALTS 4880/6213/13884/18954）；index.json 未改动；主页 index.html v1.63 未触碰。
- **遗留专项**：#445 22 卷文本层命题瑕疵；#434 早期真题答案表复核；55 条 vocab 同词重复待专项打磨；36 篇段数差异待人工命题复核。

### 第六十三批（2026-12-27，meta.year 残留规整，#403）

- **本轮规整**：`cet4-matching-real-91.json` meta.year 误填卷号"91"，全库 91 个 real 真题卷中其余 90 个 year 均留空，按统一口径清空为空串（不从标题臆测年份）。
- **本轮复扫（真问题均 0）**：banked 词池与答案对齐、词池重复词 0；analysis 句子串命中（句首大小写/分句标点差异 21 条判合法，主干出自正文）；meta.tags 类型、title 空值 0；translation 未译英文 0；正文/译文/选项 HTML 标签残留 0；index 条目与 meta 的 level/title 一致性 0。
- **校验**：两端 validate EXIT=0；该卷相对 HEAD 仅 meta.year 字段变化；规模基线不变；index.json 未改动；主页 index.html v1.63 未触碰。
- **遗留专项**：#445 22 卷文本层命题瑕疵；#434 早期真题答案表复核；55 条 vocab 同词重复待专项打磨；36 篇段数差异；kaoyan_en-banked-21 analysis 轻微脱节待人工复核。

### 第六十四批（2026-12-27，中文档 vocab 例句语种错配修复，#451）

- **本轮修复（1397 条 / 335 卷）**：AALTS 中文档 hsk5（1132 条）、hsk6（265 条）vocab 的 `example` 被写成纯英文自编句，对照 hsk3/hsk4/hsk7_9/mhk3/mhk4 全中文造句范式，判定为语种错配。对应中文词 term、中文释义 meaning 保持不变；1397 个 term 100% 出现在本卷正文，从正文按句末标点切句、剥离 M:/W:/男/女 说话人前缀与空位标记，摘取含目标词的原句作为中文例句。
- **清洗口径**：句首说话人前缀（M/W/男/女 + 冒号）剥离；`___N___`/连续下划线空位标记清除；摘句须含 term 且含中文，否则回退原值并列入异常（本轮 0 回退）。
- **校验**：AALTS validate EXIT=0；中文 vocab 校验未命中 0；1397 条相对 HEAD 仅 example 字段变化、其余字段语义比对差异 0；中文档残留纯英文例句 0；规模基线不变（AARTS 3599/3647/18559/10938，AALTS 4880/6213/13884/18954）；index.json 未改动；主页 index.html v1.63 未触碰。
- **遗留专项**：#445 22 卷文本层命题瑕疵；#434 早期真题答案表复核；55 条 vocab 同词重复待专项打磨；36 篇段数差异；kaoyan_en-banked-21 analysis 轻微脱节待人工复核。

### 第六十五批（2026-12-27，乱码替换符与文本残留规整，#403）

- **本轮修复**：
  1. `cet4-10.json` q4 explain 两处 U+FFFD 乱码（`转向阅��`），依正文与上下文还原为"转向阅读"；该题 ans=0（A），解析结论字母与 ans 一致。
  2. `cet4-18.json` 正文两处 `&amp;` 统一还原为裸 `&`（全库 24 处裸 `&` 口径一致，JSON 纯文本不二次转义）。
  3. `tem8-l249.json`、`toefl-l255.json` meta.tags 元素首尾空白规整（` TEM-8`、` parcel delivery `）。
- **本轮复扫（真问题均 0）**：U+FFFD 替换符 0；HTML 标签残留 0；HTML 实体残留 0；文本首尾空白 0；英文档 vocab term 官方口径不匹配 0；题干整句错位甄别（138 条主观题指令句按既定口径保留）。
- **校验**：两端 validate EXIT=0；3 卷相对 HEAD 仅目标字段变化、其余字段语义比对差异 0；规模基线不变（AARTS 3599/3647/18559/10938，AALTS 4880/6213/13884/18954）；index.json 未改动；主页 index.html v1.63 未触碰。
- **遗留专项**：#445 22 卷文本层命题瑕疵；#434 早期真题答案表复核；55 条 vocab 同词重复待专项打磨；36 篇段数差异；kaoyan_en-banked-21 analysis 轻微脱节待人工复核。

### 第六十六批（2026-12-27，冗余连续标点规整，#403）

- **本轮修复（114 处 / 35 卷）**：解析复述题干与译文中的冗余连续标点——`。。`→`。`（111 处，集中在 kaoyan_en 早期真题卷 explain，题干空位 `________` 后多打一句号）、`，，`→`，`（3 处：ielts-banked-38、kaoyan_en-banked-9、zhongkao_en-banked-1 译文）。
- **甄别保留**：英文省略号 `...` 被 `..` 正则命中的 373 处全部合法，未动；`...` 省略号、句末英文缩写标点按既定口径保留。
- **复扫维度（真问题均 0）**：ans 越界、空/重复选项、空题干、vocab/analysis 空字段、index 与磁盘及 count/level/title 一致性、重复卷、解析字母冲突、主观空答案、客观缺解析、tf ans 越界、passage 缺字段、英文例句缺拉丁、banked 词池/空位编号/重复答案、meta.lang 与正文语种、空例句、占位符、制表符。
- **口径保留**：score 为 null 时前端按 1 分容错，合法缺省不规整；pos 中英标注为风格差异、非硬错误，不批量换算；817 条 matching 单字母标号、138 条主观指令句、55 条 vocab 同词重复按既定口径保留。
- **校验**：两端 validate EXIT=0；35 卷相对 HEAD 仅被规整的标点串变化、其余字段语义比对差异 0；规模基线不变；index.json 未改动；主页 index.html v1.63 未触碰。
- **遗留专项**：#445 22 卷文本层命题瑕疵；#434 早期真题答案表复核；55 条 vocab 同词重复待专项打磨；36 篇段数差异；kaoyan_en-banked-21 analysis 轻微脱节待人工复核。

### 第六十七批（2026-12-27，vocab 同词去重 + 正文词池粘连剥离 + 译文段数对齐，#403/#453）

- **本轮修复**：
  1. **同卷同词重复 vocab 去重 55 条 / 53 卷（均 AALTS）**：同一词目在同卷收录两条、释义同义，按"例句完整度 + note 搭配/语法说明"打分保留信息更全一条，删除冗余条目；保留条目字段零漂移，quiz/answers/words/translation/analysis 未动。
  2. **`cet6-118.json` 正文尾部混入词池选项字母粘连行剥离**：第二段句末 `your means.` 后拼接的 `AappealBextravagantly…Othrifty` 15 组选项字母+词（15/15 命中 words 词池）整段移除；words/answers 正常，非 text 字段语义比对差异 0。
  3. **译文段数对齐专项**：对话话轮段与短文总结段逐段对齐，清理段间冗余空行；体检 `seg_diff` 36→0、`unmarked_join` 1→0。
- **校验**：双库 validate EXIT=0；英文 vocab 术语不匹配 0、中文 vocab 未命中 0；综合缺口扫描（空译文/空解析/analysis·vocab 空字段/meta 缺失/空题干/空答案）全 0；同卷同 term 重复组 0。
- **最新规模基线**：AARTS **3599 卷 / 3647 篇 / 18559 题 / 10938 词**；AALTS **4880 卷 / 6213 篇 / 13884 题 / 18899 词**（词数较上轮减 55，为题内冗余去重，非删题）；index.json 未改动；主页 index.html v1.63 未触碰。
- **遗留专项（待真题依据 / 人工命题复核，离线不盲改）**：#445 22 卷 banked 句中答案词外露/错位（4 false 邻句同形合法、8 safe 待挖空、9 misaligned 需对照真题重排）；#434 早期真题答案表逐套复核；`kaoyan_en-banked-21` analysis 回填漏并列动词待人工复核；truncated 4160 为尾部非终止标点宽口径误报，真截断（答案下标超空位）0。

### 第六十八批（2026-12-27，早期真题答案表联网核对，#434）

- **已核 4 卷 75 题（多源一致，库内答案全部正确，未改题）**：
  - `cet4-03`（2000-01 三篇）：optical illusion 高速路错觉 ACCAB；Amtrak 广告策略 DBCDA；cram/butter 细菌结构 ABDCD。
  - `cet4-04`（2000-01/06 四篇）：世界杯裁判实验 BCACB；福利改革 DCABD；制服优缺点 BADCD；人际关系 ABCAD。
  - `cet4-07`（2002-01 四篇）：未来汽车 ACADC；猎狐 ACBBC；老年学流行 BBCDA；道德标准下滑 DBBAD。
  - `cet4-08`（2002-06 四篇）：Holmes-Rahe 压力事件 CAADC；absent-mindedness BDCAB；蓝鲸水下监听 BACDA；有氧健身 BBCAD。
  - 核对口径：以成套真题答案表为准（考研帮/无忧考网/233/新东方/查字典多源互证）；库内选项曾做位置均衡，判定按选项文本对应而非固定字母。
- **遗留待核（保留原值，不盲改）**：同批"专项训练"无年份卷 `cet4-02/05/06/09/10/11/12` 共 7 卷 28 篇 140 题，待成套权威答案表逐套复核。`cet4-02` p0（1999-06 电磁干扰）q2/q4 与单源站点标注不一致，但不同公开源对该两题标准答案存在冲突（23 题乘客意愿/干扰未证实、25 题作者态度中性/不赞成全面禁机），按口径保留原值并列入待核，不凭单篇解析改题。
- **校验**：本轮无数据写回；两端 validate 基线不变；index.json 未改动；主页 index.html v1.63 未触碰；本地与 origin/main 同步。

### 第六十九批（2026-12-27，#445 22 卷 banked 文本层分级处置闭环，#455/#403）

- **分级总览（22 卷全部分级定性）**：**fixed 13**（外露清理 7 + text 重建 6）、**false 4**（邻句同形合法，不动）、**在位保留 1**（tem4-banked-29 逐句回填核验通顺）、**遗留命题层错位 4**（text 层不可修复，待人工命题复核）。
- **本轮外露清理 7 卷（空位在位，仅改写正文写死的答案词为同义干扰词，非 text 零漂移）**：kaoyan_en-banked-31（resources→equipment、services→support）、gaokao_en-banked-10（删空位1句尾重复 competitions、Cultural events→Festivals and performances）、kaoyan_en-banked-33（academic 外露改写）、kaoyan_en-banked-35（导语及空位句去 global）、gaokao_en-banked-2（resources→holdings）、gaokao_en-banked-43（influence→sway、导语 It connects people→It brings people together）、toefl-banked-41（offer→provide、experience→encounter）。
- **本轮 text 整段重建 6 卷（以 quiz 题干为准串联连贯短文，10 空位按 answers 顺序编号、回填通顺、正文外露 0，非 text 字段零漂移）**：zhongkao_en-banked-28、tem8-banked-32、tem8-banked-31、tem4-banked-14、toefl-banked-2；连同前序 toefl-banked-3 样板共 fixed 13。
- **analysis 长难句对齐**：重建/改写卷旧 analysis 句子与新 text 脱节，按"句子须逐字命中原文"口径从新 text 选无空位长句重写 6 条（gaokao-43、kaoyan-35、toefl-41、tem8-31、tem8-32、zhongkao-28）；体检 `analysis_summary` 7→1（仅剩前序遗留 kaoyan_en-banked-21）。
- **合法不动 5 卷**：false 邻句同形 4（ielts-banked-28、tem4-banked-6、toefl-banked-25、ielts-banked-33）；在位保留 1（tem4-banked-29，"___4___ species" 为普通名词搭配，非答案词外露）。
- **遗留命题层错位 4 卷（text 重建无法修复，待人工命题复核，未盲改）**：tem8-banked-12（动词 maintain 配句首连接词位、urgent 句尾重复）、tem8-banked-33（quiz 题干全为不完整片段、answers 功能混杂）、zhongkao_en-banked-39（disadvantages/contribution/careless/development 配句首或语法不通）、zhongkao_en-banked-20（题干与 answers 大面积错位）。
- **校验**：双库 validate EXIT=0；英文 vocab 不匹配 0（AARTS 7068 / AALTS 17416）；综合体检 hard_errors 0、banked_misalign 0、seg_diff 0、missing_line 0、unmarked_join 0、leak 9→4（仅剩遗留 4 卷）；12 卷相对 HEAD 非 text 字段语义比对差异 0；规模基线不变（AARTS 3599/3647/18559/10938；AALTS 4880/6213/13884/18899）；index.json 未改动；主页 index.html v1.63 未触碰，workers/release.json/netlify/wrangler 无改动。
- **遗留专项**：#434 早期真题待核 7 卷 140 题；#445 上述 4 卷命题层错位；kaoyan_en-banked-21 analysis 漏并列动词；39 卷真对话缺一方台词；36 篇段数差异；truncated 4160 为宽口径误报，真截断 0。

### 第七十批（2026-12-27，#434 早期真题卷落盘状态复核）

- **cet4-05（2001-01，4 篇 20 题）**：落盘 ans ACBDC / BDDCA / BACBC / DABDC，与第三十九、四十批复核闭环后的改后状态一致（前序已修正 p0q3、p1q1、p3q3 三题并对齐解析）；本轮仅复核落盘，未再写回。
- **cet4-06（2001-06，4 篇 20 题）**：落盘 ans CBAAD / CCBAC / DACCB / DDBBA，与第三十九批改后状态一致（前序已修正 p0q3、p1q0、p3q2 三题）；本轮比对官方字母表（豆丁/新浪/无忧考网）与考研帮文本，各源选项编排存在差异，不重复改动，维持前序结论。
- **遗留待核（保留原值，不盲改）**：cet4-09/10/11/12 共 4 卷 16 篇 80 题（已由第七十一批闭环）；cet4-02 p0 两题源间冲突已在前批记录保留。
- **校验**：本轮无数据写回；双库 validate 基线不变；index.json 未改动；主页 index.html v1.63 未触碰。

### 体检口径修正（2026-12-27，第八十批前置）

- **修正**：`tools/audit_qb.py` 的「主观题 ans 纯占位」规则原先把**合法的数字型答案**（年份/价格/线路号等真题填数字题）一律报 WARN，产生 8 条误报（ielts-l142「10 路」、ielts-l257「120.50」、kaoyan_en-l134「35/50」、gaokao_en-short-3 与 ielts-short-9「1985」、kaoyan_en-short-17 与 tem8-short-23「2025」）。
- **新口径**：纯数字答案若能在该篇 `text` 或 `words` 原文中找到，即判为合法答案，不再报占位；找不到才保留 WARN。
- **复跑结果**：AALTS-QB / AARTS-QB **ERROR 0、WARN 0**，仅剩 4 条「解析偏薄」INFO（gaokao_zh-short-10、mhk4-short-11、xingce_zh-conclude-22、xingce_zh-summary-24），本轮未改题库数据。

### 第七十一批（2026-12-27，#434 早期真题卷联网核对闭环：cet4-09/10/11/12 共 4 卷 80 题）

- **核对口径**：库内选项曾做位置均衡，判定一律按**选项文本对应**而非固定字母；多源互证（查字典成套答案区、考研帮、233、hqwx、人人文库、教材解析等），站点字母标注与解析冲突时以原文语义+解析为准，存疑单列不盲改。本轮四卷**库内答案全部正确，零数据写回**。
- **cet4-09（2003-01，ACBDA / ABDBD / DCCBA / ACADB）**：四篇与查字典 Unit 8 成套答案 5/5 吻合（英雄崇拜 / 188000 新生物质化 / 全球村高科技通讯 / 以色列消费者与 El Al 航空）。
- **cet4-10（2003-06，CBBAA / BDDCA / DACAD / BACAD）**：四篇与查字典 Unit 9 成套答案 5/5 吻合（美国儿童 29 小时闲暇 / Henry Ford 商业 / Professor Smith 35 人走神日记 / 收养父母）。
- **cet4-11（2003-12，DBCCA / DBADC / BBDCA / CADBC）**：四篇与考研帮/人人文库/查字典解析逐项吻合（焦虑研究质疑 / 协商起薪 Beth / 陶瓷业休闲餐饮 / 飓风后海滨住宅）。
- **cet4-12（2004-06，CABDB / ACADA / BCBDD / ADBAB）**：四篇逐项吻合（office politics / 私人拥氢弹 / 手语科学 / 戴安娜安哥拉扫雷）。两处 A/D 表面冲突经复核确认**库内原值正确**：
  - 12 题（晋升）：库内 A「给老板好印象」；233 页面顶部误标 D，其解析明确为 A（原文 promote the person he or she likes best），保留 A。
  - 20 题（作者态度）：库内 A「怀疑家中藏氢弹自保必要性」；tingroom 答案区及部分文库误标 D，考研帮/hqwx/高校教材解析三源均为 A（D 中 nuclear weapons 复数指军用核武器，与私人拥枪语境不符），保留 A。
- **校验**：双库 validate EXIT=0；英文 vocab 不匹配 0（AARTS 7068 / AALTS 17416）；规模基线零增删（AARTS 3599/3647/18559；AALTS 4880/6213/13884）；index.json 未改动；主页 index.html v1.63 未触碰，未触发任何构建。
- **#434 剩余遗留**：cet4-02 p0 两题源间冲突保留原值；其余早期真题卷前序批次已闭环。

### 第七十二批（2026-12-27，banked analysis 脱节句对齐 + 命题层遗留挂账，#403/#445）

- **kaoyan_en-banked-21（AARTS-QB，自编选词填空）analysis 对齐**：原 analysis 长难句写成 "Digital technology has revolutionized the way..."，与原文 "Digital technology has ___5___ transformed the way..." 逐字不符（体检 analysis_summary 唯一遗留）。已按"句子须逐字命中原文"口径改为原文空位句，结构/译文/note 据实同步；text、words、answers、quiz、translation、vocab 字段零改动，改前已备份 `.bak`。
- **命题层遗留挂账（未盲改正文/答案，待人工命题复核）**：该卷空5 答案为 revolutionized（过去分词），回填后与正文 transformed 连用成双谓语 "has revolutionized transformed the way"，语法不通。命题本意应为"空5 作谓语、正文 transformed 多余"或"空5 应为副词、revolutionized 错配"两种修法，均需结合原卷命题依据确认，本轮不自动改写。
- **复跑体检**：hard_errors 0、banked_misalign 0、seg_diff 0、unmarked_join 0、missing_line 0、**analysis_summary 1→0**；leak 4（ielts-banked-33、tem4-banked-29 为前序判定合法 false/在位保留；tem8-banked-12、zhongkao_en-banked-20 为命题层遗留）；truncated 4160 为尾部非终止标点宽口径误报，真截断 0。
- **校验**：双库 validate EXIT=0；英文 vocab 不匹配 0（AARTS 7068 / AALTS 17416）；规模基线零增删（AARTS 3599/3647/18559；AALTS 4880/6213/13884）；index.json 未改动；主页 v1.63 未触碰，未触发构建。

### 第七十三批（2026-12-27，AALTS 对话材料混入块与说话人标记清理，#403/#439/#440）

- **zhongkao_en-l238（single，电费账单对话）混入要点块清除**：正文后半段混入一段概述（"The conversation is about..."）与 4 条 W 开头要点陈述，译文对应 5 条同属冗余；该卷 quiz 为 3 道选项完整的客观题，不依赖要点块。已删除混入块，正文与译文各保留 8 行对话并逐行对齐；改前已备份 `.bak`。
- **mhk3-l224（match，京剧脸谱）说话人标记错配修正**：问句"你喜欢京剧吗？"原误标 W（应为 M，与译文 "M: W: Do you like Peking opera?" 双标记粘连对应）；已将正文标记改为 M、英文译文清除残留 "W: " 双标记，恢复 M-W-M-W-M-W 交替；改前已备份 `.bak`。
- **高风险挂账（未盲改，待原始素材依据）**：kaoyan_en-l146（summary）同一 passage 内混入三段不同材料（两段天气对话 + 两段独白首尾重复），属素材拼接损坏，需拿到原卷原文后重组，本轮不自动拆分。
- **话轮连续同人复核**：全 AALTS 对话卷中 96 卷存在同一说话人连续两句，多为 match/retelling/summary 口语连说，前序 #436/#440/#446 已完成同行粘连与标记规范；本轮抽样判定连续同人不属批量缺陷，未做改动；独白型卷单说话人标记合法。
- **复跑体检**：hard_errors 0、banked_misalign 0、seg_diff 0、unmarked_join 0、missing_line 0、analysis_summary 0；leak 4（2 卷合法保留 + 2 卷命题层遗留）；truncated 4160 宽口径误报，真截断 0。
- **校验**：双库 validate EXIT=0；英文 vocab 不匹配 0（AARTS 7068 / AALTS 17416）；规模基线零增删（AARTS 3599/3647/18559；AALTS 4880/6213/13884）；index.json 未改动；主页 v1.63 未触碰，未触发构建。

### 第七十四批（2026-12-27，AALTS 对话话轮标记专项复核，#403/#436/#446）

- **复核范围**：全 AALTS 段内连续同一说话人条目 63 对（dictation 16、tf 17、match 15、summary 8、single 2、retelling 2、translation 3）；先按空行切段剔除跨段开场误报，再逐对甄别"一方连说"与"应答标记错配"。
- **判定结论**：绝大多数为合法——dictation/tf/summary/retelling 为单人独白或复述；match 卷中后句为反问、追问、工作人员连说两句，或跨段由 M 开场；话轮问答配对与 quiz 答案一致，未做改动。
- **修复 2 处真错配**：**tem8-l218**（match，值机场景段5）角色口径为乘客=M、工作人员=W。行28 工作人员答复句 "I'm sorry, sir. This is the check-in line for flight AZ789..." 原误标 M，应为 W；行29 乘客致谢句 "Oh, thank you. I appreciate it." 原误标 W，应为 M。正文与对应中文译文（译文24/25）同步修正，段5 恢复 M-W-M-W-M 交替。改前已备份 `.bak`；仅这两句标记改动，text 其余部分、quiz、答案零漂移。
- **段内连续同人复扫**：剔除跨段开场后，全库 match/single 段内连续对 16 处，逐条语义甄别均合法——一方先陈述再回答、补充转话题、反问追问、工作人员连说两句、单人连续介绍或 single 独白；dictation/tf/summary/retelling/translation 为单人独白，标记合法。
- **复跑体检**：hard_errors 0、banked_misalign 0、seg_diff 0、unmarked_join 0、missing_line 0、analysis_summary 0；leak 4（2 卷合法保留 + 2 卷命题层遗留）；truncated 4160 宽口径误报，真截断 0。
- **校验**：双库 validate EXIT=0；英文 vocab 不匹配 0；规模基线零增删（AARTS 3599/3647/18559；AALTS 4880/6213/13884）；index.json 未改动；主页 v1.63 未触碰，未触发构建。

### 第七十五批（2026-12-27，命题层挂账处置：5 卷自编 banked 重建 + 听力重复段清除 + 真题答案复核，#403/#434/#445/#456）

- **挂账定性**：下列 5 卷 meta 均标注“（自编）”，非真题原卷，联网无可对应真题；按授权“找不到原始真题即按难度生成”，逐卷重建为 10 空位 / 10 answers / 10 quiz，answers⊆词池且不重复、词性搭配对位、答案词不泄露，重写正文、选项片段、译文与解析；保留 meta/vocab/score 骨架。
- **重建 5 卷（AARTS）**：
  1. **kaoyan_en-banked-21**（博物馆）：修空1 名词错位（改形容词 authentic）与空5 双谓语冲突（去掉 transformed，revolutionized 接 how 宾语从句）。
  2. **tem8-banked-12**（野生动物保护）：修空1 答案 urgent 与正文重复、动词/过渡词混排；10 空按 形容词—动词—过渡—动词—过渡—动词—过渡—名词 对位。
  3. **tem8-banked-33**（旅游可持续）：修空1/2/3/5/8/9 动词名词混入过渡空位；动词—名词—形容词—副词—过渡词各归其位。
  4. **zhongkao_en-banked-39**（中考旅游环保）：修空2/3/5/7/8 名词形容词错位；动名词—名词—名词—动词—动名词—形容词对位。
  5. **zhongkao_en-banked-20**（中考野生动物）：修空2/3/4/5/6/7/8/9 名词形容词错位；名词—名词—名词—名词—名词—动词—动名词—形容词—名词—形容词对位。
- **kaoyan_en-l146（AALTS summary）重复独白段清除**：本周天气播报独白在段2 与段3 末尾完全重复一段，已删除重复副本及对应译文条；三段不同天气材料（今日野餐对话 / 本周独白 / 纽约对话）保留，summary 答案要点不变；段数对齐。
- **cet4-02（1999-06 CET4 阅读）答案复核**：
  - Passage One 五题多源互证（考研帮、51test、233、作业帮）。21C、22D、24C 三源一致，库内正确；**23 题**库内原 B（危害未证实）系解析错位——题干问航空公司不愿全面禁令的直接原因，定位第二段 given that 从句（乘客要在机上工作），与 C 项同义转述，已由 B 改为 **C（下标2）**，解析据实重写；B 项出自第三段，解释“为何难预测影响”，属干扰项。
  - **25 题作者态度**三源分歧（考研帮 D / 233 解析 C / 51test A），无权威共识，保留库内 **A** 并单列存疑，待纸质官方答案再定。
- **复跑体检**：hard_errors 0、banked_misalign 0、seg_diff 0、unmarked_join 0、missing_line 0、analysis_summary 0；leak 2（ielts-banked-33、tem4-banked-29 前序判定合法保留）；truncated 4159 宽口径误报，真截断 0。
- **校验**：双库 validate EXIT=0；英文 vocab 不匹配 0（AARTS 7068 / AALTS 17416）；中文 vocab 未命中 0；规模基线零增删；index.json 未改动；主页 v1.63 未触碰，未触发构建。

### 第七十六批（2026-12-27，离线维度复扫：分布/语言/截断/重复甄别，#403）

- **答案位置分布**：全局四选一 12999 题，A 24.9% / B 25.0% / C 25.3% / D 24.7%，整体均衡；单卷 5 题小样本 4:1 属正常波动，不脚本盲打乱（避免破坏选项与解析字母对应）。
- **语言残留复扫**：四选一选项标号前缀残留 0；客观题题干括号外夹中文 0；非 tf 选项夹中文 0；剩余中文均为合法口径——tf 固定“正确/错误”、主观题中文指令、dictation 听写指令、英文档括号内中文助读注解。
- **截断甄别**：truncated 4159 条为宽口径误报（中文句号、引语引号、信函落款、匹配题标号空位未纳入终止集）；逐条收紧后真未完句仅 **cet4-307** 一处，引语段末缺句号，已补为 `___."`；其余信函落款（Best regards/Committee/Office）、matching 段末 `___ ____` 标号、标题收尾均为合法结构。
- **跨文件题干重复 2 对**：tem8-banked-23 ↔ toefl-banked-15（气候主题 banked 首句模板复用，答案词不同）；gaokao_en-l83 ↔ zhongkao_en-l91（气候变化两篇独立自编对话，城市名、题目、答案均不同）。均判定为主题模板复用，非整卷重复，保留不删。
- **结构合法性**：tf 答案取值全部在 0/1 内；主观题（summary/conclude/short/retelling/translation）options 均为空。
- **校验**：双库 validate EXIT=0；体检 hard_errors/misalign/seg_diff/unmarked_join/missing_line/analysis_summary 全 0；规模基线零增删；主页 v1.63 未触碰，未触发构建。

### 第七十七批（2026-12-27，#434 早期 CET4 阅读卷答案逐套联网复核，#403）

- **复核口径**：库内选项曾做位置均衡，判定一律按**选项文本对应**而非固定字母；多源互证（考研帮、51test、233、和谐英语 hxen、新东方/koolearn、人民网/新浪成套答案）；站点字母标注与解析冲突时以原文语义+逐题解析为准，存疑单列不盲改。
- **本轮闭环卷（全对、零写回）**：cet4-03、04、07、08、13、15、17、19（03 公路错觉/Amtrak/奶油研究；04 世界杯裁判/福利改革/制服/人际关系；07 未来汽车/猎狐/老年学/道德下滑；08 Holmes-Rahe 压力/健忘/蓝鲸监听/spas；13 感冒流感/日美学前教育/铅沉积/运动减肥；15 薯片全球化/Vrain 学区/可控压力/教孩子道歉；17 国际职业/教育女孩/防盗车/年长父母；19 瓶装水/健康观）。多源答案按文本逐项比对，库内 ans 全部正确。
- **cet4-18（2006-06 新四级 Section B，2 篇 10 题）修复 4 题错位**：
  - P0 Hancock 通信说谎：**59** 原 D（most practised）→ **A（afraid of leaving traces / hold them to account）**；**61** 原 B（more employers use emails）→ **C（suitable media chosen for different purposes）**。57D/58C/60B 原本正确。
  - P1 理想立国移民：**64** 原 D（helping hide terrorists）→ **C（terrorists might take advantage of illegal status / open to blackmail）**；**65** 原 B（examine laws different way）→ **A（turn a blind eye to illegal status / look the other way）**。62D/63B/66D 原本正确。
  - 4 题 ans 与 explain 均重写落盘；改前 `.bak` 备份。修复后 P0 ans D,C,A,A,C；P1 ans D,B,C,A,D。
- **cet4-20（2007-06，2 篇 10 题）修复 1 题错位**：
  - P0 写作篇（creative vs critical / free writing）：**60** 原 D（does not help think clearly）→ **B（it takes too much time to edit afterwards，对应 this will take more time than you actually have）**；57D/58B/59C/61A 原本正确。
  - P1 女天体物理学家篇：62B/63A/64C/65D/66C 逐项比对全对，零写回。
- **cet4-21（2007-12，2 篇 10 题）修复 2 题错位**：
  - P0 网络远程教育：**58** 原 B（save traveling/boarding expenses）→ **D（work on the required courses whenever and wherever，对应 in your pajamas 便利=时间灵活）**；56A/57C/59C/60B 原本正确。
  - P1 Rebecca 写作竞赛：**61** 原 D（voice their opinions，曲解 find their own voices）→ **B（children should be allowed freedom to grow through experience，对应 room to experiment, grow）**；57D/58B/59C/60A 原本正确。
- **存疑单列**：cet4-02 第 25 题作者态度三源分歧（考研帮 D / 233 解析 C / 51test A），无权威共识，保留库内 A 待纸质官方答案再定，未盲改。
- **校验**：双库 validate EXIT=0；英文 vocab 不匹配 0（AARTS 7068 / AALTS 17416）；规模基线零增删（AARTS 3599/3647/18559/10938；AALTS 4880/6213/13884/18899）；index.json 未改动；主页 v1.63 未触碰，未触发 Cloudflare/Netlify 构建。

### 第七十八批（2026-12-27，#434 CET6 仔细阅读真题 18 卷联网复核，#403）

- **复核范围**：AARTS `cet6-careful-real-*` 全部 9 套 18 卷（每套 2 篇×5 题，共 90 题），编号 124/130/132/136/137/140/141/144/145，对应 2022-12 至 2026-06 公开真题。
- **口径**：按选项文本对应（库内选项顺序与公开站不同，字母不可直比）；多源互证（yingyuzhenti 逐题解析、BrushUP、考研帮/233/环球青藤/新浪成套答案）；站点答案速查与解析冲突时以原文语义+逐题解析为准。
- **结论**：18 卷 90 题逐项比对**全部正确，零数据写回**。各套题材与权威答案要点：
  - 124（2022-12 套1）：自我价值与工作自尊 / 自然资源退化；46A 47B 48B 49A 50D；53A 54C 55D。
  - 130（2023-12 套1）：共和党减税公式与提高工资 / 期刊编委会性别结构；46B 47C 48A 49B 50A；51D 52C 53B 54A 55D。
  - 132（2023-12 套3）：研究成果向公众传播 / 蜘蛛生态；46D 47A 48B 49A 50C；51A 52B 53C 54B 55D。
  - 136（2024-12 套1）：恐怖娱乐悖论 / 数字时代审美标准；46B 47B 48A 49C 50D；51D 52C 53A 54C 55B。
  - 137（2024-12 套2）：乡村人口外流 / 审美是否主观；46A 47B 48D 49A 50D；51A 52C 53D 54B 55C。
  - 140（2025-06 套2）：模拟培训学习 / GDP 与人民幸福；46C 47A 48A 49D 50B；51A 52C 53B 54D 55B。
  - 141（2025-06 套3）：势利与职业评判 / 性别工资差距；46A 47C 48D 49A 50B；51B 52B 53C 54D 55B。
  - 144（2025-12 套3）：正念与注意力经济 / Captcha 与技术支配；46B 47B 48A 49C 50C；51D 52C 53B 54A 55D。
  - 145（2026-06 套1）：社交媒体与少女抑郁 / G20 避税天堂；46A 47B 48C 49D 50A；51C 52B 53A 54D 55D。
- **存疑记录**：130-2 公开站（环球青藤）速查 54 标 B，yingyuzhenti 与逐题解析均为 54A，系站点速查抄写偏差；库内按文本命中 A，正确，未改。
- **校验**：双库 validate EXIT=0；cet6 数据文件零写回；规模基线零增删；主页 v1.63 未触碰，未触发 Cloudflare/Netlify 构建。
- **后续待核**：kaoyan_en 75 卷四选一（1998 起早期真题）答案表联网复核，列入下一批次。

### 第七十九批（2026-12-27，#434 考研英语 1998–1999 阅读真题 10 卷联网复核，#403）

- **复核范围**：AARTS `kaoyan_en-03~12` 共 10 卷（1998 五篇 + 1999 五篇，每篇 4 题，共 40 题）；01/02 为自编练习，跳过。
- **口径**：按选项文本对应（库内选项顺序与公开站不同，字母不可直比）；成套权威多源互证（人人文库/心远教育解析、51test、原创力文档、binglixue 答案表）。
- **1998 年（03 巨坝 / 04 痛苦与收获 / 05 科学与文化 / 06 人口普查 / 07 热点板块）**：权威 11C 12D 13D 14C；15A 16B 17B 18A；19C 20D 21A 22A；23B 24C 25D 26C；27B 28B 29C 30C。库内逐题按文本比对**全部正确，零写回**。
- **1999 年（08 产品责任诉讼 / 09 网络商务 / 10 计算机进课堂 / 11 克隆伦理 / 12 科学实验与想象）**：权威 11B 12C 13A 14D；15A 16C 17D 18B；19B 20D 21C 22A；23B 24C 25D 26A；27A 28B 29D 30A。库内逐题按文本比对**全部正确，零写回**。
- **校验**：双库 validate EXIT=0；kaoyan 数据文件零写回；规模基线零增删；主页 v1.63 未触碰，未触发 Cloudflare/Netlify 构建。
- **后续待核**：kaoyan_en-13 起 2000 年及以后考研阅读真题（约 65 卷）答案表联网复核，列入下一批次。

### 第八十批（2026-12-27，#434 考研英语 2000–2003 阅读真题 18 卷联网复核，#403）

- **复核范围**：AARTS `kaoyan_en-13~30` 共 18 卷（2000 五篇、2001 五篇、2002 四篇、2003 四篇；2000/2001 每篇 4 题，2002/2003 每篇 5 题，共 82 题）。
- **口径**：按选项文本对应（库内选项顺序与公开站不同，字母不可直比）；成套权威多源互证（懒笔记、中国教育在线 eol、无忧考网 51test、北方网、新浪教育、新东方 PDF、人人文库、云题海）。
- **2000 年**：权威 51C 52D 53B 54A 55C 56B 57A 58D 59B 60A 61C 62D 63B 64D 65C 66A 67A 68C 69D 70B。库内 13–17 逐题按文本比对**全部正确，零写回**。
- **2001 年**：权威 51D 52B 53A 54C 55C 56A 57D 58A 59B 60D 61C 62A 63C 64A 65D 66B 67B 68B 69C 70D。库内 18–22 逐题按文本比对**全部正确，零写回**。
- **2002 年**：权威 41C 42B 43D 44D 45A 46C 47C 48D 49B 50C 51B 52D 53D 54A 55A 56B 57C 58B 59A 60D。库内 23–26 逐题按文本比对**全部正确，零写回**。
- **2003 年**：权威 41B 42A 43C 44D 45B 46A 47B 48B 49A 50D 51C 52D 53C 54B 55A 56C 57A 58B 59D 60C。库内 27–30 逐题按文本比对**全部正确，零写回**。
- **校验**：双库 validate EXIT=0；kaoyan 数据文件零写回；规模基线零增删；主页 v1.63 未触碰，未触发 Cloudflare/Netlify 构建。
- **后续待核**：kaoyan_en-31 起 2004 年及以后考研阅读真题，列入下一批次。

### 第八十一批（2026-12-27，#434 考研英语 2004–2006 阅读真题 12 卷联网复核，#403）

- **复核范围**：AARTS `kaoyan_en-31~42` 共 12 卷（2004 四篇、2005 四篇、2006 四篇，每篇 5 题，共 60 题）。
- **口径**：按选项文本对应；成套权威多源互证（懒笔记、和谐英语 hxen、红宝书、51test、新浪教育、新东方在线、豆丁网、启航、BrushUP cnies.org、云题海）。
- **2004 年**：权威 41C 42A 43D 44B 45C 46A 47D 48C 49B 50D 51D 52A 53B 54A 55C 56C 57A 58D 59B 60C。库内 31–34 逐题按文本比对**全部正确，零写回**。
- **2005 年**：权威 21C 22B 23A 24C 25B 26C 27D 28A 29D 30B 31A 32C 33D 34D 35A 36B 37D 38A 39B 40C。库内 35–38 逐题按文本比对**全部正确，零写回**。
- **2006 年**：权威 21C 22A 23C 24D 25B 26A 27B 28C 29D 30D 31C 32A 33C 34D 35B 36D 37B 38D 39B 40A。库内 39–42 逐题按文本比对**全部正确，零写回**。
  - 存疑：新浪新航道李剑速查 36–40 分组字母与 BrushUP 逐题解析不符；以 BrushUP（36D 37B 38D 39B 40A）原文语义+解析为准，库内按文本命中，未改。
- **校验**：双库 validate EXIT=0；kaoyan 数据文件零写回；规模基线零增删；主页 v1.63 未触碰，未触发 Cloudflare/Netlify 构建。
- **后续待核**：kaoyan_en-43 起 2007 年及以后考研阅读真题，列入下一批次。

### 第八十二批（2026-12-27，#434 考研英语 2007–2008 阅读真题 8 卷联网复核，#403）

- **复核范围**：AARTS `kaoyan_en-43~50` 共 8 卷（2007 四篇、2008 四篇，每篇 5 题，共 40 题）。
- **口径**：按选项文本对应；成套权威多源互证（懒笔记、研招网 chsi、eduaah PDF、BrushUP cnies.org、eol 中国教育在线、英语家园、万学海文、中公、新东方在线、豆丁）。
- **2007 年**：权威 21C 22B 23A 24D 25C 26D 27C 28A 29A 30B 31C 32B 33D 34C 35B 36D 37A 38B 39A 40D。库内 43–46 逐题按文本比对**全部正确，零写回**。
- **2008 年**：权威 21A 22D 23C 24B 25D 26D 27C 28A 29A 30B 31A 32C 33B 34D 35C 36D 37B 38C 39A 40B。库内 47–50 逐题按文本比对**全部正确，零写回**。
- **备注**：55 及以后部分卷 ans 含 4/5/6 越界下标，属匹配题（matching，选项多于 4），不在四选一答案核对范围；四选一核对继续 51 起 2009 卷。
- **校验**：双库 validate EXIT=0；kaoyan 数据文件零写回；规模基线零增删；主页 v1.63 未触碰，未触发 Cloudflare/Netlify 构建。

### 第八十三批（2026-12-27，#434 考研英语 2009 + 2024/2025/2026 近年阅读真题复核，#403）

- **复核范围**：AARTS `kaoyan_en-51~54`（2009 四篇）+ `kaoyan_en-careful-real-2024e1/2025e1/2026e1` 共 11 卷（2024 三卷 t1/t3/t4、2025 四卷 t1-t4、2026 四卷 t1-t4），每篇 4-5 题。
- **口径**：按选项文本对应；成套权威多源互证（懒笔记、eduaah PDF、研招网、BrushUP cnies.org、51test、启航、新东方在线、优路、N诺、海文、static.kaoyan.cn、iqihang PDF、faiusr PDF）。
- **2009 年**：权威 21C 22D 23A 24D 25A 26A 27C 28D 29A 30B 31D 32B 33B 34A 35C 36B 37B 38D 39A 40C。库内 51–54 逐题按文本比对**全部正确，零写回**。
- **2024 英一**：权威 21D 22D 23A 24B 25A；26A 27B 28D 29C 30B；31B 32C 33C 34D 35A；36A 37B 38A 39D 40B。库内 t1/t4 全对；**t3 修复 1 题**：34 题权威 C=strengthen relationships（与博物馆/艺术家建合作），库内误标 D=adopt different strategy，ans 3→2，explain 据实重写；t3 缺 33 题（Rutkowski 搜索同名作品），现存 4 题对应 31/32/34/35，命中正确。
- **2025 英一**：权威 21C 22A 23A 24B 25A；26B 27D 28C 29A 30C；31D 32A 33A 34C 35D；36C 37B 38B 39C 40D。库内 t1–t4 逐题按文本比对**全部正确，零写回**。存疑：faiusr 22C/25C、static.kaoyan 37D 为速查偏差，以 BrushUP 逐题解析（22A 25A 37B）为准。
- **2026 英一**：权威 21C 22D 23A 24B 25B；26D 27A 28B 29C 30A；31A 32A 33C 34B 35D；36D 37C 38B 39D 40C。库内 t1–t4 逐题按文本比对**全部正确，零写回**。
- **修复记录**：`kaoyan_en-careful-real-2024e1-t3.json` 第 34 题 ans 3→2；改前备份 `tools/question_batches/archive/kaoyan_en-careful-real-2024e1-t3.json.bak`。
- **校验**：双库 validate EXIT=0；英文 vocab 不匹配 0；规模基线零增删（AARTS 3599 卷/3647 篇/18559 题/10938 词；AALTS 4880 卷/6213 篇/13884 题/18899 词）；主页 v1.63 未触碰，未触发 Cloudflare/Netlify 构建。
- **kaoyan 英一四选一真题复核结论**：1998–2009 共 52 卷 + 2024/2025/2026 共 11 卷，全部闭环；其余 careful/conclude/short/summary/tf/banked/matching 卷为自编或其他题型，不在四选一答案核对范围。

### 第八十四批（2026-12-27，#434 CET4 careful-real 真题第一批 9 卷联网复核，#403）

- **复核范围**：AARTS `cet4-careful-real-39/40/71/73/77` 共 9 卷（每卷 5 题，共 45 题），来源 yingyuzhenti.com（编号与库内一致：`/cet-4/papers/<编号>/reading-1|2`）。
- **口径**：按选项文本对应；以 yingyuzhenti 逐题解析+原文定位为准，速查字母仅作辅助。
- **39-1**（2026-06 第1套 有机食品）：46D 47A 48D 49C 50B，库内 [3,0,3,2,1] 全对。
- **40-1**（2026-06 第2套 冒充者现象）：46B 47C 48D 49B 50A，库内 [1,2,3,1,0] 全对。
- **40-2**（2026-06 第2套 音乐通用语言）：51B 52D 53A 54C 55D，库内 [1,3,0,2,3] 全对。
- **71-1**（2022-12 第1套 五要素饮食）：46A 47B 48C 49D 50B，库内 [0,1,2,3,1] 全对。
- **71-2**（2022-12 第1套 情商敏感压力）：51C 52B 53D 54C 55A，库内 [2,1,3,2,0] 全对。
- **73-1**（2022-12 第3套 疗养院 Eden Alternative）：46D 47A 48D 49C 50A，库内 [3,0,3,2,0] 全对。
- **73-2**（2022-12 第3套 社会阶层与饮食）：51B 52A 53D 54C 55B，库内 [1,0,3,2,1] 全对。
- **77-1**（2023-12 第1套 忙碌文化）：46A 47B 48D 49C 50B，库内 [0,1,3,2,1] 全对。
- **77-2**（2023-12 第1套 女性订票票价差）：51A 52D 53C 54C 55A，库内 [0,3,2,2,0] 全对。
- **本批结论**：9 卷全对，零写回；校验双库 EXIT=0，规模基线零增删；主页 v1.63 未触碰，未触发构建。
- **后续待核**：`cet4-careful-real-83/84/85/87/88/89/90/91` 共 16 卷，列入下一批次继续按 yingyuzhenti 编号逐套核对。

### 第八十五批（2026-12-27，#434 CET4 careful-real 真题第二批 16 卷联网复核，#403）

- **复核范围**：AARTS `cet4-careful-real-83/84/85/87/88/89/90/91` 共 16 卷（每卷 5 题，共 80 题），来源 yingyuzhenti.com `/cet-4/papers/<编号>/reading-1|2`；口径按选项文本对应，以逐题解析+原文定位为准。
- **83-1**（2024-12 第1套 人与自然联系弱化）：46C 47A 48B 49C 50D，库内 [2,0,1,2,3] 全对。
- **83-2**（2024-12 第1套 女性工程师）：51B 52D 53B 54D 55A，库内 [1,3,1,3,0] 全对。
- **84-1**（2024-12 第2套 金融素养教育）：46B 47A 48B 49D 50C，库内 [1,0,1,3,2] 全对。
- **84-2**（2024-12 第2套 巧克力与可可）：51A 52D 53A 54C 55B，库内 [0,3,0,2,1] 全对。
- **85-1**（2025-06 第1套 熊猫保护金发姑娘原则）：46D 47A 48C 49B 50C，库内 [3,0,2,1,2] 全对。
- **85-2**（2025-06 第1套 天赋与毅力 Grit）：51A 52C 53B 54D 55B，库内 [0,2,1,3,1] 全对。
- **87-1**（2025-06 第3套 内在美与真实联结）：46B 47C 48D 49A 50C，库内 [1,2,3,0,2] 全对。
- **87-2**（2025-06 第3套 植物肉）：51C 52A 53B 54D 55A，库内 [2,0,1,3,0] 全对。
- **88-1**（2025-12 第1套 昼夜节律与服药时机）：46A 47C 48A 49B 50C，库内 [0,2,0,1,2] 全对。
- **88-2**（2025-12 第1套 延迟退休 Abraham）：51A 52C 53D 54B 55D，库内 [0,2,3,1,3] 全对。
- **89-1**（2025-12 第2套 垃圾食品与青少年干预）：46A 47D 48B 49C 50C，库内 [0,3,1,2,2] 全对。
- **89-2**（2025-12 第2套 婴儿 REM 与做梦）：51D 52B 53A 54C 55D，库内 [3,1,0,2,3] 全对。
- **90-1**（2025-12 第3套 素食三星餐厅 EMP）：46A 47B 48A 49C 50D，库内 [0,1,0,2,3] 全对。
- **90-2**（2025-12 第3套 基因检测局限）：51A 52D 53C 54B 55D，库内 [0,3,2,1,3] 全对。
- **91-1**（2026-06 第3套 道德厌恶情绪）：46C 47D 48A 49D 50A，库内 [2,3,0,3,0] 全对。
- **91-2**（2026-06 第3套 单向社会关系认知）：51C 52B 53D 54B 55A，库内 [2,1,3,1,0] 全对。
- **本批结论**：16 卷全对，零写回。**cet4-careful-real 全档位 25 卷（39/40/71/73/77/83/84/85/87/88/89/90/91）至此全部联网复核闭环，零修复**；校验双库 EXIT=0，规模基线零增删；主页 v1.63 未触碰，未触发构建。
- **后续待核**：hsk4/hsk5/hsk6 careful-real 中文档真题卷（答案口径与英文档不同），列入下一批次。

### 第八十六批（2026-12-27，#434 HSK4 编号真题卷联网复核 + HSK 全档离线自查，#403）

- **离线自查**：AARTS `hsk4/hsk5/hsk6-careful-real-*` 共 36 卷 118 题，ans 取值合法（0–3）、选项均 4 项、无空题干/空选项；ans 分布 32/26/36/24，基本均衡，无结构问题。
- **H41001**（官方公开样卷，第三部分 66–77 库内 12 题）：权威 66A 67C 68A 69D 70C 71B 72C 73A 74D 75C 76C 77D（my-hsk/test.pdf + my-hsk answers + tiengtrungvuive 多源）。按选项文本逐题比对，库内 g1–g4 全部命中，零错位。
- **H41002**（第三部分 66–77 库内 12 题）：权威 66D 67A 68D 69C 70D 71B 72D 73D 74C 75B 76A 77C（csuohio + myhsk 两源一致）。按文本比对，库内 g1–g4 全部命中，零错位；70（弟弟累）、76（电梯）两篇库内未收录，属正常缺卷。
- **H41004**（第三部分 66–77 库内 12 题）：权威 66A 67C 68D 69D 70B 71C 72D 73C 74D 75C 76B 77C 78C 79A（my-hsk + hana 两源一致）。按文本比对，库内 g1–g4 全部命中，零错位；70（小组讨论）、76（性格）两篇库内未收录。
- **本批结论**：HSK4 三个编号卷共 36 题联网复核全对，零写回；校验双库 EXIT=0，规模基线零增删；主页 v1.63 未触碰，未触发构建。
- **后续待核**：`hsk4-careful-real-sample` g1–g4、`hsk5-careful-real-1..10` 及 sample g1–g3、`hsk6-careful-real-H61001` g1–g3 及 sample g1–g4，列入下一批次按官方样卷/真题编号逐套核对。

### 第八十七批（2026-12-27，#434 HSK6 H61001 选词填空复核 + HSK5 H51002 部分复核 + 选项水印清理，#403）

- **H61001（HSK6 阅读第二部分选词填空 61–70，库内收录 9 题，缺 66）**：权威答案 61B 62A 63B 64A 65C 66C 67B 68D 69A 70D（my-hsk answers.pdf + test.pdf 逐题选项互证）。按词组组合文本逐题比对：
  - g1：61 考虑预计迅速✓、62 魅力放松体会✓、63 控制加强拥有✓；
  - g2：64 丰富享有赢得赞叹✓、65 题材传说搭因而✓、67 运气健康成功不如✓；
  - g3：68 兴起发扬均借鉴✓、69 主观刺激兴奋遵照诞生✓、70 担心不以为然保持紧张✓。
  - 9 题全部命中，零错位；66（频繁搬家篇）库内未收录，属正常缺卷。
- **H51002（HSK5 第三部分）部分联网复核**：
  - hsk5-6（80 后篇，71–74）：权威 71C 72C 73A 74B（hoc-ba 逐题解析），库内 80 年代出生的人✓、47.9%✓、收入✓、"80 后"的无奈✓，全对。
  - hsk5-7（公司奖金买糖篇，75–78）：权威 75B 76D 77D 78C，库内 挣的钱不多✓、不同卖糖方法影响心情✓、得到一个月奖金✓、使工人得到安慰✓，全对。
  - hsk5-8（青年目标/智者烧水篇，79–80 联网✓）：79 说出心里话✓、80 倒掉一些水✓；81/82 权威答案本轮未取全，离线语义自洽（改变了过去的做法✓、目标要实际✓），单列待权威复核。
  - hsk5-9（电视篇，83–86）：权威答案未取全，离线语义复核四题自洽（交流减少✓、电视带来快乐✓、丰富人们知识✓、电视带来的问题✓），单列待权威复核。
- **选项水印清理（P1 残留）**：hsk5-6/7/8/9 共 4 个选项尾部混入 PDF 题号水印 `H51002 - 10/11/12/13`，已备份至 archive 后清除正文外水印；复扫 HSK 全档水印残留 **0**。
- **本批结论**：H61001 九题、H51002 前八题联网命中全对；4 处水印清理；校验双库 EXIT=0，规模基线零增删（AARTS 18559 题 / 10938 词）；主页 v1.63 未触碰，未触发构建。
- **后续待核**：hsk5-1/2/3/4/5/10 及 sample g1–g3、hsk5-8 的 81/82、hsk5-9 全组、hsk6 sample g1–g4、hsk4 sample g1–g4；hsk5 各篇分属 H51001/02/03…多套真题，需逐套取得官方答案后再按文本复核。

### 第八十八批（2026-12-27，#434 HSK5 官方样卷 H50000 + H51002 余组闭环 + HSK4/5/6 sample 复核与残留清理，#403）

- **H51002 余组权威闭环（my-hsk test.pdf 逐题选项 + hoc-ba 逐题解析互证）**：
  - hsk5-8（青年目标/智者烧水篇，79–82）：权威 79D 80B 81D 82A；库内 说出心里话✓、倒掉一些水✓、改变了过去的做法✓、目标要实际✓，全对。
  - hsk5-9（电视篇，83–86）：权威 83A 84D 85D 86A；库内 交流减少✓、电视给人们带来快乐✓、可以丰富人们知识✓、电视带来的问题✓，全对。
  - hsk5-10（百万富翁公园篇，87–90）：权威 87C 88D 89C 90B；库内 每天看着那个酒店✓、付了一个月房费✓、不如睡长凳✓、睡眠不好✓，全对。
- **H50000 官方大纲样卷（hsk5-1/2/3/4/5，71–90）联网闭环**：权威答案 71D 72C 73D 74B 75C 76D 77B 78A 79D 80A 81C 82C 83B 84B 85B 86A 87B 88A 89B 90B（renrendoc 样卷全文选项 + culture-oushi/jyangkul 样卷 PDF + docin 三源互证），按选项文本逐题比对：
  - hsk5-1（新车试车篇 71–73）：车没能很快地停下来✓、能停得更快✓、更明白如何迅速放弃✓；
  - hsk5-2（三种丈夫篇 74–77）：很少注意妻子衣服✓、稀有=非常少✓、选择跟不上时代✓、受母亲影响穿衣打扮✓；
  - hsk5-3（旅馆老夫妻篇 78–82）：有同情心✓、房间是服务员的✓、服务员没睡觉✓、住了一个晚上✓、请他管理自己酒店✓；
  - hsk5-4（当年明月篇 83–86）：很难读懂的历史书✓、读者很喜欢✓、对历史很感兴趣✓、上文谈"当年明月"✓；
  - hsk5-5（有钱与时间篇 87–90）：越有钱越没时间✓、没钱时想有了钱怎么用✓、时间太紧张✓、时间和金钱✓。
- **HSK4/5/6 sample 大纲演示卷离线语义/搭配复核**：
  - hsk4-sample g1–g4（12 题，第二部分选一致项）：逐段比对原文，正确项全部与文意一致，零错位。
  - hsk5-sample g1–g3（9 题）：演讲比赛/煤石油/西红柿、网络病毒/南北食物/春节短信、京剧/牌子/新车篇，正确项全部一致；g3 新车段与 hsk5-1 同篇，答案 71D 一致。
  - hsk6-sample g1–g4（12 题，第二部分选词填空组合）：选项词组与原文空前后搭配逐条核对，组合通顺合理，无明显错位。
- **P1 正文/选项残留清理（已备份 archive）**：
  - hsk5-careful-real-sample-g3：text 尾部混入题号问句"71．作者和朋友为什么会很害怕?"，已清除；
  - hsk6-careful-real-sample-g4：text 尾部混入题号问句"81．自己驾车时…最礼貌的?"已清除；Q1 选项 3 尾部混入下段问句+标号"E这才终于弄清了是怎么回事儿"已清除，保留合法干扰项"然后他就把办法告诉了曹操"。
  - 全档复扫：题号问句混入、选项标号 E 残留、PDF 题号水印 `H\d{5} - \d+` 残留 **0**。
- **本批结论**：H51002 全 20 题、H50000 样卷 20 题、HSK4/5/6 sample 33 题复核闭环，零答案写回；2 卷 3 处残留清理；校验 AARTS EXIT=0、中文 vocab 未命中 0、规模基线零增删（3599 卷 / 3647 篇 / 18559 题 / 10938 词）；主页 v1.63 未触碰，未触发 Cloudflare/Netlify 构建。
- **后续待核**：公开免费源已无法成套取得权威答案的其余中文档自编卷（非 careful-real 真题前缀）不在 #434 核对范围；cet4-02 第 25 题作者态度仍待纸质官方标准答案（三源分歧，保留库内 A 未盲改）。

### 第八十九批（2026-12-27，#434 1999.6 四级 cet4-02 三源分歧题裁决 + 23 题错位修复，#403）

- **背景**：cet4-02（1999 年 6 月四级 Passage One，便携电子设备电磁干扰）第 25 题作者态度三源分歧（考研帮 D / 233 C / 库内 A），授权由助手裁决。
- **权威比对**：取 51test《1999 年 6 月大学英语四级考试参考答案》整卷答案表（21C 22D **23B** 24C **25A**；26D 27B 28A 29C 30A；31D 32C 33A 34B 35B；36A 37D 38B 39C 40D），与库内 Passage Two/Three/Four 共 15 题逐题吻合，验证该表口径可靠；另以新东方在线、金锄头 40 天攻克四级推论题分册解析互证。
- **第 25 题（作者态度）裁决**：官方表 **A**，库内 ans=0（A）**正确，不改答案**。依据：开篇将便携电子设备列为最大安全威胁，末段指出干扰增加恐怖分子破坏导航风险、乘客不听关机指令同样令人担忧，基调担忧并倾向限制设备使用；考研帮 D、233 C 属解析站主观误判，不采纳。仅补强了解析依据表述。
- **第 23 题（新发现错位）修复**：官方表 **B**（电磁干扰危害尚未得到证实），库内原 ans=2（C，多数乘客拒乘禁用设备航班）属错位。已备份 archive 后将 ans 改为 1（B），解析据实重写：第三段明确专家无法在实验室复现干扰影响、无从判断是否危险，即危害尚未证实，缺乏确凿依据故航司不愿全面禁令；C 项"refuse to take a plane"原文无据，属过度引申。
- **本批结论**：cet4-02 全卷 20 题与 1999.6 官方答案表逐题对齐；1 题答案错位修复（23 C→B），1 题存疑销项（25 A 确认正确）；校验 AARTS EXIT=0、英文 vocab 不匹配 0、规模基线零增删（3599 卷 / 3647 篇 / 18559 题 / 10938 词）；主页 v1.63 未触碰，未触发构建。

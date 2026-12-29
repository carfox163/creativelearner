#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""修复 AARTS kaoyan_en-56（2006 考研七选五赌博主题）：
补全 options 七选项、题干线索段、type、完整正文 text 与对照译文。
真题来源：中国教育在线 2006 考研英语 Part B；答案 41-C / 42-A / 43-B / 44-F / 45-D。
"""
import json, os

F = "app/AARTS-QB/data/kaoyan_en-56.json"
d = json.load(open(F, encoding="utf-8"))
p = d["passages"][0]

OPTIONS = [
    "Although no such evidence was presented, the casino's marketing department continued to pepper him with mailings. And he entered the casino and used his Fun Card without being detected.",
    "It is unclear what luring was required, given his compulsive behavior. And in what sense was his will operative?",
    "By the time he had lost $5,000 he said to himself that if he could get back to even, he would quit. One night he won $5,500, but he did not quit.",
    "Gambling has been a common feature of American life forever, but for a long time it was broadly considered a sin, or a social disease. Now it is a social policy: the most important and aggressive promoter of gambling in America is the government.",
    "David Williams's suit should trouble this gambling nation. But don't bet on it.",
    "It is worrisome that society is medicalizing more and more behavioral problems, often defining as addictions what earlier, sterner generations explained as weakness of will.",
    "The anonymous, lonely, undistracted nature of online gambling is especially conducive to compulsive behavior. But even if the government knew how to move against Internet gambling, what would be its grounds for doing so?",
]

TEXT = """On the north bank of the Ohio river sits Evansville, Ind., home of David Williams, 52, and of a riverboat casino (a place where gambling games are played). During several years of gambling in that casino, Williams, a state auditor earning $35,000 a year, lost approximately $175,000. He had never gambled before the casino sent him a coupon for $20 worth of gambling.

He visited the casino, lost the $20 and left. On his second visit he lost $800. The casino issued to him, as a good customer, a "Fun Card", which when used in the casino earns points for meals and drinks, and enables the casino to track the user's gambling activities. For Williams, those activities become what he calls "electronic heroin".

___ ________________ In 1997 he lost $21,000 to one slot machine in two days. In March 1997 he lost $72,186. He sometimes played two slot machines at a time, all night, until the boat docked at 5 a.m., then went back aboard when the casino opened at 9 a.m. Now he is suing the casino, charging that it should have refused his patronage because it knew he was addicted. It did know he had a problem.

In March 1998 a friend of Williams's got him involuntarily confined to a treatment center for addictions, and wrote to inform the casino of Williams's gambling problem. The casino included a photo of Williams among those of banned gamblers, and wrote to him a "cease admissions" letter. Noting the medical/psychological nature of problem gambling behavior, the letter said that before being readmitted to the casino he would have to present medical/psychological information demonstrating that patronizing the casino would pose no threat to his safety or well-being.

___ ________________

The Wall Street Journal reports that the casino has 24 signs warning: "Enjoy the fun... and always bet with your head, not over it." Every entrance ticket lists a toll-free number for counseling from the Indiana Department of Mental Health. Nevertheless, Williams's suit charges that the casino, knowing he was "helplessly addicted to gambling," intentionally worked to "lure" him to "engage in conduct against his will." Well.

___ ________________

The fourth edition of the Diagnostic and Statistical Manual of Mental Disorders says "pathological gambling" involves persistent, recurring and uncontrollable pursuit less of money than of thrill of taking risks in quest of a windfall.

___ ________________ Pushed by science, or what claims to be science, society is reclassifying what once were considered character flaws or moral failings as personality disorders akin to physical disabilities.

___ ________________

Forty-four states have lotteries, 29 have casinos, and most of these states are to varying degrees dependent on -- you might say addicted to -- revenues from wagering. And since the first Internet gambling site was created in 1995, competition for gamblers' dollars has become intense. The Oct. 28 issue of Newsweek reported that 2 million gamblers patronize 1,800 virtual casinos every week. With $3.5 billion being lost on Internet wagers this year, gambling has passed pornography as the Web's most profitable business."""

# 题干线索段（对齐标杆 55：该空紧邻的上下文段，末尾占位）
Q = [
    "___ ________________ In 1997 he lost $21,000 to one slot machine in two days. In March 1997 he lost $72,186. He sometimes played two slot machines at a time, all night, until the boat docked at 5 a.m., then went back aboard when the casino opened at 9 a.m. Now he is suing the casino, charging that it should have refused his patronage because it knew he was addicted. It did know he had a problem.",
    "In March 1998 a friend of Williams's got him involuntarily confined to a treatment center for addictions, and wrote to inform the casino of Williams's gambling problem. The casino included a photo of Williams among those of banned gamblers, and wrote to him a \"cease admissions\" letter. Noting the medical/psychological nature of problem gambling behavior, the letter said that before being readmitted to the casino he would have to present medical/psychological information demonstrating that patronizing the casino would pose no threat to his safety or well-being. ___ ________________",
    "The Wall Street Journal reports that the casino has 24 signs warning: \"Enjoy the fun... and always bet with your head, not over it.\" Every entrance ticket lists a toll-free number for counseling from the Indiana Department of Mental Health. Nevertheless, Williams's suit charges that the casino, knowing he was \"helplessly addicted to gambling,\" intentionally worked to \"lure\" him to \"engage in conduct against his will.\" Well. ___ ________________",
    "The fourth edition of the Diagnostic and Statistical Manual of Mental Disorders says \"pathological gambling\" involves persistent, recurring and uncontrollable pursuit less of money than of thrill of taking risks in quest of a windfall. ___ ________________ Pushed by science, or what claims to be science, society is reclassifying what once were considered character flaws or moral failings as personality disorders akin to physical disabilities.",
    "___ ________________ Forty-four states have lotteries, 29 have casinos, and most of these states are to varying degrees dependent on -- you might say addicted to -- revenues from wagering. And since the first Internet gambling site was created in 1995, competition for gamblers' dollars has become intense. The Oct. 28 issue of Newsweek reported that 2 million gamblers patronize 1,800 virtual casinos every week. With $3.5 billion being lost on Internet wagers this year, gambling has passed pornography as the Web's most profitable business.",
]

TRANSLATION = [
    "俄亥俄河北岸坐落着印第安纳州埃文斯维尔，52 岁的戴维·威廉姆斯和一家河船赌场就在这里。在那家赌场赌博的几年里，身为州审计员、年薪 3.5 万美元的威廉姆斯输掉了约 17.5 万美元。赌场曾送他一张价值 20 美元的赌博券，此前他从未赌过博。",
    "他去了赌场，输掉 20 美元后离开。第二次来访输掉 800 美元。赌场把他当作优质顾客发了一张“娱乐卡”，持卡消费可累积餐饮积分，赌场也可借此追踪用户的赌博活动。对威廉姆斯来说，这些活动成了他口中的“电子海洛因”。",
    "等他输掉 5,000 美元时，他对自己说只要能回本就戒赌。一天晚上他赢了 5,500 美元，却没有戒赌。1997 年他两天内在一台老虎机上输掉 2.1 万美元，1997 年 3 月输掉 72,186 美元。他有时同时玩两台老虎机，通宵直到船凌晨 5 点靠岸，赌场早上 9 点开门后又回到船上。如今他起诉赌场，指控对方本应拒绝他光顾，因为明知他已上瘾。它确实知道他有问题。",
    "1998 年 3 月，威廉姆斯的一位朋友把他强制送入戒赌治疗中心，并写信把他的赌博问题告知赌场。赌场把他的照片列入禁赌人员名单，给他写了一封“禁止入场”信。信中指出问题赌博行为具有医学/心理性质，在获准重新入场前，他必须提供医学/心理信息，证明光顾赌场不会对其安全或健康构成威胁。",
    "尽管未提供此类证据，赌场的营销部门仍不断向他寄送邮件；他进入赌场并使用娱乐卡，也未被发现。",
    "《华尔街日报》报道，赌场有 24 条警示标语：“享受乐趣……头脑清醒地下注，切勿过度。”每张入场券都印有印第安纳州心理健康部门的免费咨询电话。尽管如此，威廉姆斯的起诉指控赌场明知他“无可救药地沉迷赌博”，仍有意“引诱”他“做出违背自己意愿的行为”。唉。",
    "鉴于他的强迫性行为，还需要什么引诱，并不清楚；他的意志又在什么意义上起了作用呢？",
    "《精神障碍诊断与统计手册》第四版称，“病态赌博”指持续、反复且无法控制地追逐，与其说是为了金钱，不如说是为了冒险博取横财的刺激。",
    "令人担忧的是，社会正把越来越多的行为问题医学化，往往把早期更严格的几代人归为意志薄弱的问题定义为成瘾。在科学——或自称科学的力量——推动下，社会正把曾经视为性格缺陷或道德过失的问题，重新归类为类似身体残疾的人格障碍。",
    "赌博一直是美国生活的常见特征，但长期以来它被广泛视为罪恶或社会疾病。如今它成了一项社会政策：在美国，赌博最重要、最积极的推动者是政府。",
    "44 个州设有彩票，29 个州设有赌场，这些州大多在不同程度上依赖——你可以说是沉迷于——博彩收入。自 1995 年第一个网络赌博网站创建以来，对赌客钱财的竞争日益激烈。《新闻周刊》10 月 28 日一期报道，每周有 200 万赌客光顾 1,800 家虚拟赌场；今年网络博彩流失 35 亿美元，赌博已超过色情业，成为网站最赚钱的生意。",
]

p["text"] = TEXT
p["translation"] = TRANSLATION

for i, q in enumerate(p["quiz"]):
    q["q"] = Q[i]
    q["type"] = "matching"
    q["options"] = OPTIONS

json.dump(d, open(F, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("已回写:", F)
print("quiz 题数:", len(p["quiz"]), "| options 项数:", len(p["quiz"][0]["options"]))
print("ans:", [q["ans"] for q in p["quiz"]])

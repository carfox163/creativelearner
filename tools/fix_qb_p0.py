#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""按 WorkBuddy 质检台账 01_硬错误明细.csv 修复 AALTS-QB 的 24 处 P0 硬错误。

修复类型：
1) 答案与解析字母冲突（19 处）：ans 已与原文一致，重写解析，使字母与 ans 对齐、去掉自相矛盾的干扰项套话、剥掉「中文解析：」前缀
2) 选项重复（4 处）：替换重复的干扰项，保持正确项与解析不变
3) 语种错配（1 处 hsk7_9-l78）：HSK 属中文考试，材料整体改写为中文，并重写 4 道匹配题（原答案与材料冲突）

用法：python3 tools/fix_qb_p0.py [--dry]
写回格式：indent=2、ensure_ascii=False、无尾换行
"""
import json
import os
import sys

ROOT = "app/AALTS-QB/data"

# 解析原文与正确字母（0=A 1=B 2=C 3=D）
EXPLAIN_FIX = {
    ("gaokao_en-l228.json", "p0q0"): "对话开篇即提到中国传统书法展（calligraphy exhibition）这个周末开幕，之后一直围绕展览内容与工作坊展开，故选 B。A 新电影、C 历史课、D 音乐会均未提及。",
    ("hsk3-l14.json", "p0q1"): "男士提议组织志愿者活动，周末一起去公园捡垃圾、发传单宣传垃圾分类，女士表示赞同，故选 B。A 旅游、C 看电影、D 吃火锅在对话中均未出现。",
    ("hsk7_9-l17.json", "p0q3"): "男士开头自我介绍「我是心理咨询师李医生」，可见其职业是心理咨询师，「李医生」只是称呼，故选 C。A 教师、B 医生、D 工程师均与原文不符。",
    ("ielts-l22.json", "p1q0"): "女士明确说她想要关于罗马帝国（the Roman Empire）的书，故选 B。A 现代史、C 时间管理、D 考试类书籍均未提及。",
    ("ielts-l228.json", "p0q0"): "女士说她正在找一家有现场音乐的酒吧（a cool bar with live music），故选 B。A 安静看书的地方、C 吃饭的地方、D 可以跳舞的俱乐部都不符。",
    ("ielts-l228.json", "p1q0"): "女士说她上周末去参加了夜间城市游览（the city tour at night），故选 B。A 音乐会、C 参观博物馆、D 参加工作坊均未提及。",
    ("ielts-l228.json", "p2q0"): "女士说她听说这家咖啡店深夜有很好的优惠（great late-night deals），故选 B。A 氛围温馨、C 全天供应早餐、D 二十四小时营业均未提及。",
    ("tem4-l191.json", "p0q0"): "女士说她想订下个月去伦敦的机票（book a flight to London），故选 C。A 酒店房间、B 火车票、D 租车均与对话不符。",
    ("tem4-l195.json", "p0q0"): "对话围绕社区新装的太阳能板项目（solar panel installation project）展开，故选 B。A 社区聚会、C 新工作机会都不是话题；D 碳足迹只是项目要减少的对象。",
    ("tem4-l195.json", "p1q0"): "女士担心风力涡轮机的噪音与视觉影响，并追问鸟类栖息地问题，故选 B。A 成本与效率、C 技术与创新、D 政府政策都不是她提出的担忧。",
    ("tem4-l195.json", "p2q0"): "对话指出水力发电是最可靠的可再生能源之一、供电稳定，故选 B。A 成本高、C 破坏环境、D 可用性有限均为干扰项，与原文相反。",
    ("tem4-l25.json", "p0q0"): "女士提议先介绍新项目，男士说客户对这个新项目很感兴趣，可见会议要讨论的是新项目，故选 C。A 客户反馈、B 项目进度、D 预算分配均未提及。",
    ("tem4-l33.json", "p0q0"): "对话讨论的是乡村新建的太阳能农场项目，故选 C。A 新电影、D 求职面试与内容无关；B 政府计划只是投资背景，不是话题核心。",
    ("tem4-l37.json", "p0q0"): "男士问「这条连衣裙有大一号的吗」，他要买的是连衣裙，故选 B。A 衬衫、C 夹克、D 鞋子均与对话不符。",
    ("tem4-l37.json", "p1q0"): "女士问今天有没有折扣，男士介绍奶制品九折、面包买两个八折的促销，故选 B。A 新电影、C 餐厅菜单、D 旅行计划均无关。",
    ("tem8-l188.json", "p1q0"): "对话说电视公益广告讲的是洗手预防流感，还演示了正确的洗手方法，故选 C。A 饮食营养、B 运动益处、D 维生素补充均未提及。",
    ("tem8-l228.json", "p2q0"): "女士说她会报名参加常规课（sign up for a regular session），故选 C。A 买新瑜伽垫、B 休息一下、D 参加跑步俱乐部均未提及。",
    ("tem8-l28.json", "p1q0"): "女士说担心自动驾驶汽车在紧急情况下是否安全、能否信任，故选 C。A 成本、B 速度、D 设计均未提及。",
    ("zhongkao_en-l33.json", "p0q0"): "两人谈的是新开的在线编程课程（online programming course）的报名，故选 B。A 新朋友、C 编程工作、D 学习计划都不是讨论对象，选课只是顺带一句。",
}

# 重复干扰项替换：{文件: {位置: {选项下标: 新选项文本}}}
OPTION_FIX = {
    "hsk3-l179.json": {"p0q0": {2: "C. 去年"}},
    "hsk4-l177.json": {"p0q2": {2: "C. 随意填写个人信息"}},
    "mhk3-l26.json": {"p0q0": {3: "D. 帮忙接待客人"}},
    "mhk4-l33.json": {"p1q0": {3: "D. 可以打发时间"}},
}

# 语种错配：整篇材料改写为中文并重写题目
HSK7_78_TEXT = """M: 喂，爱丽，北京今天天气怎么样？
W: 晴朗又暖和，大概二十五度。
M: 真的吗？上海这边多云，还有可能下雨，大概十八度。
W: 差别真大。我很喜欢这里的夏天。
M: 我也是。你要用伞吗？
W: 不用，阳光很足。

M: 嘿，约翰，四川的天气怎么样？
W: 又热又潮，大概三十二度，已经下了好几天雨了。
M: 雨太多了。我老家那边又干又晴，只有二十度。
W: 真难想象，我们大部分时间都只能待在家里。
M: 也许我们该交流一下各自的天气体验。"""

HSK7_78_QUIZ = [
    {
        "type": "match",
        "q": "爱丽住在哪个城市？",
        "options": ["北京", "上海", "四川", "广州"],
        "ans": 0,
        "explain": "第一段对话中爱丽说北京今天晴朗暖和、约二十五度，可见她住在北京，故选 A。B 上海是男士所在城市，C 四川出现在第二段，D 广州未提及。",
    },
    {
        "type": "match",
        "q": "上海今天的天气如何？",
        "options": ["晴朗温暖", "多云有雨", "干燥晴朗", "寒冷多雪"],
        "ans": 1,
        "explain": "男士说上海这边多云、还有可能下雨，约十八度，故选 B。A 晴朗温暖是北京的天气，C 干燥晴朗是男士老家的天气。",
    },
    {
        "type": "match",
        "q": "四川目前的天气状况是什么？",
        "options": ["晴朗温暖", "多云有雨", "干燥晴朗", "寒冷多雪"],
        "ans": 1,
        "explain": "约翰说四川又热又潮、已经下了好几天雨，与「多云有雨」最接近，故选 B。A、C 都是晴天描述，D 与原文温度相反。",
    },
    {
        "type": "match",
        "q": "约翰老家的天气如何？",
        "options": ["晴朗温暖", "多云有雨", "干燥晴朗", "寒冷多雪"],
        "ans": 2,
        "explain": "男士说自己老家又干又晴、只有二十度，故选 C。A 与「只有二十度」不符，B 说的是四川，D 未提及。",
    },
]


def load(path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def save(path, doc):
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(json.dumps(doc, ensure_ascii=False, indent=2))


def split_pos(pos):
    import re

    m = re.match(r"p(\d+)q(\d+)$", pos)
    if not m:
        raise SystemExit("bad pos " + pos)
    return int(m.group(1)), int(m.group(2))


def main():
    dry = "--dry" in sys.argv
    docs = {}

    def doc_of(path):
        if path not in docs:
            docs[path] = load(path)
        return docs[path]

    for (fn, pos), explain in EXPLAIN_FIX.items():
        path = os.path.join(ROOT, fn)
        doc = doc_of(path)
        pi, qi = split_pos(pos)
        q = doc["passages"][pi]["quiz"][qi]
        old = q.get("explain", "")
        q["explain"] = explain
        print("[explain]", fn, pos, "ans=", q.get("ans"), "|", old[:26], "->", explain[:26])

    for fn, items in OPTION_FIX.items():
        path = os.path.join(ROOT, fn)
        doc = doc_of(path)
        for pos, repl in items.items():
            pi, qi = split_pos(pos)
            q = doc["passages"][pi]["quiz"][qi]
            for idx, text in repl.items():
                old = q["options"][idx]
                q["options"][idx] = text
                print("[option]", fn, pos, idx, old, "->", text)

    path = os.path.join(ROOT, "hsk7_9-l78.json")
    doc = doc_of(path)
    p = doc["passages"][0]
    p["text"] = HSK7_78_TEXT
    p["quiz"] = HSK7_78_QUIZ
    doc.setdefault("meta", {})["lang"] = "zh"
    print("[rewrite]", "hsk7_9-l78.json", "材料改写为中文，4 题重写")

    if dry:
        print("dry run, 未写盘")
        return
    for path, doc in sorted(docs.items()):
        save(path, doc)
    print("已写回", len(docs), "个文件")


if __name__ == "__main__":
    main()

# -*- coding: utf-8 -*-
"""生成 hsk7_9 translation 翻译题补量 5 套（l302-l306），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "hsk7_9-l302": {
        "title": "HSK七—九级听力「翻译题」练习：数据核实",
        "tags": ["工作沟通", "翻译"],
        "passage_title": "核对调研数据",
        "text": "M: 这份调研报告里的样本数据，原始记录还在吗？\nW: 在的，我按地区分了表格，原始问卷也都扫描存档了。\nM: 有几组数据和上次统计对不上，麻烦你复核一下口径。\nW: 好的，我今天下午核对完，把差异原因标注在备注里。\nM: 另外，结论部分请补充数据来源和样本规模，确保表述严谨。",
        "translation": [
            "M: Are the original records for the sample data in this survey report still available?",
            "W: Yes, I sorted them by region in tables, and the original questionnaires are all scanned and archived.",
            "M: Several figures do not match the last statistics; please review the calculation definitions.",
            "W: Sure, I will check this afternoon and note the reasons for any differences in the remarks.",
            "M: Also, add the data source and sample size to the conclusion so the wording is rigorous.",
        ],
        "vocab": [
            {"term": "样本", "pos": "名词", "meaning": "研究抽取的代表性对象。", "note": "样本数据。", "example": "这份调研报告里的样本数据。"},
            {"term": "口径", "pos": "名词", "meaning": "统计与计算的标准口径。", "note": "核对口径。", "example": "复核一下口径。"},
            {"term": "严谨", "pos": "形容词", "meaning": "严密细致、无漏洞。", "note": "表述严谨。", "example": "确保表述严谨。"},
        ],
        "analysis": [
            {"sentence": "另外，结论部分请补充数据来源和样本规模，确保表述严谨。", "structure": "祈使并列：补充来源规模，达到严谨目的。", "translation": "Add source and sample size to keep the wording rigorous.", "note": "口径=definition。"}
        ],
    },
    "hsk7_9-l303": {
        "title": "HSK七—九级听力「翻译题」练习：会议改期",
        "tags": ["会议安排", "翻译"],
        "passage_title": "学术研讨会改期",
        "text": "W: 您好，原定本周四下午的研讨会需要改期，部分外地专家无法到场。\nM: 那改到下周是否可行？请先确认各位发言人的时间。\nW: 我已经征询过，下周二下午多数人可以参加。\nM: 就定下周二下午两点，会议室我来协调。\nW: 好的，我把议程更新后发到各位邮箱，提醒大家准时出席。",
        "translation": [
            "W: Hello, the seminar scheduled for Thursday afternoon needs rescheduling; some out-of-town experts cannot attend.",
            "M: Would next week work? Please confirm the speakers' availability first.",
            "W: I have checked; most can attend next Tuesday afternoon.",
            "M: Then set it for two next Tuesday afternoon; I will coordinate the meeting room.",
            "W: Fine. I will update the agenda, email it to everyone, and remind them to attend on time.",
        ],
        "vocab": [
            {"term": "研讨会", "pos": "名词", "meaning": "专题讨论的会议。", "note": "学术研讨会。", "example": "原定本周四下午的研讨会需要改期。"},
            {"term": "议程", "pos": "名词", "meaning": "会议的程序安排。", "note": "更新议程。", "example": "我把议程更新后发到各位邮箱。"},
            {"term": "协调", "pos": "动词", "meaning": "统筹安排使一致。", "note": "协调会议室。", "example": "会议室我来协调。"},
        ],
        "analysis": [
            {"sentence": "我已经征询过，下周二下午多数人可以参加。", "structure": "承接复句：征询结果与可行时间。", "translation": "I checked; most are available next Tuesday afternoon.", "note": "议程=agenda。"}
        ],
    },
    "hsk7_9-l304": {
        "title": "HSK七—九级听力「翻译题」练习：查阅期刊",
        "tags": ["文献查阅", "翻译"],
        "passage_title": "查找外文期刊",
        "text": "M: 您好，我需要查近五年外语类核心期刊的论文，馆里有电子版吗？\nW: 大部分可以通过数据库检索，校外访问需先登录校园账号。\nM: 纸质过刊放在哪个区域？\nW: 过刊合订本在二楼西侧，按刊名首字母排列。\nM: 可以把需要的篇目复印带走吗？\nW: 期刊复印不超过篇幅的三分之一，整本扫描需要提交申请。",
        "translation": [
            "M: Hello, I need papers from core foreign-language journals of the last five years; do you have electronic versions?",
            "W: Most can be searched in the database; off-campus access requires logging in with the campus account first.",
            "M: Where are the print back issues?",
            "W: Bound back issues are on the west side of the second floor, arranged by the journal's initial letter.",
            "M: May I photocopy the articles I need?",
            "W: Photocopying may not exceed one third of an issue; scanning a whole journal requires an application.",
        ],
        "vocab": [
            {"term": "核心期刊", "pos": "名词", "meaning": "学界认可度高的重要刊物。", "note": "核心期刊。", "example": "近五年外语类核心期刊的论文。"},
            {"term": "过刊", "pos": "名词", "meaning": "以往出版的期刊合订本。", "note": "纸质过刊。", "example": "纸质过刊放在哪个区域。"},
            {"term": "合订本", "pos": "名词", "meaning": "多期装订成册的刊物。", "note": "过刊合订本。", "example": "过刊合订本在二楼西侧。"},
        ],
        "analysis": [
            {"sentence": "期刊复印不超过篇幅的三分之一，整本扫描需要提交申请。", "structure": "并列：复印上限与整本扫描的不同规定。", "translation": "Photocopy under a third; whole-journal scanning needs an application.", "note": "过刊=back issue。"}
        ],
    },
    "hsk7_9-l305": {
        "title": "HSK七—九级听力「翻译题」练习：场地申请",
        "tags": ["活动组织", "翻译"],
        "passage_title": "申请报告厅",
        "text": "W: 老师您好，我们协会想申请周五晚上的报告厅办成果展。\nM: 报告厅可以容纳两百人，你们预计到场多少人？\nW: 预计一百五十人左右，还需要投影和音响设备。\nM: 设备可以借用，但需提前一天到场调试。\nW: 申请表在哪里提交？活动结束后我们会打扫并恢复场地。",
        "translation": [
            "W: Hello teacher, our association would like to book the lecture hall Friday evening for a results exhibition.",
            "M: The hall holds two hundred; how many do you expect?",
            "W: Around one hundred fifty, and we also need a projector and sound system.",
            "M: Equipment can be borrowed, but you must arrive a day early to test it.",
            "W: Where do I submit the application form? After the event we will clean and restore the venue.",
        ],
        "vocab": [
            {"term": "报告厅", "pos": "名词", "meaning": "作报告演出的大厅。", "note": "申请报告厅。", "example": "想申请周五晚上的报告厅。"},
            {"term": "投影", "pos": "名词", "meaning": "投影显示设备。", "note": "投影设备。", "example": "还需要投影和音响设备。"},
            {"term": "场地", "pos": "名词", "meaning": "活动使用的场所。", "note": "恢复场地。", "example": "打扫并恢复场地。"},
        ],
        "analysis": [
            {"sentence": "设备可以借用，但需提前一天到场调试。", "structure": "转折复句：可借用，但附加提前调试条件。", "translation": "Equipment may be borrowed, but test it a day ahead.", "note": "报告厅=lecture hall。"}
        ],
    },
    "hsk7_9-l306": {
        "title": "HSK七—九级听力「翻译题」练习：实习咨询",
        "tags": ["实习就业", "翻译"],
        "passage_title": "咨询实习岗位",
        "text": "M: 您好，我想了解贵部门今年招收的实习生岗位。\nW: 目前有研究助理和数据整理两类，每周到岗不少于四天。\nM: 实习期限多长？是否有书面的实习证明？\nW: 一般为期两到三个月，结束后出具实习鉴定和证明。\nM: 我可以先提交简历，等筛选结果出来再通知面试吗？",
        "translation": [
            "M: Hello, I'd like to inquire about the intern positions your department recruits this year.",
            "W: Currently there are research assistant and data organization roles, requiring at least four on-site days a week.",
            "M: How long is the internship, and is there a written internship certificate?",
            "W: Usually two to three months; we issue an evaluation and certificate afterward.",
            "M: May I submit my resume first, and be notified for an interview after the screening?",
        ],
        "vocab": [
            {"term": "实习生", "pos": "名词", "meaning": "在岗位实践学习的学生。", "note": "实习生岗位。", "example": "招收的实习生岗位。"},
            {"term": "鉴定", "pos": "名词", "meaning": "对表现的书面评价。", "note": "实习鉴定。", "example": "出具实习鉴定和证明。"},
            {"term": "筛选", "pos": "动词", "meaning": "按条件挑选。", "note": "简历筛选。", "example": "等筛选结果出来再通知面试。"},
        ],
        "analysis": [
            {"sentence": "一般为期两到三个月，结束后出具实习鉴定和证明。", "structure": "承接复句：期限与结束后证明衔接。", "translation": "Two to three months, with an evaluation and certificate afterward.", "note": "鉴定=evaluation。"}
        ],
    },
}

def main():
    idx_path = os.path.join(BASE, "index.json")
    idx = json.load(open(idx_path, encoding="utf-8"))
    existing = {it["file"] for it in idx["items"]}
    new_items = []
    for fid, b in BOOKS.items():
        fn = fid + ".json"
        assert fn not in existing, f"{fn} 已存在"
        n_seg = len([x for x in b["text"].split("\n") if x.strip()])
        assert len(b["translation"]) == n_seg, f"{fn} 译文段数不符"
        ans = " ".join(b["translation"])
        doc = {
            "meta": {
                "id": fid, "level": "hsk7_9", "lang": "zh",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "translation", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": "请将这段对话翻译成英文。", "score": 0,
                    "explain": "关键信息+关键表达+漏译错译扣分",
                    "type": "translation", "ans": ans, "options": [],
                }],
                "translation": b["translation"],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "hsk7_9", "type": "translation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()

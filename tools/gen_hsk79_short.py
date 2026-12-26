# -*- coding: utf-8 -*-
"""生成 hsk7_9 short 问答题补量 5 套（l292-l296），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "hsk7_9-l292": {
        "title": "HSK七—九级听力「问答题」练习：项目进度",
        "tags": ["工作沟通", "问答"],
        "passage_title": "讨论项目延期",
        "text": "M: 项目目前进度如何？原定的交付日期还能保证吗？\nW: 主体部分已经完成，但有两个模块还在调试，可能要推迟一周。\nM: 是什么原因导致了延期？\nW: 主要是需求中途有调整，加上部分接口联调比预期复杂。\nM: 那后续怎么安排？\nW: 我们把任务重新排了优先级，先交付核心功能，细节问题后续迭代。",
        "q": "项目为什么延期，后续如何安排？",
        "ans": "延期主要是需求中途调整、部分接口联调比预期复杂；后续重排优先级，先交付核心功能，细节问题后续迭代。",
        "explain": "得分点1：答出需求调整与联调复杂；得分点2：答出先交核心功能、后续迭代。",
        "translation": [
            "M: How is the project progressing? Can we still meet the original delivery date?",
            "W: The main part is done, but two modules are still being tested, so it may be delayed a week.",
            "M: What caused the delay?",
            "W: Mainly mid-course requirement changes, and some interface integration was more complex than expected.",
            "M: How will you arrange the rest?",
            "W: We reprioritized the tasks: deliver core functions first, and refine details in later iterations.",
        ],
        "vocab": [
            {"term": "进度", "pos": "名词", "meaning": "工作进展的快慢。", "note": "项目进度。", "example": "项目目前进度如何。"},
            {"term": "联调", "pos": "动词", "meaning": "各接口协同调试。", "note": "接口联调。", "example": "部分接口联调比预期复杂。"},
            {"term": "迭代", "pos": "名词", "meaning": "分批逐步完善的开发方式。", "note": "后续迭代。", "example": "细节问题后续迭代。"},
        ],
        "analysis": [
            {"sentence": "我们把任务重新排了优先级，先交付核心功能，细节问题后续迭代。", "structure": "承接复句：重排优先级后说明交付顺序。", "translation": "Reprioritize, deliver core first, refine details later.", "note": "迭代=iteration。"}
        ],
    },
    "hsk7_9-l293": {
        "title": "HSK七—九级听力「问答题」练习：论文选题",
        "tags": ["学术讨论", "问答"],
        "passage_title": "敲定毕业论文选题",
        "text": "W: 老师，我的毕业论文选题想做乡村文化振兴，方向会不会太大？\nM: 题目确实偏宽，建议你缩小到一个具体地区或一类现象。\nW: 那我聚焦传统手工艺在年轻群体中的传承现状，可以吗？\nM: 这个切口比较合适，材料也要注意一手调查和文献结合。\nW: 我还担心样本太少，结论不够有说服力。\nM: 可以扩大访谈范围，再用公开统计数据做补充，论证会更扎实。",
        "q": "老师对论文选题和材料各有什么建议？",
        "ans": "选题上建议把偏宽的题目缩小到具体地区或现象；材料上要求一手调查与文献结合，扩大访谈范围并用公开统计数据补充。",
        "explain": "得分点1：答出缩小切口；得分点2：答出一手调查结合文献、扩大样本与数据补充。",
        "translation": [
            "W: Teacher, my thesis topic on rural cultural revitalization—isn't it too broad?",
            "M: It is indeed wide; narrow it to a specific region or a particular phenomenon.",
            "W: Then focusing on how traditional crafts are passed down among young people, is that okay?",
            "M: That cut is suitable; balance first-hand fieldwork with literature in your materials.",
            "W: I also worry too small a sample makes the conclusion weak.",
            "M: Broaden the interview scope and supplement with public statistics; the argument will be stronger.",
        ],
        "vocab": [
            {"term": "选题", "pos": "名词", "meaning": "选定的研究题目。", "note": "论文选题。", "example": "毕业论文选题想做乡村文化振兴。"},
            {"term": "一手调查", "pos": "名词", "meaning": "亲自获取的原始材料。", "note": "一手调查。", "example": "一手调查和文献结合。"},
            {"term": "样本", "pos": "名词", "meaning": "研究抽取的代表性对象。", "note": "样本太少。", "example": "我还担心样本太少。"},
        ],
        "analysis": [
            {"sentence": "可以扩大访谈范围，再用公开统计数据做补充，论证会更扎实。", "structure": "条件承接：扩大样本与数据补充后论证更扎实。", "translation": "Broaden interviews and add statistics to strengthen the argument.", "note": "论证=argument。"}
        ],
    },
    "hsk7_9-l294": {
        "title": "HSK七—九级听力「问答题」练习：古籍借阅",
        "tags": ["图书馆", "问答"],
        "passage_title": "查阅馆藏善本",
        "text": "M: 您好，我想查阅一批民国时期的地方志，馆里可以提供吗？\nW: 这类善本不外借，只能在特藏阅览室查阅，需要先提交申请。\nM: 查阅时能否复印相关章节？\nW: 为保护原件，一般不复印，允许手写摘录，必要时可申请高清扫描。\nM: 申请需要哪些材料？\nW: 出示本人证件和研究说明，经审核后安排在固定时段阅览。",
        "q": "查阅善本有哪些规定，需要什么手续？",
        "ans": "善本不外借，只能在特藏阅览室查阅；一般不复印，可手写摘录，必要时申请高清扫描；需出示证件和研究说明，审核后安排固定时段阅览。",
        "explain": "得分点1：答出阅览地点与保护措施；得分点2：答出证件、研究说明与审核安排。",
        "translation": [
            "M: Hello, I'd like to look up a set of local gazetteers from the Republican era; are they available?",
            "W: Such rare books do not circulate; they can only be read in the special reading room after applying.",
            "M: Can I photocopy relevant chapters while reading?",
            "W: To protect originals, photocopying is generally not allowed; handwritten notes are permitted, and high-resolution scanning may be applied for when necessary.",
            "M: What materials does the application require?",
            "W: Present your ID and a research statement; after review, a fixed reading slot is arranged.",
        ],
        "vocab": [
            {"term": "善本", "pos": "名词", "meaning": "珍贵完好的古籍版本。", "note": "馆藏善本。", "example": "这类善本不外借。"},
            {"term": "特藏", "pos": "名词", "meaning": "专门收藏珍本的库房。", "note": "特藏阅览室。", "example": "只能在特藏阅览室查阅。"},
            {"term": "摘录", "pos": "动词", "meaning": "选取抄写原文。", "note": "手写摘录。", "example": "允许手写摘录。"},
        ],
        "analysis": [
            {"sentence": "为保护原件，一般不复印，允许手写摘录，必要时可申请高清扫描。", "structure": "目的并列：保护原件，并列三种处理方式。", "translation": "Originals are protected: notes allowed, scanning only if necessary.", "note": "善本=rare book。"}
        ],
    },
    "hsk7_9-l295": {
        "title": "HSK七—九级听力「问答题」练习：生态调研",
        "tags": ["生态保护", "问答"],
        "passage_title": "湿地植被恢复",
        "text": "W: 这片湿地的植被恢复项目进展怎么样？\nM: 退化明显的滩涂已经补植了芦苇和香蒲，水质指标也在改善。\nW: 外来入侵物种有没有得到控制？\nM: 部分区域清除了互花米草，但根系较深，需要连续几年反复治理。\nW: 恢复效果靠什么监测？\nM: 我们按季度记录植被覆盖度和鸟类数量，再和历史基线数据对比。",
        "q": "湿地恢复做了哪些工作，效果如何监测？",
        "ans": "退化滩涂补植芦苇和香蒲，水质指标改善；清除入侵物种互花米草，因根系深需连续多年治理；按季度记录植被覆盖度和鸟类数量，与历史基线对比。",
        "explain": "得分点1：答出补植物种与入侵物种治理；得分点2：答出季度监测指标与基线对比。",
        "translation": [
            "W: How is the wetland vegetation restoration project going?",
            "M: Reed and cattail have been replanted on degraded mudflats, and water-quality indicators are improving.",
            "W: Has the invasive species been brought under control?",
            "M: Smooth cordgrass was removed in some areas, but its roots are deep, requiring repeated treatment over several years.",
            "W: How is the restoration effect monitored?",
            "M: We record vegetation cover and bird counts each quarter and compare them with historical baseline data.",
        ],
        "vocab": [
            {"term": "植被", "pos": "名词", "meaning": "覆盖地表的植物。", "note": "湿地植被。", "example": "这片湿地的植被恢复项目。"},
            {"term": "入侵物种", "pos": "名词", "meaning": "外来危害本地生态的物种。", "note": "外来入侵物种。", "example": "外来入侵物种有没有得到控制。"},
            {"term": "基线", "pos": "名词", "meaning": "比较基准的原始数据。", "note": "历史基线。", "example": "和历史基线数据对比。"},
        ],
        "analysis": [
            {"sentence": "我们按季度记录植被覆盖度和鸟类数量，再和历史基线数据对比。", "structure": "承接复句：先记录指标，再与基线比较。", "translation": "Quarterly records are compared against the historical baseline.", "note": "基线=baseline。"}
        ],
    },
    "hsk7_9-l296": {
        "title": "HSK七—九级听力「问答题」练习：文化传承",
        "tags": ["传统文化", "问答"],
        "passage_title": "非遗进校园",
        "text": "M: 这次非遗进校园活动反响如何？\nW: 很受欢迎，学生跟着传承人体验了剪纸和皮影，参与度很高。\nM: 活动有没有落到长期课程上？\nW: 目前还是单次体验，正在和校方商量开设选修社团。\nM: 传承中最大的困难是什么？\nW: 主要是传承人年事已高，年轻学徒偏少，技艺需要稳定的学习周期。",
        "q": "非遗进校园的现状与困难分别是什么？",
        "ans": "现状：活动受欢迎，学生体验剪纸和皮影、参与度高，目前是单次体验，正协商开设选修社团；困难：传承人年事已高、年轻学徒少，技艺需要稳定学习周期。",
        "explain": "得分点1：答出活动反响与长期化进展；得分点2：答出传承人老龄化与学徒断层。",
        "translation": [
            "M: How was the response to the intangible heritage event on campus?",
            "W: Very welcome; students tried paper-cutting and shadow puppetry with the inheritors, and joined actively.",
            "M: Has it grown into a long-term course?",
            "W: It is still a one-off experience; we are discussing an elective club with the school.",
            "M: What is the biggest difficulty in passing it on?",
            "W: Mainly that inheritors are elderly, few young apprentices sign up, and the craft needs a steady learning cycle.",
        ],
        "vocab": [
            {"term": "非遗", "pos": "名词", "meaning": "非物质文化遗产的简称。", "note": "非遗进校园。", "example": "这次非遗进校园活动。"},
            {"term": "传承人", "pos": "名词", "meaning": "掌握并传承技艺的人。", "note": "技艺传承人。", "example": "跟着传承人体验了剪纸和皮影。"},
            {"term": "学徒", "pos": "名词", "meaning": "学习技艺的徒弟。", "note": "年轻学徒。", "example": "年轻学徒偏少。"},
        ],
        "analysis": [
            {"sentence": "主要是传承人年事已高，年轻学徒偏少，技艺需要稳定的学习周期。", "structure": "并列：老龄化、断层与学习周期三方面困难。", "translation": "Elderly inheritors, few apprentices and a long learning cycle pose the difficulty.", "note": "非遗=intangible heritage。"}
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
        n_lines = len([x for x in b["text"].split("\n") if x.strip()])
        assert len(b["translation"]) == n_lines, f"{fn} 译文句数不符"
        doc = {
            "meta": {
                "id": fid, "level": "hsk7_9", "lang": "zh",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "short", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "type": "short", "q": b["q"], "options": [],
                    "ans": b["ans"], "explain": b["explain"], "score": 0,
                }],
                "translation": b["translation"],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "hsk7_9", "type": "short",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()

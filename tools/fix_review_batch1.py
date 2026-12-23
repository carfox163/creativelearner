#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""修 WorkBuddy 05_复盘材料核对结果.csv 里的确定性问题（CET-4 首批 387 篇）：

1) TRANS_EMPTY：早期批量生成把整篇译文塞进第 1 段、其余段落留空 —— 按原文段落逐段重写
2) ANALYSIS_EMPTY_FIELD：长难句缺 translation —— 补中文译文
3) ANALYSIS_SENT_NOT_IN_TEXT：长难句原句被截断（cet4-l265）—— 补成原文完整引语

用法：python3 tools/fix_review_batch1.py [--dry]
"""
import json
import sys

ROOT = "app/AALTS-QB/data/"

FULL_TRANS = {
    ("cet4-l111.json", 2): [
        "男：志愿者俱乐部本周六要为儿童之家组织一次募集图书的活动。",
        "女：算我一个。我可以在周末前从同学那里收集旧书。",
    ],
    ("cet4-l137.json", 0): [
        "旁白：四位室友在空闲时间各有不同的爱好。",
        "菲奥娜更喜欢徒步，只要天气好就去山里散步。",
        "乔治喜欢绘画，空闲时会画静物。",
        "海伦喜欢玩音乐，每天晚上都练吉他。",
        "伊恩大多在安静的夜晚待在家里看书。",
    ],
    ("cet4-l141.json", 0): [
        "旁白：四名学生在校外做着不同的兼职。",
        "温迪在超市收银台工作，为顾客扫描商品。",
        "泽维尔在一家餐厅工作，负责把菜端上桌。",
        "尤基做家教，辅导一名在校学生功课。",
        "扎克在配送中心做包裹分拣。",
    ],
    ("cet4-l145.json", 0): [
        "旁白：在二手义卖上，四名学生各自经营一个不同的摊位。",
        "米娅卖二手书，都是成色不错的小说和教材。",
        "内特出售二手衣物，已清洗并按尺码分好。",
        "奥利维亚卖手工制品，比如贺卡和小礼物。",
        "彼得带来旧玩具和游戏，卖给年纪小一些的买家。",
    ],
    ("cet4-l146.json", 0): [
        "旁白：四名实习生被分配到公司的不同部门。",
        "奎因进入市场部，协助做社交媒体帖文。",
        "露丝在财务部工作，核对发票和账目记录。",
        "萨姆在设计部，负责海报和版式。",
        "蒂娜在人力资源部，协助处理应聘材料。",
    ],
    ("cet4-l220.json", 0): [
        "男：嗨，你去过市中心那家新开的超市吗？我听说他们的价格特别有竞争力。",
        "女：去过，我昨天去的。他们的食品杂货促销很好，不过电子产品区有点贵。",
        "男：我也注意到了。另一方面，我们学校附近那家老店整体价格更高，但经常有服装折扣。",
        "女：确实。这要看你想买什么。对我来说，日用品我更愿意去超市，但要买衣服就会去校园那家店。",
        "男：有道理。你觉得这家新超市会吸引更多顾客吗？",
        "女：希望如此。他们的营销确实很强，但价格才是关键因素。",
        "短文：",
        "1. 市中心的新超市以价格有竞争力著称。",
        "2. 校园附近的老店价格更高，但服装折扣更好。",
        "3. 两位说话人都认为超市的电子产品更划算。",
        "4. 这家超市成功的主要原因是营销做得好。",
    ],
}

ANALYSIS_FIX = {
    ("cet4-l280.json", 0, 0): {"translation": "这是亲身感受日本文化的大好机会。"},
    ("cet4-l280.json", 0, 1): {"translation": "你知道申请流程都包含哪些环节吗？"},
    ("cet4-l280.json", 0, 2): {"translation": "你还需要展示自己的学业成绩和课外活动情况。"},
    ("cet4-l49.json", 1, 0): {"translation": "您预约的那本书已经到了。"},
    ("cet4-l49.json", 1, 1): {"translation": "您可以在周五之前到二楼的服务台取书。"},
    ("cet4-l49.json", 1, 2): {"translation": "我们可以为您保留七天，但不能更久。"},
    ("cet4-l265.json", 0, 1): {
        "sentence": "He says, 'Calligraphy is not just about writing characters; it's about finding peace within yourself. Take your time, and enjoy the process.'"
    },
}


def main():
    dry = "--dry" in sys.argv
    docs = {}

    def doc_of(fn):
        if fn not in docs:
            with open(ROOT + fn, encoding="utf-8") as fh:
                docs[fn] = json.load(fh)
        return docs[fn]

    for (fn, pi), tr in FULL_TRANS.items():
        doc = doc_of(fn)
        p = doc["passages"][pi]
        paras = [x for x in p["text"].split("\n") if x.strip()]
        assert len(tr) == len(paras), "%s p%d 段数不符 %d vs %d" % (fn, pi, len(tr), len(paras))
        p["translation"] = tr
        p.pop("translations", None)
        print("[trans]", fn, "p%d" % pi, len(tr), "段")

    for (fn, pi, ai), patch in ANALYSIS_FIX.items():
        doc = doc_of(fn)
        a = doc["passages"][pi]["analysis"][ai]
        a.update(patch)
        print("[analysis]", fn, "p%d a%d" % (pi, ai), list(patch))

    if dry:
        print("dry run")
        return
    for fn, doc in docs.items():
        with open(ROOT + fn, "w", encoding="utf-8") as fh:
            fh.write(json.dumps(doc, ensure_ascii=False, indent=2))
    print("写回", len(docs), "个文件")


if __name__ == "__main__":
    main()

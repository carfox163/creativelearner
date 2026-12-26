# -*- coding: utf-8 -*-
"""生成 zhongkao_en dictation 补量 5 套（l282-l286），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "zhongkao_en-l282": {
        "title": "Zhongkao Listening Dictation: Sports Day",
        "tags": ["school", "dictation"],
        "passage_title": "Our School Sports Day",
        "text": "Last Friday, our school held its yearly sports day on the playground. Students took part in running, jumping and relay races, and many parents came to cheer them on. My class ran the relay race and finished second. We were a little tired but very happy. Our teacher said teamwork was the most important thing, not the prize. It was a warm and busy day for everyone.",
        "translation": [
            "上周五，我们学校在操场举办了一年一度的运动会。同学们参加跑步、跳远和接力赛，许多家长前来加油助威。我们班参加接力赛，得了第二名。我们有点累，但很开心。老师说最重要的是团队合作，而不是奖品。这一天对大家来说既热闹又温暖。",
        ],
        "vocab": [
            {"term": "relay", "pos": "n.", "meaning": "接力赛。", "note": "relay race 接力赛。", "example": "Relay races."},
            {"term": "teamwork", "pos": "n.", "meaning": "团队合作。", "note": "复合词。", "example": "Teamwork was important."},
        ],
        "analysis": [
            {"sentence": "Our teacher said teamwork was the most important thing, not the prize.", "structure": "宾语从句：强调团队合作而非奖品。", "translation": "老师说团队合作比奖品重要。", "note": "teamwork=团队合作。"}
        ],
    },
    "zhongkao_en-l283": {
        "title": "Zhongkao Listening Dictation: Weekend Reading",
        "tags": ["hobby", "dictation"],
        "passage_title": "Reading on Sunday",
        "text": "On weekends, I like to spend an hour reading in the school library. I enjoy storybooks and books about animals. Reading helps me learn new words and see the world in different ways. My best friend comes with me, and we talk about our favorite stories afterwards. The library is quiet and bright, and the librarian is always kind to us.",
        "translation": [
            "周末，我喜欢在学校图书馆读一小时书。我喜欢故事书和关于动物的书。阅读帮我学会新词，也让我从不同角度看世界。我最好的朋友陪我一起来，之后我们聊各自最喜欢的故事。图书馆安静又明亮，管理员对我们总是很友好。",
        ],
        "vocab": [
            {"term": "library", "pos": "n.", "meaning": "图书馆。", "note": "复数 libraries。", "example": "The school library."},
            {"term": "favorite", "pos": "adj.", "meaning": "最喜欢的。", "note": "美式拼写。", "example": "Favorite stories."},
        ],
        "analysis": [
            {"sentence": "Reading helps me learn new words and see the world in different ways.", "structure": "并列谓语：阅读的两点帮助。", "translation": "阅读学新词，拓宽眼界。", "note": "library=图书馆。"}
        ],
    },
    "zhongkao_en-l284": {
        "title": "Zhongkao Listening Dictation: Weekend Trip",
        "tags": ["travel", "dictation"],
        "passage_title": "A Trip to the Park",
        "text": "The weather was warm and sunny last Saturday, so our family went to the park near our home. We brought bread and fruit, and had a picnic under a big tree. My little sister flew a kite, while my father took photos of the flowers. In the afternoon, we fed the ducks by the lake. We got home at sunset, feeling relaxed and happy.",
        "translation": [
            "上周六天气温暖晴朗，我们一家去了家附近的公园。我们带上面包和水果，在一棵大树下野餐。妹妹放风筝，爸爸给花拍照。下午我们在湖边喂鸭子。日落时回到家，大家都很放松、开心。",
        ],
        "vocab": [
            {"term": "picnic", "pos": "n.", "meaning": "野餐。", "note": "复数 picnics。", "example": "Had a picnic."},
            {"term": "sunset", "pos": "n.", "meaning": "日落；傍晚。", "note": "复合词。", "example": "Got home at sunset."},
        ],
        "analysis": [
            {"sentence": "The weather was warm and sunny last Saturday, so our family went to the park near our home.", "structure": "因果句：天气好所以去公园。", "translation": "天气晴朗，全家去公园。", "note": "picnic=野餐。"}
        ],
    },
    "zhongkao_en-l285": {
        "title": "Zhongkao Listening Dictation: Buying Stationery",
        "tags": ["shopping", "dictation"],
        "passage_title": "Shopping for the New Term",
        "text": "Before the new term, I went to the stationery shop with my mother. I bought two notebooks, a pencil box and a box of crayons. The shop assistant showed me different kinds of pens, and I picked the blue one. Everything was not too expensive, and the total came to thirty yuan. I packed my schoolbag that night and felt ready for the first day.",
        "translation": [
            "新学期开始前，我和妈妈去文具店。我买了两本笔记本、一个铅笔盒和一盒蜡笔。店员给我看了几种笔，我选了蓝色那支。东西都不太贵，一共三十元。当晚我收拾好书包，为开学第一天做好了准备。",
        ],
        "vocab": [
            {"term": "stationery", "pos": "n.", "meaning": "文具。", "note": "不可数名词。", "example": "Stationery shop."},
            {"term": "total", "pos": "n.", "meaning": "总计；合计。", "note": "形容词 total。", "example": "The total came to thirty yuan."},
        ],
        "analysis": [
            {"sentence": "Everything was not too expensive, and the total came to thirty yuan.", "structure": "并列句：价格与合计金额。", "translation": "价格不贵，共三十元。", "note": "stationery=文具。"}
        ],
    },
    "zhongkao_en-l286": {
        "title": "Zhongkao Listening Dictation: Helping at Home",
        "tags": ["family", "dictation"],
        "passage_title": "Doing Housework Together",
        "text": "After dinner, I often help my parents clear the table and wash the dishes. My brother takes out the rubbish, and our sister sweeps the floor. Our parents say that every member of the family should share the housework. Working together takes only a short time, and the kitchen becomes clean again. I feel good when I can help at home.",
        "translation": [
            "晚饭后，我常帮父母收拾桌子、洗碗。弟弟倒垃圾，姐姐扫地。父母说家里每个人都应分担家务。一起动手花不了多少时间，厨房又变得干净。能帮上家里的忙，我感觉很好。",
        ],
        "vocab": [
            {"term": "housework", "pos": "n.", "meaning": "家务。", "note": "不可数名词。", "example": "Share the housework."},
            {"term": "rubbish", "pos": "n.", "meaning": "垃圾。", "note": "英式英语。", "example": "Takes out the rubbish."},
        ],
        "analysis": [
            {"sentence": "Our parents say that every member of the family should share the housework.", "structure": "宾语从句：家庭成员分担家务。", "translation": "父母说每人都应分担家务。", "note": "housework=家务。"}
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
        doc = {
            "meta": {
                "id": fid, "level": "zhongkao_en", "lang": "en",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "dictation", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": "Listen and write down the passage.", "score": 0,
                    "explain": "Check against the original sentence by sentence; each missing or wrong word deducts 0.5 points.",
                    "type": "dictation", "ans": b["text"], "options": [],
                }],
                "translation": b["translation"],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "zhongkao_en", "type": "dictation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()

# -*- coding: utf-8 -*-
"""生成 zhongkao_en retelling 补量 5 套（l287-l291），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "zhongkao_en-l287": {
        "title": "Zhongkao Listening Retelling: Sports Day",
        "tags": ["school", "retelling"],
        "passage_title": "The Relay Race",
        "text": "Last Friday, our class took part in the school relay race. We practiced running after class for two weeks. On the day, our runner passed the baton clearly, and our team finished second. We were tired but glad. Our teacher said the most important thing was to support one another, even if we did not win the first prize. The sports day ended with a group photo.",
        "ans": "Last Friday our class joined the school relay race and practiced after class for two weeks. On the day the runner passed the baton clearly, and we finished second. We were tired but glad. Our teacher said supporting one another mattered most, even without first prize. The day ended with a group photo.",
        "translation": [
            "上周五，我们班参加学校接力赛，课后练习了两周。比赛当天，选手顺利交棒，我们队得了第二名。大家累但高兴。老师说最重要的是互相支持，即使没拿到一等奖。运动会在一张合影中结束。",
        ],
        "vocab": [
            {"term": "relay", "pos": "n.", "meaning": "接力赛。", "note": "relay race 接力赛。", "example": "School relay race."},
            {"term": "baton", "pos": "n.", "meaning": "接力棒。", "note": "复数 batons。", "example": "Passed the baton."},
        ],
        "analysis": [
            {"sentence": "Our teacher said the most important thing was to support one another, even if we did not win the first prize.", "structure": "宾语从句 + 让步状语：互相支持最重要。", "translation": "老师说互相支持最重要。", "note": "baton=接力棒。"}
        ],
    },
    "zhongkao_en-l288": {
        "title": "Zhongkao Listening Retelling: A Pet Cat",
        "tags": ["hobby", "retelling"],
        "passage_title": "Looking After a Kitten",
        "text": "My family keeps a kitten named Mimi. She was small when she arrived, so we bought her soft food and a warm bed. Every morning I feed her before school, and in the evening we play with a ball of string. She likes to sleep on the sofa and watch the rain by the window. Taking care of her teaches me to be responsible, and she is now a member of our family.",
        "ans": "My family keeps a kitten named Mimi. She was small when she arrived, so we bought soft food and a warm bed. I feed her every morning before school, and in the evening we play with a ball of string. She sleeps on the sofa and watches the rain by the window. Looking after her teaches me responsibility, and she is now part of our family.",
        "translation": [
            "我家养了一只小猫，名叫咪咪。刚来时它很小，我们给它买了软食和暖和的小床。每天早上我上学前喂它，晚上我们用线球玩耍。它喜欢睡在沙发上，靠窗看雨。照顾它让我学会负责任，现在它已是家里的一员。",
        ],
        "vocab": [
            {"term": "kitten", "pos": "n.", "meaning": "小猫。", "note": "复数 kittens。", "example": "A kitten named Mimi."},
            {"term": "responsible", "pos": "adj.", "meaning": "负责任的。", "note": "名词 responsibility。", "example": "Teaches me to be responsible."},
        ],
        "analysis": [
            {"sentence": "Taking care of her teaches me to be responsible, and she is now a member of our family.", "structure": "动名词主语 + 并列：照顾猫咪的收获。", "translation": "照顾小猫学会负责，它已成家人。", "note": "kitten=小猫。"}
        ],
    },
    "zhongkao_en-l289": {
        "title": "Zhongkao Listening Retelling: Taking the Subway",
        "tags": ["travel", "retelling"],
        "passage_title": "Going to the Museum by Subway",
        "text": "Last Sunday, I visited the city museum with my cousin. We took the subway, which was fast and not crowded. We bought tickets at the station and read the map carefully. Inside the museum, we saw old coins and paintings, and a guide told us their stories. We took the subway home in the late afternoon. It was an easy and pleasant trip.",
        "ans": "Last Sunday I visited the city museum with my cousin. We took the subway, which was fast and not crowded, bought tickets at the station and read the map carefully. Inside, we saw old coins and paintings, and a guide told us their stories. We went home by subway in the late afternoon. It was an easy and pleasant trip.",
        "translation": [
            "上周日，我和表哥去市博物馆。我们坐地铁，又快又不挤。在车站买票，仔细看了地图。馆内我们看了古钱币和绘画，讲解员讲了它们的故事。傍晚我们坐地铁回家。这趟出行轻松愉快。",
        ],
        "vocab": [
            {"term": "subway", "pos": "n.", "meaning": "地铁。", "note": "美式英语。", "example": "Took the subway."},
            {"term": "museum", "pos": "n.", "meaning": "博物馆。", "note": "复数 museums。", "example": "City museum."},
        ],
        "analysis": [
            {"sentence": "We bought tickets at the station and read the map carefully.", "structure": "并列谓语：买票与看地图。", "translation": "车站买票，细看地图。", "note": "subway=地铁。"}
        ],
    },
    "zhongkao_en-l290": {
        "title": "Zhongkao Listening Retelling: Library Volunteer",
        "tags": ["school", "retelling"],
        "passage_title": "Helping in the School Library",
        "text": "After class on Wednesdays, I volunteer in the school library. I put books back on the right shelves and help classmates find what they need. The librarian taught me to order the books by their numbers. Some books are about science, and others are storybooks. The work is quiet and simple, but it makes the library tidy, and I enjoy helping others.",
        "ans": "On Wednesdays after class I volunteer in the school library. I put books back on the right shelves and help classmates find what they need. The librarian taught me to order books by their numbers. Some are science books and others storybooks. The work is quiet and simple, but it keeps the library tidy, and I enjoy helping others.",
        "translation": [
            "每周三课后，我在学校图书馆做志愿者。我把书放回正确的书架，帮同学找需要的书。管理员教我按编号排列图书。有些是科学书，有些是故事书。工作安静简单，但让图书馆保持整洁，我也乐意帮助别人。",
        ],
        "vocab": [
            {"term": "volunteer", "pos": "v.", "meaning": "自愿帮忙；做志愿者。", "note": "名词 volunteer。", "example": "I volunteer."},
            {"term": "shelf", "pos": "n.", "meaning": "书架；搁板。", "note": "复数 shelves。", "example": "Right shelves."},
        ],
        "analysis": [
            {"sentence": "The work is quiet and simple, but it makes the library tidy, and I enjoy helping others.", "structure": "转折并列：工作简单却有价值。", "translation": "工作安静简单，使图书馆整洁。", "note": "shelf=书架。"}
        ],
    },
    "zhongkao_en-l291": {
        "title": "Zhongkao Listening Retelling: A Rainy Morning",
        "tags": ["weather", "retelling"],
        "passage_title": "Going to School in the Rain",
        "text": "This morning it rained heavily, so I wore my raincoat and carried an umbrella. My father drove me to school to save time. On the way, we passed a bus stop where many students waited. I put my umbrella in the classroom stand and shook the water off my coat. By the time the first class began, the rain had slowed down. I was glad not to be late.",
        "ans": "This morning it rained heavily, so I wore my raincoat and carried an umbrella. My father drove me to school to save time. We passed a bus stop where many students waited. I put my umbrella in the classroom stand and shook water off my coat. By the first class the rain had slowed down, and I was glad not to be late.",
        "translation": [
            "今早下大雨，我穿雨衣、带伞。爸爸为省时间开车送我上学。路上经过一个公交站，许多学生在等车。我把伞放在教室伞架，抖掉外套上的水。第一节课开始时雨变小了，我很高兴没有迟到。",
        ],
        "vocab": [
            {"term": "raincoat", "pos": "n.", "meaning": "雨衣。", "note": "复合词。", "example": "Wore my raincoat."},
            {"term": "umbrella", "pos": "n.", "meaning": "雨伞。", "note": "复数 umbrellas。", "example": "Carried an umbrella."},
        ],
        "analysis": [
            {"sentence": "My father drove me to school to save time.", "structure": "目的状语：开车送学为省时间。", "translation": "爸爸开车送学省时间。", "note": "umbrella=雨伞。"}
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
        tr = b["translation"] if isinstance(b["translation"], list) else [b["translation"]]
        n_seg = len([x for x in b["text"].split("\n") if x.strip()])
        assert len(tr) == n_seg, f"{fn} 译文段数不符"
        doc = {
            "meta": {
                "id": fid, "level": "zhongkao_en", "lang": "en",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "retelling", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": "Retell the passage in your own words (about 50-70 words).", "score": 0,
                    "explain": "Cover who, what, when, where and result clearly; fluent and coherent.",
                    "type": "retelling", "ans": b["ans"], "options": [],
                }],
                "translation": tr,
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "zhongkao_en", "type": "retelling",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()

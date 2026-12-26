# -*- coding: utf-8 -*-
"""生成 mhk3 translation 翻译题补量 5 套（l300-l304），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "mhk3-l300": {
        "title": "MHK三级听力「翻译题」练习：借还图书",
        "tags": ["图书馆", "翻译"],
        "passage_title": "在图书馆借书",
        "text": "W: 你好，我想借这本关于中国历史的书，可以吗？\nM: 当然可以，请出示你的借书证。这本书可以借三十天，记得按时归还。\nW: 好的，请问可以续借吗？如果没看完怎么办？",
        "translation": [
            "W: Hello, I'd like to borrow this book on Chinese history, may I?",
            "M: Of course. Please show your library card. You may keep it for thirty days and return it on time.",
            "W: Sure. Can I renew it if I haven't finished reading?",
        ],
        "vocab": [
            {"term": "借书证", "pos": "名词", "meaning": "借书时出示的凭证。", "note": "出示借书证。", "example": "请出示你的借书证。"},
            {"term": "归还", "pos": "动词", "meaning": "把借的东西还回原处。", "note": "按时归还。", "example": "记得按时归还。"},
            {"term": "续借", "pos": "动词", "meaning": "到期后继续借用。", "note": "可以续借。", "example": "请问可以续借吗。"},
        ],
        "analysis": [
            {"sentence": "这本书可以借三十天，记得按时归还。", "structure": "并列：说明借阅期限与归还要求。", "translation": "Keep the book thirty days and return on time.", "note": "续借=renew。"}
        ],
    },
    "mhk3-l301": {
        "title": "MHK三级听力「翻译题」练习：预约看病",
        "tags": ["就医预约", "翻译"],
        "passage_title": "电话预约门诊",
        "text": "M: 您好，我想预约明天下午看一下牙疼。\nW: 好的，明天下午三点还有一个号，您看方便吗？\nM: 可以，我叫张伟，联系电话是138开头的那个号码。",
        "translation": [
            "M: Hello, I'd like to make an appointment tomorrow afternoon for a toothache.",
            "W: Okay, there is one slot left at three tomorrow afternoon. Is that convenient for you?",
            "M: That works. My name is Zhang Wei, and my phone number starts with 138.",
        ],
        "vocab": [
            {"term": "预约", "pos": "动词", "meaning": "事先约定时间。", "note": "预约看病。", "example": "我想预约明天下午。"},
            {"term": "牙疼", "pos": "名词", "meaning": "牙齿疼痛。", "note": "缓解牙疼。", "example": "看一下牙疼。"},
            {"term": "号码", "pos": "名词", "meaning": "电话号码。", "note": "联系号码。", "example": "联系电话是138开头的那个号码。"},
        ],
        "analysis": [
            {"sentence": "好的，明天下午三点还有一个号，您看方便吗？", "structure": "询问：告知余号并询问是否方便。", "translation": "One slot at 3 p.m. tomorrow; is it convenient?", "note": "预约=appointment。"}
        ],
    },
    "mhk3-l302": {
        "title": "MHK三级听力「翻译题」练习：周末郊游",
        "tags": ["休闲出行", "翻译"],
        "passage_title": "周末去郊外",
        "text": "W: 这周末天气不错，我们一起去郊外爬山怎么样？\nM: 好啊，我顺便带上相机，路上可以拍些照片。\nW: 那我们早上八点在学校门口集合，记得穿一双舒服的运动鞋。",
        "translation": [
            "W: The weather is nice this weekend. How about going hiking in the suburbs together?",
            "M: Great. I'll bring my camera and take some photos along the way.",
            "W: Then let's meet at the school gate at eight in the morning. Remember to wear comfortable sports shoes.",
        ],
        "vocab": [
            {"term": "郊外", "pos": "名词", "meaning": "城市外面的乡村地带。", "note": "去郊外。", "example": "我们一起去郊外爬山。"},
            {"term": "相机", "pos": "名词", "meaning": "拍照的设备。", "note": "带上相机。", "example": "我顺便带上相机。"},
            {"term": "集合", "pos": "动词", "meaning": "聚集到一起。", "note": "校门口集合。", "example": "早上八点在学校门口集合。"},
        ],
        "analysis": [
            {"sentence": "那我们早上八点在学校门口集合，记得穿一双舒服的运动鞋。", "structure": "祈使并列：约定集合时间地点与穿着提醒。", "translation": "Meet at the gate at 8 a.m. in comfortable shoes.", "note": "郊外=suburbs。"}
        ],
    },
    "mhk3-l303": {
        "title": "MHK三级听力「翻译题」练习：咨询公交",
        "tags": ["交通出行", "翻译"],
        "passage_title": "询问公交线路",
        "text": "M: 请问，去火车站应该坐哪一路公共汽车？\nW: 你可以坐12路，到终点站下车，再换乘地铁二号线。\nM: 一共要花多长时间？堵车的话可能会慢一些。",
        "translation": [
            "M: Excuse me, which bus should I take to the railway station?",
            "W: You can take Bus 12, get off at the last stop, then transfer to Subway Line 2.",
            "M: How long does it take in total? It may be slower if there is traffic.",
        ],
        "vocab": [
            {"term": "公共汽车", "pos": "名词", "meaning": "城市公交车辆。", "note": "坐公共汽车。", "example": "坐哪一路公共汽车。"},
            {"term": "终点站", "pos": "名词", "meaning": "线路的最后一站。", "note": "到终点站。", "example": "到终点站下车。"},
            {"term": "换乘", "pos": "动词", "meaning": "下了一辆车改乘另一辆。", "note": "换乘地铁。", "example": "再换乘地铁二号线。"},
        ],
        "analysis": [
            {"sentence": "你可以坐12路，到终点站下车，再换乘地铁二号线。", "structure": "承接复句：乘车、下车、换乘三步连贯。", "translation": "Take Bus 12 to the last stop, then transfer to Line 2.", "note": "换乘=transfer。"}
        ],
    },
    "mhk3-l304": {
        "title": "MHK三级听力「翻译题」练习：食堂就餐",
        "tags": ["饮食就餐", "翻译"],
        "passage_title": "在食堂点菜",
        "text": "W: 今天食堂有什么好吃的？我想吃一份炒菜和一碗米饭。\nM: 今天的番茄鸡蛋和红烧豆腐都不错，价格也实惠。\nW: 那我要这两份，再帮我倒一杯温水，谢谢。",
        "translation": [
            "W: What's good at the canteen today? I'd like a stir-fry and a bowl of rice.",
            "M: The tomato and egg and braised tofu are both good today, and the prices are affordable.",
            "W: Then I'll take those two. Please pour me a cup of warm water, thank you.",
        ],
        "vocab": [
            {"term": "食堂", "pos": "名词", "meaning": "集中供餐的地方。", "note": "学校食堂。", "example": "今天食堂有什么好吃的。"},
            {"term": "炒菜", "pos": "名词", "meaning": "炒制的菜肴。", "note": "一份炒菜。", "example": "我想吃一份炒菜和一碗米饭。"},
            {"term": "实惠", "pos": "形容词", "meaning": "价格公道合算。", "note": "价格实惠。", "example": "价格也实惠。"},
        ],
        "analysis": [
            {"sentence": "今天的番茄鸡蛋和红烧豆腐都不错，价格也实惠。", "structure": "并列：评价菜品味与价格。", "translation": "The tomato egg and braised tofu taste good and are affordable.", "note": "食堂=canteen。"}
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
                "id": fid, "level": "mhk3", "lang": "zh",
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
            "file": fn, "level": "mhk3", "type": "translation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()

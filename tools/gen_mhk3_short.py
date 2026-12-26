# -*- coding: utf-8 -*-
"""生成 mhk3 short 问答题补量 5 套（l290-l294），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "mhk3-l290": {
        "title": "MHK三级听力「问答题」练习：问路",
        "tags": ["问路", "问答"],
        "passage_title": "去图书馆怎么走",
        "text": "M: 请问，去学校图书馆该怎么走？\nW: 你沿着这条马路一直往前走，到十字路口右转。\nM: 图书馆离这里远吗？\nW: 不远，步行大概十分钟就到了。\nM: 旁边有没有什么明显的标志？\nW: 有，图书馆对面是一家很大的超市。",
        "q": "女生说图书馆旁边有什么明显的标志？",
        "ans": "图书馆对面是一家很大的超市。",
        "explain": "得分点1：答出图书馆对面的超市；得分点2：答案明确具体。",
        "translation": [
            "M: Excuse me, how do I get to the school library?",
            "W: Go straight along this road and turn right at the crossing.",
            "M: Is the library far from here?",
            "W: Not far; it takes about ten minutes on foot.",
            "M: Is there any obvious landmark nearby?",
            "W: Yes, opposite the library there is a very big supermarket.",
        ],
        "vocab": [
            {"term": "十字路口", "pos": "名词", "meaning": "两条道路交叉的地方。", "note": "十字路口。", "example": "到十字路口右转。"},
            {"term": "步行", "pos": "动词", "meaning": "走路前行。", "note": "步行十分钟。", "example": "步行大概十分钟就到了。"},
            {"term": "标志", "pos": "名词", "meaning": "可供识别的标记。", "note": "明显标志。", "example": "旁边有没有什么明显的标志。"},
        ],
        "analysis": [
            {"sentence": "你沿着这条马路一直往前走，到十字路口右转。", "structure": "祈使句：先讲直行方向，再讲转弯地点。", "translation": "Go straight and turn right at the crossing.", "note": "十字路口=crossing。"}
        ],
    },
    "mhk3-l291": {
        "title": "MHK三级听力「问答题」练习：买外套",
        "tags": ["购物", "问答"],
        "passage_title": "挑一件外套",
        "text": "W: 这件蓝色的外套多少钱？\nM: 标价三百八十元，今天打八折。\nW: 有没有小一号的？我穿这件有点大。\nM: 我看看，小一号的只剩最后一件了。\nW: 可以试穿一下吗？\nM: 当然可以，试衣间在那边。",
        "q": "这件外套今天打几折？",
        "ans": "今天打八折。",
        "explain": "得分点1：答出折扣为八折；得分点2：与对话信息一致。",
        "translation": [
            "W: How much is this blue jacket?",
            "M: The price is 380 yuan, and it is 20% off today.",
            "W: Do you have a smaller size? This one is a bit big on me.",
            "M: Let me check; only the last one is left in a smaller size.",
            "W: Can I try it on?",
            "M: Of course; the fitting room is over there.",
        ],
        "vocab": [
            {"term": "外套", "pos": "名词", "meaning": "穿在外面的衣服。", "note": "蓝色外套。", "example": "这件蓝色的外套多少钱。"},
            {"term": "八折", "pos": "名词", "meaning": "按原价百分之八十出售。", "note": "打八折。", "example": "今天打八折。"},
            {"term": "试衣间", "pos": "名词", "meaning": "试穿衣服的房间。", "note": "试衣间。", "example": "试衣间在那边。"},
        ],
        "analysis": [
            {"sentence": "标价三百八十元，今天打八折。", "structure": "并列：先标原价，再说明当日折扣。", "translation": "Listed at 380 yuan, 20% off today.", "note": "试衣间=fitting room。"}
        ],
    },
    "mhk3-l292": {
        "title": "MHK三级听力「问答题」练习：周末天气",
        "tags": ["天气", "问答"],
        "passage_title": "周末去放风筝",
        "text": "M: 明天天气怎么样？适合出门吗？\nW: 预报说晴天，不过风有点大。\nM: 那我们还去公园放风筝吗？\nW: 风大正好放风筝，下午去比较暖和。\nM: 要不要带件外套？\nW: 要的，傍晚气温会降下来。",
        "q": "女生建议要不要带外套？为什么？",
        "ans": "要带，因为傍晚气温会降下来。",
        "explain": "得分点1：答出要带外套；得分点2：说明傍晚降温的原因。",
        "translation": [
            "M: What will the weather be like tomorrow? Is it good for going out?",
            "W: The forecast says sunny, but a bit windy.",
            "M: Then shall we still fly kites in the park?",
            "W: Strong wind is just right for kite flying; it is warmer in the afternoon.",
            "M: Should we bring a jacket?",
            "W: Yes, the temperature will drop in the evening.",
        ],
        "vocab": [
            {"term": "预报", "pos": "名词", "meaning": "事先预测的天气情况。", "note": "天气预报。", "example": "预报说晴天。"},
            {"term": "放风筝", "pos": "动宾", "meaning": "把风筝放到空中。", "note": "去放风筝。", "example": "我们还去公园放风筝吗。"},
            {"term": "气温", "pos": "名词", "meaning": "空气的温度。", "note": "气温下降。", "example": "傍晚气温会降下来。"},
        ],
        "analysis": [
            {"sentence": "风大正好放风筝，下午去比较暖和。", "structure": "因果承接：风大适合放风筝，下午更暖和。", "translation": "Wind suits kite flying, and the afternoon is warmer.", "note": "气温=temperature。"}
        ],
    },
    "mhk3-l293": {
        "title": "MHK三级听力「问答题」练习：看医生",
        "tags": ["健康就医", "问答"],
        "passage_title": "休息不好来看医生",
        "text": "W: 医生，我最近总是睡不好，头也疼。\nM: 先量一下体温，看看有没有发烧。\nW: 我没有发烧，就是最近压力太大了。\nM: 你要注意休息，晚上尽量不要熬夜。\nW: 需要吃药吗？\nM: 暂时不用，放松几天应该就会好转。",
        "q": "医生建议女生晚上注意什么？",
        "ans": "注意休息，晚上尽量不要熬夜。",
        "explain": "得分点1：答出注意休息；得分点2：答出不要熬夜。",
        "translation": [
            "W: Doctor, I have been sleeping poorly and having headaches lately.",
            "M: Let me take your temperature first and see if you have a fever.",
            "W: I have no fever; I have just been under too much pressure lately.",
            "M: You should rest well and try not to stay up late at night.",
            "W: Do I need to take medicine?",
            "M: Not for now; you should improve after a few days of relaxing.",
        ],
        "vocab": [
            {"term": "体温", "pos": "名词", "meaning": "身体的温度。", "note": "量体温。", "example": "先量一下体温。"},
            {"term": "压力", "pos": "名词", "meaning": "精神上的负担。", "note": "压力大。", "example": "最近压力太大了。"},
            {"term": "熬夜", "pos": "动词", "meaning": "深夜还不睡觉。", "note": "不要熬夜。", "example": "晚上尽量不要熬夜。"},
        ],
        "analysis": [
            {"sentence": "你要注意休息，晚上尽量不要熬夜。", "structure": "并列祈使：休息与不熬夜两条建议。", "translation": "Rest well and avoid staying up late.", "note": "压力=pressure。"}
        ],
    },
    "mhk3-l294": {
        "title": "MHK三级听力「问答题」练习：业余爱好",
        "tags": ["爱好", "问答"],
        "passage_title": "周末去书店",
        "text": "M: 你周末一般喜欢做什么？\nW: 我喜欢去书店看看书，偶尔也听音乐。\nM: 你喜欢看哪一类的书？\nW: 散文和故事书，小说看得比较少。\nM: 要不要一起去新开的那家书店？\nW: 好啊，周六下午我们在门口见。",
        "q": "女生喜欢看哪一类的书？",
        "ans": "散文和故事书，小说看得比较少。",
        "explain": "得分点1：答出散文和故事书；得分点2：补充小说看得少。",
        "translation": [
            "M: What do you usually like to do on weekends?",
            "W: I like reading in bookstores and sometimes listen to music.",
            "M: What kind of books do you enjoy?",
            "W: Essays and storybooks; I read novels less often.",
            "M: Shall we go to the newly opened bookstore together?",
            "W: Sure, let's meet at the gate on Saturday afternoon.",
        ],
        "vocab": [
            {"term": "散文", "pos": "名词", "meaning": "一种抒情叙事的文学体裁。", "note": "读散文。", "example": "散文和故事书。"},
            {"term": "故事书", "pos": "名词", "meaning": "收录故事的读物。", "note": "故事书。", "example": "散文和故事书。"},
            {"term": "偶尔", "pos": "副词", "meaning": "不经常，有时候。", "note": "偶尔听音乐。", "example": "偶尔也听音乐。"},
        ],
        "analysis": [
            {"sentence": "我喜欢去书店看看书，偶尔也听音乐。", "structure": "并列：主爱好与次爱好并列。", "translation": "I read in bookstores and occasionally listen to music.", "note": "散文=essay。"}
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
                "id": fid, "level": "mhk3", "lang": "zh",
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
            "file": fn, "level": "mhk3", "type": "short",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()

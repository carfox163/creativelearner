# -*- coding: utf-8 -*-
"""生成 zhongkao_en summary 概括题补量 5 套（l297-l301），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "zhongkao_en-l297": {
        "title": "Zhongkao Listening Summary: Library Rules",
        "tags": ["school", "summary"],
        "passage_title": "Using the School Library",
        "text": "The school library is open after class on weekdays. Students may borrow two books at a time and keep them for one week. Books must be put back on the right shelf after reading. In the reading room, everyone keeps quiet and does not talk loudly. The librarian can help you find books, and she also records when each book is borrowed. Following these rules keeps the library tidy and friendly for everyone.",
        "translation": [
            "学校图书馆工作日课后开放。学生一次可借两本书，借期一周。读完后须把书放回正确书架。阅览室内大家保持安静，不大声说话。管理员可以帮你找书，并登记每本书的借阅时间。遵守这些规则，图书馆才能对每个人都整洁友好。",
        ],
        "ans": "The school library opens after class on weekdays. Students borrow two books at a time for one week, and return them to the right shelf afterwards. In the reading room everyone stays quiet and does not talk loudly. The librarian helps find books and records borrowing times. These rules keep the library tidy and friendly for everyone.",
        "q": "Summarize how to use the school library in 40-60 words.",
        "explain": "Cover opening time, borrowing rule, shelf return, quiet rule and librarian help.",
        "vocab": [
            {"term": "library", "pos": "n.", "meaning": "图书馆。", "note": "复数 libraries。", "example": "School library."},
            {"term": "shelf", "pos": "n.", "meaning": "书架；搁板。", "note": "复数 shelves。", "example": "Right shelf."},
        ],
        "analysis": [
            {"sentence": "Following these rules keeps the library tidy and friendly for everyone.", "structure": "动名词主语：规则使图书馆整洁友好。", "translation": "遵守规则，图书馆整洁友好。", "note": "shelf=书架。"}
        ],
    },
    "zhongkao_en-l298": {
        "title": "Zhongkao Listening Summary: Running Habit",
        "tags": ["health", "summary"],
        "passage_title": "Keeping Fit by Running",
        "text": "Many students take up running to keep healthy. A short run three times a week is enough, and it is better to run in the park than on busy roads. Wearing sports shoes and drinking water before the run helps prevent injury. Running after school also clears the mind and improves sleep at night. Some students run together so they can encourage one another. In the long run, this simple habit builds both body and mood.",
        "translation": [
            "许多学生开始跑步以保持健康。一周短跑三次就足够，在公园里跑比在繁忙道路上好。穿运动鞋、跑前喝水有助于防止受伤。放学后跑步还能理清思路，改善夜间睡眠。有些学生结伴跑步，互相鼓励。久而久之，这个简单习惯既强身又愉悦心情。",
        ],
        "ans": "Many students run to keep healthy. A short run three times a week is enough, preferably in the park rather than on busy roads. Sports shoes and water before running help prevent injury. After-school running clears the mind and improves sleep, and running together lets students encourage each other. Over time this habit builds body and mood.",
        "q": "Summarize how running helps students in 40-60 words.",
        "explain": "Cover frequency, place, safe practice, benefits and running together.",
        "vocab": [
            {"term": "running", "pos": "n.", "meaning": "跑步。", "note": "动词 run。", "example": "Take up running."},
            {"term": "habit", "pos": "n.", "meaning": "习惯。", "note": "复数 habits。", "example": "This simple habit."},
        ],
        "analysis": [
            {"sentence": "Running after school also clears the mind and improves sleep at night.", "structure": "并列谓语：跑步的两点益处。", "translation": "跑步理清思路、改善睡眠。", "note": "habit=习惯。"}
        ],
    },
    "zhongkao_en-l299": {
        "title": "Zhongkao Listening Summary: Planting Trees",
        "tags": ["environment", "summary"],
        "passage_title": "Tree-planting Day",
        "text": "On Tree-planting Day, our class planted young trees along the school playground. First, we dug holes in the soft soil, then put each tree in and filled the hole with earth. We watered the trees and tied them to short sticks so they would stand straight. The teacher said trees give shade and clean the air, and that we should check them again in spring. Our class felt proud to make the school greener.",
        "translation": [
            "植树节那天，我们班在学校操场边种了小树。先在松软的土里挖坑，再把树放入，用土填好。我们浇了水，把树绑在短木棍上，让它直立。老师说树木遮阴、净化空气，春天还要再来看护。能让校园更绿，全班都很自豪。",
        ],
        "ans": "On Tree-planting Day our class planted young trees along the playground. We dug holes in soft soil, put each tree in and filled the hole with earth, then watered the trees and tied them to sticks to stand straight. The teacher said trees give shade and clean the air, and should be checked again in spring. The class felt proud to make the school greener.",
        "q": "Summarize the tree-planting activity in 40-60 words.",
        "explain": "Cover when/where, steps, watering/support, teacher's words and feeling.",
        "vocab": [
            {"term": "plant", "pos": "v.", "meaning": "种植。", "note": "名词 plant 植物。", "example": "Planted young trees."},
            {"term": "soil", "pos": "n.", "meaning": "土壤；泥土。", "note": "不可数名词。", "example": "Soft soil."},
        ],
        "analysis": [
            {"sentence": "The teacher said trees give shade and clean the air, and that we should check them again in spring.", "structure": "宾语从句并列：树木作用与复查安排。", "translation": "树木遮阴净气，春天再看护。", "note": "soil=泥土。"}
        ],
    },
    "zhongkao_en-l300": {
        "title": "Zhongkao Listening Summary: Sharing Chores",
        "tags": ["family", "summary"],
        "passage_title": "Helping at Home",
        "text": "In many families, members share the housework instead of leaving it to one person. After dinner, children clear the table, wash dishes and sweep the floor, while parents prepare the next day's food. Each chore takes little time when done together. Doing housework teaches children to be responsible and to care for the home. It also brings the family closer, as everyone works toward the same clean and comfortable room.",
        "translation": [
            "许多家庭里，成员分担家务，而不是全留给一个人。晚饭后，孩子收拾桌子、洗碗、扫地，父母准备第二天的食物。一起动手，每件家务都花不了多少时间。做家务让孩子学会负责、关爱家庭。它也让家人更亲密，因为大家都在为同一个整洁舒适的家出力。",
        ],
        "ans": "In many families members share housework instead of leaving it to one person. After dinner children clear the table, wash dishes and sweep the floor, while parents prepare next day's food. Each chore takes little time when done together. Doing housework teaches responsibility and care for the home, and brings the family closer toward a clean, comfortable room.",
        "q": "Summarize why families share housework in 40-60 words.",
        "explain": "Cover sharing, dinner chores, time saved, responsibility and family closeness.",
        "vocab": [
            {"term": "housework", "pos": "n.", "meaning": "家务。", "note": "不可数名词。", "example": "Share the housework."},
            {"term": "chore", "pos": "n.", "meaning": "家务杂事。", "note": "复数 chores。", "example": "Each chore takes little time."},
        ],
        "analysis": [
            {"sentence": "Doing housework teaches children to be responsible and to care for the home.", "structure": "动名词主语 + 并列宾语：家务的教育意义。", "translation": "做家务学会负责、关爱家庭。", "note": "chore=家务事。"}
        ],
    },
    "zhongkao_en-l301": {
        "title": "Zhongkao Listening Summary: Sunday Picnic",
        "tags": ["travel", "summary"],
        "passage_title": "A Picnic by the Lake",
        "text": "The weather was sunny last Sunday, so our family had a picnic by the lake. We brought bread, fruit and juice, and set up under a big tree away from the water. My brother fed the ducks, and my mother took photos of the hills across the lake. We walked along the bank before going home, and felt rested after a busy week. A simple outdoor meal made the whole day pleasant.",
        "translation": [
            "上周日天气晴朗，我们一家在湖边野餐。带上面包、水果和果汁，在临水的大树下铺开垫子。弟弟喂鸭子，妈妈给湖对岸的小山拍照。回家前我们沿湖岸散步，忙碌一周后都很放松。一顿简单的户外饭让一整天都很愉快。",
        ],
        "ans": "The weather was sunny last Sunday, so the family had a picnic by the lake. They brought bread, fruit and juice and sat under a big tree away from the water. The brother fed the ducks, and the mother took photos of the hills across the lake. They walked along the bank before going home and felt rested. A simple outdoor meal made the day pleasant.",
        "q": "Summarize the Sunday picnic in 40-60 words.",
        "explain": "Cover weather, place, food, activities, walk home and feeling.",
        "vocab": [
            {"term": "picnic", "pos": "n.", "meaning": "野餐。", "note": "复数 picnics。", "example": "Had a picnic."},
            {"term": "sunny", "pos": "adj.", "meaning": "晴朗的。", "note": "名词 sun。", "example": "Weather was sunny."},
        ],
        "analysis": [
            {"sentence": "A simple outdoor meal made the whole day pleasant.", "structure": "主谓宾宾补：户外饭使一天愉快。", "translation": "简单户外饭令全天愉快。", "note": "picnic=野餐。"}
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
                "type": "summary", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": b["q"], "score": 0,
                    "explain": b["explain"],
                    "type": "summary", "ans": b["ans"], "options": [],
                }],
                "translation": b["translation"],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "zhongkao_en", "type": "summary",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()

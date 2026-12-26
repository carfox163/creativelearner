# -*- coding: utf-8 -*-
"""生成 ielts translation 翻译题补量 5 套（l302-l306），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "ielts-l302": {
        "title": "IELTS Listening Translation: Renting a Room",
        "tags": ["housing", "translation"],
        "passage_title": "Asking About a Rental Room",
        "text": "M: Good afternoon, I'm calling about the room advertised online. Is it still available? W: Yes, it's on the third floor, furnished with a bed and a desk. The rent is paid monthly, and utilities are shared among tenants. M: Could I arrange a viewing this weekend? I'm also interested in the lease length and the deposit.",
        "translation": [
            "男：下午好，我打电话是想咨询网上登的那间房，还空着吗？女：还在，在三楼，配有床和书桌。租金按月支付，水电由合租人分摊。男：这周末能安排看房吗？我也想了解租期长短和押金。",
        ],
        "ans": "男：下午好，我打电话咨询网上登的那间房，请问还空着吗？女：还在，在三楼，配有床和书桌。租金按月支付，水电由合租人共同分摊。男：这周末能安排看房吗？我也想了解租期长短和押金。",
        "explain": "Cover availability, furniture, rent and utilities, viewing, lease and deposit; omit/mistranslate key points.",
        "vocab": [
            {"term": "available", "pos": "adj.", "meaning": "可用的；空着的。", "note": "名词 availability。", "example": "Is it still available?"},
            {"term": "furnished", "pos": "adj.", "meaning": "带家具的。", "note": "名词 furniture。", "example": "Furnished with a bed and a desk."},
            {"term": "deposit", "pos": "n.", "meaning": "押金；定金。", "note": "也可作动词。", "example": "The deposit."},
        ],
        "analysis": [
            {"sentence": "The rent is paid monthly, and utilities are shared among tenants.", "structure": "并列：租金周期与费用分摊。", "translation": "租金按月付，水电由合租人分摊。", "note": "furnished=带家具的。"}
        ],
    },
    "ielts-l303": {
        "title": "IELTS Listening Translation: Course Enrollment",
        "tags": ["study", "translation"],
        "passage_title": "Signing Up for a Language Course",
        "text": "W: Hello, I'd like to enroll in the intermediate Spanish course. Does it run on weekdays or weekends? M: It meets twice a week, Tuesday and Thursday evenings, for eight weeks. Course materials are included, and a certificate is issued at the end. W: Is there a trial class before I commit, and how large is the average group?",
        "translation": [
            "女：你好，我想报中级西班牙语班。课程是工作日还是周末上？男：每周两次，周二和周四晚上，共八周。教材费用已包含，结课时颁发证书。女：报名前有试听课吗？一般小组有多少人？",
        ],
        "ans": "女：你好，我想报中级西班牙语课程。课程安排在工作日还是周末？男：每周两次，周二和周四晚上，为期八周。教材费用已包含，结课时颁发证书。女：确定报名前有试听课吗？小组平均有多少人？",
        "explain": "Cover course level, schedule, duration, materials, certificate, trial class and group size.",
        "vocab": [
            {"term": "enroll", "pos": "v.", "meaning": "注册；报名。", "note": "名词 enrollment。", "example": "Enroll in the course."},
            {"term": "certificate", "pos": "n.", "meaning": "证书；证明。", "note": "也作 certification。", "example": "A certificate is issued."},
            {"term": "trial", "pos": "adj.", "meaning": "试用的；试听的。", "note": "trial class 试听。", "example": "A trial class."},
        ],
        "analysis": [
            {"sentence": "Course materials are included, and a certificate is issued at the end.", "structure": "并列：包含教材与结业证书。", "translation": "含教材，结业发证书。", "note": "enroll=报名。"}
        ],
    },
    "ielts-l304": {
        "title": "IELTS Listening Translation: Asking Directions",
        "tags": ["travel", "translation"],
        "passage_title": "Finding the Terminal at the Airport",
        "text": "M: Excuse me, I need to get to Terminal B. Is the shuttle train free, or do I buy a ticket? W: The shuttle runs every five minutes and is free for transfer passengers. It departs from the platform outside Gate 12. M: About how long does it take to reach Terminal B, and are there signs along the way?",
        "translation": [
            "男：打扰一下，我要去 B 航站楼。接驳列车免费，还是需要买票？女：接驳车每五分钟一班，中转旅客免费乘坐，从 12 号门外的站台发车。男：到 B 航站楼大约要多久？沿途有指示牌吗？",
        ],
        "ans": "男：打扰一下，我要前往 B 航站楼。接驳列车是免费的，还是需要买票？女：接驳车每五分钟一班，中转旅客可免费乘坐，从 12 号门外的站台发车。男：到 B 航站楼大约需要多长时间？沿途有指示牌吗？",
        "explain": "Cover terminal, shuttle fare, frequency, boarding point, travel time and signs.",
        "vocab": [
            {"term": "terminal", "pos": "n.", "meaning": "航站楼；终点站。", "note": "也可作形容词。", "example": "Terminal B."},
            {"term": "shuttle", "pos": "n.", "meaning": "接驳班车；摆渡车。", "note": "shuttle train 接驳列车。", "example": "The shuttle runs every five minutes."},
            {"term": "transfer", "pos": "n.", "meaning": "中转；换乘。", "note": "也可作动词。", "example": "Transfer passengers."},
        ],
        "analysis": [
            {"sentence": "The shuttle runs every five minutes and is free for transfer passengers.", "structure": "并列：班次频率与免费对象。", "translation": "接驳车五分钟一班，中转旅客免费。", "note": "terminal=航站楼。"}
        ],
    },
    "ielts-l305": {
        "title": "IELTS Listening Translation: Ordering Coffee",
        "tags": ["service", "translation"],
        "passage_title": "Ordering at the Cafe",
        "text": "W: Hi, could I have a medium latte, with oat milk rather than dairy? M: Sure. Would you like it hot or iced, and anything to eat? W: Hot, please. I'll take a slice of banana bread. Could I have the bill separately from my friend's?",
        "translation": [
            "女：你好，能给我来一份中杯拿铁，用燕麦奶而不是普通牛奶吗？男：好的，要热的还是冰的？要点吃的吗？女：热的。我再来一片香蕉面包。账单能和我朋友的分开算吗？",
        ],
        "ans": "女：你好，我要一杯中杯拿铁，用燕麦奶而不是牛奶。男：好的，要热的还是冰的？需要点什么吃的吗？女：热的，再来一片香蕉面包。账单可以和我朋友的分开结算吗？",
        "explain": "Cover drink size, milk type, hot/iced, food item and separate bill.",
        "vocab": [
            {"term": "medium", "pos": "adj.", "meaning": "中号的；中等的。", "note": "也可作名词。", "example": "A medium latte."},
            {"term": "oat", "pos": "n.", "meaning": "燕麦。", "note": "oat milk 燕麦奶。", "example": "Oat milk."},
            {"term": "slice", "pos": "n.", "meaning": "薄片；一份。", "note": "a slice of 一片。", "example": "A slice of banana bread."},
        ],
        "analysis": [
            {"sentence": "Could I have the bill separately from my friend's?", "structure": "请求句：账单分开结算。", "translation": "账单能和朋友分开算吗？", "note": "slice=一片。"}
        ],
    },
    "ielts-l306": {
        "title": "IELTS Listening Translation: Medical Appointment",
        "tags": ["health", "translation"],
        "passage_title": "Booking a Doctor's Visit",
        "text": "M: Hello, I'd like to book a general check-up next week. I have mild headaches and occasional fatigue, but no fever. W: We have slots on Monday morning and Wednesday afternoon. Please bring your medical record and arrive fifteen minutes early to fill in the form. M: Is the consultation covered by student insurance, and should I bring any test reports?",
        "translation": [
            "男：你好，我想预约下周做一次常规体检。我有点头疼，偶尔疲惫，但没有发烧。女：周一上午和周三下午都有号。请带上病历，提前十五分钟到填写表格。男：这次问诊学生医保能报销吗？需要带上检查报告吗？",
        ],
        "ans": "男：你好，我想预约下周做一次常规检查。我有轻微头痛，偶尔疲惫，但没有发烧。女：周一上午和周三下午都有号。请带上病历，提前十五分钟到场填写表格。男：这次问诊学生医保可以报销吗？我需要带检查报告吗？",
        "explain": "Cover reason/visit, symptoms, available slots, documents, insurance coverage and reports.",
        "vocab": [
            {"term": "check-up", "pos": "n.", "meaning": "体检；检查。", "note": "也作 checkup。", "example": "General check-up."},
            {"term": "fatigue", "pos": "n.", "meaning": "疲劳；疲惫。", "note": "形容词 fatigued。", "example": "Occasional fatigue."},
            {"term": "insurance", "pos": "n.", "meaning": "保险。", "note": "名词 insurer 保险公司。", "example": "Student insurance."},
        ],
        "analysis": [
            {"sentence": "Please bring your medical record and arrive fifteen minutes early to fill in the form.", "structure": "并列祈使：带病历与提前到场填表。", "translation": "带病历，提前十五分钟填表。", "note": "fatigue=疲惫。"}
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
        doc = {
            "meta": {
                "id": fid, "level": "ielts", "lang": "en",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "translation", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": "Translate the dialogue into Chinese.", "score": 0,
                    "explain": b["explain"],
                    "type": "translation", "ans": b["ans"], "options": [],
                }],
                "translation": tr,
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "ielts", "type": "translation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()

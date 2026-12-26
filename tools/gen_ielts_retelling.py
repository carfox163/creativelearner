# -*- coding: utf-8 -*-
"""生成 ielts retelling 补量 5 套（l287-l291），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "ielts-l287": {
        "title": "IELTS Listening Retelling: Career Fair",
        "tags": ["campus", "retelling"],
        "passage_title": "At the University Career Fair",
        "text": "In his final year, Tom attended the annual career fair held in the university sports hall. Around thirty companies from finance, engineering and education set up stands, each introducing its training programs and entry-level positions. Tom spent the morning collecting brochures and asking recruiters about working hours and promotion prospects. He had prepared a short resume, but one HR manager pointed out that his experience section lacked specific results. After the fair, Tom revised his resume to describe his projects with concrete figures and dates. He realized that the fair was not only about handing out applications, but also about learning what employers expected and presenting his own background clearly.",
        "ans": "In his final year, Tom attended the university career fair where about thirty companies introduced training programs and entry-level positions. He collected brochures and asked about working hours and promotion prospects. An HR manager noted his resume lacked specific results, so he later revised it with concrete figures and dates. Tom learned the fair was about understanding employer expectations and presenting his background clearly, not just submitting applications.",
        "translation": [
            "大四时，汤姆参加了在学校体育馆举办的年度招聘会。金融、工程和教育领域约三十家公司设展，介绍各自的培训项目和初级岗位。整个上午汤姆收集宣传册，向招聘人员询问工作时间和晋升前景。他准备了一份简短简历，但一位人力资源经理指出，他的经历部分缺少具体成果。会后汤姆修改简历，用具体数字和日期描述自己的项目。他意识到，招聘会不仅是递交申请，更在于了解雇主的期待，并清晰呈现自身背景。",
        ],
        "vocab": [
            {"term": "recruiter", "pos": "n.", "meaning": "招聘人员。", "note": "动词 recruit。", "example": "Asking recruiters about working hours."},
            {"term": "prospect", "pos": "n.", "meaning": "前景；可能性。", "note": "常用复数 prospects。", "example": "Promotion prospects."},
            {"term": "concrete", "pos": "adj.", "meaning": "具体的；实在的。", "note": "反义词 abstract。", "example": "Concrete figures and dates."},
        ],
        "analysis": [
            {"sentence": "He realized that the fair was not only about handing out applications, but also about learning what employers expected and presenting his own background clearly.", "structure": "not only...but also 并列：递交申请与了解期待、呈现背景两层。", "translation": "招聘会既交申请，也了解期待并呈现背景。", "note": "prospect=前景。"}
        ],
    },
    "ielts-l288": {
        "title": "IELTS Listening Retelling: Museum Volunteer",
        "tags": ["volunteer", "retelling"],
        "passage_title": "Volunteering at the City Museum",
        "text": "During the summer, Lisa volunteered as a guide at the city museum's historical exhibition. Her main duty was to greet visitors, explain the background of selected artifacts, and answer simple questions. Before the season began, she studied the exhibition catalogue and practiced her explanations in front of a mirror. At first she spoke too quickly and sometimes forgot the dates of the objects. With advice from the senior guide, she slowed down and connected each item with a short story. By the end of the summer, Lisa felt comfortable explaining the collection independently. The experience improved her confidence and her ability to organize information for an audience.",
        "ans": "Over the summer, Lisa volunteered as a guide at the city museum's history exhibition, greeting visitors, explaining artifacts and answering questions. She studied the catalogue and practiced beforehand. At first she spoke too fast and forgot dates, but after the senior guide's advice she slowed down and added short stories. By summer's end she could explain the collection independently, gaining confidence and skill in organizing information for an audience.",
        "translation": [
            "暑假期间，莉萨在市博物馆历史展览做志愿讲解员。她的主要职责是迎接观众、讲解部分展品的背景并回答简单问题。开展前她研读了展品目录，并对着镜子练习讲解。起初她语速太快，有时还记不清器物年代。在资深讲解员的建议下，她放慢语速，为每件展品配上一段简短故事。暑假结束时，莉萨已能独立讲解整套展品。这次经历提升了她的自信，也锻炼了她为听众组织信息的能力。",
        ],
        "vocab": [
            {"term": "artifact", "pos": "n.", "meaning": "人工器物；文物。", "note": "也作 artefact。", "example": "Explain the background of selected artifacts."},
            {"term": "catalogue", "pos": "n.", "meaning": "目录；展品清单。", "note": "动词 catalog。", "example": "Studied the exhibition catalogue."},
            {"term": "independently", "pos": "adv.", "meaning": "独立地；自主地。", "note": "形容词 independent。", "example": "Explain the collection independently."},
        ],
        "analysis": [
            {"sentence": "With advice from the senior guide, she slowed down and connected each item with a short story.", "structure": "承接句：在建议下放慢语速并加入故事。", "translation": "听建议后放慢语速，配以故事。", "note": "artifact=文物。"}
        ],
    },
    "ielts-l289": {
        "title": "IELTS Listening Retelling: Climate Survey Project",
        "tags": ["research", "retelling"],
        "passage_title": "A Field Survey on Local Climate",
        "text": "A group of environmental students ran a field survey on the local urban heat island. They recorded temperature readings at three points across the city throughout the day, comparing a busy street, a park and a residential neighborhood. They also noted the amount of shade and the type of surface at each spot. Early on, one of their thermometers gave unstable readings, so the team calibrated it against a reference instrument and restarted the record. After two weeks of collection, the data showed that the street with little shade stayed several degrees warmer than the park. The team then wrote a report recommending more trees and lighter pavements to reduce summer heat.",
        "ans": "Environmental students surveyed the urban heat island, recording temperatures at a busy street, a park and a residential neighborhood across the day, and noting shade and surface type. One thermometer gave unstable readings, so they calibrated it against a reference and restarted. After two weeks, the data showed the shaded-poor street stayed several degrees warmer than the park. They wrote a report recommending more trees and lighter pavements to reduce summer heat.",
        "translation": [
            "一组环境专业学生对当地城市热岛效应做实地调查。他们全天在城市三个测点记录温度，比较一条繁忙街道、一座公园和一个住宅小区，同时记录各处遮阴情况和地表类型。起初一支温度计读数不稳，团队用参照仪器校准后重新记录。两周采集后，数据显示遮阴少的街道比公园高出好几度。随后团队撰写报告，建议多种树、铺设浅色路面以降低夏季高温。",
        ],
        "vocab": [
            {"term": "survey", "pos": "n.", "meaning": "调查；勘测。", "note": "也可作动词。", "example": "Ran a field survey."},
            {"term": "calibrate", "pos": "v.", "meaning": "校准；标定。", "note": "名词 calibration。", "example": "Calibrated it against a reference instrument."},
            {"term": "pavement", "pos": "n.", "meaning": "路面；人行道。", "note": "英式路面。", "example": "Lighter pavements."},
        ],
        "analysis": [
            {"sentence": "After two weeks of collection, the data showed that the street with little shade stayed several degrees warmer than the park.", "structure": "比较句：数据显示少遮阴街道比公园温度更高。", "translation": "两周后少遮阴街道比公园高数度。", "note": "calibrate=校准。"}
        ],
    },
    "ielts-l290": {
        "title": "IELTS Listening Retelling: Exchange Semester",
        "tags": ["study abroad", "retelling"],
        "passage_title": "One Semester Abroad",
        "text": "Nora spent one semester as an exchange student in a coastal city abroad. She lived in a shared dormitory with two local roommates, which helped her practice everyday conversation. Her courses focused on coastal geography, and she joined a field trip that studied tide patterns along the shore. The first month was difficult: she missed home and found the local accent hard to follow. Gradually, she joined a campus hiking club and made friends from several countries. By the end of the exchange, Nora had improved her spoken language, adapted to daily life abroad, and returned with a clearer view of what she wanted to research.",
        "ans": "Nora spent an exchange semester in a coastal foreign city, sharing a dorm with two local roommates to practice conversation. Her courses focused on coastal geography and included a tide-pattern field trip. The first month was hard with homesickness and a difficult accent, but she joined a hiking club and made international friends. By the end, her spoken language had improved, she had adapted to life abroad, and she returned with clearer research plans.",
        "translation": [
            "诺拉在国外一座海滨城市做了一学期交换生。她与两位本地室友合住宿舍，借此练习日常对话。课程以海岸地理为主，她还参加了研究沿岸潮汐规律的实地考察。第一个月比较艰难：她想家，也觉得当地口音难懂。渐渐地，她加入校园徒步俱乐部，结识了来自几个国家的朋友。交换结束时，诺拉口语有所提高，适应了海外生活，也带着更清晰的研究方向回国。",
        ],
        "vocab": [
            {"term": "exchange", "pos": "n.", "meaning": "交换；交流。", "note": "exchange student 交换生。", "example": "Exchange student abroad."},
            {"term": "tide", "pos": "n.", "meaning": "潮汐；潮水。", "note": "tide pattern 潮汐规律。", "example": "Studied tide patterns."},
            {"term": "adapt", "pos": "v.", "meaning": "适应；调整。", "note": "adapt to。", "example": "Adapted to daily life abroad."},
        ],
        "analysis": [
            {"sentence": "The first month was difficult: she missed home and found the local accent hard to follow.", "structure": "冒号解释：difficult 后列述想家与口音两层困难。", "translation": "首月因想家和口音而艰难。", "note": "adapt=适应。"}
        ],
    },
    "ielts-l291": {
        "title": "IELTS Listening Retelling: Independent Project",
        "tags": ["research", "retelling"],
        "passage_title": "Carrying Out an Independent Study",
        "text": "James chose an independent research project on the reading habits of young adults. He designed a short questionnaire and distributed it through campus groups and social media. At first he received too few replies, so he shortened the questions and offered a small book voucher as an incentive. The final sample reached two hundred respondents, who reported how often they read and which formats they preferred. James then organized the answers into charts and wrote up his findings. His supervisor noted that the sample was limited to one city, which narrowed the conclusions, but praised his clear data presentation. The project taught him to plan a survey carefully and to interpret results honestly.",
        "ans": "James ran an independent project on young adults' reading habits, designing a questionnaire shared through campus groups and social media. Replies were few at first, so he shortened questions and offered a book voucher as incentive. The sample reached two hundred respondents reporting reading frequency and preferred formats. He made charts and wrote up findings; his supervisor noted the one-city sample limited conclusions but praised his clear presentation. The project taught him careful survey planning and honest interpretation.",
        "translation": [
            "詹姆斯做了一个关于年轻人阅读习惯的独立研究项目。他设计了一份简短问卷，通过校园群组和社交媒体发放。起初回收太少，于是他精简问题，并提供小额购书券作为激励。最终样本达到两百名受访者，报告了阅读频率和偏好的体裁形式。詹姆斯把答案整理成图表并撰写结论。指导老师指出，样本仅限于一座城市，结论范围有限，但肯定了他清晰的数据呈现。这个项目让他学会细致规划调查、如实解读结果。",
        ],
        "vocab": [
            {"term": "questionnaire", "pos": "n.", "meaning": "调查问卷。", "note": "复合词。", "example": "Designed a short questionnaire."},
            {"term": "incentive", "pos": "n.", "meaning": "激励；刺激。", "note": "形容词 incentivize。", "example": "A small book voucher as an incentive."},
            {"term": "respondent", "pos": "n.", "meaning": "问卷受访者。", "note": "动词 respond。", "example": "Two hundred respondents."},
        ],
        "analysis": [
            {"sentence": "His supervisor noted that the sample was limited to one city, which narrowed the conclusions, but praised his clear data presentation.", "structure": "转折复合句：先指出局限，再肯定优点。", "translation": "样本限于一城，结论受限，但呈现清晰。", "note": "respondent=受访者。"}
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
                "id": fid, "level": "ielts", "lang": "en",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "retelling", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": "Retell the passage in your own words (about 70-90 words).", "score": 0,
                    "explain": "Cover cause, process and result clearly; fluent and coherent.",
                    "type": "retelling", "ans": b["ans"], "options": [],
                }],
                "translation": tr,
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "ielts", "type": "retelling",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()

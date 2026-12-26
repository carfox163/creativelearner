# -*- coding: utf-8 -*-
"""生成 tem4 summary 概括题补量 5 套（l297-l301），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "tem4-l297": {
        "title": "TEM4 Listening Summary: Language and the Brain",
        "tags": ["language", "summary"],
        "passage_title": "How the Brain Handles Language",
        "text": "The human brain processes language through several specialized areas rather than a single center. Listening and speaking rely on networks that connect sounds with meaning and stored words. Reading activates visual and language regions, while writing calls on memory, spelling and motor control. Children acquire their first language gradually, through exposure and repetition, and the early years are especially sensitive to speech. Adult learners often rely more on explicit rules and analysis, which helps grammar but may slow natural fluency. Individual differences also matter: memory, motivation and regular practice all affect how easily a second language takes hold.",
        "translation": [
            "人脑并非通过单一中心处理语言，而是借助若干专门区域。听和说依靠把声音与词义、储存的词语相连的网络。阅读激活视觉和语言区域，写作则调用记忆、拼写和动作控制。儿童通过接触和重复逐步习得母语，幼年对语言尤其敏感。成人学习者更依赖明确的规则和分析，这有助于语法，但可能拖慢自然流利度。个体差异也有影响：记忆、动机和规律练习都会影响第二语言掌握的难易。",
        ],
        "ans": "The brain processes language through several areas, not one center. Listening and speaking link sounds to meaning and stored words; reading activates visual and language regions; writing draws on memory, spelling and motor control. Children acquire the first language gradually through exposure, with early years most sensitive. Adults rely more on explicit rules, which helps grammar but may slow fluency; memory, motivation and regular practice also shape second-language learning.",
        "q": "Summarize how the brain handles language in 50-70 words.",
        "explain": "Cover specialized areas, listening/speaking, reading, writing, child vs adult learning and individual factors.",
        "vocab": [
            {"term": "process", "pos": "v.", "meaning": "处理；加工。", "note": "名词 process 过程。", "example": "The human brain processes language."},
            {"term": "exposure", "pos": "n.", "meaning": "接触；接触机会。", "note": "动词 expose。", "example": "Through exposure and repetition."},
            {"term": "motivation", "pos": "n.", "meaning": "动机；积极性。", "note": "动词 motivate。", "example": "Memory, motivation and practice."},
        ],
        "analysis": [
            {"sentence": "Adult learners often rely more on explicit rules and analysis, which helps grammar but may slow natural fluency.", "structure": "非限定从句：规则帮助语法但影响流利。", "translation": "成人重规则，利语法而慢流利。", "note": "process=处理。"}
        ],
    },
    "tem4-l298": {
        "title": "TEM4 Listening Summary: Translation and Culture",
        "tags": ["culture", "summary"],
        "passage_title": "What a Translator Must Balance",
        "text": "Translation is not a word-by-word swap between two languages. The translator first understands the source text as a whole, its tone and intended audience, then reproduces that effect in the target language. A faithful version keeps the original meaning, while a readable one sounds natural to readers who know nothing of the source culture. Some concepts have no direct equivalent, so the translator must explain or adapt without changing the message. Cultural references, humor and idioms are especially demanding, because their effect depends on shared background. A good final text reads as if it were originally written in the target language, yet still carries the author's voice.",
        "translation": [
            "翻译并非两种语言之间逐词替换。译者先整体理解源文本及其语气和目标读者，再在目标语中重现这一效果。忠实的译文保留原意，可读的译文对不了解源文化的读者来说自然顺畅。有些概念没有直接对应，译者须解释或变通，而不改变信息。文化典故、幽默和习语尤其考验人，因为其效果依赖共同背景。好的译文读起来像用目标语写成，同时仍保留作者的声音。",
        ],
        "ans": "Translation is not word-by-word replacement. The translator grasps the whole source text, its tone and audience, then reproduces the effect in the target language. A faithful version keeps meaning, while a readable one sounds natural to readers unfamiliar with the source culture. Missing equivalents require explanation or adaptation without changing the message; references, humor and idioms are hardest. A good text reads as originally written in the target language while keeping the author's voice.",
        "q": "Summarize the translator's balancing task in 50-70 words.",
        "explain": "Cover holistic understanding, faithfulness vs readability, missing equivalents, hard cultural items and author's voice.",
        "vocab": [
            {"term": "source", "pos": "n.", "meaning": "原文；来源。", "note": "source text 源文本。", "example": "Source text as a whole."},
            {"term": "equivalent", "pos": "n.", "meaning": "对应词；对等表达。", "note": "形容词 equivalent。", "example": "No direct equivalent."},
            {"term": "idiom", "pos": "n.", "meaning": "习语；惯用语。", "note": "复数 idioms。", "example": "Cultural references, humor and idioms."},
        ],
        "analysis": [
            {"sentence": "A good final text reads as if it were originally written in the target language, yet still carries the author's voice.", "structure": "转折复合句：自然成文与保留声音对照。", "translation": "译文自然成文，又保留作者声音。", "note": "equivalent=对应表达。"}
        ],
    },
    "tem4-l299": {
        "title": "TEM4 Listening Summary: Speaking Practice",
        "tags": ["study", "summary"],
        "passage_title": "Improving Spoken Fluency",
        "text": "Speaking a foreign language comfortably comes from repeated practice rather than memorizing rules. Learners benefit from short, regular sessions in which they describe pictures, retell stories or discuss familiar topics. Recording themselves helps them notice pronunciation, pauses and repeated words. Speaking with peers lowers pressure and provides immediate feedback, while prepared talks build confidence before freer discussion. Mistakes should be treated as clues for improvement, not as reasons to stay silent. Over time, steady practice, exposure to natural speech and a willingness to take risks turn hesitant sentences into fluent expression.",
        "translation": [
            "自如地说外语来自反复练习，而非记忆规则。短时、规律的练习有益：描述图片、复述故事或讨论熟悉话题。录音能帮助学习者留意发音、停顿和重复用词。与同伴交流压力较小，还能即时反馈；准备过的发言能在自由讨论前建立自信。错误应看作改进线索，而不是闭口的理由。久而久之，持续练习、接触自然口语和敢于尝试，会让犹豫的句子变为流利表达。",
        ],
        "ans": "Fluent speaking comes from repeated practice, not rule memorization. Short regular sessions describing pictures, retelling stories or discussing topics help; recording reveals pronunciation, pauses and repeated words. Peer speaking lowers pressure and gives feedback, while prepared talks build confidence. Mistakes are clues to improve, not reasons to stay silent. Steady practice, natural exposure and a willingness to take risks gradually turn hesitant speech into fluent expression.",
        "q": "Summarize how to improve spoken fluency in 50-70 words.",
        "explain": "Cover practice basis, session types, recording, peer talk and preparation, attitude to mistakes and long-term habits.",
        "vocab": [
            {"term": "fluency", "pos": "n.", "meaning": "流利；流畅。", "note": "形容词 fluent。", "example": "Spoken fluency."},
            {"term": "feedback", "pos": "n.", "meaning": "反馈；回应。", "note": "复合词。", "example": "Immediate feedback."},
            {"term": "hesitant", "pos": "adj.", "meaning": "犹豫的；迟疑的。", "note": "动词 hesitate。", "example": "Hesitant sentences."},
        ],
        "analysis": [
            {"sentence": "Mistakes should be treated as clues for improvement, not as reasons to stay silent.", "structure": "对照句：当作线索而非借口。", "translation": "错误是改进线索，非闭口理由。", "note": "feedback=反馈。"}
        ],
    },
    "tem4-l300": {
        "title": "TEM4 Listening Summary: Reading Strategies",
        "tags": ["study", "summary"],
        "passage_title": "Reading Beyond the First Page",
        "text": "Effective reading is active rather than passive. Before reading, preview the title, headings and first sentences to predict what the text covers. During reading, distinguish main ideas from supporting details and mark words that carry the argument. Unknown words need not all be checked at once; many can be guessed from context and confirmed later. After finishing, summarize the passage in one's own words to test understanding. These strategies slow the first pass, but they improve comprehension and help readers retain what matters. Skimming and scanning remain useful for quick searches, while close reading suits texts that require careful analysis.",
        "translation": [
            "有效阅读是主动的，而非被动的。读前浏览标题、小标题和首句，预测文章内容。阅读时区分主旨与支撑细节，标出承载论点的词语。生词不必立刻逐一查，许多可从上下文推断，之后再确认。读完后用自己的话概括，检验理解。这些策略会放慢第一遍阅读，但能提高理解，帮助读者记住要点。略读和寻读适合快速查找，细读则适合需要深入分析的文本。",
        ],
        "ans": "Effective reading is active. Preview title, headings and first sentences to predict content; during reading separate main ideas from details and mark argument-carrying words. Unknown words can be guessed from context and checked later; after reading, summarize in one's own words to test understanding. These strategies slow the first pass but improve comprehension and retention. Skimming and scanning suit quick searches; close reading suits texts needing careful analysis.",
        "q": "Summarize effective reading strategies in 50-70 words.",
        "explain": "Cover preview, distinguishing ideas, dealing with unknown words, post-reading summary, trade-off and skim/close reading.",
        "vocab": [
            {"term": "preview", "pos": "v.", "meaning": "预读；预览。", "note": "也可作名词。", "example": "Preview the title."},
            {"term": "comprehension", "pos": "n.", "meaning": "理解；理解力。", "note": "动词 comprehend。", "example": "Improve comprehension."},
            {"term": "close", "pos": "adj.", "meaning": "细读的；仔细的。", "note": "close reading 细读。", "example": "Close reading."},
        ],
        "analysis": [
            {"sentence": "These strategies slow the first pass, but they improve comprehension and help readers retain what matters.", "structure": "转折并列：放慢速度与理解收益对照。", "translation": "首遍放慢，理解与记忆更好。", "note": "comprehension=理解。"}
        ],
    },
    "tem4-l301": {
        "title": "TEM4 Listening Summary: Campus Media",
        "tags": ["campus", "summary"],
        "passage_title": "The Student Newspaper Online",
        "text": "The campus newspaper has moved most of its reporting to an online platform, where articles appear alongside photos, audio clips and short video. Students contribute stories on courses, clubs, events and issues that affect daily life. The website allows comments, so readers can respond directly and correct factual errors. Editors balance fresh updates with reliable reporting, checking sources before publication. Digital media also lets the paper reach students who rarely pick up a print copy, and its archive is easy to search. Yet online speed can encourage shallow writing, so the editors keep a weekly review to maintain depth and accuracy.",
        "translation": [
            "校报已把大部分报道搬到在线平台，文章配有照片、音频片段和短视频。学生供稿，内容涉及课程、社团、活动和影响日常的议题。网站开放评论，读者可直接回应并更正事实错误。编辑在及时更新与可靠报道之间取得平衡，发稿前核对来源。数字媒体让报纸触达很少看纸质版的学生，存档也便于检索。但网络速度也容易助长浅层写作，因此编辑每周复盘，以保持深度和准确。",
        ],
        "ans": "The campus newspaper moved most reporting online, with articles, photos, audio clips and short video. Students write stories on courses, clubs, events and daily-life issues. Comments let readers respond and correct errors. Editors balance fresh updates with reliable reporting, checking sources before publication. Digital reach covers students who skip print, and the archive is searchable. Yet online speed may encourage shallow writing, so editors hold a weekly review to keep depth and accuracy.",
        "q": "Summarize the campus online newspaper in 50-70 words.",
        "explain": "Cover format, topics, comments, editorial balance, digital reach and archive, and the weekly review against shallow writing.",
        "vocab": [
            {"term": "platform", "pos": "n.", "meaning": "平台。", "note": "复数 platforms。", "example": "Online platform."},
            {"term": "archive", "pos": "n.", "meaning": "存档；档案。", "note": "也可作动词。", "example": "Its archive is easy to search."},
            {"term": "accuracy", "pos": "n.", "meaning": "准确；精确度。", "note": "形容词 accurate。", "example": "Depth and accuracy."},
        ],
        "analysis": [
            {"sentence": "Yet online speed can encourage shallow writing, so the editors keep a weekly review to maintain depth and accuracy.", "structure": "因果复合句：速度问题促使每周复盘。", "translation": "网络易致浅层写作，故每周复盘保深度。", "note": "archive=存档。"}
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
                "id": fid, "level": "tem4", "lang": "en",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "summary", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": b["q"], "score": 0, "explain": b["explain"],
                    "type": "summary", "ans": b["ans"], "options": [],
                }],
                "translation": tr,
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "tem4", "type": "summary",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()

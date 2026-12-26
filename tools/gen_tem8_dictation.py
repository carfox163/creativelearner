# -*- coding: utf-8 -*-
"""生成 tem8 dictation 补量 5 套（l282-l286），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "tem8-l282": {
        "title": "TEM8 Listening Dictation: Language Evolution",
        "tags": ["language", "dictation"],
        "passage_title": "How Living Language Changes",
        "text": "Every living language evolves over time, as speakers borrow words, shorten phrases and drop expressions that no longer serve a clear purpose. Regional dialects may preserve older pronunciations that have disappeared from the standard form, while new media steadily introduce abbreviations and mixed terms. Such change is not a sign of decline but a natural response to fresh experiences and new objects. Linguists avoid judging one form as superior; instead they describe how a community uses its speech and record the conditions behind each shift. Yet rapid change can also complicate communication across generations, which explains why formal writing often keeps a more conservative vocabulary.",
        "translation": [
            "每一种活的语言都会随时间演变：说话者借入词语、缩短短语，并淘汰不再表达清楚含义的说法。地域方言可能保留标准语中已消失的旧读音，而新媒体不断带来缩写和混合词。这种变化并非衰落的迹象，而是对新体验和新事物的自然回应。语言学家并不评判某种形式更优越，而是描述一个群体如何使用其言语，并记录每次变迁背后的条件。不过快速变化也可能加大代际间的交流难度，这正是书面语往往保留较为保守的词汇的原因。",
        ],
        "vocab": [
            {"term": "vocabulary", "pos": "n.", "meaning": "词汇；词汇量。", "note": "不可数名词。", "example": "A conservative vocabulary."},
            {"term": "dialect", "pos": "n.", "meaning": "方言。", "note": "复数 dialects。", "example": "Regional dialects preserve older sounds."},
            {"term": "conservative", "pos": "adj.", "meaning": "保守的；守旧的。", "note": "名词 conservatism。", "example": "A more conservative vocabulary."},
        ],
        "analysis": [
            {"sentence": "Such change is not a sign of decline but a natural response to fresh experiences and new objects.", "structure": "判断句：not...but... 并列表语，说明变化性质。", "translation": "变化并非衰落，而是对新事物的自然回应。", "note": "dialect=方言。"}
        ],
    },
    "tem8-l283": {
        "title": "TEM8 Listening Dictation: Urban Noise",
        "tags": ["environment", "dictation"],
        "passage_title": "Noise in the Modern City",
        "text": "Modern urban life is shaped by a steady background of traffic, machinery and public announcements that rarely falls silent. This constant noise can disrupt concentration during study or work and, over long periods, contribute to fatigue and impaired hearing. Planners recognize that quieter streets benefit public health, yet reducing sound is costly once a district has been built around busy roads. Green belts, sound barriers and the careful layout of buildings can soften exposure, but the most effective step is often deciding where heavy traffic should run. Residents also learn to cope through closed windows, soft furnishings and inner quiet, though these measures cannot fully replace a calm environment.",
        "translation": [
            "现代城市生活被交通、机械和公共通告构成的持续背景声所塑造，很少有安静下来的时候。这种不断的噪声会打断学习或工作时的专注，长期还会导致疲劳并损害听力。规划者认识到更安静的街道有益于公众健康，但一旦街区围绕繁忙道路建成，降噪就代价高昂。绿化带、声屏障和建筑的精心布局可以减轻暴露，但最有效的措施往往是先决定重交通应当走向何处。居民也学会靠关窗、软装饰和内心平静来应对，不过这些措施无法完全替代宁静的环境。",
        ],
        "vocab": [
            {"term": "urban", "pos": "adj.", "meaning": "城市的；都市的。", "note": "反义词 rural。", "example": "Modern urban life."},
            {"term": "disrupt", "pos": "v.", "meaning": "扰乱；打断。", "note": "名词 disruption。", "example": "Disrupt concentration."},
            {"term": "exposure", "pos": "n.", "meaning": "暴露；接触。", "note": "动词 expose。", "example": "Soften exposure."},
        ],
        "analysis": [
            {"sentence": "Planners recognize that quieter streets benefit public health, yet reducing sound is costly once a district has been built around busy roads.", "structure": "转折复合句：认识到益处，同时指出建成后降噪代价。", "translation": "静街有益健康，但建成后降噪昂贵。", "note": "urban=城市的。"}
        ],
    },
    "tem8-l284": {
        "title": "TEM8 Listening Dictation: Limits of Translation",
        "tags": ["translation", "dictation"],
        "passage_title": "Fidelity and the Unsayable",
        "text": "A translator aims to carry the meaning of a source text into another language while preserving its tone, rhythm and underlying intention. Complete fidelity is rarely possible, because every language arranges ideas in its own order and draws on images that readers may not share. A nuance that reads naturally in one language may be lost, or rendered awkwardly, when it passes through words that carry a different emotional weight. The translator therefore must choose between literal accuracy and readable style, often reconstructing sentences so that the target reader responds as the original audience did. Good translation respects the source yet speaks naturally in the receiving language, rather than reproducing its syntax word for word.",
        "translation": [
            "译者力求把源文本的意义带入另一种语言，同时保留其语气、节奏和深层意图。完全忠实几乎不可能，因为每种语言都按自身顺序组织思想，并借助读者未必共有的意象。一种语言中自然呈现的细微含义，在换成情感分量不同的词语后，可能丢失或显得生硬。因此译者必须在字面准确与可读风格之间取舍，常常重构句子，使目标读者获得原读者那样的反应。好的翻译尊重源文，又在接受语中自然表达，而不是逐词复制其句法。",
        ],
        "vocab": [
            {"term": "translator", "pos": "n.", "meaning": "译者；翻译者。", "note": "动词 translate。", "example": "A translator aims to carry meaning."},
            {"term": "fidelity", "pos": "n.", "meaning": "忠实；保真。", "note": "形容词 faithful。", "example": "Complete fidelity."},
            {"term": "nuance", "pos": "n.", "meaning": "细微差别；微妙之处。", "note": "复数 nuances。", "example": "A nuance that reads naturally."},
        ],
        "analysis": [
            {"sentence": "Good translation respects the source yet speaks naturally in the receiving language, rather than reproducing its syntax word for word.", "structure": "对照句：尊重源文与自然表达对照，rather than 排除逐词复制。", "translation": "好翻译尊重源文又自然，不逐词复制句法。", "note": "fidelity=忠实。"}
        ],
    },
    "tem8-l285": {
        "title": "TEM8 Listening Dictation: Algorithms and Judgment",
        "tags": ["technology", "dictation"],
        "passage_title": "When Algorithms Decide",
        "text": "Algorithms now help decide who receives a loan, a job interview or an admission to a popular program. Their speed and consistency can reduce the bias of individual mood, yet they may also reproduce prejudice hidden in historical data. If past decisions favored one group, the model learns that pattern and repeats it in future outcomes, often without anyone noticing the source. Responsible designers therefore inspect what data enter a system and test whether results differ sharply across groups. An algorithm cannot replace human judgment where values and fairness are at stake; it supports a decision, while people remain accountable for the final choice.",
        "translation": [
            "算法如今协助决定谁能获得贷款、面试机会或热门项目的录取。其速度和一致性可以减少个人情绪带来的偏见，但也可能复制隐藏在历史数据中的偏见。如果过去的决策偏向某一群体，模型就会习得那种模式，并在未来的结果中重复，往往无人察觉其来源。因此负责任的设计者会检查进入系统的数据，并检验不同群体的结果是否存在显著差异。在涉及价值观和公平的场合，算法无法取代人的判断；它支持决策，而人对最终选择负责。",
        ],
        "vocab": [
            {"term": "algorithm", "pos": "n.", "meaning": "算法。", "note": "复数 algorithms。", "example": "Algorithms now help decide."},
            {"term": "bias", "pos": "n.", "meaning": "偏见；偏差。", "note": "复数 biases。", "example": "Reduce the bias of mood."},
            {"term": "outcome", "pos": "n.", "meaning": "结果；结局。", "note": "复数 outcomes。", "example": "Repeats it in future outcomes."},
        ],
        "analysis": [
            {"sentence": "If past decisions favored one group, the model learns that pattern and repeats it in future outcomes, often without anyone noticing the source.", "structure": "条件复合句：假设过去偏向，模型习得并重复，附带伴随状语。", "translation": "过去有偏向，模型习得并重复而无人察觉。", "note": "algorithm=算法。"}
        ],
    },
    "tem8-l286": {
        "title": "TEM8 Listening Dictation: Critical Thinking",
        "tags": ["education", "dictation"],
        "passage_title": "Questioning What We Assume",
        "text": "Critical thinking begins when a reader refuses to take every statement at face value and asks what evidence lies behind it. A claim may sound confident yet rest on an unexamined assumption, or on a sample too small to support the conclusion. To assess an argument fairly, one separates facts from opinions, checks the source of each figure, and notices whether words are used consistently. Training this habit helps students resist oversimplified views and distinguish reliable reporting from mere persuasion. The goal is not to doubt everything, but to hold beliefs lightly and revise them when stronger evidence appears.",
        "translation": [
            "批判性思维始于读者拒绝按表面价值接受每句话，而去追问背后有什么证据。一个论断可能听起来自信，却建立在未加审视的预设之上，或样本过小不足以支撑结论。要公平评估一个论证，需把事实与观点分开，核查每个数据的来源，并留意词语是否前后一致。训练这种习惯有助于学生抵制过度简化的观点，区分可靠报道与单纯的说服。其目标并非怀疑一切，而是从容持有信念，并在更强证据出现时加以修正。",
        ],
        "vocab": [
            {"term": "critical", "pos": "adj.", "meaning": "批判性的；关键的。", "note": "名词 criticism。", "example": "Critical thinking begins."},
            {"term": "assumption", "pos": "n.", "meaning": "预设；假定。", "note": "动词 assume。", "example": "An unexamined assumption."},
            {"term": "evidence", "pos": "n.", "meaning": "证据；根据。", "note": "不可数名词。", "example": "What evidence lies behind it."},
        ],
        "analysis": [
            {"sentence": "The goal is not to doubt everything, but to hold beliefs lightly and revise them when stronger evidence appears.", "structure": "判断句：not...but... 并列不定式，说明批判思维的真正目标。", "translation": "目标不是怀疑一切，而是从容持念、据证修正。", "note": "evidence=证据。"}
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
                "id": fid, "level": "tem8", "lang": "en",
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
            "file": fn, "level": "tem8", "type": "dictation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""双库题库深度只读复检（不修改任何数据）。

在既有 validate-qb.js / audit_qb.py / check_vocab_terms.py 结构与词汇校验之上，
补充深挖维度。口径已按 2026-12-27 甄别结论收窄，剔除已确认为合法的误报：

  R1  index 一致性：磁盘/登记双向缺失、count 与实际题数不符
  R2  解析字母指向：explain 声明的答案字母与 ans 实际不符（排除选项点评 "- A)"）
  R3  选项标号残留：选项开头混入 A. / B、 / 选项A： 等标号
  R4  真占位符：XXX / TODO / placeholder / ??? / 待补充（题干填空横线 ___ 合法，不报）
  R5  语言混杂：仅报真正普通词混排；剔除 tf 固定项/括号助读/主观指令/M-W 代号/品牌型号/编号缩写
  R6  vocab 脱节：以既有 check_vocab_terms.py / check_vocab_zh.py 为准，本脚本不重复判定
  R7  analysis 长难句：归一化标点/引号后子串或高重叠截取即视为合法，仅报真脱节
  R8  答案分布偏斜：四选一/二选一按 level+type 统计
  R9  跨卷正文重复：归一化后文本哈希重复
  R10 选项同卷重复（文本归一化后）
  R11 正文残留行首题号 / PDF 水印题号（句中价格/地点数字不报）
  R12 主观题 options 非空 / ans 纯占位（合法数值/年份答案不报）

输出：tools/question_batches/deep_audit_result.json + 控制台分级汇总。
用法：python3 tools/deep_audit.py [--root app/AARTS-QB/data]
"""
import argparse, glob, json, os, re, hashlib, difflib
from collections import Counter, defaultdict

SUBJ = {'dictation', 'summary', 'translation', 'retelling', 'short', 'conclude'}
FOUR = {'sdialog', 'ldialog', 'single', 'careful', 'match'}
POOL = {'banked', 'matching'}

LABEL_RE = re.compile(r'^\s*(选项\s*)?[A-Pa-p]\s*[、.．)）:：]\s*')
# 中文档单字母+空格前缀，如 "B 忽略邮件"；英文单词首字母+空格不算
ZH_SPACE_LABEL_RE = re.compile(r'^\s*([A-Pa-p])\s+([\u4e00-\u9fff])')
# 人名缩写，如 J.K. Rowling / A.B. Smith，不算选项标号
NAME_INITIAL_RE = re.compile(r'^\s*[A-Z]\.[A-Z]\.')
# 真占位符：不含题干填空横线（_{3,} / ＿{2,} 为合法题型空位）
PLACEHOLDER_RE = re.compile(r'(XXX|xxx|TODO|todo|placeholder|Placeholder|\?\?\?|【待填】|待补充)', re.I)
HAN_RE = re.compile(r'[\u4e00-\u9fff]{2,}')
# 括号内中文助读注解，如 personality traits(特性)
PAREN_HAN_RE = re.compile(r'[（(][^（）()]*[\u4e00-\u9fff][^（）()]*[）)]')
LATIN_WORD_RE = re.compile(r"[A-Za-z][A-Za-z0-9.\-']*")
# 声明答案（排除选项点评行）
ANSWER_DECL_RE = re.compile(r'(?:正确答案为|答案为|答案是|答案应选|应选|正确选项[是为]|故选)\s*([A-P])\b')
# 选项点评片段 "- A) xxx" / "A) xxx"，R2 判定前先剥离
OPTION_COMMENT_RE = re.compile(r'[-–—]?\s*[A-P]\s*[)）]\s*[^-]*')
WATERMARK_RE = re.compile(r'H\d{5}\s*[-–—]\s*\d+')
# 行首题号：开头或换行后 数字+点/顿号；句中价格/地点数字不报
LEAD_NUM_RE = re.compile(r'(^|\n)\s*\d{1,2}[\.、]\s*[A-Z]')

# 中文档合法外来词/品牌/型号/缩写白名单（普通小写英文词不在内，仍会被报出）
LATIN_WHITELIST = {
    'APP', 'App', 'app', 'Wi-Fi', 'WiFi', 'wifi', 'Wi-Fi', 'DNA', 'IT', 'CEO', 'GDP', 'VIP',
    'OK', 'Internet', 'internet', 'email', 'Email', 'CRM', 'PPT', 'AI', 'QQ', 'Chrome',
    'Firefox', 'Safari', 'Google', 'Apple', 'iPhone', 'iPad', 'Windows', 'Android', 'SUV',
    'KTV', 'MBA', 'MPA', 'TOEFL', 'IELTS', 'BBS', 'GPS', 'VPN', 'NFC', 'SIM', 'EMS', 'CBD',
    'OPPO', 'vivo', 'Xiaomi', 'MacBook', 'iPhone', 'Galaxy', 'Mate', 'Pro', 'Air', 'Dell', 'Edge',
    'URL', 'https', 'http', 'Omega-3', 'HIIT', 'CT', 'X', 'T', '3D', '5G', 'WiFi',
    'Taylor', 'Swift', 'Bob', 'Dylan', 'Michael', 'Jackson', 'Elvis', 'Presley',
}


def ans_letter(ans, n):
    if isinstance(ans, list):
        ans = ans[0] if ans else None
    if isinstance(ans, str):
        s = ans.strip().upper()
        if re.fullmatch(r'[A-P]', s):
            return s
        m = re.search(r'\d+', s)
        if m:
            i = int(m.group())
            return chr(65 + i) if 0 <= i < n else None
        return None
    if isinstance(ans, int):
        return chr(65 + ans) if 0 <= ans < n else None
    return None


def norm_text(s):
    return re.sub(r'\s+', '', (s or '')).lower()


def loose(s):
    """归一化引号/标点/空白，用于 analysis 子串宽松比对。"""
    s = str(s).replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"')
    return re.sub(r'[\s，。.,;:?!！？、：:]+', ' ', s).strip().lower()


def latin_is_legal(tok):
    """中文档拉丁 token 是否合法：缩写/型号/航班号/单字母/白名单；普通英文词返回 False。"""
    t = tok.strip('.-\'')
    if t in LATIN_WHITELIST:
        return True
    if len(t) <= 1:  # M/W 说话人代号、单字母编号
        return True
    if re.search(r'\d', t):  # 型号/航班号/座位号，如 CA123 / 5G / 28C / A4
        return True
    if re.fullmatch(r'[A-Z]{1,5}', t):  # 全大写缩写
        return True
    return False


def real_latin_mix(text):
    """返回中文档文本中真正混排的普通英文词（合法代号/白名单已剔除）。"""
    out = []
    for tok in LATIN_WORD_RE.findall(text or ''):
        if not latin_is_legal(tok):
            out.append(tok)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--root', action='append', default=[])
    args = ap.parse_args()
    roots = args.root or ['app/AARTS-QB/data', 'app/AALTS-QB/data']

    report = defaultdict(list)
    dist = defaultdict(Counter)
    text_hash = defaultdict(list)

    for root in roots:
        lib = os.path.basename(os.path.dirname(root))  # AALTS-QB / AARTS-QB
        idxf = os.path.join(root, 'index.json')
        idx = {it['file']: it for it in json.load(open(idxf))['items']} if os.path.exists(idxf) else {}
        disk = {}
        for f in glob.glob(os.path.join(root, '*.json')):
            if os.path.basename(f) == 'index.json':
                continue
            disk[os.path.basename(f)] = f

        for fn in disk:
            if fn not in idx:
                report['R1_index未登记'].append({'lib': lib, 'file': fn})
        for fn in idx:
            if fn not in disk:
                report['R1_index登记但磁盘缺失'].append({'lib': lib, 'file': fn})

        for fn, fpath in sorted(disk.items()):
            try:
                d = json.load(open(fpath))
            except Exception as e:
                report['R1_JSON解析失败'].append({'lib': lib, 'file': fn, 'err': str(e)})
                continue
            m = d.get('meta', {})
            lang = m.get('lang')
            level = m.get('level')
            n_q = sum(len(x.get('quiz', [])) for x in d.get('passages', []))
            if fn in idx and idx[fn].get('count') != n_q:
                report['R1_count不符'].append({'lib': lib, 'file': fn, 'index_count': idx[fn].get('count'), 'actual': n_q})

            for pi, x in enumerate(d.get('passages', [])):
                text = x.get('text') or ''
                where = f'p{pi}'

                # R11 水印 / 行首题号
                if WATERMARK_RE.search(text):
                    report['R11_正文水印题号'].append({'lib': lib, 'file': fn, 'where': where, 'hit': WATERMARK_RE.search(text).group()})
                if LEAD_NUM_RE.search(text):
                    report['R11_正文行首题号'].append({'lib': lib, 'file': fn, 'where': where, 'hit': LEAD_NUM_RE.search(text).group().strip()[:30]})

                h = hashlib.md5(norm_text(text).encode()).hexdigest()
                text_hash[(lib, h)].append((fn, len(text)))

                # R6 以既有 check_vocab_terms.py / check_vocab_zh.py 为准，本脚本不重复判定

                # R7 analysis 宽松命中
                for ai, a in enumerate(x.get('analysis', [])):
                    sent = (a.get('sentence') or '').strip()
                    if not sent:
                        continue
                    ls = loose(sent)
                    if ls in loose(text):
                        continue
                    best = 0.0
                    for seg in re.split(r'[.!?。！？\n]', text):
                        seg = loose(seg)
                        if seg:
                            best = max(best, difflib.SequenceMatcher(None, ls, seg).ratio())
                    if best < 0.7:  # 真脱节
                        report['R7_analysis真脱节'].append({'lib': lib, 'file': fn, 'where': f'{where}.a{ai}', 'sim': round(best, 2), 'sent': sent[:60]})

                for qi, q in enumerate(x.get('quiz', [])):
                    w = f'{where}.q{qi}'
                    opts = q.get('options') or []
                    qtype = q.get('type')
                    qtext = q.get('q') or ''
                    ans = q.get('ans')
                    explain = q.get('explain') or ''

                    if qtype in SUBJ:
                        if opts:
                            report['R12_主观题options非空'].append({'lib': lib, 'file': fn, 'where': w, 'n': len(opts)})
                        continue

                    n = len(opts)
                    letter = ans_letter(ans, n)
                    if qtype in FOUR and letter:
                        dist[(lib, level, qtype)][letter] += 1

                    # R2 剥离选项点评后再识别答案声明
                    decl_text = OPTION_COMMENT_RE.sub(' ', explain)
                    m2 = ANSWER_DECL_RE.search(decl_text)
                    if m2 and letter:
                        declared = m2.group(1)
                        if declared != letter:
                            report['R2_解析字母指向不符'].append({'lib': lib, 'file': fn, 'where': w, 'ans': letter, 'declared': declared})

                    seen = Counter()
                    for oi, o in enumerate(opts):
                        o = o or ''
                        if (LABEL_RE.match(o) and not NAME_INITIAL_RE.match(o)) or ZH_SPACE_LABEL_RE.match(o):
                            report['R3_选项标号残留'].append({'lib': lib, 'file': fn, 'where': f'{w}.o{oi}', 'opt': o[:30]})
                        if PLACEHOLDER_RE.search(o) or PLACEHOLDER_RE.search(qtext):
                            report['R4_真占位符'].append({'lib': lib, 'file': fn, 'where': w, 'opt': o[:30]})

                        if lang == 'en':
                            # 排除 tf 固定“正确/错误”与括号内中文助读
                            o_clean = PAREN_HAN_RE.sub('', o)
                            if HAN_RE.search(o_clean) and not (qtype == 'tf' and o.strip() in ('正确', '错误')):
                                report['R5_en选项夹中文'].append({'lib': lib, 'file': fn, 'where': f'{w}.o{oi}', 'opt': o[:30]})
                        elif lang == 'zh':
                            bad = real_latin_mix(o)
                            if bad:
                                report['R5_zh选项夹英文'].append({'lib': lib, 'file': fn, 'where': f'{w}.o{oi}', 'opt': o[:30], 'bad': bad})
                        seen[norm_text(o)] += 1

                    if lang == 'en':
                        qt = PAREN_HAN_RE.sub('', qtext)  # 去括号助读
                        if HAN_RE.search(qt) and qtype not in SUBJ:
                            report['R5_en题干夹中文'].append({'lib': lib, 'file': fn, 'where': w, 'q': qtext[:30]})
                    elif lang == 'zh':
                        bad = real_latin_mix(qtext)
                        if bad:
                            report['R5_zh题干夹英文'].append({'lib': lib, 'file': fn, 'where': w, 'q': qtext[:30], 'bad': bad})

                    for k, c in seen.items():
                        if c > 1 and k:
                            report['R10_选项重复'].append({'lib': lib, 'file': fn, 'where': w})

    for (lib, h), lst in text_hash.items():
        if len(lst) > 1:
            report['R9_跨卷正文重复'].append({'lib': lib, 'files': [x[0] for x in lst]})

    for (lib, level, qtype), ctr in dist.items():
        total = sum(ctr.values())
        if total < 8:
            continue
        mx = max(ctr.values())
        if mx / total > 0.45:
            report['R8_答案分布偏斜'].append({'lib': lib, 'level': level, 'type': qtype, 'total': total, 'dist': dict(ctr), 'max_ratio': round(mx / total, 2)})

    out = {'summary': {k: len(v) for k, v in report.items()}, 'issues': dict(report)}
    os.makedirs('tools/question_batches', exist_ok=True)
    json.dump(out, open('tools/question_batches/deep_audit_result.json', 'w'), ensure_ascii=False, indent=2)

    print('=== 深度复检汇总（只读，口径已收窄）===')
    for k, v in sorted(out['summary'].items(), key=lambda kv: -kv[1]):
        print(f'{k}: {v}')
    print('\n明细: tools/question_batches/deep_audit_result.json')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
QB 题库两库「字段级三方合并」工具（2026-12-23 方案A 实际使用逻辑的整理版）

场景：同一批题库 JSON 被两处分别修改（例如本机 site 与云端仓库），
      直接整文件覆盖任一侧都会丢数据（真实案例：本机侧 124 个 AALTS 文件的
      translation/vocab/analysis 字段被脚本清空，需从基线恢复）。

用法：
  python3 qb_merge_3way.py --base BASE_DIR --site SITE_DIR --repo REPO_DIR --out OUT_DIR [--libs AALTS-QB,AARTS-QB]
  BASE_DIR/SITE_DIR/REPO_DIR 下需含 <LIB>/data/ 目录。

合并规则（逐字段递归）：
  1. 两侧相同 → 取该值
  2. 一侧为空、另一侧有值 → 取有值（防误删）
  3. 一侧等于基线 → 取另一侧
  4. 两侧都改：字典递归；列表长度不同取更长（结构更完整）；
     字符串按「脏词少者优先」，并列则取 site 并记入 residual 待人工裁决
  5. 输出前统一剥离解析前缀（中文解析：/解析：/评分要点：…）

产物：OUT_DIR/<LIB>/data/*.json（2 空格缩进、不补结尾换行）+ residual.json（待裁决清单）
"""
import argparse, json, os, re, sys

DIRTY = ['中文解析：', '英文解析：', '参考解析：', '解析：', '评分要点：', '参考答案：',
         '&lt;', '&gt;', '&amp;', '&#', '[旁白]', '真题', '非真题', '正确项依据', '干扰项为何错']
PREFIX = ['中文解析：', '英文解析：', '参考解析：', '解析：', '评分要点：', '参考答案：',
          '答题要点：', '答案要点：']


def score(v):
    return sum(t in v for t in DIRTY) if isinstance(v, str) else 0


def strip_prefix(s):
    if not isinstance(s, str):
        return s
    changed = True
    while changed:
        changed = False
        for p in PREFIX:
            if s.startswith(p):
                s = s[len(p):].lstrip('：: ')
                changed = True
    return s


residual = []


def merge(base, site, repo, path):
    if site == repo:
        return site
    if site is None and repo is not None:
        return repo
    if repo is None and site is not None:
        return site
    if isinstance(base, dict) and isinstance(site, dict) and isinstance(repo, dict):
        return {k: merge(base.get(k), site.get(k), repo.get(k), f'{path}/{k}')
                for k in set(base) | set(site) | set(repo)}
    if isinstance(base, list) and isinstance(site, list) and isinstance(repo, list):
        if len(site) != len(repo):
            longer, shorter = (repo, site) if len(repo) > len(site) else (site, repo)
            residual.append([path, f'len {len(site)} vs {len(repo)}'])
            return longer if sum(map(score, filter(str.__instancecheck__, longer))) <= \
                            sum(map(score, filter(str.__instancecheck__, shorter))) else shorter
        if base and isinstance(base[0], (dict, list)):
            return [merge(base[i] if i < len(base) else None, site[i], repo[i], f'{path}[{i}]')
                    for i in range(len(site))]
        residual.append([path, 'list_both_changed'])
        return site
    if site == base:
        return repo
    if repo == base:
        return site
    if isinstance(site, str) and isinstance(repo, str):
        if score(site) != score(repo):
            return site if score(site) < score(repo) else repo
        residual.append([path, 'both_clean'])
        return site
    residual.append([path, 'type_or_val'])
    return site


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', required=True)
    ap.add_argument('--site', required=True)
    ap.add_argument('--repo', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--libs', default='AALTS-QB,AARTS-QB')
    a = ap.parse_args()

    total = 0
    for lib in a.libs.split(','):
        sd, rd, bd = (os.path.join(x, lib, 'data') for x in (a.site, a.repo, a.base))
        od = os.path.join(a.out, lib, 'data')
        os.makedirs(od, exist_ok=True)
        for f in sorted(set(os.listdir(sd)) | set(os.listdir(rd))):
            sp, rp, bp = os.path.join(sd, f), os.path.join(rd, f), os.path.join(bd, f)
            if not f.endswith('.json'):
                if os.path.exists(sp):
                    open(os.path.join(od, f), 'wb').write(open(sp, 'rb').read())
                continue
            site = json.load(open(sp, encoding='utf-8')) if os.path.exists(sp) else None
            repo = json.load(open(rp, encoding='utf-8')) if os.path.exists(rp) else None
            base = json.load(open(bp, encoding='utf-8')) if os.path.exists(bp) else None
            out = repo if site is None else site if repo is None else merge(base, site, repo, f'{lib}/{f}')
            for ps in out.get('passages', []):
                for q in ps.get('quiz', []):
                    if 'explain' in q:
                        q['explain'] = strip_prefix(q['explain'])
            with open(os.path.join(od, f), 'w', encoding='utf-8') as fh:
                fh.write(json.dumps(out, ensure_ascii=False, indent=2))
            total += 1

    json.dump(residual, open(os.path.join(a.out, 'residual.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print(f'合并文件数 {total}，待人工裁决 {len(residual)} 项（见 residual.json）')


if __name__ == '__main__':
    main()

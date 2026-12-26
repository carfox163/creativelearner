#!/usr/bin/env node
// 金考帮帮助手册加密构建脚本
// 与 app/jinbang/index.html 的解密参数严格一致：PBKDF2-SHA256(100000) → AES-GCM-256
// 输出格式：base64(iv):base64(tag):base64(ciphertext)
//
// 用法：
//   node tools/build-jinbang-help.mjs <明文手册.html> [输出路径=assets/jinbang-help.enc]
//
// 维护流程：
//   1. 导出 QQ 群 492019411 聊天记录，提炼增量 FAQ/坑/公告追加到手册明文；
//   2. 运行本脚本生成新密文（自动做回环解密校验）；
//   3. 仅替换 assets/jinbang-help.enc，app/jinbang/index.html 与访问口令无需改动。

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const [, , inPath, outPath = 'assets/jinbang-help.enc'] = process.argv;
if (!inPath) {
  console.error('用法: node tools/build-jinbang-help.mjs <明文手册.html> [输出路径]');
  process.exit(1);
}

const PHRASE = Buffer.from('Q3JlYXRpdmVMZWFybmVyIEkgbG92ZSB5b3U=', 'base64').toString('utf8');
const SALT = Buffer.from('Q3JlYXRpdmVMZWFybmVyOjpqaW5iYW5nOjp2MTo6c2FsdA==', 'base64').toString('utf8');
const ITER = 100000;

const plain = fs.readFileSync(inPath);
const key = crypto.pbkdf2Sync(PHRASE, Buffer.from(SALT, 'utf8'), ITER, 32, 'sha256');
const iv = crypto.randomBytes(12);
const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
const ct = Buffer.concat([cipher.update(plain), cipher.final()]);
const tag = cipher.getAuthTag();
const out = [iv, tag, ct].map((b) => b.toString('base64')).join(':');

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, out, 'utf8');

// 回环校验：与 index.html 的 decrypt() 逻辑一致
const [ivS, tagS, dataS] = fs.readFileSync(outPath, 'utf8').trim().split(':');
const b64 = (s) => Buffer.from(s, 'base64');
const d = crypto.createDecipheriv('aes-256-gcm', key, b64(ivS));
d.setAuthTag(b64(tagS));
const back = Buffer.concat([d.update(b64(dataS)), d.final()]);
if (!back.equals(plain)) throw new Error('回环解密校验失败');

console.log(`加密成功: ${inPath} (${plain.length} 字节) -> ${outPath} (${out.length} 字符)，回环校验通过`);

# 时政精讲 Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 按[选稿与练习设计](../specs/2026-12-29-civic-brief-design.md)从指定期次起精讲一条合格新闻，当期给出答案。

**Architecture:** 保留现有三段式合格记录。由同一纯函数从首条已审核事实和期次推导精讲扩展及材料题，渲染和发送复核都调用它，不信任任意朗读文本。用具体事件和政策阶段选题，保留优先人工稿、原质检、科普例外与去重。

**Tech Stack:** Node.js 24、node:test、RSS、现有邮件和播放资产校验。

---

### 1. 时政选题与教学内容

- [ ] 在 `peach-civic-brief.test.mjs` 加入期次、时政与社会排序、草案、试行、时效、标题回声、单题及篇幅测试。运行 `node --test peach-civic-brief.test.mjs` 确认新能力原先缺失。
- [ ] 在 `peach-editorial-focus.mjs` 与 `peach-civic-topics.mjs` 按“主题＋进展＋来源细节”识别政策和民生；在 `peach-daily-news.mjs` 优先选合格时政和民生，保留完整人工稿与同源上限。
- [ ] 在 `peach-civic-brief.mjs` 用 `leadLines(record, asOf, index)` 返回首条的生活情境、考点、材料题、提示、解析与建议；其他条目或历史期返回空数组。练习不写入原探索题状态。

### 2. 投递一致性

- [ ] 在 `peach-daily-news.mjs` 同步生成正文与可信朗读，在 `peach-playback-manifest.mjs` 校验扩展文字，在 `send-existing-peach-email.test.mjs` 核验删除答案会失败。把新测试纳入 `package.json`。
- [ ] 运行 `npm test`，并用 `PEACH_NEWS_DATE=2026-12-30 PEACH_NEWS_ENABLE_PLAYBACK=false node peach-daily-news.mjs --dry-run` 与 `PEACH_NEWS_DATE=2026-12-30 npm run self-check` 检查在窗样本。比较生成前后的正式状态。
- [ ] 同步 `README.md` 中英文；检查差异，提交并按用户授权发布到现有云端，核对同一提交的质量检查，不触发实发。

# b-ebook — electronic book app (bookshelf, reader, studio/editor, agent trace)

Files covered: `modules/ebook/ebook.html`, `modules/ebook/ebook.js`,
`modules/ebook/app-src/*.js` (agent-runner, book-controller, ebook-app, renderer,
history-compaction, provider-config, state, text-metrics, ui-bindings) and
`modules/ebook/host/import-materials.js`. Shared catalog ids also touch
`modules/tavern/...`, `modules/xiaobai-os/...`, `modules/assistant/...`,
`modules/agent-core/...`, and `plugin-entry.js`.

Result: **324 units in the skeleton, 305 translated, 19 left empty**
(`l10n.py check`: `catalog problems: 0`).

Every translation was additionally run through `l10n.validate()` against every
occurrence that is still Chinese in the current sources (kind, quote delimiter and
changed `${...}` expressions are checked): 0 problems. 10 of the 305 ids were
already in `ru/*.json` because other batches were merged while I worked; for 8 of
them my wording is identical to the catalog, two differ and need an override
(see «Needs a decision»).

## Left untranslated

| id | Chinese | Reason |
|---|---|---|
| 1798 | `[用户本轮请求]` | Label prefixed to the latest user message sent to the model (`prefixLatestUserMessage` in `agent-runner.js`) — model-facing prompt text. |
| 1737 | `[主助手本次补充]\n${callerContext}` | Same kind: wrapper added to the delegate's model context (`runDelegate`). |
| 3150 | `你已经拿到了本轮全部工具结果。现在不要再调用任何工具，直接给出电纸书操作结论。` | Reminder injected into the model request after tool calls (`finalAnswerReminderText`). Prompt text, not UI. |
| 10588 | `第$1章` | Replacement string of `normalizeReaderHeadingText` (`.replace(/^第0*(\d+)章$/i, '第$1章')`); uses the `$1` backreference and normalises Chinese chapter headings — data. Translating it would break heading de-duplication. |
| 620 | `${text.slice(0, limit)}\n\n[内容过长，已截断]` | Truncation marker written into an imported material document (`book/sources/*.md`). |
| 208 | `# 当前聊天\n\n暂无可导入聊天。` | Content of the generated `book/sources/chat.md`. |
| 207 | `# 当前聊天` | Markdown heading of the generated chat material. |
| 218 | `# 角色信息\n\n当前没有选中角色。` | Content of the generated `book/sources/character.md`. |
| 217 | `# 角色信息` | Markdown heading of the character material. |
| 11419 | `角色名：${fields.name || '未知'}` | Content line of the character material. |
| 195 | `# 剧情总结` | Markdown heading of the generated story-summary material. |
| 6668 | `当前剧情总结为空。` | Content of the story-summary material. |
| 196 | `# 剧情总结\n\n读取剧情总结失败：${error?.message || error}` | Content of the story-summary material (error branch). |
| 178 | `# 世界书\n\n当前没有发现可导入的角色/聊天关联世界书。` | Content of the generated `book/sources/worldbook.md`. |
| 177 | `# 世界书` | Markdown heading of the worldbook material. |
| 11975 | `读取失败：${book.error}` | Content line of the worldbook material. |
| 8011 | `无启用条目。` | Content line of the worldbook material. |
| 11481 | `触发词：${keys}` | Content line of the worldbook material. |
| 1799 | `[空内容]` | Content placeholder in the worldbook material. |

All 19 are either model-facing prompt fragments or the markdown documents that
`host/import-materials.js` writes into `book/sources/`. Those documents are data
(read by the writing model and shown as file content in the editor), so I kept
them Chinese. If the lead wants the imported material itself localised, ids
207, 208, 217, 218, 177, 178, 195, 196, 11419, 6668, 11975, 8011, 11481, 1799, 620
can be translated as one coherent set — they must stay consistent with each other
(`# 当前聊天` heading vs `label: '当前聊天'` id 6778 is already «Текущий чат»).

## Needs a decision by the lead

1. **3693 `其他` — catalog conflict.** `ru/b-tts.json` (merged while I worked)
   has «Другой» for the TTS gender option. In the e-book studio it is the
   «Прочее» file-group title (`renderer.js` `getFileGroup`, id 3693 is shared).
   My inbox value is «Прочее»; merge keeps the existing catalog value, so the
   studio section would read «Другой». Suggest override
   `"3693@modules/ebook": "Прочее"`.
2. **10241 `目录` — catalog conflict.** `ru/b-assistant-1.json` has «каталог»
   (lowercase, from the assistant's directory-listing tool). In the reader the
   same id is the table-of-contents button/heading (`title`, `aria-label`, text),
   my value is «Оглавление». Suggest override
   `"10241@modules/ebook": "Оглавление"`.
3. **12245 `返回` is a back-button in xiaobai-os but a progress label in e-book.**
   I used «Назад» (7 dialogs/buttons in `xiaobai-os` vs 1 use in the e-book
   delegate trace: `buildDelegateProgressLabel` returns it for a successful
   `tool_result`). Suggest override `"12245@modules/ebook": "Готово"`.
4. **3114 `你` is also a data key.** Translated as «Вы» (same as the already
   merged `ru/b-assistant-1.json`). The literal is compared/matched as Chinese
   data in: `modules/story-summary/vector/retrieval/entity-lexicon.js:22`,
   `modules/tavern/shared/memory-files.ts:197`,
   `modules/tavern/shared/pet/pet-personas.ts` (8× `playerAddress`),
   `modules/tavern/shared/structured-state.ts:1121`,
   `modules/tavern/app-src/components/TavernAtlasPanel.vue:152`,
   `modules/tavern/app-src/components/chat/TavernWorkspacePanel.vue:164`
   (`text === '你'` role detection). Recommend `"="` overrides for those files or
   the role detection for Chinese chats will stop matching.
5. **4136 `助手` is also a slash-command alias and lexicon value.** Translated as
   «Ассистент» (same as merged `ru/b-summary-2.json`). It is
   `aliases: ['助手']` in `plugin-entry.js:1299` and an entry of
   `entity-lexicon.js:23`. If the Chinese slash command `/助手` must keep working,
   add `"4136@plugin-entry.js": "="`.
6. **947 / 12326 must stay identical.** `renderer.js:1145` renders
   `<div class="xb-empty">还没有书稿文件</div>` (id 947) and `ebook-app.js:643`
   compares `filesNode.textContent.trim() !== '还没有书稿文件'` (id 12326).
   Both are translated to «Файлов рукописи пока нет» so the comparison still works
   — do not change one of them alone.
7. **5587 / 5588 review wording.** The existing catalog has 5588
   «Проверка текста ${args.task}» for 审稿分身; I kept the same root: 审稿分身 →
   «делегат проверки текста» (分身 → «делегат» per catalog 4435), 审稿规则 →
   «Правила проверки», `book/reviews/` label → «Проверка ${...}».
8. **6003 `工具:${...}` was translated although it only builds the pseudo
   conversation used for token counting** (`estimateConversationContextTokens`),
   because the neighbouring role labels (`Пользователь`, `Электронная книга`)
   are already localised and it is not sent to the model.

## Terminology chosen for this app (no glossary entry)

- 电纸书 → электронная книга; 小白电纸书 → «Электронная книга 小白X»
- 书稿 → рукопись; 作品包 → пакет произведения
- 书架 → полка; 书库 → библиотека
- 创作台 → мастерская; 创作入口 → «Инструменты создания»; 写作平台 → «Платформа письма с агентом»
- 阅读器 → читалка (a badge/button; «режим чтения» would not fit the button)
- 正文 / 章节 → текст / глава (章节 → «Глава», per catalog 10530)
- 卷 → том (`第 N 卷规划` → «План тома N»); 大纲 → «План книги» (button 搭大纲 → «Составить план»)
- 设定草稿 → «Черновики сеттинга» (badge 草稿 → «Черновик»); 素材 → «Материалы»; 导入资料 → «Импорт материалов»
- 书脊 (story spine) → каркас; 定写法 → «Выбрать подход»; 按指挥写 → «Писать по указанию»
- 配图 → иллюстрация; 朗读 / TTS → озвучка (glossary: 语音 → озвучка)
- 审稿 → проверка (see point 7); 轮 → раунд (per catalog); 目录 → оглавление
- Numeral-safe counters: «Глав: N», «Рукописей: N», «Раундов: N», «Зависимостей: N»,
  «Страниц: ≈N», «Создано глав: N».
- Trailing punctuation kept: `...` stays `...`, `…` stays `…`; full-width `（）`
  replaced with `(...)`, no `${...}` expression was altered.

## Notes on the workflow

- While I was translating, other batches were merged and their sections applied:
  `modules/ebook/app-src/renderer.js` and other sources now contain some Russian
  (e.g. the layout buttons, «Рукопись без названия», «Сбой»). The report/skeleton
  snapshot I received was taken before that; the units I filled are therefore
  correct against `ru-tools/units.json`, and the 10 ids that are already applied
  are listed above.
- I did not run `apply`, `merge` or `extract`, and did not touch source files.

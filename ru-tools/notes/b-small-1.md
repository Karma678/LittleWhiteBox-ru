# b-small-1 — agent-core UI, Ena planner, text-API settings, card workspace

Files covered: `modules/agent-core/*` (config, model list, provider resolution,
reasoning, vertex, adapters, runtime, tools, ui, web), `modules/card-workspace/`
(copy, assistant-contract), `modules/ena-planner/`, `modules/text-api/`.

Result: **351 of 399 units translated, 48 left empty**; `l10n.py check` reports
0 problems, and a simulation of `apply`'s `validate()` over every occurrence of
every non-empty value reports 0 problems too.

## Left untranslated

| id | Chinese | Reason |
|---|---|---|
| 6657 | 当前会话未完成计划。继续多步工作时优先参考；如果本轮无关，可以忽略。 | Section text of the `[Current plans]` block injected into the model context (`current-plans.js:44`), not UI. |
| 98 | 参数 JSON Schema: ${JSON.stringify(tool.function.parameters || {})} | Part of the tagged-JSON protocol prompt built in `openai-compatible.js:702`. |
| 8714 | 本轮必须调用工具，不得只返回正文。 | `buildTaggedProtocolPrompt` tool-choice instruction sent to the model. |
| 8705 | 本轮不得调用工具，不得输出 <tool_call> 标签。 | Same protocol prompt. |
| 11853 | 请根据任务判断是否需要调用工具。 | Same protocol prompt. |
| 8713 | 本轮必须调用工具 ${toolChoice}，不得调用其他工具，也不得只返回正文。 | Same protocol prompt. |
| 5340 | 如果你需要调用工具，不要使用原生 tool calling 字段。 | Same protocol prompt. |
| 5040 | 在输出第一个 <tool_call> 之前，… | Same protocol prompt (explains the tagged format). |
| 2398 | 一旦开始输出第一个 <tool_call>，… | Same protocol prompt. |
| 4541 | 可用工具:\n${toolDescriptions} | Tool list line of the same protocol prompt. |
| 12493 | 这是系统工具执行结果，不是用户新发言。 | Text of the synthetic tool-result message sent to the model. |
| 199 | # 子任务执行规则 | Heading of the delegate sub-agent system prompt (`delegate-runner.js`). |
| 139, 131, 158, 128, 147, 136 |  - 只处理 [Task] 里的子任务… / - 不默认知道主对话… / - 需要查证或改动时使用可用工具… / - 不创建或更新计划… / - 最终回复给主助手… / - 信息不足时说明缺口… | Rule lines of the same delegate system prompt sent to the model. |
| 3149 | 你已经拿到了本轮全部工具结果。…直接给出子任务结论。 | Final-answer reminder prompt injected into the delegate conversation. |
| 1785 | [工具失败提示] ${name} 已连续 ${count} 次因为 ${code} 失败。 | Light-brake message injected into the model conversation (`light-brake.js`). |
| 2609 | 不要继续原样重复同一个工具调用；… | Second line of the same light-brake prompt. |
| 9495 | 没有找到联网结果。 | `formatWebSearchResults()` output — the text of the web-search tool result given to the model. |
| 10761 | 结果 ${index + 1} | Same tool-result formatter. |
| 8879 | 标题：${result.title || '未命名'} | Same tool-result formatter. |
| 13088 | 链接：${result.url || 'N/A'} | Same tool-result formatter. |
| 10291 | 相关度：${result.score || 0} | Same tool-result formatter. |
| 7660 | 摘要：${result.content || '无摘要'} | Same tool-result formatter. |
| 11830 | 请帮我测试当前文件涉及的变量玩法。有错误就修复并重新测试，告诉我结果。 | Message pasted into the assistant chat as an instruction to the model (`openWorkspace` `message` argument in `assistant.js:3452`). Same class as ids 11829/11831 etc., which are already in `skip-manual.json`. |
| 5792 | 小白X角色卡制作 | `CARD_SKILL.title` — skill metadata that is summarised into the model prompt (`skillCatalogLine`) / returned by ReadSkill; the skill summary is English. |
| 11396 | 角色卡前端与交互 | `FRONTEND_SKILL.title` — same model-facing skill metadata. |
| 1209 | For “上一张” or “第二张”, … | Already an English model-facing hint; only the quoted Chinese numerals made it a unit. |
| 1199 | Ena 和 Shiro 出动！ | `content` of `DEFAULT_PLANNER_REQUEST_BLOCK` — default request text sent to the planner model. |
| 13698, 13974, 13795, 13882, 13681, 13683, 13684, 13682, 13742, 13720, 13903, 13884, 13836, 13732, 13710 | Ena planner default prompt blocks (`role_definition`, `<think>`, `<plot>`, `<note>` …) | Contents of `DEFAULT_PROMPT_BLOCKS` — default prompt text for the planning model (`ena-planner-presets.js`). |
| 1200 | Ena默认模板 | Key of `BUILTIN_TEMPLATES`; the name is copied into the stored `promptTemplates` object and shown in the template select. Kept as data, in line with the earlier decision for prompt-preset names (see `b-other.md`, id 13528). |

## Terminology chosen (no glossary entry)

- 后勤 API → «Служебный API» (the cheap secondary API used for history compaction,
  `LOGISTICS_API_LABEL`); 分身 → «Делегат» (matches the existing catalog:
  «API делегата», «Модель-делегат», «Делегат проверки текста»).
- Reasoning kept as a technical term: «Режим Reasoning», «интенсивность Reasoning»;
  思考 (thinking) → «размышления»/«блок мыслей» (existing catalog has «блок мыслей»,
  «Ход мыслей»). Effort levels follow the already-translated `low/medium/high`
  («Низкое»/«Среднее»/«Высокое»): «Минимальное»/«Очень высокое»/«Максимальное».
- 原生 Tool Calling → «Нативный Tool Calling», 流式 → «потоковый», 联网 → «поиск в
  интернете», 网页服务 → «веб-сервис», 中转 → «прокси» (Vertex relay address).
- 角色卡写回 → «запись в карточку персонажа» (сохранить = сохранить; 写回 is the
  workspace→card writeback); 设计方案 (CardFlow design doc) → «дизайн-документ».
- 循环任务 → «регулярные задачи» (matches the already-translated `tasks` folder name
  in `card-workspace/copy.js`); 开场白 → «приветствие»; 世界书 → «лорбук».
- 已脱敏思考块 → «Скрытый блок мыслей» (Anthropic redacted thinking).

## Notes / risks

- Units 9572 (`测试中`) and 11345 (`规划测试中…`) form a substring check in code
  (`textContent.includes('测试中')` in `ena-planner-page.js:509`). Both were
  translated consistently so that the needle «Проверка» is still contained in
  «Проверка планирования…».
- 1137 and 8402 are two halves of one concatenated error message; 1137 keeps a
  trailing space so the joined sentence reads correctly.
- 10573/6401/3985 keep the original nested template literals but with translated
  text inside them; `validate()` accepts this because expressions are compared
  with nested string literals removed.
- `text-edit.js` tests assert the Chinese wording of ids 7604/7605; the strings are
  shown in the assistant activity feed («Предупреждение: …», `tooling.js:1293`),
  so they were translated even though those assertions will now fail.
- ids 359, 343 and 594 use abbreviations («симв.», «тыс. симв.») to avoid Russian
  numeral agreement inside `${...}` insertions; 6264, 10577, 11282, 6401, 359,
  10770 use colon/«—» constructions for the same reason.

# b-outline — notes

Batch: story outline module (pages, tabs, editor) —
`output/report-b-outline.txt`, 284 unique units / 291 occurrences,
3 source files: `modules/story-outline/story-outline-page.js`,
`modules/story-outline/story-outline.html`, `modules/story-outline/story-outline.js`.

- Translated: **257** units
- Left untranslated (`""`): **27** units, all listed below
- `l10n.py check`: `catalog problems: 0`
- Every translated unit was also run through `validate()` (the check `apply` uses) against all
  its occurrences in these 3 files: no problems (quotes, `${...}` expressions and attribute
  delimiters are valid).

## Untranslated units

### 1. Text of the outline prompt sent to the text model (24)

`story-outline.js`, `formatOutlinePrompt()` — builds the injected prompt block (`## Story
Outline …`, `### 世界真相 …` etc.) that is appended to the model context. It is model-facing
text, and the world data it wraps is generated in the user's language at runtime, so the
section headings stay Chinese (the prompt file `story-outline-prompt.js` is skipped by
`l10n.py` for the same reason).

| id | Chinese |
|---|---|
| 226 | `## Story Outline (剧情数据)\n\n` |
| 274 | `### 世界真相 (World Truth)\n> 注意：以下信息仅供生成逻辑参考，不可告知玩家。\n` |
| 674 | `* 背景真相: ${d.meta.truth.background}\n` |
| 677 | `* 驱动: ${dr.source}\n` |
| 672 | `* 目的: ${dr.target_end}\n` |
| 669 | `* 当前手段: ${dr.tactic}\n` |
| 670 | `* 当前气氛: ${atm.environmental}\n` |
| 667 | `* NPC态度: ${atm.npc_attitudes}\n` |
| 668 | `* 当前可见层级:\n` |
| 275 | `### 世界资讯 (News)\n` |
| 1044 | `> 大地图环境: ${d.outdoor.description}\n` |
| 1807 | `\n> 当前地点 (${playerLocation}):\n${locText}\n` |
| 1808 | `\n> 当前地点: ${d.indoor.name}\n` |
| 1806 | `\n> 局部区域:\n` |
| 282 | `### 环境信息 (Environment)\n${mapC}\n` |
| 673 | `* 联络人:\n` |
| 676 | `* 陌路人:\n` |
| 280 | `### 周边人物 (Characters)\n${charC}\n` |
| 281 | `### 当前剧情 (Current Scene)\n` |
| 675 | `* 表现: ${ss.Facade}\n` |
| 671 | `* 暗流: ${ss.Undercurrent}\n` |
| 270 | `### ${charName}短信记录\n` |
| 1792 | `[摘要] ${sumKeys.map(k => sums[k]).join('；')}\n` |
| 1738 | `[之前的对话摘要] ${sumKeys.map(k => existSum[k]).join('；')}\n\n` |

### 2. Default values of prompt variables (2)

Passed as `getCommonPromptVars(...)` values into prompt builders, never rendered in the UI.

| id | Chinese | Reason |
|---|---|---|
| 663 | `(无描述)` | default for `strangerInfo` in the NPC-generation prompt (`GENERATE_NPC`). Data sent to the model. |
| 8543 | `未知地点` | fallback for `prevLocationName` / `targetLocationName` / `locationName` in the scene-switch and local-map prompts. Data sent to the model. |

### 3. Data value compared in code (1)

| id | Chinese | Reason |
|---|---|---|
| 9851 | `炒饭智能` | `render`/contact import matches the legacy contact by name (`D.contacts.contacts.find(t => !t.worldbookUid && "炒饭智能" === t.name)`); this is a stored data value, not interface text. Translating it would break detection of the old default contact. |

## Notes on translated units

- Terms follow `ru-tools/GLOSSARY.md` and the neighbouring catalog batches: 剧情 → «сюжет»,
  世界 → «мир», 场景 → «сцена», 角色卡 → «карточка персонажа», 世界书 → «лорбук»,
  楼层 → «сообщение». Module-specific choices: 世界推演 → «симуляция мира»,
  局部地图 → «локальная карта», 陌路人 → «незнакомцы», 联络人 → «контакты»,
  背景板 (button that converts a stranger into an ambient NPC) → «Фоновый»,
  重要 (button that converts it into an important NPC) → «Важный»,
  行动指南 → «Рекомендуемые действия», 大纲生成 → «Создание плана мира»,
  剧情任务 (the `/sendas` author name) → «Сюжетное задание».
- `9851`, `5606` (`家` → «Дом»): `playerLocation` default is only interface-facing state
  (shown as the current location on the map), it is not compared in code, so it was translated.
- The `/sendas name="剧情任务" ${...}` strings (829, 830, 831) are chat messages inserted into
  the chat by slash commands; only the visible author name and the Chinese narration were
  translated, the command/slash syntax was kept intact.

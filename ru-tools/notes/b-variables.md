# b-variables — variable commands/events, state 2.0 and state 3.0 panels

Files covered (as grouped in `output/report-b-variables.txt`):
`modules/variables/var-commands.js`, `varevent-editor.js`, `variables-core.js`,
`variables-panel-copy.js`, `variables-panel.js`, `shared/context-copy.ts`, `shared/update-buttons.js`,
`state2/*` (diagnostics, executor, guard-core, json-input, legacy-log, parser, semantic, service,
turn-state, skill/contract), `state3/definition/card-files.ts`, `state3/extensions/copy.ts` and
`example.ts`, `state3/offline/copy.ts`, `state3/skill/contract.ts`, `state3/ui/copy.ts`,
`updater/copy.js`, `updater/world-info.js`, `varevent/copy.js`.

Result: **506 of 568 unique ids translated, 62 left empty** (the report has 576 unit lines; 8 ids
occur twice with the same text and therefore share one translation). `l10n.py check` → `catalog
problems: 0`. Before finishing, every filled value was also run through `l10n.validate()` against
every occurrence in these files in memory (642 occurrence checks, 0 problems); nothing was applied,
no source file was modified.

## Left untranslated

| id | Chinese | Reason |
|---|---|---|
| 13657, 13660, 13652, 13653, 13654, 13655, 13656, 13658, 13659 | `/xbgetvar 人物状态.姓名`, `/xbsetvar key="$list 情节小结" ["item1"]`, `/xbaddvar …`, `/xbdelvar …`, `/xbpushvar …` | Slash-command usage examples inside `<code>` blocks of the `/help` pages. The surrounding explanations are translated; the command samples stay verbatim. |
| 11532, 11488, 11533, 11489, 6836, 13032 | 记下 / 記下 / 记录 / 記錄 / 录入 / 錄入 | Values of `OP_ALIASES.set` in `varevent-editor.js:24` — keywords parsed out of user/AI event YAML (`set:`), not interface text. |
| 9673, 5170, 5178, 12651 | 添入 / 增录 / 增錄 / 追加 | `OP_ALIASES.push`, same reason. |
| 7536, 4409, 11491, 12016, 11490 | 推移 / 变更 / 變更 / 调整 / 調整 | `OP_ALIASES.bump`, same reason. |
| 12766, 12775, 7378, 3996 | 遗忘 / 遺忘 / 抹去 / 刪除 | `OP_ALIASES.del`, same reason. |
| 4441 | 变量系统缓存 | Name of a `CacheRegistry` entry (`variables-core.js:82`), service/debug metadata, not a user-facing label. |
| 13696, 13695, 13977, 13694 | plot-log 解析失败… / 未产生可执行指令… / ，被规则拦截=… / 指令执行后无变化… | `xbLog.error` diagnostics written to the developer console only. |
| 13788, 13789 | 变量系统启动 / 变量系统清理 | `xbLog.info` lifecycle messages, console only. |
| 1139, 1345 | `Delete the field or array element at path…`, `Path within a managed variable…` | English `description` fields of the state-2.0 input schema — tool descriptions sent to the model (the Chinese examples inside are data examples, not UI). |
| 7067, 11831, 11833, 11829, 11827, 11858, 11705, 11845, 6463 | 我想为这张卡添加模型工具…, 请帮我编写「${title}」…, 请帮我修复这次变量结算错误…, 请检查并修复当前草稿的规则格式…, 请先为这张卡建立变量 3.0 规则…, 请按我需要的玩法添加自定义计算函数…, 帮我${variables ? …}「${card.name}」… | Messages pasted into the assistant chat as instructions to the model (`assistant(...)` arguments / `draftMessage`). The buttons that send them («Написать с помощником» etc.) are translated. |
| 7543, 11261, 3796, 12742, 8857 | 掷骰与行军 / 行军 / 准备骰点 / 通知面板 / 查询市价 | Titles inside the executable authoring example `state3/extensions/example.ts`, which is referenced from the assistant skill documentation (`skill/references/extensions.md`). Example data shown to/used by the model, not interface. |
| 13784, 13860, 13917, 13916, 13848, 13915, 13781, 13856, 13780, 13861 | `变量 3.0 离线制卡工具（Node.js 18+）`, `node state3.cjs init <新目录>`, `… <操作.json> [--state …]`, the trailing usage notes | `OFFLINE_COPY.help` — help text of the standalone `state3.cjs` Node CLI. It is command usage, and the extractor splits it into fragments around the `<新目录>`-style placeholders, so translating the fragments would corrupt the usage layout. The independent error strings from the same file **are** translated (see below). |
| 2340 | 【小白X变量更新】 | `UPDATE_RULES_PREFIX` — a data marker used to recognise the disabled worldbook entry holding the update rules. Translating it would stop matching entries created per the existing guide; the guide text itself keeps the `${UPDATE_RULES_PREFIX}` expression, so it shows the current marker at runtime. |

## Decisions the lead may want to review

1. **Chinese inside `${...}` was translated in a few strings.** `l10n.validate()` compares expressions
   with nested string literals stripped, so this is legal, but it does rewrite code inside expressions
   and is worth knowing: 10398 (dialog text now
   `${t==='character'?'все переменные персонажа':'все глобальные переменные'}`), 14017 (the search
   placeholder `${t==='character'?'локальных':'глобальных'}`), 531/532/2960/6828 (`join` separator or
   conjunction changed to `', '`, `' или '`, `'; '`), 401 (`«»` instead of the Chinese quotes inside a
   nested template literal), 8026, 4860/5037/4775 (kept `${ACTIONS.*}` / `${UPDATE_RULES_PREFIX}`
   untouched).
2. **Ids shared with other batches.** 11533 (记录) and 12016 (调整) are alias keywords here but also UI
   text in `modules/tavern/…bank/tasks` and `modules/xiaobai-os/…LearningSettingsCard.vue`; if another
   batch translates them as interface words, the same value will also be inserted into `OP_ALIASES`
   (harmless — it only adds one more accepted synonym). Conversely, ids translated here that also occur
   elsewhere: 3544 (全局 → «Глобальные»; elsewhere it is a scope badge in `story-summary.html` and a
   regex-group name in `tavern/host/regex.ts`), 4420, 4857, 5829, 5830, 6295, 7911, 8324, 8330 — one
   value per id, so the other files get the same wording.
3. **Strings assembled from several units.** 161 is only the suffix `' 小组'` appended to a letter
   (`'A' + ' 小组'`), so it became `' — группа'` («A — группа»); 10718 is `'组 ' + n` → `'Группа '`
   (trailing space kept); 10543 + 169 are `'第 ' + n + ' 条操作'` → `'Операция ' + n + ':'`
   («Операция 3:»).
4. **Skill titles 4414 / 4415** («Создание переменных 2.0», «Создание правил переменных 3.0») are display
   `title` fields of the built-in assistant skill contracts. The skill id (`builtin-state2/3`) is
   separate and untouched; if any code compares the title, revert these two.
5. **Offline CLI errors** 4757, 13295, 1344, 12213, 11366, 12211, 1966, 1914 are translated (terminal
   output of `state3.cjs`, independent literals), while the fragmented `help` text above is not, to keep
   the two decisions consistent per unit type.
6. Terms kept per glossary/catalog: сообщение (楼层), лорбук, карточка персонажа, промпт, пресет,
   помощник 小白X, расчёт/пересчитать (结算), swipe kept as is, «синий индикатор» for 蓝灯 worldbook
   entries, «регулярные задачи» for 循环任务.

## Merge outcome (the filled part was merged by the lead and applied)

The filled skeleton was merged into `ru/b-variables.json` and applied, and the lead regenerated
`ru-tools/inbox/b-variables.json` with only the 62 ids listed above — those are the ids deliberately
left empty, so this file is now intentionally all-empty; nothing is left to translate for this batch.
After the merge `l10n.py check` still reports `catalog problems: 0`.

Twelve of my ids already existed in *other* catalog files before the merge (shared unit keys), so
`merge` correctly kept those earlier values. Four of them are wrong for the contexts in this batch and
would need `overrides.json` entries (I did not edit it; only skeleton/notes were touched):

| id | value kept from another batch | where it is wrong in this batch | suggested override |
|---|---|---|---|
| 5665 | «Субъект» | `state3/ui/copy.ts:21` `parameterTypes.object` — the JSON type name, should be «Объект» | `"5665@modules/variables/state3/ui/copy.ts": "Объект"` |
| 7911 | «Добавить» | `state3/ui/copy.ts:73` and `updater/copy.js:29` `result.added` — a result badge, should be «Добавлено» | `"7911@modules/variables/state3/ui/": "Добавлено"` and `"7911@modules/variables/updater/": "Добавлено"` |
| 10543 | «Сообщение » | `state3/ui/copy.ts:220` — `'第 ' + n + ' 条操作'` is an operation index, reads «Сообщение 3:» instead of «Операция 3:» | `"10543@modules/variables/state3/ui/copy.ts": "Операция "` |
| 2777 | «События» | `varevent/copy.js:11` `eventName` — singular fallback label, «События» is plural | `"2777@modules/variables/varevent/copy.js": "Событие"` |

(The other eight shared ids — 11749, 3544, 8148, 4695, 9274, 9079, 5894, 8065 — kept values that are
acceptable in these contexts.)

Note: `ru-tools/overrides.json` currently looks double-encoded (values render as
«Р’С‹РєР»СЋС‡РµРЅРѕ» instead of «Выключено»), so new overrides should be added carefully with correct
UTF-8. Also, the regenerated `output/report-b-variables.txt` was written with a console-encoding
mismatch (Chinese sources appear as mojibake) — script-visible in the file, not a content problem for
this batch.

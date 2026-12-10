# b-summary-1 — notes

Batch: story summary module, main page HTML + data layer
(`output/report-b-summary-1.txt`, 344 unique units / 350 occurrences, 15 source files).

- Translated: **309** units
- Left untranslated (`""`): **35** units, all listed below
- `l10n.py check`: `catalog problems: 0`
- Every translated unit was also run through `validate()` (the same check `apply` uses) against
  each of its occurrences in the 15 source files: no problems (quotes, `${...}`, attribute
  delimiters all valid).

## Untranslated units

### 1. Text sent to the text model (11)

`data/config.js` — long default prompt bodies (`DEFAULT_*_PROMPT`):

| id | Chinese (truncated) |
|---|---|
| 13677 | Incremental_Summary_Requirements: - Incremental_Only: 对照已有总结处理新对话… |
| 13748 | 以上是还留在眼前的对话 以下是脑海里的记忆： • [定了的事] 已确立的事实… |
| 13615 | ## Output Rule Generate a single valid JSON object. … 整份输出3000字以内。 … |
| 13670 | = Y. ## Mindful Approach 生成前，对照新对话和已有总结，确认：… |
| 6906 | 怎么截断了！重新完整生成，只输出JSON，不要任何其他内容\n</Chat_History> |
| 2551 | 下面重新生成完整JSON。 |

`prompt-characters.js` — fragments of the character projection for the summary prompt
(`projectStoryCharacters`): 2867 `人物弧光：${text(arc.trajectory)}`,
13592 `｜事实更新：第${fact.since + 1}楼`,
619 `${text(fact.s)}｜${text(fact.p)}｜${text(fact.o)}…`.

`prompt-events.js` — L2 event block for the summary prompt (`eventBlock`):
4313 `参与者：${participants.join('、')}`, 7661 `摘要：${summary}`.

### 2. Data values that are compared in code (17)

| id | Chinese | Reason |
|---|---|---|
| 9938 | 状态变化 | `EVENT_MEMORY_ROLES` element. Stored in `event.memoryRole`, validated by `normalizeEventMemoryRole()` (`includes`) and used as a filter key in the archive/index. Translating it would drop the role from records saved with the Chinese build. |
| 10712 | 约定承诺 | same |
| 3399 | 信息揭示 | same |
| 3446 | 偏好习惯 | same |
| 3701 | 具体经历 | same |
| 10360 | 破裂 | `RELATION_TRENDS` element. Stored in `fact.trend`, compared with `record.trend === trend` in `dossier-editor.js` and used as `<option>` values/labels. |
| 4256 | 厌恶 | same |
| 4336 | 反感 | same |
| 13235 | 陌生 | same |
| 7345 | 投缘 | same |
| 2846 | 亲密 | same |
| 2839 | 交融 | same |
| 5626 | 对${target}的看法 | `relationPredicate()` builds the stored `fact.p`; `parseRelationTarget()` parses it with the fixed regex `/^对(.+)的/`, so a Russian predicate would stop being recognised as a relation. |
| 5625 | 对${r.to}的看法 | same predicate, built in `data/store.js` when a relation target is renamed. |
| 2862 | 人物名字 | Fact field key checked in `readSummaryPackageData()` (`['人物名字', '种类', '描述'].every(key => typeof fact?.[key] …)`) — an imported memory package uses these literal keys. |
| 10461 | 种类 | same |
| 7544 | 描述 | same |

### 3. Developer log output (6)

Only passed to `xbLog.*` (console by default), not shown in the interface: `data/config.js`
3376 `保存面板配置失败`, 3318 `保存向量配置失败`, 6080 `已从服务端加载面板配置`;
`data/store.js` 6386 `已自动修正总结存储中的旧结构或异常字段`, 6940 `总结回滚未提交`,
7146 `手动总结回滚发生未处理异常`.

### 4. Runtime placeholder (1)

| id | Chinese | Reason |
|---|---|---|
| 2014 | {$剧情记忆} | Literal token of `DEFAULT_MEMORY_PROMPT_TEMPLATE`; `generate/prompt.js` replaces it with `template.includes("{$剧情记忆}")` / `replaceAll("{$剧情记忆}", …)`. It must stay byte-identical; the surrounding hint (12406) is translated. |

## Points for the maintainer

- **3316 / 3741 were translated although they are `throw new Error(...)`.** They are not
  console-only: `saveSummaryPanelConfigVerified()` → `assertSummaryConfigPersisted()` throws them,
  and the caller in `story-summary.js` posts `e.message` to the frame, where it is shown as the
  panel-save error. Wording: «Не удалось прочитать конфигурацию после сохранения»,
  «Требования к письму не сохранены — повторите попытку».
- **The Chinese data values (section 2) still surface in the UI.** `RELATION_TRENDS` are the
  options/badges of «Динамика связи», and `EVENT_MEMORY_ROLES` are the archive index buttons and
  card badges, so they will stay Chinese. Translating them needs code changes (regex, `includes`
  checks, storage compatibility) — not something `apply` can do. They are good candidates for
  `skip-manual.json`. The same ids (10360, 4256, 4336, 13235, 7345, 2846, 2839, 9938…) also occur
  in `story-summary-ui.js` and in the `b-summary-2` / `b-summary-3` skeletons — if those batches
  fill them, the catalog will translate the data values and break the stored-data matching.
- **Guide cross-references to labels owned by other files/batches.** The guide text quotes UI labels
  that are translated elsewhere: the generate button `总结` (`feedback-copy.js` → «Сводка» in this
  batch's wording), tabs «Настройки сводки» (总结规则/总结设置) and «Векторный поиск» (向量召回).
  If the batch that owns those files chooses a different wording (e.g. «Суммировать» for the
  button), the quotes in units 9859/7206/5014/10220/13594 will not match the visible button text.

## Terms chosen in this batch

- 剧情总结 → **сводка сюжета** (matches existing 4071); 总结 on its own → «сводка», the action in
  the guide → «сводка»; 自动总结 → «автосводка»; 总结规则 → «правила сводки».
- 召回 → «поиск» (向量召回 → «Векторный поиск», 召回超时 → «Таймаут поиска», 召回记录 →
  «Журнал поиска», 召回日志 → «журнал поиска»); 检索 → «поиск» as well.
- 锚点 → «якорь» (记忆锚点 → «Якоря памяти», 锚点文本 → «якорный текст»); 补齐缺漏 →
  «Дополнить недостающее»; 完整重建 → «Перестроить полностью»; 重排 → «Переранжирование».
- 人物弧光 → «Арка персонажа»; 人物名册 → «Список персонажей»; 关系图 → «Граф связей»;
  状态/关系/经历 → «Состояния/Связи/История»; 对象/项目 → «Субъект/Параметр»; 对方 → «Другая сторона».
- 楼 → «сообщ.» in counters (8959) and «(сообщ.)» in unit labels; 条 → «шт.» (8743) — invariant
  abbreviations, because a count is inserted next to them.
- 硅基流动 → **SiliconFlow** (brand, link text); 酒馆 → SillyTavern; Agent API kept as
  «API агента» per the glossary (Agent → агент).
- Counts next to `${...}` are always noun-free or use an invariant abbreviation
  («событий — N», «состояний мира — N»).

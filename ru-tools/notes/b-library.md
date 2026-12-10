# b-library — notes

Batch: character library, gallery and image management of the drawing module
(`output/report-b-library.txt`, 486 unique units / 515 occurrences).

- Translated: **450** units
- Left untranslated (`""`): **36** units, all listed below
- `l10n.py check`: `catalog problems: 0`
- Every translated unit was also run through `validate()` (the same check `apply` uses) against
  each of its occurrences in the sources: 686 occurrences, 401 distinct ids, no problems.
  (The remaining 49 translated ids are already in `ru/*.json` — the report was generated before
  those batches were merged — so their Chinese source no longer occurs in the files.)

## Untranslated units

### 1. Instructions sent to the text model (9)

`character-continuity.js`: the `CONTINUITY_BLOCK_HEADER` is the explanatory header of the
【前文画面中的角色】 block that `buildContinuityBlock()` injects into the scene-planner prompt.

| id | Chinese |
|---|---|
| 2336 | 【前文画面中的角色】 |
| 8701 | 本聊天前面楼层已经画出的图里，每个角色最近一次画成的样子（form 是当时的形态，costume 是当时的持续状态）。 |
| 10339 | 着装优先级：正文写的穿搭 > 这里的 costume > 服装参考、世界书、数据表、角色卡里的穿搭描述。正文没写变化时，这里的 costume 就是本图的起点，照抄它；正文写了变化才按正文改。 |
| 4492 | 只要本图正文出现穿上、换上、系好、套上、戴上、脱下、解开、拉开等着装变化，就必须显式写出这一刻的完整 costume（穿在身上的整套衣物：款式+颜色+状态，加上保留的配饰与身体部件），不得省略。 |
| 12585 | 这里已经包含了服装参考里的衣物，不要再叠加一份参考。世界书、数据表、角色卡里的穿搭描述不是本图发生的变化，不能拿来推翻这里的 costume。 |
| 1853 | costume 里没有衣服（只剩身体部件、非人特征或配饰，或写“（空＝没穿）”）的，上一张图里就是没穿衣服；这是正常状态，不是空字段：正文没写穿上，就保持没穿，不要自己去挑衣服。 |
| 9343 | 正文没写这个角色这次是什么形态时，form 沿用这里列出的。 |
| 8603 | 本图要画的形态和这里的 form 不同（例如兽形化成人形，男性变成女性），不要照抄这里的 costume：正文写了穿什么就穿什么，没写就按该形态的服装参考自己挑。 |

`character-forms.js`:

| id | Chinese | Reason |
|---|---|---|
| 8416 | 有多个形态：form 写其中一个，同一画面只出现一个，正文未提及时用第一个 | `FORM_EXCLUSIVE_NOTE` is only used by `scene-planner.js` (`buildCharacterInfoForLLM`), i.e. it goes into the LLM prompt. |

### 2. Data markers (2)

| id | Chinese | Reason |
|---|---|---|
| 13567 | （空＝没穿） | `EMPTY_COSTUME_TEXT`. The literal is written into the costume values of stored records and then matched with `String.includes()` (`character-continuity.js` lines 335 and 348); it is also quoted verbatim in the prompt above. Translating it would make existing records unrecognised. |
| 8085 | 旧图无法恢复 | `DRAW_SLOT_ERRORS.legacy.label`. The label is stored as `errorType` in image records and compared against stored data in `chat-image-tag-migration.js` line 139 to repair records created by an older version. Translating it would break that repair for records made with the Chinese build. |

The other `DRAW_SLOT_ERRORS.*.label` values are stored too, but only displayed, never compared — they are translated.

### 3. Regular expressions (19)

`generic-char-name.js`, parts of `GENERIC_NAME_REGEX` (patterns for generic character names):

653 `(?:^未知)`, 658 `(?:^路人)`, 659 `(?:^路边)`, 661 `(?:^陌生)`, 652 `(?:^无名)`,
654 `(?:^某[个位])`, 650 `(?:^女[人性孩][A-Za-z0-9]?$)`, 655 `(?:^男[人性孩][A-Za-z0-9]?$)`,
651 `(?:^少[女男年][A-Za-z0-9]?$)`, 649 `(?:^大[叔妈姐哥][A-Za-z0-9]?$)`,
656 `(?:^老[人头大妇][A-Za-z0-9]?$)`, 646 `(?:^[女男人]$)`, 657 `(?:^角色[0-9A-Za-z]*$)`,
648 `(?:^人物[0-9A-Za-z]*$)`, 660 `(?:^配角)`, 647 `(?:^[男女][0-9]+$)`,
645 `(?:^[哥姐弟妹]$)`, 644 `(?:^(?:哥哥|姐姐|…|仆人)$)`, 643 `(?:^(?:お[兄姉]ちゃん|…|ご主人様)$)`

### 4. Developer log output (6)

`character-group-presets-runtime.js`: `logger.error(...)` (the logger is `console` by default). These are the same
category as the units the tool auto-skips for `console.*(`; they were only printed because the call goes through `logger`.

| id | Chinese |
|---|---|
| 1555 | [GroupPresets] 订阅回调出错: |
| 1556 | [GroupPresets] 读取当前聊天角色失败: |
| 1550 | [GroupPresets] 上下文订阅回调出错: |
| 1554 | [GroupPresets] 应用分组预设失败: |
| 1551 | [GroupPresets] 保存分组预设失败: |
| 1552 | [GroupPresets] 切换聊天时应用分组预设失败: |

## Points for the maintainer

- **4133 `动态标签` is in `skip-manual.json`, but it is also a visible UI title.** The same unit is
  `EXTRA_TAGS_COPY.title` (`character-editor-copy.js`), used as the section title of the character editor on all
  three pages. Skipping it leaves «动态标签» in Chinese next to «динамические теги» in other strings
  (e.g. unit 11416). In this skeleton it is translated as «Динамические теги»; if it must stay Chinese in
  `scene-planner.js` (prompt), an override `"4133@modules/draw/shared/character-editor-copy.js"` would fix the UI only.
- **13567 `（空＝没穿）` is shown in the UI** as the preview text of an empty costume in
  `continuity-memory-panel.js`. If desired, an override `"13567@modules/draw/shared/continuity-memory-panel.js"`
  with «(пусто = без одежды)» is safe: that file only displays the constant.
- The 6 log ids and the 19 regex ids could be added to `skip-manual.json` so that `status` stops counting them as todo.

## Terms chosen in this batch

Aligned with the catalog entries already merged from the other batches (библиотека персонажей, пресеты групп,
карточка персонажа, форма, фиксированная внешность, референсы одежды, память одежды, переключатели групп,
«Сохранить персонажей», «Другие действия», «Множественный выбор», «Создать копию», «(копия)», «Без группы»).

- 图位 → **слот** (image slot of a message). Other batches call the text marker «метка места для картинки»; the
  rendered slot itself only occurs in this batch.
- 上锁 / 解锁 → **Заблокировать / Разблокировать**, 已上锁 → «Заблокировано» (protects from replacement on import;
  tooltips say so explicitly). Kept distinct from 停用 → «Отключить».
- 分组预设 → **пресеты групп**; 分组开关 → «переключатели групп»; 开 / 关 / 不管 → «Вкл.» / «Выкл.» / «Не менять».
- 绑定 (a preset to character cards) → **привязка / привязать**.
- 命中 → «соответствует / подходит» (badge 当前命中 → «Совпадает», 最近应用 → «Применён»).
- 移除 (a slot) → **Убрать**, kept distinct from 删除 → «Удалить».
- 正向 / 负向 → «Позитив» / «Негатив» (nouns, as in the existing unit 12035 «Негатив»).
- TAG → «теги»; 酒馆 → SillyTavern; LLM prompts left in Chinese (see above).
- Counts that depend on the numeral are written without a counted noun
  («Добавлено: N», «N шт.», «Персонажей: N»), because `${...}` cannot be inflected.

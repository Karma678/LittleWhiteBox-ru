# b-other — SD WebUI and Gemini/GPT Image (multimodal) drawing panels

Files covered: `modules/draw/providers/multimodal/copy.js`, `multimodal/text-runtime.js`,
`sd-webui/compiler.js`, `sd-webui/sd-draw.html`, `sd-webui/sd-draw.js`, `sd-webui/sd-prompts.js`.

Result: 331 of 334 units translated, 3 left empty (`l10n.py check`: 0 problems).
All translations were also run through `l10n.validate()` against every occurrence in the six files
(in memory, nothing applied) and the patched JS files pass `node --check` as ES modules.

## Left untranslated

| id | Chinese | Reason |
|---|---|---|
| 395 | `${extensionFolderPath}/modules/draw/providers/sd-webui/SD_TAG编写指南.md` | Path of a bundled markdown guide (`TAG_GUIDE_PATH` in `sd-prompts.js`); a file name, not interface text. |
| 5874 | 小白酒馆 | Proper name of the built-in Tavern app (same status as 小白X, which the glossary keeps). It is also hard-coded in regular expressions that trim chat titles: `modules/tavern/shared/session-db.ts:1114`, `modules/tavern/app-src/App.vue:1069` (`\s*[·-]\s*小白酒馆\s*$`). The catalog already contains «Таверна 小白X» for this id (another batch), so it will be applied anyway — see the warning below. |
| 13528 | 默认-完整规则 | Name of a scene-planner prompt preset (fallback created by `createPromptPreset(...)`). Preset names in this family are data: they are stored in user settings and compared by name (see below). Its sibling `新版-完整规则` (id 7941) is already in `skip.json`, so leaving it keeps the family consistent. |

## Needs a decision by the lead

1. **Preset names are logic keys.** `isPovPromptPreset()` in `modules/draw/shared/scene-planner-presets.js:9`
   compares the preset name with `新版-第一人称完整规则` (id 7942) and `默认-第一人称完整规则` (id 13531);
   `modules/draw/providers/novelai/novel-draw-page.js:4830` and `:6158` compare the same two names again.
   Ids 7942 and 13531 are neither translated nor skipped yet. They should either all go to `skip.json`
   or be translated in lockstep (constant + both comparison literals), otherwise the first-person
   detection breaks. Presets that users already have saved keep their Chinese names either way.
2. **小白酒馆 (id 5874) is now «Таверна 小白X» in the catalog.** The regexes mentioned above still
   contain the Chinese name, so titles produced after the translation will no longer be trimmed by them.
   Either add 5874 to the skip list (and revert the catalog entry) or update the regexes together with it.
3. **楼层 (id 8961) has two meanings.** In the draw/TTS headers it is the per-message toggle
   (catalog: «У сообщений», fine), but the same id is the literal building floor in
   `modules/xiaobai-os/apps/map/ui/map-presentation.ts:217` (`MAP_SCALE_LABELS.floor`) and needs an
   override «Этаж» for that file.
4. **Counter unit (ids 5298 + 9062).** The catalog has «Число повторов при сбое:» + «раз», which gives
   «3 раз» for 3 or 4. My own variant was label «Повторять при ошибке:» + «раз(а)»; I adopted the catalog
   wording because it wins on merge. If the grammar matters, use an override for one of the two ids.
5. **低 / 中 / 高 (ids 3067, 2702, 13484).** Shared between image quality (`copy.js`) and reasoning effort
   (`modules/agent-core/reasoning-capabilities.js`), so I used the neuter forms «Низкое / Среднее / Высокое»,
   which agree with both «качество» and «усилие».
6. **折叠 / 展开 (id 7348).** `settings-preset-list.js:23` builds an `aria-label` by plain concatenation
   (`${COPY.collapseList}${label}`), so the screen-reader text reads «Свернуть / развернутьПресеты…».
   Only the tooltip (`title`) is visible; not changed in code.
7. **Terminology chosen for the multimodal page** (no glossary entry): 出图接口 → «API генерации»,
   出图格式 → «Формат картинки», 试画 → «Пробная генерация» (glossary), 参考图 → «референсы» where several
   can be uploaded, 调用模型 → «Вызывающая модель», 画图工具 → «инструмент рисования».
   `connection: '接口'` (id 7512) is not referenced anywhere in the UI; translated as «Интерфейс».
8. **Units that look like data but are interface text** (translated): `Prompt 不能为空` (id 1346,
   error thrown by `sd-webui/compiler.js` and shown by test generation); `promptCustomization`
   (id 3390, a hint paragraph above the prompt editor in `settings.html`, not a model prompt);
   `未命名书稿` (id 8494, default book title, also used as a fallback inside a prompt in
   `modules/ebook/app-src/prompts.js` — harmless).

## Consistency notes

- While I was working, other batches were merged and `apply` was run (source files changed at 19:17).
  I did not run `apply`. 103 of my ids were already in the catalog; for the 29 whose wording differed
  I adopted the catalog variant so that the batch does not split terms
  (for example «API-ключ», «при сбое», «сохранение заблокировано», «Фиксированный негатив»,
  «Количество картинок», «Нужно оставить хотя бы один пресет», «Свой...»).
- Trailing ellipsis mirrors the source: «…» stays «…», `...` stays `...`.
- The text in `8385` refers to the checkbox «只看失败», which the catalog translates as «Только неудачные»;
  the same wording is used in the hint.

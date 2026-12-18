# WLB (LittleWhiteBox-ru): как устроена картинная часть — для ИИ-агента

Файл-ориентир для другого ИИ, который будет читать/менять/настраивать `LittleWhiteBox-ru` в SillyTavern.
Репозиторий: `https://github.com/Karma678/LittleWhiteBox-ru` (форк `RT15548/LittleWhiteBox`, русская версия).
Установка в этой таверне: `C:\Users\nikit\SillyTavern-Launcher\SillyTavern\public\scripts\extensions\third-party\LittleWhiteBox-ru`.

## 0. Главное в одном абзаце

WLB **не содержит своей модели рисования**. Его картинная часть — это **переписывание промпта для агента**:
сцена-агент (отдельный LLM) читает ответ персонажа и переписывает его в описание кадра/теги; WLB передаёт
готовый промпт внешнему сервису (NovelAI, SD WebUI, ComfyUI, Gemini, GPT Image), получает картинку и
показывает её в чате. Поэтому:

- «мозг» картинки — **сцена-агент** (LLM, общий API-пресет с «Помощником»), а не WLB и не рисующий сервис;
- WLB — посредник: собирает контекст → зовёт агента → компилирует запрос → отправляет провайдеру → кладёт
  результат в галерею/сообщение;
- если что-то «не рисует», искать надо по цепочке: ключ/адрес провайдера → настройки сцены-агента →
  персонажи/референсы → компиляция запроса → ответ провайдера → галерея;
- **ExtBlocks и Sable/SLAY — отдельный контур** (см. §11). WLB не читает `message.extra.extblocks` и не
  использует блок `sable_picture`; у WLB свой сцена-агент и свой формат планирования.

## 1. Термины

| Термин | Что значит |
|---|---|
| **Сцена-агент** (Scene Agent) | LLM, который по ответу в чате решает, сколько картинок, что на них, и пишет промпт. Настраивается на странице «Агент сцены». Использует общий API-пресет WLB (тот же, что «Помощник»). |
| **Провайдер / бэкенд рисования** | Внешний сервис, который реально рисует: `NovelAI`, `SD WebUI`, `ComfyUI`, `Gemini`, `GPT Image`. Выбирается в «Настройки API» / «Параметры рисования». |
| **Промпт** | Результат работы сцена-агента: для NovelAI/SD/ComfyUI — теги; для Gemini/GPT Image — естественный язык. |
| **Задача (task)** | Один кадр из плана сцены: `scene`, `chars`, `orientation`, `insert_after` и т.п. |
| **Персонаж (characterTags)** | Запись в библиотеке персонажей: внешность, одежда (`outfits`), формы (`forms`), динамические состояния, один референс (`novelReferenceFile`/`novelReferenceStrength`). |
| **Гардероб** (новое) | Фото-вещи персонажа: описание, тип (`outfit`/`hair`), фото, сила, «надето». Живёт в карточке персонажа; данные — в общих настройках в поле `wardrobe`. |
| **Референс** | Картинка-образец для NovelAI Precise Reference. В WLB: один референс персонажа (`novelReferenceFile`); надетые вещи гардероба дают дополнительные референсы. |
| **Вайб (Vibe)** | Vibe Transfer для NovelAI V4.5; кодируется вручную (стоит Anlas), хранится в `vibeLibrary`. |
| **Пресет параметров** | `paramsPresets` в настройках NovelAI: модель, сэмплер, шаги, размер, `positivePrefix` (стиль), `negativePrefix`, Vibe. В «Параметрах рисования» это «пресеты»/«стили». |
| **`[img:TAG]`** | Инлайн-маркер в ответе: основной моделью написан готовый тег; WLB превращает его в карточку и рисует. |
| **Ручной / авто** | Режим WLB: «ручной» — рисовать по кнопке на сообщении; «авто» — после каждого ответа AI. |

## 2. Два способа получить картинку

### 2.1. Обычный путь (кнопка на сообщении или авто-режим) — через сцена-агента

1. Пользователь нажимает кнопку рисования на сообщении AI (или включён авто-режим; для авто сообщение должно
   быть не короче 50 символов и ещё не иметь задач).
2. WLB собирает контекст: последние N сообщений (`contextMessages`), отфильтрованные правила
   (`messageFilterRules`), активные World Info (по настройкам «Лорбук»), при необходимости — присутствие
   персонажей (`present-characters`).
3. Вызывается **сцена-агент** (LLM). Он возвращает план через инструмент `submit_scene_plan`:
   список картинок, в каждой — сцена/персонажи/их одежда и действия/ориентация/куда вставить.
4. План проверяется контрактом (`modules/draw/shared/scene-plan-contract.js`), персонажи сопоставляются с
   библиотекой, к промптам добавляются фиксированная внешность, одежда, действия, референсы/вайбы.
5. Для каждого кадра WLB компилирует запрос к провайдеру и отправляет его:
   - `frontend` — из браузера напрямую;
   - `backend` — через серверный плагин `littlewhitebox-server` (если установлен);
   - `backend-job` — фоновая задача на сервере (для SD/ComfyUI и, при включении, NovelAI).
6. Картинка попадает в галерею/кэш, вставляется в сообщение; у картинки есть карточка/история/перерисовка.

### 2.2. Быстрый путь `[img:TAG]`

Основная модель пишет в ответе:

```
... [img:1girl, smile, upper body, simple background]
```

- NovelAI / SD WebUI / ComfyUI рисуют **сразу по этим тегам** (сцена-агент не вызывается), `positivePrefix`
  и негатив из пресета применяются.
- Gemini / GPT Image прогоняют этот текст через сцена-агента (он умеет переписывать в естественный язык).
- В кодовых блоках/инлайн-коде маркер не считается.
- Автоматически рисуется только маркер в только что полученном ответе; в старых сообщениях — по кнопке.

### 2.3. Gemini / GPT Image

У них другой путь запроса: сцена-агент планирует сцену и пишет естественный язык; запрос уходит в
`/images/generations` / `/images/edits` (или `/responses`), референсы — PNG/JPEG/WebP отдельными
картинками. Для «Пробного рисования» и правок сцена-агент тоже нужен.

## 3. Кто что делает (границы ответственности)

- **Сцена-агент** — единственное место, где «думается» сюжет кадра и пишется промпт. Он не рисует и не
  знает, какой провайдер выбран.
- **Провайдер** — получает готовый промпт/параметры и возвращает байты картинки. Он не читает чат и не
  придумывает сцену.
- **WLB** — оркестратор и UI: настройки, сбор контекста, вызов агента, сборка запроса, референсы, галерея,
  вставка в чат.
- **Сцена-агент не равен «агенту» в смысле ExtBlocks/Sable.** Это внутренний LLM WLB. Не путать.

## 4. Персонажи, одежда, гардероб (важно для изменений)

### 4.1. Что уже было в библиотеке

`characterTags` (общие настройки рисования):
- `id`, `enabled`, `name`, `aliases`, `type`, `appearance` (фиксированная внешность), `negativeTags`,
  `danbooruTag`, `outfits` (текстовые именованные теги, например «Белая блузка»), `dynamicStates`,
  `forms`/`formName` (несколько форм с внешностью/одеждой), `groupId`, `locked`;
- `novelReferenceFile` — один PNG-референс на персонажа (`lwb-novel-character-ref-<uuid>.png`);
- `novelReferenceStrength` — сила референса: V5 −5…5 (в UI 0…5), V4.5 0…1.

### 4.2. Что добавили (гардероб)

Секция **«Гардероб (фото)»** внутри карточки персонажа (отдельной вкладки нет).

Данные: `wardrobe: [{ id, name, ownerId, ownerName, kind: 'outfit'|'hair', description, imageFile?, strength, worn }]`
хранятся в **общих настройках рисования** (рядом с `characterTags`), а не внутри `characterTags`.
Фото — те же файлы `lwb-novel-character-ref-<uuid>.png`, что и референс персонажа.

Как работает:
- Владелец вещи — открытый персонаж (`ownerId`); старые вещи без `ownerId` сопоставляются по `ownerName`.
- Надеты (`worn: true`) — при сборке кадра для персонажа, который есть в сцене:
  - `description` дописывается в его `costume` (в промпт);
  - `imageFile` добавляется как **дополнительный Precise Reference**.
- Тип референса:
  - V5: `outfit` → `costume` (Outfit Reference), `hair` → `character`;
  - V4.5: всё → `character`.
- Сила: на V5 берётся `strength` (0…5); на V4.5 обрезается до 0…1. Отрицательные на V5 через UI не
  выставляются, но контракт их допускает.
- Лимиты: V5 — до 8 референсов на картинку, V4.5 — до 4; лицо персонажа + вещи. Лишние обрезаются,
  текст остаётся.
- Один референс персонажа по-прежнему шлётся только если в кадре один персонаж с референсом. Вещи
  гардероба могут добавиться и к нему.
- Стоимость: NovelAI берёт **5 Anlas за каждый референс на каждую картинку** (лицо и каждая вещь — отдельно).
- Фото удалённой вещи не удаляется с диска (остаётся в `user/files`).

### 4.3. Где в коде

- Нормализация: `modules/draw/shared/character-library.js` — `normalizeWardrobeItem`, `normalizeWardrobe`
  (поле `wardrobe` в `normalizeSharedDrawSettings`).
- Настройки: `modules/draw/shared/draw-settings.js` (дефолт/нормализация), `getRuntimeSettings` в
  `novel-draw.js` (подмешивает `wardrobe`), `createNovelGenerationRecipe` (передаёт `wardrobe` в рецепт).
- Выбор и текст: `modules/draw/providers/novelai/compiler.js` —
  `wardrobeGroupsForTask`, `appendWardrobeText`, `selectWardrobeReferences`; `additionalReferences` в
  `item.request`.
- Сборка/отправка референсов: `character-reference-contract.cjs` — `withReferences` (массив),
  `withCharacterReference` (обёртка), `splitMultipartCharacterReference` (уже умел массив);
  `novel-draw.js` — загрузка своих и дополнительных референсов; `server/providers/novelai/adapter.js` —
  `additionalReferences` для backend/фоновых задач.
- UI: `novel-draw-page.js` — `renderCharacterWardrobe`, `refreshCharacterWardrobe`,
  `addWardrobeItem`, `uploadWardrobeImage`, `receiveWardrobeImageStatus`, `receiveWardrobeStatus`;
  `novel-draw.html` — скрытый `#nd_wardrobe_image_input`, стили `.char-wardrobe`.
- Хост: `novel-draw.js` — `SAVE_WARDROBE`, `SAVE_WARDROBE_IMAGE` (файл + обновление настройки).

## 5. Референсы и вайбы NovelAI (контракт)

- Один референс персонажа: `characterReferenceFile` + `characterReferenceStrength`.
- Дополнительные (гардероб): `additionalReferences: [{ file, strength, type }]`, где `type` —
  `character` или `costume` (V5).
- В запросе NovelAI это `director_reference_images_cached` + `director_reference_descriptions` +
  `director_reference_information_extracted` + `director_reference_strength_values` +
  `director_reference_secondary_strength_values` (0). Для V5 это multipart + msgpack-поток; для V4.5 —
  legacy JSON.
- Вайбы V4.5 — `reference_image_multiple_cached` + `reference_strength_multiple` (отдельный режим;
  контракт запрещает одновременно Vibe и Character Reference; выбор — `preferCharacterReference`).
- V5 не отправляет вайбы; V5 Medium (если используется) не поддерживает director references — учитывать
  при проверках возможностей модели (`novel-model-capabilities.js`).
- Успешные/неуспешные референсы: `novel-draw.js` держит файлы через `character-reference-lifecycle.js`;
  фоновые задачи требуют `prepare-character-references` (регистрация каталога на сервере).

## 6. Стили, стоимости и проверка (что добавили)

- `modules/draw/providers/novelai/sable-styles.js` — три пресета (`sable-house-45`, `sable-house-v5`,
  `sable-pastel-v5`), `mergeSableStylePresets` дописывает только отсутствующие (по `id`/имени), не трогая
  существующие и выбранный пресет.
- `modules/draw/providers/novelai/novel-account-status.js` — разбор ответа `/user/subscription`:
  `tierName`, `anlas` (fixed + purchased), строка статуса.
- `testApiConnection` в `novel-draw.js` после успешной проверки запрашивает `{origin}/user/subscription`
  и возвращает `{ success, account }`; `TEST_API` выводит план/Anlas и стоимость референсов.
- Если `/user/subscription` недоступен (прокси/другой адрес) — проверка всё равно успешна, строка о плане
  просто не показывается.

## 7. Хранение и ключи

- Настройки WLB: `data/default-user/user/files/LittleWhiteBox_NovelDraw.json` (провайдер NovelAI:
  `apiKey`, `apiBaseUrl`, `sendMode`, `paramsPresets`, `vibeLibrary`, `characterTags`, `wardrobe`,
  `promptPresets`, `worldbooks`, `mode`, `contextMessages`, …). Ключ NovelAI хранится **здесь**, а не в
  `secrets.json` ST; при смене токена обновлять надо и WLB.
- Общие настройки рисования лежат в том же корневом объекте настроек; `characterTags`/`wardrobe`/группы/
  World Info/Library видны всем провайдерам, но гардероб сейчас используется только в NovelAI-компиляторе.
- Фото/референсы: `data/default-user/user/files/lwb-novel-character-ref-<uuid>.png`.
- Галерея/история: кэш WLB (IndexedDB/браузер) + сохранение в ST по настройкам «Управление картинками».
- **Секреты не логировать и не выводить в чат/коммиты.** В этой таверне активные ключи уже прописаны;
  для проверки брать их из настроек программно, не печатать.

## 8. Карта файлов (чтобы быстро ориентироваться)

```
modules/draw/
  providers/novelai/
    novel-draw.js          # хост NovelAI: настройки, API, агент/провайдер, тест, сохранения, очередь
    novel-draw-page.js     # iframe-страница настроек: API, параметры, персонажи, галерея, POV и т.п.
    novel-draw.html        # разметка/стили страницы настроек
    compiler.js            # план сцены → запрос NovelAI; референсы/вайбы/гардероб
    character-reference-contract.cjs / -files.js / -lifecycle.js / -backend.js
    novel-v5-request.js / novel-model-capabilities.js / novel-request-config.js
    novel-account-status.js  # NEW: план/Anlas
    sable-styles.js          # NEW: пресеты стилей
    floating-panel.js, quick-test-*, gallery-*, character-*, etc.
  shared/
    character-library.js   # characterTags + wardrobe (нормализация)
    character-prompts.js   # сборка character prompts
    draw-settings.js       # общие настройки (characterTags, wardrobe, worldbooks...)
    scene-planner.js / scene-plan-contract.js
    character-continuity.js / present-characters.js / draw-size.js / gallery-cache.js ...
  server/providers/novelai/
    adapter.js, client.js, reference-files.cjs  # backend/фоновые задачи
  providers/comfyui/, sd-webui/, multimodal/     # другие провайдеры
server-plugin/littlewhitebox-server/             # серверный плагин WLB (если используется backend)
dist/                                            # собранные артефакты (не править руками)
scripts/test.mjs, scripts/build.mjs, scripts/typecheck.mjs, scripts/check-project.mjs
```

## 9. Инварианты и грабли

- **Промпт пишет сцена-агент**, а не WLB-компилятор. Если менять «что изображено» — смотреть шаблоны
  промптов/контракт плана/сборку персонажей; если менять «как отправляется» — компилятор/провайдер.
- `[img:TAG]` для NovelAI/SD/ComfyUI **обходит** сцена-агента. Не ожидать там участия персонажей/гардероба:
  их подставит только сборка промпта (фиксированная внешность/одежда), если она применяется к этому пути;
  для полного контроля нужен обычный путь.
- Референсы — платные (5 Anlas/шт. за картинку); лишние референсы не отправлять; V5/V4.5 — разные типы и
  диапазоны силы.
- Не редактировать `dist/` вручную: `node scripts/build.mjs` (в установленной копии на глубине ST; локально
  в `Preset making` проверка путей хоста не работает — typecheck запускать в установленной копии).
- Сборка подписывает runtime: нужен `LWB_RUNTIME_SIGNING_KEY` (в этой таверне ключ уже есть в
  `C:\Users\nikit\Preset making\LittleWhiteBox-ru\output\release-key\runtime-release-key.pem`; не коммитить).
- Тесты: `node scripts/test.mjs <файлы>`; типы: `node scripts/typecheck.mjs` (в установленной копии);
  линт — `eslint` по изменённым файлам. Страничные тесты WLB под Node 22 падают и на чистом коммите
  (не следствие правок) — не пугаться, проверять сборкой/ручными тестами.
- Sable/ExtBlocks — отдельно: `sable_picture`/`sable_picture_pov` — блоки ExtBlocks, их читает Sable;
  WLB их не читает. Не смешивать пайплайны и не ждать, что правки WLB повлияют на Sable, и наоборот.

## 10. Текущее состояние этой таверны (18.12.2026)

- Установлены два WLB: `third-party/LittleWhiteBox` (оригинал) и `third-party/LittleWhiteBox-ru` (наш
  форк). Оба **выключены**; активен **Sable Images** (с nai-vibe, V5 Curated, POV-блок). WLB — в ручном
  режиме.
- WLB-ru обновлён до коммита `15a54b3c` (гардероб в карточке персонажа; проверка Anlas; стили Sable).
- Ключ NovelAI в WLB обновлён на действующий; `apiBaseUrl` пустой (прямой NovelAI), `sendMode: frontend`,
  первый пресет — V5 Full.
- В WLB-настройках `mode: manual`; авто-рисование после каждого ответа выключено. Чтобы проверить:
  Расширения → включить `LittleWhiteBox-ru` → F5 → «Библиотека персонажей» → карточка → «Гардероб (фото)»,
  или «Тест соединения» в настройках NovelAI.
- Настройки Sable/ExtBlocks/SLAY — в `C:\Users\nikit\Preset making\sable-setup.md`; они не часть WLB.

## 11. ExtBlocks/Sable — другой контур (не путать)

- **ExtBlocks** (`third-party/ext-blocks-custom`) — отдельный плагин, который через LLM переписывает
  промпт для агента (Sable/SLAY) в блок `<sable_picture>…</sable_picture>`; сам он **не рисует**.
- **Sable Images** (`third-party/sable-images`) читает `message.extra.extblocks`, разбирает
  `data-iig-instruction` и рисует через NovelAI/Rout/Gemini.
- **WLB** этот контур не использует: у него свой сцена-агент, свой формат плана и своя отправка в
  NovelAI/SD/ComfyUI/Gemini/GPT Image.
- Если другой ИИ спрашивает про Sable/ExtBlocks — это `sable-setup.md` и `research/extblocks-analysis.md`,
  а не этот файл.

## 12. Мини-чеклист перед правкой

1. Понять, какой путь затрагивается: обычный (сцена-агент) / `[img:TAG]` / Gemini-GPT / гардероб-референсы.
2. Найти точку входа в §8; прочитать соседние тесты.
3. Не дублировать существующее: персонажи, референсы, вайбы, галерея уже есть.
4. Сохранить инварианты: промпт — от агента; референсы — по контракту; `dist` — только сборкой.
5. Проверить: typecheck + eslint + затронутые тесты + сборка; ключи не печатать.
6. Пуш в `Karma678/LittleWhiteBox-ru` (main) и синхронизировать установленную копию `LittleWhiteBox-ru`.

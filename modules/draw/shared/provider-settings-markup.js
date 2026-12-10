import { GALLERY_JPEG_COPY } from './gallery-image-codec.js';
import { IMAGE_SAVE_COPY } from './image-save-core.js';

/** Mount the same settings sections into any provider's iframe. Only trusted, static markup is used. */
export function mountProviderSettingsSections(document, { danbooru = false } = {}) {
    const sections = {
        filter: `
                <details class="card prompt-advanced-card">
                    <summary class="prompt-card-header">
                        <div class="card-title"><i class="fa-solid fa-filter"></i> Правила фильтрации сообщений</div>
                        <span class="chain-toggle-icon" aria-hidden="true"></span>
                    </summary>
                    <p class="form-hint" style="margin-bottom:8px;">Перед отправкой убирать из сообщений RP найденные помехи, например блоки размышлений. Пустое начало — фильтровать с начала сообщения; пустой конец — фильтровать до конца сообщения.<br>По умолчанию совпавший текст не читается ИИ и в него не вставляются картинки; после отметки «Отправлять ИИ» текст читается ИИ, но вставка картинок по-прежнему запрещена. Часто нужно для оформления диалогов и т. п.</p>
                    <div class="filter-rule-head" aria-hidden="true"><span>Отправить ИИ</span></div>
                    <div id="sd-filter-rules-list"></div>
                    <div class="btn-group" style="margin-top:8px;">
                        <button id="sd-filter-add" class="btn btn-sm">+ Добавить правило</button>
                        <button id="sd-filter-reset" class="btn btn-sm">Вернуть по умолчанию</button>
                    </div>
                    <div class="action-status-row">
                        <div class="btn-group">
                            <button id="sd-filter-save" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i> Сохранить правила</button>
                        </div>
                        <div id="sd-filter-status" class="status-text"></div>
                    </div>
                </details>
`,
        worldbook: `
                <div class="view-header">
                    <h2 class="view-title">Лорбук</h2>

                </div>

                <div class="card">
                    <div class="card-title">Текущий лорбук SillyTavern</div>
                    <label class="check-row"><input type="checkbox" id="sd-shared-use-worldinfo"> Использовать текущий лорбук SillyTavern</label>
                    <p class="form-hint" style="margin-left:12px;">Использовать лорбуки, включённые в SillyTavern сейчас: записи с синим и зелёным индикатором сканируются по штатным правилам SillyTavern и затем вставляются.</p>
                </div>

                <div class="card">
                    <div class="card-title">Лорбуки, загруженные для рисования</div>
                    <label class="check-row"><input type="checkbox" id="sd-wb-enabled"> Включить лорбуки, загруженные для рисования</label>
                    <p class="form-hint" style="margin-left:12px;">Поддерживается упрощённая фильтрация постоянных записей, записей по ключевым словам и отключённых; можно включать одновременно с текущим лорбуком SillyTavern.</p>
                    <p class="form-hint" style="margin-top:12px;">Поддерживаются файлы лорбуков .json, экспортированные из SillyTavern; можно выбрать несколько.</p>
                    <input type="file" id="sd-wb-file-input" multiple accept=".json" style="display:none;">
                    <div id="sd-wb-dropzone" class="wb-dropzone">
                        <i class="fa-solid fa-cloud-arrow-up" style="font-size:24px;opacity:0.5;"></i>
                        <p>Нажмите или перетащите сюда файлы .json</p>
                    </div>
                    <div id="sd-wb-uploaded-list" class="wb-book-list" style="margin-top:12px;"></div>
                </div>

                <div class="card">
                    <div class="card-title">Настройки фильтрации</div>
                    <div class="form-group">
                        <label class="form-label">Режим фильтрации</label>
                        <select id="sd-wb-filter-mode" class="input">
                            <option value="auto">Автоматический (упрощённая фильтрация по ключевым словам)</option>
                            <option value="all_active">Все активные записи</option>
                        </select>
                        <p class="form-hint">Автоматический режим: постоянные записи вставляются всегда; обычные записи — при совпадении ключевых слов; отключённые записи пропускаются. Это упрощённые правила модуля рисования, они не полностью совпадают со штатной работой лорбуков SillyTavern.</p>
                    </div>
                </div>

                <div class="card">
                    <div class="card-title">Просмотр записей</div>
                    <p class="form-hint">Нажмите на загруженный лорбук, чтобы просмотреть его записи</p>
                    <div id="sd-wb-entries" class="wb-entry-list">
                        <p class="form-hint">Сначала загрузите лорбук</p>
                    </div>
                </div>

                <div class="action-status-row">
                    <div class="btn-group">
                        <button class="btn btn-primary" type="button" data-sd-save-shared="" data-sd-status="sd-worldbook-status"><i class="fa-solid fa-floppy-disk"></i> Сохранить настройки</button>
                    </div>
                    <div id="sd-worldbook-status" class="status-text"></div>
                </div>
`,
        characters: `
                <div class="view-header">
                    <h2 class="view-title">Библиотека персонажей</h2>

                </div>

                <div class="char-management-layout sticky-tools"><div class="char-quick-tools"><input aria-label="Поиск персонажей" id="sd-char-search" type="text" class="input" placeholder="Поиск по имени, псевдониму или тегам персонажа"><button id="sd-shared-char-add" class="btn btn-sm" type="button"><i class="fa-solid fa-plus"></i> Добавить персонажа</button><button class="btn btn-sm btn-primary" type="button" data-sd-save-shared=""><i class="fa-solid fa-floppy-disk"></i> Сохранить персонажей</button></div>
                    <details class="draw-disclosure char-library-options"><summary>Настройки библиотеки персонажей</summary><aside class="char-management-sidebar">
                        <div class="card">
                            <div class="card-title">Обзор персонажей</div>
                            <div class="char-summary-grid">
                                <div class="char-summary-item">
                                    <div class="char-summary-label">Всего персонажей</div>
                                    <div id="sd-draw-summary-characters-side" class="char-summary-value accent">0</div>
                                </div>
                                <div class="char-summary-item">
                                    <div class="char-summary-label">Текущий пресет</div>
                                    <div id="sd-draw-summary-preset" class="char-summary-value">По умолчанию</div>
                                </div>
                            </div>
                        </div>
                        <div class="card">
                            <div class="card-title">Импорт и экспорт</div>
                            <div class="btn-group">

                                <button id="sd-shared-char-clear" class="btn btn-danger btn-sm" type="button"><i class="fa-solid fa-trash-can"></i> Очистить всё</button>
                                <button id="sd-shared-char-export" class="btn btn-sm" type="button"><i class="fa-solid fa-upload"></i> Экспортировать</button>
                                <label class="btn btn-sm" style="cursor:pointer;"><i class="fa-solid fa-download"></i> Импортировать<input type="file" id="sd-shared-char-import" accept=".json" style="display:none;"></label>

                            </div>
                            <p class="form-hint" style="margin-top:10px;">Имя, псевдонимы, внешность, референсы одежды, динамические теги и негативные теги персонажа напрямую используются при рисовании.</p>
                        </div>
                        <div class="card">
                            <div id="sd-group-preset-root"></div>
                        </div>
${danbooru ? `                        <div class="card">
                            <div class="card-title">База Danbooru</div>
                            <label class="check-row">
                                <input type="checkbox" id="sd-danbooru-local">
                                <span>Включить локальную базу персонажей</span>
                            </label>
                            <div id="sd-danbooru-local-status" class="status-text">Не загружено</div>
                            <p class="form-hint">После включения персонажей и их официальные теги можно искать офлайн, а фиксированная внешность заполняется автоматически.</p>
                        </div>
` : ''}
                    </aside></details>

                    <section class="char-management-main">
                        <div class="card char-list-card">
                            <div class="char-list-card-header">
                                <div>
                                    <div class="card-title">Список персонажей</div>

                                </div>
                                <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:flex-end;">

                                    <div id="sd-draw-character-result-count" class="char-list-count">0 / 0</div>
                                </div>
                            </div>
                            <div id="sd-shared-character-toolbar"></div>
                            <div class="char-list-body">
                                <div id="sd-shared-character-list" class="char-grid"></div>
                            </div>
                        </div>
                    </section>
                </div>
`,
        gallery: `
                <div class="view-header">
                    <h2 class="view-title">Управление картинками</h2>

                </div>

                <div class="card" style="margin-bottom:20px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;">
                        <div style="display:flex;gap:32px;">
                            <div style="text-align:center;">
                                <div style="font-size:28px;font-weight:700;color:var(--accent);" id="sd-gallery-count">0</div>
                                <div style="font-size:11px;color:var(--text-secondary);margin-top:2px;">Количество картинок</div>
                            </div>
                            <div style="text-align:center;">
                                <div style="font-size:28px;font-weight:700;" id="sd-gallery-size">0 MB</div>
                                <div style="font-size:11px;color:var(--text-secondary);margin-top:2px;">Занято места</div>
                            </div>
                        </div>
                        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                            <div style="display:flex;align-items:center;gap:6px;background:var(--bg-input);padding:6px 10px;border-radius:8px;border:1px solid var(--border);">
                                <span style="font-size:12px;color:var(--text-secondary);">Автоочистка</span>
                                <input id="sd-gallery-cache-days" type="number" class="input" style="width:50px;padding:4px 6px;min-height:28px;text-align:center;" value="3" min="1" max="30">
                                <span style="font-size:12px;color:var(--text-secondary);">дн.</span>
                                <button id="sd-gallery-save-cache-days" class="btn btn-sm btn-icon" style="min-height:28px;width:28px;padding:0;"><i class="fa-solid fa-check"></i></button>
                            </div>
                            <div id="sd-gallery-status" class="status-text" style="flex:1 1 220px;min-width:180px;margin-top:0;"></div>
                            <button id="sd-gallery-clear-expired" class="btn btn-sm"><i class="fa-solid fa-broom"></i> Удалить старые</button>
                            <button id="sd-gallery-clear-all" class="btn btn-sm btn-danger"><i class="fa-solid fa-trash"></i> Очистить всё</button>
                            <button id="sd-gallery-refresh" class="btn btn-sm"><i class="fa-solid fa-arrows-rotate"></i> Обновить</button>
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;margin-top:12px;font-size:12px;color:var(--text-secondary);">
                        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
                            <input id="sd-gallery-save-as-jpeg" type="checkbox" aria-describedby="sd-gallery-jpeg-hint">
                            <span data-gallery-jpeg-label></span>
                        </label>
                        <span id="sd-gallery-jpeg-hint" data-gallery-jpeg-hint></span>
                    </div>
                    <div style="display:grid;gap:8px;margin-top:8px;font-size:12px;color:var(--text-secondary);">
                        <div>
                            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
                                <input id="sd-gallery-auto-save" type="checkbox" aria-describedby="sd-gallery-auto-save-hint">
                                <span data-image-save-auto-label></span>
                            </label>
                            <span id="sd-gallery-auto-save-hint" data-image-save-auto-hint style="display:block;margin-left:22px;"></span>
                        </div>
                        <div>
                            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
                                <input id="sd-gallery-save-by-folder" type="checkbox" aria-describedby="sd-gallery-save-by-folder-hint">
                                <span data-image-save-folder-label></span>
                            </label>
                            <span id="sd-gallery-save-by-folder-hint" data-image-save-folder-hint style="display:block;margin-left:22px;"></span>
                        </div>
                        <div><button id="sd-gallery-open-folder" class="btn btn-sm" type="button">Открыть папку</button></div>
                    </div>
                </div>

                <div id="sd-gallery-container" class="gallery-grid"></div>
                <div id="sd-gallery-empty" class="gallery-empty" style="display:none;">
                    <i class="fa-solid fa-images"></i>
                    <div>Картинок пока нет</div>
                    <p>Здесь появляются иллюстрации, созданные для сообщений; щёлкните миниатюру, чтобы открыть общую галерею и посмотреть историю версий</p>
                </div>
`,
    };
    for (const root of document.querySelectorAll('[data-draw-shared-section]')) {
        // eslint-disable-next-line no-unsanitized/property -- All section bodies are repository markup, never interpolated user data.
        root.innerHTML = sections[root.dataset.drawSharedSection];
    }
    for (const [selector, text] of [
        ['gallery-jpeg-label', GALLERY_JPEG_COPY.label],
        ['gallery-jpeg-hint', `${GALLERY_JPEG_COPY.hint} ${GALLERY_JPEG_COPY.warning}`],
        ['image-save-auto-label', IMAGE_SAVE_COPY.autoLabel], ['image-save-auto-hint', IMAGE_SAVE_COPY.autoHint],
        ['image-save-folder-label', IMAGE_SAVE_COPY.folderLabel], ['image-save-folder-hint', IMAGE_SAVE_COPY.folderHint],
    ]) {
        document.querySelectorAll(`[data-${selector}]`).forEach(node => { node.textContent = text; });
    }
}

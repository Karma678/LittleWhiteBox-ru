// 角色编辑区的共用界面文案（NovelAI 用 HTML 字符串、SD WebUI / ComfyUI 用 DOM API，两套渲染共用同一份措辞）。
// 纯文本常量，不依赖酒馆宿主模块。数据键（dynamicStates / dynstate）不变，这里只管用户看得到的字。

/** “动态标签”：角色 dynamicStates 列表在界面上的名字。 */
export const EXTRA_TAGS_COPY = Object.freeze({
    title: 'Динамические теги',
    addAction: 'Добавить динамический тег',
    nameLabel: 'Название динамического тега',
    nameHint: 'Нажмите, чтобы изменить название, например: соломенная шляпа, румянец',
});

/** 固定外貌分区：正向 + 负向两个输入框放在同一个可折叠分区里。 */
export const FIXED_APPEARANCE_COPY = Object.freeze({
    title: 'Фиксированная внешность',
    hint: 'Статическое описание внешности вводится как есть; действия добавляет LLM.',
    positiveLabel: 'Позитив',
    negativeLabel: 'Негатив (необязательно)',
});

/** 服装 / 动态标签条目与形态卡片头部的“…”菜单和停用标记（措辞与角色卡外面的菜单一致）。 */
export const ITEM_MENU_COPY = Object.freeze({
    more: 'Другие действия',
    duplicate: 'Создать копию',
    enable: 'Включить',
    disable: 'Отключён',
    remove: 'Удалить',
    disabledTag: 'Отключено',
});

/** 条目标签输入框的标签（服装 / 动态标签共用）。 */
export const NAMED_TAG_TAGS_LABEL = 'Теги';

/** 列表为空时的极短提示。 */
export const NAMED_TAG_EMPTY_TEXT = 'Пока нет';

/** 编辑区末尾的统一说明（整张角色卡只出现一次）；每个元素一行。 */
export const CHARACTER_EDITOR_NOTE_LINES = Object.freeze([
    'Названия форм, одежды и динамических тегов — не ключевые слова-триггеры, а описания, которые отправляются LLM; их можно писать обычным языком',
    'Форма (выбрать одну): человеческая; звериная; мужская; женская...',
    'Одежда (выбрать одну): повседневная, домашняя / white shirt, pleated skirt; вечернее платье, для торжеств / evening dress, lace gloves',
    'Динамические теги (выбрать несколько по картинке): соломенная шляпа / straw hat; румянец / blush, looking away; хвост / tail',
]);

function escapeText(text) {
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** HTML 版说明块（NovelAI 页面，插入前由调用方 sanitize）：行与行之间用 <br> 保留换行。 */
export function renderCharacterEditorNote() {
    return `<div class="char-edit-note">${CHARACTER_EDITOR_NOTE_LINES.map(escapeText).join('<br>')}</div>`;
}

/** DOM 版说明块（SD WebUI / ComfyUI）：文字用 \n 分行，样式里 white-space: pre-line。 */
export function createCharacterEditorNote(document) {
    const note = document.createElement('div');
    note.className = 'char-edit-note sd-char-editor-note';
    note.textContent = CHARACTER_EDITOR_NOTE_LINES.join('\n');
    return note;
}

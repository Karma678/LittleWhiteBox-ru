export const PAGE_CHARS = 12000;
export const LOG_BUDGET_CHARS = 262144;
export const LOG_LIMIT = 500;
export const COLLECTOR_KEY = '__lwbInspectPageStart';

export const TEXT_ACTIONS = ['list', 'inspect', 'find', 'dom', 'styles', 'errors'] as const;
export type Action = typeof TEXT_ACTIONS[number] | 'screenshot';
export interface InspectArgs {
    action?: Action;
    frameId?: string;
    elementId?: string;
    text?: string;
    selector?: string;
    includeHidden?: boolean;
    properties?: string[];
    pseudo?: string;
    offset?: number;
    documentId?: string;
    path?: string;
    viewportOffset?: number;
}

export const COPY = {
    label: 'Проверка живой страницы',
    result: 'Страница прочитана',
    continued: 'Есть ещё содержимое, можно продолжить чтение.',
    errors: {
        no_frame: 'В чате нет работающих iframe.',
        stale_frame: 'Страница закрыта или заменена; запросите список страниц заново.',
        inaccessible: 'Браузер не разрешает читать документ этого iframe, обычно из-за ограничений CORS или песочницы. Информацию о внешней странице читать можно, внутренний DOM и ошибки — нельзя.',
        stale_document: 'В этом iframe загружен другой документ; прочитайте его с начала.',
        stale_element: 'Элемент больше не на странице; найдите его заново.',
        not_found: 'Подходящие элементы не найдены.',
        ambiguous: 'Найдено несколько элементов. Посмотрите результаты через find и передайте elementId.',
        invalid_args: 'Недопустимые параметры проверки.',
        invalid_text_target: 'Текстовая проверка читает только iframe сообщений чата. Исходники рабочей области читайте через Read; если инструмент умеет screenshot, им можно посмотреть HTML-страницу рабочей области.',
    },
} as const;

export class InspectionError extends Error {
    constructor(public code: keyof typeof COPY.errors) { super(COPY.errors[code]); }
}

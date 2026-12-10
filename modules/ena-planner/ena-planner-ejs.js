const EJS_ERRORS = {
    unavailable: 'Промпт планирования сюжета использует EJS; установите и включите расширение «Шаблоны промптов» и повторите.',
    failed: 'Не удалось вычислить EJS для планирования сюжета',
};

/** Use the extension's own variable context and async getwi implementation. */
export async function renderPlannerEjs(text, template = globalThis.EjsTemplate) {
    const content = String(text ?? '');
    if (!content.includes('<%')) return content;
    if (typeof template?.evalTemplate !== 'function' || template.getFeatures?.().enabled === false) {
        throw Object.assign(new Error(EJS_ERRORS.unavailable), { code: 'PLANNER_EJS_UNAVAILABLE' });
    }
    try {
        return await template.evalTemplate(content);
    } catch (cause) {
        throw Object.assign(new Error(`${EJS_ERRORS.failed}：${cause?.message || cause}`, { cause }), {
            code: 'PLANNER_EJS_FAILED',
        });
    }
}

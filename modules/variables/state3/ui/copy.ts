import { diagnostic } from '../engine/diagnostics.js';
import { UPDATE_BUTTONS } from '../../shared/update-buttons.js';
import { EXTENSION_COPY } from '../extensions/copy.js';
import { fieldName } from '../definition/schema-fields.js';
import type { Condition, ConditionValue, Definition, Diagnostic, Json, ParameterIssue, Path, Success, UpdateStage } from '../types.js';
export const COPY = {
    ...UPDATE_BUTTONS,
    title: 'Переменные 3.0', author: 'Создание правил', play: 'Текущий чат', close: 'Закрыть',
    noRules: 'Правил переменных пока нет', fields: 'Что записывается', actions: 'Что можно делать', editSource: 'Редактировать исходники правил', sharing: 'Обмен пакетом правил',
    packageHelp: 'Пакет правил содержит правила переменных, инструменты и скрипты этой карточки. Экспортируется версия, сохранённая в карточке персонажа.',
    file: 'Файл',
    draft: 'Черновик правил', saveDraft: 'Сохранить черновик', savedDraft: 'Черновик сохранён', check: 'Проверить правила',
    checkTitle: 'Проверить правила', checkPassed: 'Проверка правил пройдена. Ниже начальные значения переменных для основного пролога:', checkFailed: 'Правила пока нельзя использовать:',
    saveCard: 'Сохранить в карточку персонажа', savedCard: 'Правила сохранены в карточку персонажа',
    enable: 'Включить правила',
    importRules: 'Импортировать пакет правил в эту карточку', exportRules: 'Экспортировать пакет правил карточки',
    importConfirm: 'Правила и исходники расширений в текущей карточке персонажа будут полностью заменены. Переменные чата, история откатов и несохранённый черновик останутся без изменений. Продолжить?',
    importedRules: 'Правила в карточке заменены; последующие обновления будут использовать новые правила. Существующий черновик сохранён.', exportedRules: 'Правила экспортированы',
    notEnabled: 'В этом чате правила 3.0 ещё не включены. Если в карточке есть правила, нажмите кнопку ниже, чтобы начать игру по ним; если правил нет, сначала откройте «Создание правил».',
    details: 'Подробности', parameterName: 'Параметры',
    parameterTypes: { string: 'Текст', number: 'Число', integer: 'Целое число', boolean: 'Да или нет', array: 'Список', object: 'Субъект', null: 'Пустое значение' } as Record<string, string>,
    parameterErrors: {
        maximum: (name: string, p: Record<string, unknown>) => `${name}: не больше ${p.limit}`,
        minimum: (name: string, p: Record<string, unknown>) => `${name}: не меньше ${p.limit}`,
        exclusiveMaximum: (name: string, p: Record<string, unknown>) => `${name}: должно быть меньше ${p.limit}`,
        exclusiveMinimum: (name: string, p: Record<string, unknown>) => `${name}: должно быть больше ${p.limit}`,
        required: (name: string) => `Заполните поле ${name}`,
        type: (name: string, p: Record<string, unknown>) => `${name}: требуется заполнить ${String(p.type).split(',').map(type => COPY.parameterTypes[type] || type).join(' или ')}`,
        enum: (name: string, p: Record<string, unknown>) => `${name}: выберите — ${(p.allowedValues as unknown[]).map(displayValue).join(', ')}`,
        const: (name: string, p: Record<string, unknown>) => `${name}: должно быть ${displayValue(p.allowedValue)}`,
        minLength: (name: string, p: Record<string, unknown>) => `${name}: не меньше ${p.limit} символов`,
        maxLength: (name: string, p: Record<string, unknown>) => `${name}: не больше ${p.limit} символов`,
        minItems: (name: string, p: Record<string, unknown>) => `${name}: не меньше ${p.limit} элементов`,
        maxItems: (name: string, p: Record<string, unknown>) => `${name}: не больше ${p.limit} элементов`,
        pattern: (name: string) => `${name}: неверный формат. Заполните по подсказке под полем ввода`,
        format: (name: string, p: Record<string, unknown>) => `${name}: неверный формат (${p.format})`,
        additionalProperties: (name: string) => `Поле ${name} заполнять не нужно`,
        multipleOf: (name: string, p: Record<string, unknown>) => `${name}: должно быть кратно ${p.multipleOf}`,
        uniqueItems: (name: string) => `${name}: не должно быть повторяющихся элементов`,
    } as Record<string, (name: string, params: Record<string, unknown>) => string>,
    parameterInvalid: (name: string) => `${name}: не соответствует требованиям, проверьте подробности`,
    conditionFailed: (text: string) => `Условие не выполнено: ${text}`,
    conditionCompare: (left: string, symbol: string, right: string) => `${left}, требуется ${symbol} ${right}`,
    conditionAny: (items: string[]) => `Должно выполняться хотя бы одно из условий: ${items.join('; ')}`,
    conditionFunction: (name: string, expected: boolean) => expected ? `Функция ${name}: условие не выполнено` : `Функция ${name}: условие выполнено, а требуется нет`,
    conditionUnavailable: 'В текущих условиях выполнить нельзя',
    providerStatus: (status: number) => `Ошибка сервиса ${status}`,
    providerReason: (message: string) => `（${message}）`,
    conditionBefore: (name: string) => `Значение ${name} до этой операции`,
    computedValue: 'Результат расчёта', trueValue: 'Да', falseValue: 'Нет',
    comparisonSymbols: { eq: '=', ne: '≠', lt: '<', lte: '≤', gt: '>', gte: '≥' },
    sourceGroup: (name: string, count: number) => `${name} · элементов: ${count}`,
    restoredChanges: 'Восстановленные изменения',
    pluginUpdate: 'Способ обновления', auto: 'Автоматически после ответа', model: 'Модель для обновления',
    updateModes: { before: 'Обновление до ответа', after: 'Обновление после ответа', both: 'Обновление до и после ответа' },
    cardUpdateMode: (mode: string) => `Эта карточка использует ${mode}.`,
    beforeAuto: 'До ответа выполняется автоматически по правилам карточки.',
    afterHelp: 'Если автообновление выключено, рассчитывайте вручную под ответом ИИ.',
    stageNames: { opening: 'Пролог', before: 'До ответа', after: 'После ответа' },
    openingInitialized: 'Переменные инициализированы',
    actionStageOnly: (name: string, stages: string) => `«${name}» рассчитывается только на этапах: ${stages}.`,
    directStageOnly: (name: string, stages: string) => `«${name}» можно напрямую менять только на этапах: ${stages}.`,
    derivedField: (name: string) => `Это изменение затрагивает автоматически рассчитываемое поле «${name}».`,
    beforeOutcomes: { applied: 'Рассчитано', rejected: 'Действие не выполнено', failed: 'Ошибка расчёта', skipped: 'Расчёт пропущен', undone: 'Расчёт отменён' },
    actionsApplied: (count: number) => `Выполнено действий: ${count}`, valuesOnly: 'Переменные обновлены', noActions: 'Рассчитано, переменные без изменений',
    beforeEdited: 'Это сообщение изменено; прежний расчёт сохранён. Чтобы пересчитать по новому тексту, нажмите «Пересчитать».',
    messageEdited: 'Сообщение изменено', retryCalculation: 'Повторить расчёт',
    settle: 'Рассчитать вручную', unsettled: 'Не рассчитано', recompute: 'Пересчитать', skipBefore: 'Пропустить расчёт',
    sources: { main: 'Помощник 小白X · API основного помощника', delegate: 'Помощник 小白X · API делегата' },
    undoReply: 'Отменить расчёт',
    recomputeConfirm: 'Пересчёт отменит все изменения переменных в этом и последующих сообщениях; прежний результат расчёта ИИ больше не сохранится. Продолжить?',
    undoConfirm: 'Все изменения переменных в этом и последующих сообщениях будут отменены. Продолжить?',
    added: 'Добавить', removed: 'Удалить', annotation: 'Пояснение к отправке',
    previewTitle: 'Результат пробного расчёта', empty: 'Переменные не изменились', success: 'Расчёт выполнен', previewLabel: 'Пробный расчёт', previewed: 'После выполнения переменные изменятся так:',
    noResult: 'Результатов расчёта пока нет', floorResult: (index: number) => `Сообщение ${index + 1}`,
    failed: 'В этот раз не применено', unconfirmed: 'Результат применён, но сохранение не подтверждено. Повторите сохранение, не выполняйте действия повторно.',
    technicalFailure: 'Ошибка выполнения. Обратитесь к автору.',
    restored: 'Переменные восстановлены', restoredConflict: 'Восстановлено, но есть конфликт правил', restoredUnchecked: 'Восстановлено, но проверка правил не пройдена',
    conflictHelp: 'Вернитесь к исходному ответу или разрешите конфликт по ходу дальнейшего сюжета, иначе обновление переменных будет и дальше выдавать ошибки.',
    constraintConflict: (description: string) => `Текущее состояние нарушает правило автора: «${description}».`,
    schemaConflict: 'Текущее состояние не соответствует формату полей, заданному автором.',
    ruleCheckFailed: (rule?: string) => `Не удалось проверить ${rule ? `правило автора «${rule}»` : 'правила карточки'}. Переменные восстановлены; проверьте определение правил.`,
    currentFields: (fields: string[]) => `Сейчас: ${fields.join('; ')}.`,
    missingValue: 'отсутствует',
    refreshing: 'Чтение…', newFunction: 'Добавить функцию расчёта с помощником',
    functionRequest: '请按我需要的玩法添加自定义计算函数。先和我确认计算用途，再将函数源码及其声明写入当前规则草稿，检查并试算。',
    phases: { ready: '', preparing: 'Читаю данные', requesting: 'Обновление', tool: 'Выполняю инструмент', calculating: 'Идёт расчёт', correcting: 'Повторная попытка', saving: 'Сохраняю', success: 'Обновлено', unsaved: 'Не сохранено', failed: 'Не удалось обновить', cancelled: 'Отменено' } as Record<string, string>,
    reasons: { input: 'Прямое изменение', action: 'Действие', derive: 'Связанный расчёт', correct: 'Исправление правил', trigger: 'Срабатывание по состоянию', script: 'Скрипт расчёта' },
    modelErrors: {
        AGENT_PROVIDER_ERROR: 'Сервис модели вернул ошибку; проверьте провайдера или прокси-сервис.',
        AGENT_NOT_CONFIGURED: 'В текущем API помощника 小白X не выбрана модель. Сначала выберите модель в настройках помощника.',
        AGENT_DELEGATE_NOT_CONFIGURED: 'Обновление переменных настроено на API делегата, но этот API ещё не настроен.',
        AGENT_DISABLED: '小白X отключён, обновить переменные нельзя.',
        AGENT_RESPONSE_REFUSED: 'Модель отклонила этот запрос на обновление; переменные не применены.',
    },
    openingName: (index: number) => `Пролог ${index + 1}`,
    openingHelp: 'Разные начальные значения для прологов задаются в openings в порядке прологов; общие значения — в initial.',
    errors: {
        'opening-start-required': 'Начальные значения этой карточки задаются по прологу: включите правила в новом чате, где есть только вступительное сообщение.',
        'source-reserved': 'Это имя источника используется при инициализации пролога; выберите для отправки из карточки другое имя.',
        'opening-index': 'Номер пролога должен быть целым числом, начиная с 0.',
        ...EXTENSION_COPY.errors,
        'stage-missing': 'В карточке с обновлением до и после ответа нужно указать этап для каждого действия и поля, доступного для прямого изменения.',
        'stage-unknown': 'Действие или поле использует этап обновления, не включённый для этой карточки.',
        'stage-disabled': 'Для этой карточки этот этап обновления не включён.',
        'direct-other-stage': 'Это поле нельзя напрямую менять на текущем этапе обновления.',
        'action-other-stage': 'Это действие не относится к текущему этапу обновления.',
        'direct-not-allowed': 'Правила карточки запрещают прямое изменение этой переменной.',
        'not-enabled': 'В текущем чате правила ещё не включены.', 'already-enabled': 'В текущем чате уже включены правила 3.0.',
        'definition-missing': 'У этой карточки пока нет правил 3.0.', 'definition-shape': 'Формат пакета правил неполный.', 'definition-schema': 'Структура определения правил неверна.',
        'unowned-root': 'Менять можно только переменные, инициализированные в этом чате, и их дочерние поля.',
        'rules-conflict': 'Правила в карточке изменились; выберите файл для импорта заново.',
        'history-format': 'Неверный формат истории откатов переменных.',
        'trigger-cycle': 'Правила срабатывания не сходятся; в этот раз изменения не применены.',
        'notification-failed': 'Результат применён, но при уведомлении других функций произошла ошибка.',
        'input-shape': 'Неверный формат отправки; отправляйте по полям или действиям, заданным в карточке.',
        'input-number': 'Приращение должно быть конечным числом; текст или пустое значение недопустимы.',
        'increment-target': 'Складывать и вычитать можно только существующие числа; сначала инициализируйте поле.',
        'increment-overflow': 'Результат сложения или вычитания слишком велик и не может быть сохранён.',
        'path': 'Путь должен быть массивом имён полей.', 'json': 'В отправке есть значения, которые нельзя сохранить.',
        'missing-parent': 'Родительский объект для записи не существует; сначала создайте его.', 'array-index': 'Недопустимая позиция в массиве.',
        'function_exception': 'Не удалось выполнить пользовательскую функцию.', 'target-missing': 'Не найден ответ, который нужно обновить.',
        'model-request': 'Не удалось обратиться к сервису модели; переменные не применены. Проверьте адрес API, ключ и сеть помощника 小白X, затем повторите попытку.',
        'nothing-to-save': 'Нет результата, ожидающего повторного сохранения.',
        'state-schema': 'Состояние после расчёта не соответствует определению.', 'constraint': 'Расчёт не прошёл проверку правил.',
        'action-precondition': 'Предусловие действия не выполнено.', 'action-parameters': 'Параметры действия не соответствуют требованиям.', 'action-missing': 'Это действие не найдено.',
        'derived-write': 'Это поле рассчитывается правилами и не может быть изменено напрямую.',
        'stale-target': 'Чат, ответ, переменные или правила карточки изменились; обновите заново.', 'cancelled': 'Отменено, состояние не изменилось.',
        'save-unconfirmed': 'Не удалось подтвердить сохранение чата.', 'draft-conflict': 'Черновик изменён другим редактором; откройте его заново и объедините изменения.',
        'dependency-cycle': 'В правилах есть циклическая зависимость.',
        'rule-write-conflict': 'Несколько связанных правил одновременно отвечают за одно поле.', 'correction-unstable': 'Правила исправления не дают стабильного результата.',
        'function-missing': 'Отсутствует функция, на которую ссылаются правила.', 'function-undeclared': 'Функция не объявлена в определении.',
        'function_work_limit': 'Объём вычислений функции превысил предел; в этот раз изменения не применены. Проверьте, завершается ли функция.', 'function_aborted': 'Вычисления функции отменены.',
        'function_startup_failed': 'Среда расчёта не запустилась; можно повторить расчёт.',
        'function_worker_error': 'В среде расчёта произошла ошибка; можно повторить расчёт.',
        'function_worker_unresponsive': 'Среда расчёта не отвечает; можно повторить расчёт.',
        'function_message_error': 'Не удалось передать результат расчёта; можно повторить расчёт.',
        'function_worker_unavailable': 'Эта среда не поддерживает отдельный поток вычислений.',
        'function_busy': 'Расчёт уже выполняется, повторите попытку позже.',
        'trigger-limit': 'Число последовательных срабатываний достигло предела; в этот раз изменения не применены. Проверьте правила срабатывания.',
        'nothing-to-undo': 'У этого ответа нет отправки, которую можно отменить.', 'chat-missing': 'Сначала откройте карточку персонажа.', 'character-missing': 'Сначала откройте карточку персонажа.',
        'commit-busy': 'Обрабатывается предыдущий результат, подождите.', 'stage-consumed': 'Этот результат уже отправлен; выполните пробный расчёт заново.',
        'agent-unavailable': 'Сначала включите и настройте Agent API помощника 小白X.', 'model-submission': 'Модель не отправила полное изменение переменных; в этот раз изменения не применены.',
        'async-schema': 'Проверка структуры должна быть синхронным правилом; для предметных расчётов используйте функции правил.',
    },
};
export function playerErrorText(error: unknown, definition?: Definition): string {
    const detail = error && typeof error === 'object' && 'code' in error ? error as Diagnostic : diagnostic(error);
    if (detail.code === 'extension-after-failed') {return EXTENSION_COPY.afterFailureNotice;}
    if (detail.code === 'model-request') {
        const cause = detail.cause as Diagnostic;
        const label = Object.hasOwn(COPY.modelErrors, cause.code)
            ? COPY.modelErrors[cause.code as keyof typeof COPY.modelErrors] : COPY.errors['model-request'];
        return [label,
            typeof cause.status === 'number' ? COPY.providerStatus(cause.status) : undefined,
            cause.message ? COPY.providerReason(cause.message) : undefined].filter(Boolean).join(' ');
    }
    if (detail.code === 'action-precondition' && detail.condition) {
        return [detail.actionTitle || definition?.actions.find(action => action.id === detail.action)?.title,
            COPY.conditionFailed(conditionText(detail.condition, false))].filter(Boolean).join(' · ');
    }
    if (['action-precondition', 'action-parameters', 'direct-other-stage', 'action-other-stage', 'derived-write', 'direct-not-allowed'].includes(detail.code)) {return errorText(detail, definition);}
    return (COPY.errors as Record<string, string>)[detail.code] || COPY.technicalFailure;
}
function displayValue(value: unknown): string {
    if (value === undefined) {return COPY.missingValue;}
    if (value === true) {return COPY.trueValue;}
    if (value === false) {return COPY.falseValue;}
    return typeof value === 'string' ? `“${value}”` : JSON.stringify(value);
}
export function parameterIssueText(issue: ParameterIssue): string {
    const name = issue.name || COPY.parameterName;
    return COPY.parameterErrors[issue.keyword]?.(name, issue.params) || COPY.parameterInvalid(name);
}
function conditionValueText(operand: ConditionValue): string {
    const name = operand.before ? COPY.conditionBefore(operand.name || COPY.computedValue) : operand.name;
    return [name, displayValue(operand.value)].filter(Boolean).join(' ');
}
export function conditionText(condition: Condition, author = true): string {
    switch (condition.kind) {
        case 'any': return COPY.conditionAny(condition.conditions.map(item => conditionText(item, author)));
        case 'function': return author ? [COPY.conditionFunction(condition.id, condition.expected), condition.description].filter(Boolean).join(' · ') : COPY.conditionUnavailable;
        case 'comparison': return COPY.conditionCompare(conditionValueText(condition.left), COPY.comparisonSymbols[condition.operator], conditionValueText(condition.right));
        case 'value': return COPY.conditionCompare(conditionValueText(condition.operand), '=', displayValue(condition.expected));
    }
}
export function restorationLabel(result: Success): string {
    if (!result.restoration?.length) {return COPY.restored;}
    return result.restoration.some(issue => ['constraint', 'state-schema'].includes(issue.code)) ? COPY.restoredConflict : COPY.restoredUnchecked;
}
export function restorationText(issue: Diagnostic): string {
    if (['constraint', 'state-schema'].includes(issue.code)) {
        const fields = issue.fields as { path: Path; value?: Json }[] | undefined;
        return (issue.code === 'constraint' ? COPY.constraintConflict(String(issue.description || issue.rule)) : COPY.schemaConflict) + (fields?.length
            ? COPY.currentFields(fields.map(field => `${field.path.join(' → ')} = ${field.value === undefined ? COPY.missingValue : typeof field.value === 'string' ? `«${field.value}»` : JSON.stringify(field.value)}`)) : '');
    }
    return COPY.ruleCheckFailed(issue.description ? String(issue.description) : issue.rule);
}
export function errorText(error: unknown, definition?: Definition): string {
    const detail = error && typeof error === 'object' && 'code' in error ? error as Diagnostic : diagnostic(error);
    const path = Array.isArray(detail.blockedPath) ? detail.blockedPath : Array.isArray(detail.path) ? detail.path : undefined;
    const name = path ? fieldName(definition?.schema ?? {}, path) : undefined;
    if (detail.code === 'direct-not-allowed') {
        return [name, COPY.errors['direct-not-allowed']].filter(Boolean).join(' · ');
    }
    if (detail.code === 'derived-write' && name) {return COPY.derivedField(name);}
    if (detail.code === 'action-other-stage' || detail.code === 'direct-other-stage') {
        const stages = (detail.allowedStages as UpdateStage[] | undefined)?.map(stage => COPY.stageNames[stage]).join('、');
        const actionName = definition?.actions.find(action => action.id === detail.action)?.title || detail.actionTitle || detail.action;
        if (stages && detail.code === 'action-other-stage' && actionName) {return COPY.actionStageOnly(String(actionName), stages);}
        if (stages && detail.code === 'direct-other-stage' && name) {return COPY.directStageOnly(name, stages);}
    }
    if (detail.code === 'action-precondition' && detail.condition) {
        return [detail.actionTitle || detail.action || detail.rule, COPY.conditionFailed(conditionText(detail.condition))].filter(Boolean).join(' · ');
    }
    if (detail.code === 'action-parameters' && detail.parameters?.length) {
        return [detail.actionTitle || detail.action || detail.rule, detail.parameters.map(parameterIssueText).join('；')].filter(Boolean).join(' · ');
    }
    const label = (COPY.errors as Record<string, string>)[detail.code] || detail.message || detail.code || COPY.failed;
    return [typeof detail.opening === 'number' ? COPY.openingName(detail.opening) : '', typeof detail.operation === 'number' ? 'Сообщение ' + (detail.operation + 1) + ':' : '', Array.isArray(detail.path) ? detail.path.join(' → ') : typeof detail.path === 'string' ? detail.path : '', detail.rule,
        Array.isArray(detail.rules) ? detail.rules.join(' → ') : '', detail.functionId, label, detail.errorName, detail.message !== label ? detail.message : ''].filter(Boolean).join(' · ');
}

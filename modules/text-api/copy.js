export const TEXT_API_COPY = Object.freeze({
    title: 'API 预设', host: '沿用酒馆', unset: '未选择预设',
    features: { summary: 'Сводка сюжета', planner: 'Планирование сюжета', outline: 'Доска 小白X' },
    load: 'Загрузка…', retry: 'Повторить', save: '保存预设', saved: 'Сохранено', saving: 'Сохранение…',
    add: '新增预设', rename: '重命名预设', remove: 'Удалить пресет',
    name: 'Название пресета', duplicate: '已存在同名预设', emptyName: '请输入预设名称',
    last: '至少要保留一套预设', missing: '预设不存在，请重新选择',
    provider: 'Провайдер', url: 'Base URL', key: 'API Key', model: 'Model',
    show: 'Показать', hide: 'Скрыть', pull: 'Получить список моделей', test: 'Проверить соединение', testing: '测试中…',
    testOk: '生成测试成功', pulling: '拉取中…', manual: '手动填写',
    requestTimeout: 'Таймаут запроса (с)',
    stream: '流式输出', temperature: 'Temperature', maxTokens: '最大输出 Token',
    sampling: '生成参数', prefix: '路径前缀', autoPrefix: 'Автоматически', customPrefix: 'Свой вариант',
    reasoning: 'Reasoning 模式', effort: '思考强度', budget: '思考 Token 预算',
    inherit: '不发送', plannerKey: '剧情规划需要填写所选预设的 API Key',
    modelRequired: '请填写模型名称', urlRequired: '请填写 API 地址',
    unavailable: '配置尚未加载，请重试', invalid: 'API 预设配置格式无效',
    requestFailed: 'Запрос не удался',
    saveFailed: 'API 预设保存失败', timeout: 'Время запроса истекло', cancelled: '请求已停止',
    emptyResponse: '接口未返回正文', hostUnavailable: '酒馆生成模块尚未加载',
    modelListAuth: '模型列表鉴权', modelCount: count => `${count} 个模型`,
});

export function deletionMessage(name, replacement, features) {
    const affected = features.map(feature => TEXT_API_COPY.features[feature]).join('、');
    return `删除预设“${name}”？${affected ? `\n${affected}将使用“${replacement}”。` : ''}`;
}

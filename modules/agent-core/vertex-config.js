import { resolveApiBaseUrl } from '../../shared/common/openai-url-utils.js';
import vertexContract from './vertex-contract.cjs';

// Vertex owns its credentials and endpoint; it never reads the host's main API.
export const VERTEX_PROVIDER = 'google-vertex';
export const VERTEX_LABEL = 'Google Vertex AI';
export const VERTEX_DEFAULTS = vertexContract.defaults;
export const VERTEX_AUTH_MODES = vertexContract.authModes;
export const VERTEX_COPY = Object.freeze({
    auth: 'Способ подключения', project: 'ID проекта', projectPlaceholder: 'Пусто — использовать проект из JSON',
    location: 'Регион', account: 'JSON сервисного аккаунта', chooseFile: 'Выбрать JSON-файл',
    invalidAccount: 'Укажите корректный JSON сервисного аккаунта Google (с project_id, client_email и private_key).',
    invalidLocation: 'Неверный формат региона Vertex.', invalidProject: 'Неверный формат ID проекта Vertex.',
    invalidModel: 'Укажите название модели.',
    missingRelayUrl: 'Укажите адрес прокси.', invalidRelayUrl: 'Адрес прокси должен быть HTTP- или HTTPS-адресом и не содержать учётные данные, параметры запроса или фрагмент.',
    missingRelayKey: 'Укажите API Key прокси.',
    streamArguments: 'Потоковые аргументы инструментов', streamOn: 'Включено', streamOff: 'Закрыть',
    missingKey: 'Укажите API Key Vertex Express.',
    invalidMode: 'Неверный способ аутентификации Vertex.',
    secureContext: 'Аутентификация сервисного аккаунта требует HTTPS или localhost и браузера с поддержкой Web Crypto.',
    invalidPrivateKey: 'Неверный приватный ключ сервисного аккаунта; повторно импортируйте JSON-файл, скачанный из Google.',
    tokenFailed: 'Сбой аутентификации Vertex', invalidToken: 'Google не вернул действительный токен доступа.',
    tokenTimeout: 'Таймаут аутентификации Vertex; проверьте сеть и повторите.',
    modelsFailed: 'Не удалось получить список моделей Vertex', noModels: 'Vertex не вернул ни одной доступной текстовой модели Gemini.',
});

export function normalizeVertexConfig(value = {}) {
    return {
        authMode: String(value?.authMode ?? VERTEX_DEFAULTS.authMode),
        projectId: String(value?.projectId ?? '').trim(),
        location: String(value?.location ?? VERTEX_DEFAULTS.location).trim(),
        serviceAccountJson: String(value?.serviceAccountJson ?? '').trim(),
        streamFunctionCallArguments: value?.streamFunctionCallArguments !== false,
    };
}

export function vertexConfigFields(provider, value) {
    return provider === VERTEX_PROVIDER ? { vertex: normalizeVertexConfig(value) } : {};
}

// Saved mode-switch drafts stay local; runtime consumers receive only active credentials.
export function vertexRuntimeFields(provider, config) {
    if (provider !== VERTEX_PROVIDER) return {};
    const vertex = normalizeVertexConfig(config.vertex);
    const standard = vertex.authMode === 'service-account';
    return { baseUrl: vertex.authMode === 'relay' ? String(config.baseUrl || '').trim() : '', apiKey: standard ? '' : String(config.apiKey || '').trim(),
        vertex: standard ? vertex : { ...vertex, serviceAccountJson: '', projectId: '' } };
}

export function vertexSecrets(value) {
    if (typeof value !== 'string' || !value) return [];
    try {
        const account = JSON.parse(value);
        return [value, ...(typeof account?.private_key === 'string' && account.private_key ? [account.private_key] : [])];
    } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        return [value];
    }
}

export function parseVertexServiceAccount(value) {
    let account;
    try { account = JSON.parse(value); } catch { throw new Error(VERTEX_COPY.invalidAccount); }
    if (account?.type !== 'service_account' || typeof account.client_email !== 'string'
        || !account.client_email.endsWith('.gserviceaccount.com') || typeof account.private_key !== 'string'
        || !account.private_key.startsWith('-----BEGIN PRIVATE KEY-----') || typeof account.project_id !== 'string') {
        throw new Error(VERTEX_COPY.invalidAccount);
    }
    return account;
}

export function resolveVertexEndpoint(config, { modelRequired = true } = {}) {
    const vertex = normalizeVertexConfig(config.vertex);
    if (!VERTEX_AUTH_MODES.some(mode => mode.value === vertex.authMode)) throw new Error(VERTEX_COPY.invalidMode);
    const model = String(config.model || '').trim();
    if (modelRequired && !model) throw new Error(VERTEX_COPY.invalidModel);
    // Model IDs are opaque relay routes, not capability selectors or URL paths.
    const modelPath = encodeURIComponent(model).replace(/\.\./g, '%2E%2E');
    if (vertex.authMode === 'relay') {
        if (!String(config.apiKey || '').trim()) throw new Error(VERTEX_COPY.missingRelayKey);
        const baseUrl = config.resolvedBaseUrl || resolveApiBaseUrl(config.baseUrl, '/v1beta');
        if (!baseUrl) throw new Error(VERTEX_COPY.missingRelayUrl);
        let url;
        try { url = new URL(baseUrl); } catch { throw new Error(VERTEX_COPY.invalidRelayUrl); }
        if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error(VERTEX_COPY.invalidRelayUrl);
        return { vertex, baseUrl: baseUrl.replace(/\/+$/, ''), apiVersion: '', model: `models/${modelPath}` };
    }
    if (vertex.authMode === 'api-key') {
        if (!String(config.apiKey || '').trim()) throw new Error(VERTEX_COPY.missingKey);
        return { vertex, baseUrl: 'https://aiplatform.googleapis.com', apiVersion: 'v1', model: `publishers/google/models/${modelPath}` };
    }
    const account = parseVertexServiceAccount(vertex.serviceAccountJson);
    const projectId = vertex.projectId || account.project_id;
    if (!/^[a-z][a-z0-9-]{4,61}[a-z0-9]$/.test(projectId)) throw new Error(VERTEX_COPY.invalidProject);
    if (!/^(?:global|us|eu|[a-z]+(?:-[a-z]+)+\d+)$/.test(vertex.location)) throw new Error(VERTEX_COPY.invalidLocation);
    const baseUrl = vertex.location === 'global' ? 'https://aiplatform.googleapis.com'
        : ['us', 'eu'].includes(vertex.location) ? `https://aiplatform.${vertex.location}.rep.googleapis.com`
            : `https://${vertex.location}-aiplatform.googleapis.com`;
    return { vertex, account, baseUrl, apiVersion: 'v1', model: `projects/${projectId}/locations/${vertex.location}/publishers/google/models/${modelPath}` };
}

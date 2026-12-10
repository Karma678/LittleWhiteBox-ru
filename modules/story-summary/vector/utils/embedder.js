// ═══════════════════════════════════════════════════════════════════════════
// Story Summary - Embedder
// ═══════════════════════════════════════════════════════════════════════════

import { embed as sfEmbed } from '../llm/siliconflow.js';
// ═══════════════════════════════════════════════════════════════════════════
// 统一 embed 接口
// ═══════════════════════════════════════════════════════════════════════════

function looksLikeVectorConfig(value) {
    if (!value || typeof value !== 'object') return false;
    return 'embeddingApi' in value
        || 'l0Api' in value
        || 'rerankApi' in value
        || 'enabled' in value
        || 'engine' in value;
}

export async function embed(texts, configOrOptions, maybeOptions = {}) {
    const hasVectorConfig = looksLikeVectorConfig(configOrOptions);
    const vectorConfig = hasVectorConfig ? configOrOptions : null;
    const options = hasVectorConfig ? maybeOptions : (configOrOptions || {});

    return await sfEmbed(texts, {
        ...options,
        ...(vectorConfig?.embeddingApi ? { apiConfig: vectorConfig.embeddingApi } : {}),
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// 指纹（简化版）
// ═══════════════════════════════════════════════════════════════════════════

export function getEngineFingerprint(config) {
    const api = config?.embeddingApi || {};
    const provider = String(api.provider || 'siliconflow').toLowerCase();
    const model = String(api.model || 'BAAI/bge-m3').trim() || 'BAAI/bge-m3';
    return `${provider}:${model}:1024`;
}

// ═══════════════════════════════════════════════════════════════════════════
// 状态检查（简化版）
// ═══════════════════════════════════════════════════════════════════════════

export async function checkLocalModelStatus() {
    // 不再支持本地模型
    return { status: 'not_supported', message: 'Используйте онлайн-сервис' };
}

export function isLocalModelLoaded() {
    return false;
}

export async function downloadLocalModel() {
    throw new Error('Локальная модель удалена — используйте онлайн-сервис');
}

export function cancelDownload() { }

export async function deleteLocalModelCache() { }

// ═══════════════════════════════════════════════════════════════════════════
// 在线服务测试
// ═══════════════════════════════════════════════════════════════════════════

export async function testOnlineService(_provider, config = {}, { signal } = {}) {
    if (!config?.key) {
        throw new Error('Укажите Embedding API Key');
    }

    try {
        const [vec] = await sfEmbed(['Проверить соединение'], { apiConfig: config, signal });
        return { success: true, dims: vec?.length || 0 };
    } catch (e) {
        throw new Error(`Не удалось подключиться: ${e.message}`, { cause: e });
    }
}

export async function fetchOnlineModels() {
    return ['BAAI/bge-m3'];
}

// ═══════════════════════════════════════════════════════════════════════════
// 兼容旧接口
// ═══════════════════════════════════════════════════════════════════════════

export const DEFAULT_LOCAL_MODEL = 'bge-m3';

export const LOCAL_MODELS = {};

export const ONLINE_PROVIDERS = {
    siliconflow: {
        id: 'siliconflow',
        name: 'SiliconFlow',
        baseUrl: 'https://api.siliconflow.cn/v1',
    },
};

import { SERVER_PLUGIN_ID } from '../../../shared/server-plugin/identity.js';

export const DRAW_BACKEND_COPY = Object.freeze({
    checking: `Проверка ${SERVER_PLUGIN_ID}…`,
});

export function createDrawBackendStatusCopy({ version, minimumVersion }) {
    const installed = version ? `v${version}` : 'Неизвестно';
    return {
        outdated: `${SERVER_PLUGIN_ID}: версия устарела (сейчас ${installed}, требуется v${minimumVersion}+)`,
        unreachable: `Не удаётся подключиться к ${SERVER_PLUGIN_ID}. Проверьте подключение к SillyTavern и настройку enableServerPlugins`,
        notInstalled: `${SERVER_PLUGIN_ID} не обнаружен. Установите или включите его и перезапустите SillyTavern`,
        unavailable: `${SERVER_PLUGIN_ID} не готов`,
        backgroundUnsupported: `${SERVER_PLUGIN_ID} не поддерживает фоновое рисование (сейчас ${installed}). Полностью обновите плагин и перезапустите SillyTavern`,
        v5Unsupported: `${SERVER_PLUGIN_ID} не поддерживает NovelAI V5 (сейчас ${installed}). Полностью обновите плагин и перезапустите SillyTavern`,
        ready: `${SERVER_PLUGIN_ID} готов${version ? ` (${installed})` : ''}`,
    };
}

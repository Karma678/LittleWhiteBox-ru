import { extensionFolderPath } from '../../core/constants.js';
import { SERVER_PLUGIN_ID } from './identity.js';
import { SERVER_PLUGIN_COPY } from './copy.js';

export const SERVER_PLUGIN_INSTALLATION = Object.freeze({
    open: 'Инструкция по установке',
    close: 'Закрыть',
    title: `Установка ${SERVER_PLUGIN_ID}`,
    steps: [
        { text: 'Дождитесь завершения текущих задач и сохранения результатов, затем закройте SillyTavern.' },
        { text: `Откройте ${SERVER_PLUGIN_COPY.installRoot}/. Если там есть две старые папки, показанные ниже, удалите их; если нет — пропустите шаг.`,
            code: 'littlewhitebox-image-jobs\nlittlewhitebox-nai' },
        { text: 'Найдите папку ниже:',
            code: `SillyTavern/public/${extensionFolderPath}/${SERVER_PLUGIN_COPY.sourceDirectory}/` },
        { text: `Скопируйте папку ${SERVER_PLUGIN_ID} целиком в указанное ниже место, вместе со всеми файлами. При запросе замены одноимённых файлов выберите «Заменить все».`,
            code: `${SERVER_PLUGIN_COPY.installRoot}/` },
        { text: 'Откройте SillyTavern/config.yaml в текстовом редакторе и приведите enableServerPlugins к виду ниже; если строки нет, добавьте её:',
            code: 'enableServerPlugins: true' },
        { text: 'Перезапустите SillyTavern и обновите текущую страницу.' },
    ],
});

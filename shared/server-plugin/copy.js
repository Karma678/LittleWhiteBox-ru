import { SERVER_PLUGIN_ID } from './identity.js';

const sourceDirectory = `server-plugin/${SERVER_PLUGIN_ID}`;
const installRoot = 'SillyTavern/plugins';
const installDirectory = `${installRoot}/${SERVER_PLUGIN_ID}`;

export const SERVER_PLUGIN_COPY = Object.freeze({
    sourceDirectory,
    installRoot,
    installDirectory,
    install: `Скопируйте папку ${sourceDirectory} из расширения целиком в ${installRoot}/, установите enableServerPlugins: true в config.yaml и перезапустите SillyTavern.`,
    update: `Скопируйте папку ${sourceDirectory} из расширения целиком в ${installRoot}/, замените все одноимённые файлы и перезапустите SillyTavern.`,
});

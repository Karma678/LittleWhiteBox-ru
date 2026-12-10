'use strict';

// Shared by browser configuration and the drawing backend's strict envelope.
module.exports = Object.freeze({
    defaults: Object.freeze({ authMode: 'relay', projectId: '', location: 'global', serviceAccountJson: '', streamFunctionCallArguments: true }),
    authModes: Object.freeze([
        Object.freeze({ value: 'relay', label: 'Прокси (адрес + API Key)' }),
        Object.freeze({ value: 'service-account', label: 'JSON сервисного аккаунта (проект Google Cloud)' }),
        Object.freeze({ value: 'api-key', label: 'API Key（Express）' }),
    ]),
});

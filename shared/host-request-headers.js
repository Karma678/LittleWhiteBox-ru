let requestHeadersProvider = null;

/** Registered by the host bridge; read afresh for each request. */
export function setHostRequestHeadersProvider(provider) {
    requestHeadersProvider = typeof provider === 'function' ? provider : null;
}

export async function getHostRequestHeaders() {
    if (!requestHeadersProvider) {
        throw new Error('Заголовки запросов хоста не зарегистрированы, вызвать серверную часть SillyTavern нельзя.');
    }
    return await requestHeadersProvider();
}

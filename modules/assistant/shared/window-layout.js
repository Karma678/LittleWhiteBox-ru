// The host owns window controls; the app reserves their space in its single toolbar.
export const ASSISTANT_HEADER_HEIGHT = 56;
export const ASSISTANT_WINDOW_CONTROLS_WIDTH = 144;
export const ASSISTANT_WINDOW_MODE_PARAM = 'windowMode';
export const ASSISTANT_NARROW_QUERY = '(max-width: 900px)';
export const ASSISTANT_WINDOW_COPY = {
    minimize: 'Свернуть',
    sidebar: 'Боковая панель',
    fullscreen: active => active ? 'Выйти из полноэкранного режима' : 'Полный экран',
    close: 'Закрыть помощника 小白X',
};

export function isAssistantMobileDevice() {
    if (new URLSearchParams(window.location.search).get(ASSISTANT_WINDOW_MODE_PARAM) === 'mobile') return true;
    const platform = globalThis.Bowser?.parse?.(navigator.userAgent)?.platform?.type;
    return platform === 'mobile' || platform === 'tablet'
        || (window.matchMedia('(pointer: coarse)').matches && window.matchMedia(ASSISTANT_NARROW_QUERY).matches);
}

// Automatic file activity must not take over the single-pane conversation.
export function shouldAutoRevealWorkspace() {
    return !isAssistantMobileDevice();
}

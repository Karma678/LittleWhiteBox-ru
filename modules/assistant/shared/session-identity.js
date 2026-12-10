export const CURRENT_SESSION_META_KEY = 'currentSessionId';

export function createAssistantSessionId() {
    return `asst-session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// Read under the same transaction as the write. An old tab must not revive
// a cleared or replaced conversation, even if its last model request finishes later.
export async function assertCurrentSession(meta, expected) {
    const pointer = await meta.get(CURRENT_SESSION_META_KEY);
    if (pointer && pointer.value !== expected) throw new Error('Сессия помощника сменилась в другом окне. Откройте помощника заново.');
}

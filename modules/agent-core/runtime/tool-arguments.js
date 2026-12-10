export const TOOL_ARGUMENTS_INVALID = 'AGENT_TOOL_ARGUMENTS_INVALID';

const INVALID_JSON_MESSAGE = name => `Не удалось разобрать JSON аргументов ${name}; вызов не выполнен. Исправьте JSON и вызовите инструмент снова.`;

export function parseToolCallArguments(toolCall) {
    try {
        return { args: JSON.parse(toolCall.arguments || '{}') };
    } catch (error) {
        return {
            failure: {
                ok: false,
                error: TOOL_ARGUMENTS_INVALID,
                toolName: toolCall.name,
                message: INVALID_JSON_MESSAGE(toolCall.name),
                raw: error.message,
            },
        };
    }
}

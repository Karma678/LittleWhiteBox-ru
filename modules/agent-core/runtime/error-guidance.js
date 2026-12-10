export const DSML_TOOL_CALL_INVALID = 'DSML_TOOL_CALL_INVALID';
export const DEEPSEEK_TOOL_MODE_GUIDANCE = 'DeepSeek не рекомендует режим совместимости JSON. В настройках API агента измените формат вызова инструментов на «Нативный Tool Calling», сохраните и повторите.';

/**
 * User guidance is separate from parser diagnostics, including serialized run errors.
 * @param {unknown} error
 */
export function agentErrorGuidance(error) {
    return error && typeof error === 'object' && 'code' in error && error.code === DSML_TOOL_CALL_INVALID
        ? DEEPSEEK_TOOL_MODE_GUIDANCE : '';
}

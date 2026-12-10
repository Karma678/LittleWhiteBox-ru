import { resolveResultToolCalls } from '../../../agent-core/runtime/protocol.js';
import { TOOL_ARGUMENTS_INVALID } from '../../../agent-core/runtime/tool-arguments.js';

// Only a rejected model reply is replaced by a correction request. No tool in it was dispatched.
export function createToolBatchFeedback() {
    let pending = '';
    return {
        get pending() { return pending; },
        resolve(result, config, options) {
            try {
                const calls = resolveResultToolCalls(result, config, options);
                pending = '';
                return calls;
            } catch (error) {
                if (error.code !== TOOL_ARGUMENTS_INVALID) throw error;
                const tool = /^[\w.-]{1,64}$/u.test(error.toolName ?? '') ? `Инструмент «${error.toolName}»` : 'Инструмент';
                const issue = { trailing_data: 'после объекта параметров есть лишнее содержимое', invalid_json: 'параметры не удаётся разобрать как JSON', not_object: 'параметры не являются объектом JSON' }[error.argumentIssue];
                const feedback = `${result.truncated === true ? 'Ответ достиг лимита вывода. ' : ''}${tool}: ${issue}. Вызовы инструментов из этого ответа не выполнялись.`;
                if (pending) throw new Error(feedback, { cause: error });
                pending = feedback;
                return null;
            }
        },
    };
}

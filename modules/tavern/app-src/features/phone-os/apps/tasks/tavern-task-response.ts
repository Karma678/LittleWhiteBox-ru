import {
    parseTavernTaskBoardResponse,
    parseTavernTaskCandidatesResponse,
    type TavernTaskCandidate,
    type TavernTaskListing,
} from '../../../../../shared/tasks/task-types';

export function parseTavernTaskBoardGenerationResponse(value = ''): TavernTaskListing[] {
    return parseTavernTaskBoardResponse(value);
}

export function parseTavernTaskCandidatesGenerationResponse(value = ''): TavernTaskCandidate[] {
    return parseTavernTaskCandidatesResponse(value);
}

export function tavernTaskRequestErrorText(error: unknown): string {
    if (error instanceof DOMException && error.name === 'AbortError') {return '';}
    const message = error instanceof Error ? error.message : String(error || 'task_request_failed');
    if (message === 'Сначала настройте модель-делегата.' || message.includes('Модель-делегат')) {return 'Сначала настройте модель-делегата.';}
    if (message.startsWith('task_board_revision_conflict')) {return 'Доска заказов обновлена, запоздавший результат не перезаписал новые данные.';}
    if (message.startsWith('task_board_epoch_conflict')) {return 'Доска заказов сменилась, откройте её заново и повторите.';}
    if (message.startsWith('task_revision_conflict') || message.startsWith('task_version_conflict')) {
        return 'Состояние задачи изменилось, откройте её заново и повторите.';
    }
    if (message.startsWith('task_anchor_order_regression')) {return 'Линия времени задачи продвинулась, откройте её заново и повторите.';}
    if (message.startsWith('task_timeline_conflict')) {return 'Сюжет изменился, откройте заново и повторите.';}
    if (message.startsWith('task_id_invalid') || message.startsWith('task_party_invalid')) {return 'Данные задачи некорректны, создать заказ нельзя.';}
    if (message.startsWith('task_listing_already_accepted')) {return 'Этот заказ уже принят, повторно взять нельзя.';}
    if (message.startsWith('task_balance_insufficient') || message.startsWith('economy_balance_insufficient')) {
        return 'Недостаточно 小白-монет, чтобы заморозить награду заказа.';
    }
    if (message.startsWith('task_response_json_invalid')) {return 'Терминал вернул невалидный JSON.';}
    if (message.startsWith('task_response_shape_invalid')) {return 'Структура JSON от терминала неверна: tasks или candidates должны быть массивами.';}
    if (message.startsWith('task_response_items_invalid')) {return 'Терминал вернул валидный JSON, но без подходящих записей.';}
    if (message.startsWith('task_response_invalid')) {return 'Терминал не получил пригодного результата задачи.';}
    if (message.startsWith('task_session_missing')) {return 'Этого сюжетного фрагмента больше не существует.';}
    if (message.startsWith('task_action_conflict')) {return 'Операция устарела, откройте задачу заново и повторите.';}
    if (message.startsWith('task_board_missing')) {return 'Доска заказов изменилась, прочитайте её заново.';}
    return 'Терминал задач пока не может выполнить операцию, повторите позже.';
}

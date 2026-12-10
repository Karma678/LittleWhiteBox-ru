import { BACKUP_MAX_MIB } from './limits.js';

export const BACKUP_COPY = {
    title: 'Архив SillyTavern', upload: 'Сохранить локальные данные в SillyTavern', restore: 'Синхронизировать из SillyTavern на устройство',
    uploadConfirm: 'Сохранит историю чата и рабочую область помощника 小白X с этого устройства в SillyTavern. Если архив уже есть, он будет заменён. Данные этого устройства останутся.',
    restoreConfirm: 'Заменит историю чата и рабочую область помощника 小白X на этом устройстве архивом SillyTavern. Уникальные данные этого устройства будут перезаписаны, архив SillyTavern останется.',
    save: 'Сохранить в SillyTavern', replace: 'Заменить локальные данные', cancel: 'Отмена', close: 'Закрыть',
    stopWaiting: 'Остановить ожидание',
    saving: 'Сохранение в SillyTavern…', restoring: 'Загрузка архива…', unpacking: 'Распаковка и проверка архива…', applying: 'Восстановление истории чата и рабочей области…',
    downloadProgress(received, total, percent) {
        const [unit, divisor] = total >= 1e6 ? ['MB', 1e6] : total >= 1e3 ? ['kB', 1e3] : ['B', 1];
        const size = bytes => Number((bytes / divisor).toFixed(1));
        return `${size(received)} / ${size(total)} ${unit} · ${percent}%`;
    },
    uploaded: 'Сохранено в SillyTavern', restored: 'Восстановлено из SillyTavern',
    busy: 'Дождитесь завершения текущей операции, прежде чем использовать архив SillyTavern.', edit: 'Сначала завершите редактирование сообщения.',
    unsaved: 'Есть несохранённые изменения в рабочей области — сначала сохраните их.',
    invalid: 'Архив неполный или повреждён.', version: 'Эта версия архива не поддерживается текущим помощником.',
    tooLarge: `Архив превышает ${BACKUP_MAX_MIB} MiB и не может быть безопасно обработан на этом устройстве.`,
    unreadable: 'Устройству не удалось прочитать данные архива.',
    missing: 'У этой учётной записи SillyTavern ещё нет архива помощника 小白X.',
    unknown: 'Загрузка прервана; не удалось подтвердить, получил ли SillyTavern архив. Проверьте соединение и повторите попытку.',
    http: status => `Запрос к файлам SillyTavern завершился с ошибкой (${status}).`,
};


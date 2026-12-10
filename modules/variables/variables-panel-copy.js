export const PANEL_COPY = {
    saving: 'Сохранение…', saved: '变量已保存', failed: '保存失败，修改仍保留在当前页面', retry: 'Повторить сохранение',
    unconfirmed: '未能确认变量已保存', missingChat: '请先打开聊天',
    savedChat: name => `变量已保存到“${name}”`,
    failedChat: (name, error) => `“${name}”的变量保存失败：${error}`,
};

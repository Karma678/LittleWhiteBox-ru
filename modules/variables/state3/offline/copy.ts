export const OFFLINE_COPY = Object.freeze({
    help: `变量 3.0 离线制卡工具（Node.js 18+）

node state3.cjs init <新目录>
node state3.cjs schema
node state3.cjs check <目录或卡文件或规则包>
node state3.cjs try <目录或卡文件或规则包> <操作.json> [--state 状态.json] [--prepared 准备数据.json] [--opening 序号] [--stage before|after]
node state3.cjs pack <目录> <原卡.json或.png> <新卡.json或.png>
node state3.cjs unpack <卡.json或.png> <新目录>

目录以 variables/definition.json 为入口。输出位置必须尚不存在。
check 检查规则及全部开局；try 返回试算状态，不执行联网工具、准备或提交后脚本。
结果为 JSON，成功退出码 0，失败退出码 1。`,
    arguments: 'Неверная команда или аргументы. Смотрите справку: --help.',
    card: 'Нужна карточка персонажа Character Card V2/V3 в формате JSON или PNG с data.extensions.',
    png: 'Данные PNG повреждены или не содержат информации о карточке персонажа.',
    output: 'Расширение выходного файла должно совпадать с исходной карточкой: .json или .png.',
    file: 'В каталоге правил есть файлы, которые нельзя упаковать; имена файлов исходников должны соответствовать публичному формату.',
    exists: 'Место вывода уже существует; выберите новое место, исходный файл останется без изменений.',
    stage: 'stage должен быть before или after.',
    opening: 'opening должен быть неотрицательным целым числом, начиная с 0.',
});

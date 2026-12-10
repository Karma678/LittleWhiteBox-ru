function capability(label: string, uses: readonly string[]) {
    return { label, uses, description: uses.join('、') };
}

export const COC7_ATTRIBUTES = {
    body: capability('Телосложение', ['Сила', 'Выносливость', 'Стойкость']),
    mind: capability('Разум', ['Логика', 'Память', 'Смекалка']),
    will: capability('Воля', ['Концентрация', 'Решимость', 'Психическая стойкость']),
    appearance: capability('Внешность', ['Привлекательность', 'Впечатление', 'Влияние']),
} as const;
export type Coc7Attribute = keyof typeof COC7_ATTRIBUTES;

export const COC7_SKILLS = {
    athletics: capability('Атлетика', ['Лазание', 'Плавание', 'Баланс', 'Уклонение', 'Верховая езда']),
    melee: capability('Ближний бой', ['Рукопашный бой', 'Ближнее оружие']),
    ranged: capability('Дальний бой', ['Луки и арбалеты', 'Огнестрельное оружие', 'Метание']),
    awareness: capability('Наблюдательность', ['Осмотр', 'Слух', 'Поиск']),
    survival: capability('Выживание', ['Ориентирование', 'Выслеживание', 'Дикая природа']),
    medicine: capability('Медицина', ['Первая помощь', 'Диагностика', 'Лечение']),
    knowledge: capability('Эрудиция', ['Знание предмета', 'Работа с источниками']),
    social: capability('Общение', ['Переговоры', 'Обман', 'Проницательность']),
    mechanics: capability('Механика', ['Работа с инструментами', 'Управление транспортом', 'Ремонт', 'Взлом замков']),
    craft: capability('Ремесло', ['Выступление', 'Кулинария', 'Искусство', 'Рукоделие']),
    concealment: capability('Скрытность', ['Скрытное передвижение', 'Укрытие', 'Карманная кража']),
    intimacy: capability('亲密', ['Ласка', 'Чувственность', 'Телесная близость']),
} as const;
export type Coc7Skill = keyof typeof COC7_SKILLS;
export const COC7_CAPABILITIES = { ...COC7_ATTRIBUTES, ...COC7_SKILLS } as const;
export type Coc7Stat = keyof typeof COC7_CAPABILITIES;
export const COC7_STAT_IDS = Object.keys(COC7_CAPABILITIES) as Coc7Stat[];
export const COC7_ATTRIBUTE_IDS = Object.keys(COC7_ATTRIBUTES) as Coc7Attribute[];
export const COC7_SKILL_IDS = Object.keys(COC7_SKILLS) as Coc7Skill[];

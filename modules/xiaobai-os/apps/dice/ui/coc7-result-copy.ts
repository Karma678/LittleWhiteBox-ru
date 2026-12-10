import { COC7_DIFFICULTIES, type Coc7Difficulty } from '../domain/coc7-request.js';
import type { Coc7Resolution } from '../domain/coc7-record.js';

const difficulties: Record<Coc7Difficulty, string> = { easy: 'Лёгкая', regular: 'Обычная', hard: 'Сложная', extreme: 'Очень сложная' };
const levels = { critical: 'Критический успех', extreme: 'Исключительный успех', hard: 'Сложный успех', regular: 'Обычный успех', easy: 'Лёгкий успех', failure: 'Сбой', fumble: 'Критический провал' };
export const COC7_RESULT_COPY = {
    levels,
    verdicts: { achieved: 'Успешно', not_achieved: 'Сбой' },
    roll: 'Бросок', ceiling: 'Не более',
    identity: (stat: string, value: number, resolution?: Coc7Resolution) => resolution?.kind === 'mapped'
        ? `${resolution.input} → ${stat} · ${value}` : resolution?.kind === 'untrained' ? `${stat} · без навыка ${value}` : `${stat} ${value}`,
    untrainedReasons: { unknown: 'Не найдено подходящей способности', ambiguous: 'Подходит несколько способностей, ни одна не указана' },
    system: (difficulty: Coc7Difficulty) => `D100 · ${difficulties[difficulty]}`,
    basis: (difficulty: Coc7Difficulty, value: number, threshold: number) => {
        const rule = COC7_DIFFICULTIES[difficulty];
        return `${difficulties[difficulty]} требование: ${rule.kind === 'bonus'
            ? `${value} + ${rule.amount}${value + rule.amount > rule.cap ? `, предел ${rule.cap}` : ''} → ${threshold}`
            : rule.divisor === 1 ? value : `${value} ÷ ${rule.divisor} → ${threshold}`}`;
    },
    critical: (roll: number) => `Бросок ${roll}: критический успех проходит сразу.`,
    fumble: (minimum: number) => `${minimum === 100 ? '100' : `${minimum}–100`} — зона критического провала; провал проверяется первым.`,
    hundred: '00 + 0 считается за 100',
    accessible: (stat: string, outcome: string, roll: number, threshold: number, basis: string, explanation: string) =>
        `${stat} — проверка: ${outcome}, бросок ${roll}, порог успеха ${threshold}; ${basis}${explanation ? `; ${explanation}` : ''}`,
} as const;

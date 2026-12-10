export function generateSemantic(path, op, oldValue, newValue, delta, operandValue) {
    const p = String(path ?? '').replace(/\./g, ' > ');

    const fmt = (v) => {
        if (v === undefined) return 'пусто';
        if (v === null) return 'null';
        try {
            return JSON.stringify(v);
        } catch {
            return String(v);
        }
    };

    switch (op) {
        case 'set':
            return oldValue === undefined
                ? `${p}: установлено ${fmt(newValue)}`
                : `${p}: ${fmt(oldValue)} → ${fmt(newValue)}`;

        case 'inc': {
            const sign = (delta ?? 0) >= 0 ? '+' : '';
            return `${p} ${sign}${delta}（${fmt(oldValue)} → ${fmt(newValue)}）`;
        }

        case 'push': {
            const items = Array.isArray(operandValue) ? operandValue : [operandValue];
            return `${p}: добавлено ${items.map(fmt).join(', ')}`;
        }

        case 'pop': {
            const items = Array.isArray(operandValue) ? operandValue : [operandValue];
            return `${p}: удалено ${items.map(fmt).join(', ')}`;
        }

        case 'del':
            return `${p}: удалено (было ${fmt(oldValue)})`;

        default:
            return `${p}: действие ${op}`;
    }
}

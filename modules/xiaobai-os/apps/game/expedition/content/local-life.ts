import type { Point } from '../types.js';
import type { CourtyardScene, WorldCondition } from './world-types.js';
import { WORLD_COPY } from './world-copy.js';

export interface LocalStop { position: Point; wait: number; facing: number }
export interface LocalResident {
    id: string;
    name: string;
    activity: 'mend' | 'warm' | 'dressings' | 'cook' | 'water' | 'deliver' | 'repair' | 'keep' | 'register';
    coat: 'blue' | 'rose' | 'cream';
    route: readonly LocalStop[];
    phase: number;
    condition?: WorldCondition;
}
const stop = (x: number, y: number, wait: number, facing = Math.PI): LocalStop => ({ position: { x, y }, wait, facing });

/** Ordinary life, not conversation participants. Seconds are local scene time; nothing is saved. */
export const LOCAL_LIFE: Partial<Record<CourtyardScene, readonly LocalResident[]>> = {
    furnace_terrace: [
        { id: 'peisu-at-table', name: 'Смотритель печи Пэй Су', activity: 'warm', coat: 'blue', phase: 0, route: [stop(0, -25, 0, 0)], condition: { none: ['furnace_approach_ready'] } },
        { id: 'terrace-attendant', name: 'Служитель у печи', activity: 'keep', coat: 'cream', phase: 0, route: [stop(8, -13, 0)] },
    ],
    furnace_quarter: [
        { id: 'bathhouse-water', name: 'Банщик', activity: 'water', coat: 'blue', phase: 4, route: [stop(-10, -8, 8), stop(-9, 6, 0), stop(-10, 17, 7), stop(-9, 6, 0)] },
        { id: 'furnace-mender', name: 'Жительница-швея', activity: 'mend', coat: 'rose', phase: 1, route: [stop(13, 1, 0)] },
        { id: 'furnace-delivery', name: 'Возчик материалов', activity: 'deliver', coat: 'cream', phase: 9, route: [stop(12, 21, 6), stop(5, 16, 0), stop(6, 0, 0), stop(9, -15, 8), stop(6, 0, 0), stop(5, 16, 0)] },
        { id: 'furnace-handover-worker', name: 'Трубник, принявший печь', activity: 'warm', coat: 'blue', phase: 0, route: [stop(-6, -17, 0, Math.PI / 2)], condition: { all: ['furnace_stilled'] } },
        { id: 'furnace-handover-clerk', name: 'Писарь, ведущий учёт жителей', activity: 'register', coat: 'cream', phase: 2, route: [stop(6, -17, 0, -Math.PI / 2)], condition: { all: ['furnace_stilled'] } },
    ],
    furnace_antechamber: [
        { id: 'furnace-orderly', name: 'Дежурный по караулке', activity: 'dressings', coat: 'cream', phase: 0, route: [stop(11, -9, 0)] },
    ],
    furnace_heart: [
        { id: 'furnace-recovery-worker', name: 'Трубник, занятый ремонтом', activity: 'repair', coat: 'blue', phase: 0, route: [stop(6, -32, 0)], condition: { all: ['furnace_stilled'] } },
        { id: 'furnace-recovery-carrier', name: 'Рабочий, несущий кристальный постамент', activity: 'deliver', coat: 'cream', phase: 5, route: [stop(9, 20, 6), stop(9, -13, 0), stop(9, -28, 8), stop(9, -13, 0)], condition: { all: ['furnace_stilled'] } },
    ],
    camp: [
        { id: 'mender', name: 'Штопальщик', activity: 'mend', coat: 'rose', phase: 0, route: [stop(-12, 23.2, 0)] },
        { id: 'patient', name: 'Отдыхающий больной', activity: 'warm', coat: 'blue', phase: 1.3, route: [stop(-21, 12.5, 0, -.4)] },
        { id: 'helper', name: 'Сосед на подмоге', activity: 'dressings', coat: 'cream', phase: 2.7, route: [stop(-24, 11.9, 0, -.8)] },
        { id: 'stove-tender', name: 'Сосед у печи', activity: 'cook', coat: 'blue', phase: .7, route: [stop(-2.8, 6, 0, Math.PI / 2)] },
        { id: 'water-carrier', name: 'Водонос', activity: 'water', coat: 'cream', phase: 3,
            route: [stop(-31, 18, 6, -Math.PI / 2), stop(-27, 16, 0), stop(-23, 13, 7, Math.PI), stop(-27, 16, 0)] },
        { id: 'delivery', name: 'Доставщик', activity: 'deliver', coat: 'rose', phase: 12,
            route: [stop(10, 7, 6), stop(5, 10, 0), stop(-8, 13, 0), stop(-18, 14, 8, Math.PI), stop(-8, 13, 0), stop(5, 10, 0)] },
    ],
    clinic_front: [
        { id: 'waiting-patient', name: 'Сосед в очереди к лекарю', activity: 'warm', coat: 'blue', phase: 0, route: [stop(-7, 4.5, 0)] },
    ],
    inn: [
        { id: 'innkeeper', name: WORLD_COPY.households.innkeeper, activity: 'keep', coat: 'cream', phase: 1, route: [stop(7, -7, 0)] },
    ],
    anian_home: [
        { id: 'anian-father', name: 'Отец Анянь', activity: 'repair', coat: 'blue', phase: 0, route: [stop(8, -4, 0)] },
        { id: 'anian-mother', name: 'Мать Анянь', activity: 'mend', coat: 'rose', phase: 2, route: [stop(8, 2, 0)] },
    ],
    south_street: [
        { id: 'tea-seller', name: 'Хозяин лавки горячей воды', activity: 'cook', coat: 'cream', phase: 0, route: [stop(7, -17, 0, Math.PI / 2)] },
        { id: 'tea-drinker', name: 'Сосед на передышке', activity: 'warm', coat: 'blue', phase: 1, route: [stop(-7, 19, 0)] },
        { id: 'city-delivery', name: 'Посыльный', activity: 'deliver', coat: 'rose', phase: 6,
            route: [stop(11, 23, 7), stop(5, 17, 0), stop(0, 7, 0), stop(0, -5, 5), stop(0, 7, 0), stop(5, 17, 0)] },
    ],
    workshop_street: [
        { id: 'pipe-fitter', name: 'Трубопроводчик', activity: 'repair', coat: 'blue', phase: 0, route: [stop(18, -4, 0)] },
        { id: 'lodging-mender', name: 'Пришлая штопальщица', activity: 'mend', coat: 'rose', phase: 1, route: [stop(17, 20, 0)] },
        { id: 'workshop-water', name: 'Пришлая водоноска', activity: 'water', coat: 'cream', phase: 3,
            route: [stop(-10, 19, 6, -Math.PI / 2), stop(-4, 18, 0), stop(8, 21, 0), stop(14, 20, 7), stop(8, 21, 0), stop(-4, 18, 0)] },
    ],
    workers_lodging: [
        { id: 'old-mender', name: 'Старый пришлый сапожник', activity: 'mend', coat: 'cream', phase: 0, route: [stop(-7, 7, 0)] },
    ],
};
export const LOCAL_ACTIVITY = { mend: 'Шитьё и штопка', warm: 'Отдыхает с кружкой горячей воды', dressings: 'Раскладывает перевязочные материалы', cook: 'Следит за огнём', water: 'Носит воду', deliver: 'Переносит грузы', repair: 'Чинит медные трубы', keep: 'Стоит за прилавком', register: 'Сверяет списки' } as const;

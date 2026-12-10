import type { CourtyardScene, DistrictScene, LivingScene, SceneObject, WorldCondition } from './world-types.js';
import type { LandscapeFeature } from '../world/landscape.js';
import type { Point } from '../types.js';
import { feature } from './landscape-content.js';
import { CITY_ROOMS } from './inner-city/rooms.js';

export interface LivingSpace {
    name: string;
    household: readonly ('sanniang' | 'laobai' | 'kouzi' | 'anian' | 'player' | 'anian_parents' | 'innkeeper' | 'wen_household' | 'clerks' | 'workers')[];
    use: string; enclosure: string;
    width: number; depth: number;
    doors: readonly { side: 'north' | 'south'; to: CourtyardScene; arrival: string; condition?: WorldCondition }[];
    furniture: readonly (LandscapeFeature & { label: string })[];
    rest?: boolean;
    anchors?: Readonly<Record<string, Point>>;
    objects?: readonly SceneObject[];
}
const furnishing = (id: string, label: string, kind: LandscapeFeature['kind'], x: number, z: number, width: number, depth: number,
    options: Partial<Pick<LandscapeFeature, 'tint' | 'height'>> = {}) => ({ ...feature(id, kind, x, z, width, depth, options), label });

/** Room facts and physical furnishings share this source. Ownership is world content, not a property save. */
export const LIVING_SPACES = {
    ...CITY_ROOMS,
    clinic_front: {
        name: 'Лазарет · Приёмная', household: ['sanniang'], use: 'Передняя комната, где Саньнян принимает больных, делает перевязки и разбирает лекарства; здесь же ждут приёма.',
        enclosure: 'Деревянная дверь с улицы закрывается за вошедшим; северная дверь ведёт в заднюю жилую комнату Саньнян. Между местом ожидания и кушеткой стоит ширма.',
        width: 24, depth: 22,
        doors: [{ side: 'south', to: 'camp', arrival: 'clinic_front' }, { side: 'north', to: 'sanniang_room', arrival: 'south' }],
        furniture: [
            furnishing('examination', 'Кушетка, застеленная белой тканью', 'bed', -5.5, -3.5, 3, 5, { tint: 'sage' }),
            furnishing('screen', 'Ширма, закрывающая кушетку', 'screen', -2.5, -3, 1, 6),
            furnishing('apothecary', 'Лекарственный шкаф с ячейками', 'cabinet', 7, -7, 6, 2, { tint: 'sage' }),
            furnishing('medicine', 'Стол с чашами для снадобий и лекарствами', 'medicine', 7, -2, 6, 2),
            furnishing('wash', 'Тазик для мытья рук и кувшин с чистой водой', 'basin', -8, -8, 2, 2),
            furnishing('waiting', 'Скамья для ожидающих', 'bench', -7, 6, 6, 2),
        ],
    },
    sanniang_room: {
        name: 'Задняя жилая комната Саньнян', household: ['sanniang'], use: 'Повседневное жильё Саньнян за лазаретом, отдельно от приёмной.',
        enclosure: 'Деревянная дверь ведёт в приёмную и закрывается за вошедшим; занавеска прикрывает окно в переулок, но голоса снаружи всё ещё могут проникать внутрь.',
        width: 18, depth: 18, doors: [{ side: 'south', to: 'clinic_front', arrival: 'north' }],
        furniture: [
            furnishing('bed', 'Кровать и аккуратно сложенное лёгкое одеяло', 'bed', -4.5, -4, 3, 4, { tint: 'rose' }),
            furnishing('wardrobe', 'Шкаф для одежды и сменное бельё', 'wardrobe', 5, -7, 6, 2, { tint: 'rose' }),
            furnishing('tea', 'Низкий стол с чайной посудой и книгами', 'table', 4, 1, 4, 2),
            furnishing('chair', 'Деревянный стул у стола', 'chair', 4, 4, 2, 2),
            furnishing('wash', 'Тазик для умывания и полотенце', 'basin', -7, 4, 2, 2),
        ],
    },
    inn: {
        name: 'Постоялый двор · Прихожая', household: ['innkeeper'], use: 'Небольшой постоялый двор в Застрехе для проезжих; прихожая общая.',
        enclosure: 'Деревянная дверь с улицы и дверь номера разделены прихожей; хозяин присматривает за делами у стойки.',
        width: 24, depth: 22, doors: [{ side: 'south', to: 'camp', arrival: 'inn' }, { side: 'north', to: 'guest_room', arrival: 'south' }],
        furniture: [
            furnishing('counter', 'Стойка хозяина и книга записей', 'ledger', 7, -5, 6, 2),
            furnishing('shelf', 'Шкаф с посудой и запасными постелями', 'cabinet', 7, -9, 6, 2),
            furnishing('table', 'Общий обеденный стол', 'table', -5, 0, 4, 4),
            furnishing('seats', 'Скамья у обеденного стола', 'bench', -5, 4, 4, 2),
            furnishing('stove', 'Печка, на которой греется вода', 'stove', -8, -7, 2, 2),
        ],
    },
    guest_room: {
        rest: true,
        name: 'Постоялый двор · Номер путника', household: ['player'], use: 'Номер, где путник останавливается в Застрехе, — временное жильё, а не собственный дом.',
        enclosure: 'Отдельная деревянная дверь ведёт в прихожую и закрывается за вошедшим; есть занавеска, но деревянная перегородка не глушит звуки полностью.',
        width: 18, depth: 18, doors: [{ side: 'south', to: 'inn', arrival: 'north' }],
        furniture: [
            furnishing('bed', 'Гостевая кровать и чистая постель', 'bed', -4.5, -3, 3, 4, { tint: 'sage' }),
            furnishing('chest', 'Низкий шкаф для снаряжения', 'cabinet', 5, -6, 4, 2, { height: 1.2 }),
            furnishing('table', 'Столик с подсвечником', 'table', 5, 0, 4, 2),
            furnishing('chair', 'Деревянный стул', 'chair', 5, 3, 2, 2),
            furnishing('wash', 'Тазик и полотенце', 'basin', -7, 4, 2, 2),
        ],
    },
    laobai_home: {
        name: 'Домик Лаобая', household: ['laobai'], use: 'Рядом с внешними воротами — домик, где Лаобай живёт один с тех пор, как ушёл от родителей; надвратная башня служит ему местом работы.',
        enclosure: 'Отдельная деревянная дверь выходит на улицу и закрывается за вошедшим; на узком окне старая тряпичная занавеска, слышно, что происходит у внешних ворот.',
        width: 18, depth: 18, doors: [{ side: 'south', to: 'camp', arrival: 'laobai_home' }],
        furniture: [
            furnishing('bed', 'Односпальная кровать у стены', 'bed', -4.5, -4, 3, 4, { tint: 'sage' }),
            furnishing('kit', 'Шкаф для одежды и снаряжение привратника', 'wardrobe', 6, -7, 4, 2),
            furnishing('table', 'Стол, на котором миска и чайник', 'table', 5, -1, 4, 2),
            furnishing('chair', 'Старый деревянный стул', 'chair', 5, 2, 2, 2),
            furnishing('stove', 'Печка в углу', 'stove', -7, 5, 2, 2),
        ],
    },
    kouzi_home: {
        name: 'Гнёздышко Коуцзы у труб', household: ['kouzi'], use: 'Жильё, которое Коуцзы построила себе у труб: ремонтный инструмент и постель теснятся в одной комнате.',
        enclosure: 'Дощатая дверь закрывается за вошедшим; сквозь щели в досках пробивается свет от трубных эстакад, а дрожь горячих труб проходит сквозь перегородку.',
        width: 18, depth: 18, doors: [{ side: 'south', to: 'camp', arrival: 'kouzi_home' },
            { side: 'north', to: 'deep_waterway', arrival: 'kouzi_home', condition: { all: ['deep_route_agreed'] } }],
        furniture: [
            furnishing('bed', 'Постель, зажатая среди инструментов', 'bed', -4.5, -3, 3, 4, { tint: 'amber' }),
            furnishing('bench', 'Верстак с клещами, ключами и деталями', 'workbench', 5, -4, 6, 2),
            furnishing('rack', 'Стеллаж с обрезками медных труб и инструментом', 'toolrack', 5, -7, 6, 2),
            furnishing('chair', 'Ремонтный табурет', 'chair', 5, -1, 2, 2),
            furnishing('wash', 'Эмалированный таз', 'basin', -7, 5, 2, 2),
        ],
    },
    anian_home: {
        name: 'Дом Анянь · Жилая комната', household: ['anian', 'anian_parents'], use: 'Дом, где Анянь живёт с родителями; общая комната служит всей семье для еды и работы. Родители спят за ширмой.',
        enclosure: 'Деревянная дверь с улицы закрывается за вошедшим; северная дверь ведёт к спальному месту Анянь. Родители работают дома, так что общая комната не пустует.',
        width: 26, depth: 24, doors: [{ side: 'south', to: 'camp', arrival: 'anian_home' }, { side: 'north', to: 'anian_room', arrival: 'south' }],
        furniture: [
            furnishing('table', 'Стол, за которым обедает вся семья', 'table', -5, 3, 4, 4),
            furnishing('bench', 'Скамья у стола', 'bench', -5, 7, 4, 2),
            furnishing('work', 'Верстак отца для починки медных труб', 'workbench', 8, -6, 6, 2),
            furnishing('sewing', 'Шкаф матери с тканями', 'wardrobe', 8, 0, 6, 2, { tint: 'rose' }),
            furnishing('parents_bed', 'Постель родителей', 'bed', -7, -6, 4, 4),
            furnishing('screen', 'Ширма, закрывающая постель родителей', 'screen', -7, -1.5, 6, 1),
        ],
    },
    anian_room: {
        name: 'Спальное место Анянь', household: ['anian'], use: 'Маленькая комната Анянь в доме родителей.',
        enclosure: 'Деревянная дверь отделяет комнату от общей и закрывается за вошедшим; есть занавеска, но слышно, как за стеной родители работают и разговаривают.',
        width: 18, depth: 18, doors: [{ side: 'south', to: 'anian_home', arrival: 'north' }],
        furniture: [
            furnishing('bed', 'Небольшая кровать и выстиранное бельё', 'bed', -4.5, -3, 3, 4, { tint: 'rose' }),
            furnishing('clothes', 'Шкаф для одежды', 'wardrobe', 5, -6, 6, 2, { tint: 'rose' }),
            furnishing('desk', 'Столик у окна', 'table', 5, 0, 4, 2),
            furnishing('chair', 'Деревянный стул', 'chair', 5, 3, 2, 2),
            furnishing('wash', 'Умывальный таз', 'basin', -7, 5, 2, 2),
        ],
    },
} as const satisfies Record<LivingScene, LivingSpace>;

/** Existing street buildings keep their collision footprints and saved coordinates. */
export const LIVING_ENTRANCES: readonly { to: LivingScene; building: string; position: Point }[] = [
    { to: 'clinic_front', building: 'clinic', position: { x: -19, y: 12 } },
    { to: 'inn', building: 'arrival-home', position: { x: -27, y: 32.5 } },
    { to: 'laobai_home', building: 'roadside-workshop', position: { x: -17, y: -32.5 } },
    { to: 'kouzi_home', building: 'eastern-workshop', position: { x: 28, y: 34.5 } },
    { to: 'anian_home', building: 'eastern-home', position: { x: 15, y: 23.5 } },
];
export function livingSpace(scene: CourtyardScene): LivingSpace | undefined { return Object.hasOwn(LIVING_SPACES, scene) ? LIVING_SPACES[scene as LivingScene] : undefined; }
export function districtScene(scene: CourtyardScene): DistrictScene {
    const room = livingSpace(scene);
    return room ? districtScene(room.doors[0].to) : scene as DistrictScene;
}

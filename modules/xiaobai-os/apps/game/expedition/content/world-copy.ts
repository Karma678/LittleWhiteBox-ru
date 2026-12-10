import type { CourtyardPerson, CourtyardScene, CourtyardSwitch, LivingScene } from './world-types.js';
import { PERSON_NAMES } from './people.js';
import { LIVING_SPACES } from './living-spaces.js';
import { STORY_PASSAGES } from './story-passages.js';
import { CITY_SCENE_NAMES } from './inner-city/places.js';
import { FURNACE_SCENE_NAMES } from './furnace/places.js';

export const WORLD_COPY = Object.freeze({
    artwork: { unavailable: 'Часть текстур сцены не загрузилась; на игру это не влияет.', retry: 'Перезагрузить', loading: 'Загрузка…' },
    transition: (place: string) => `Переход · ${place}`,
    rested: 'Здоровье полностью восстановлено',
    households: { anian_parents: 'Родители Анянь', innkeeper: 'Хозяин постоялого двора', wen_household: 'Вэнь Шоутун и семья Вэнь', clerks: 'Дежурный писарь', workers: 'Чэнь Хэ и пришлые рабочие по соседству' },
    scenes: {
        camp: 'Застреха', crossroads: 'Развилка у внешней стены', gate: 'Главные ворота заставы', beacon: 'Сигнальная башня',
        waterway: 'Старый водовод', cells: 'Тюрьма', hall: 'Вестибюль цитадели', roots: 'Корневой двор',
        ...CITY_SCENE_NAMES,
        ...FURNACE_SCENE_NAMES,
        ...Object.fromEntries(Object.entries(LIVING_SPACES).map(([id, space]) => [id, space.name])) as Record<LivingScene, string>,
    } satisfies Record<CourtyardScene, string>,
    people: PERSON_NAMES satisfies Record<CourtyardPerson, string>,
    switches: {
        sluice_opened: 'Поднять шлюз', captives_released: 'Открыть тюремные двери', postern_opened: 'Открыть потайную дверь',
    } satisfies Record<CourtyardSwitch, string>,
    passages: {
        ...STORY_PASSAGES,
        warning: { title: 'Сигнальный огонь заставы', body: 'Труба-передатчик в стене ведёт прямо к сигнальной башне. Если сначала погасить сигнальный огонь, подкрепление из цитадели не придёт; если же сперва отправиться через водовод за пленницами, гарнизон успеет собраться в пути или в цитадели. Пленниц не казнят только за то, что ты остановился осмотреть дорогу.' },
        cargo: { title: 'Ярлыки возвращённого груза', body: 'На телеге лекарства и охлаждающие трубы.\n\nС грузом застава прислала возвратную накладную:\n«Охлаждающих труб двенадцать штук, в складе только эти, остальные лопнули от мороза и списаны.»\n\nВ ящике с трубами лежал ярлык выдачи:\n«В ящике изначально двадцать четыре штуки: выдано двенадцать, осталось двенадцать, целы.»' },
        orders: { title: 'Пульт главного шлюза', body: 'Зубцы заблокированного шлюза замерли, а транспортные рельсы внешней стены загораются отрезок за отрезком. На пульте старая команда — всего четыре слова: «сначала внутренний город», и никакой даты отмены.' },
    },
    actions: { inspect: 'Просмотр', talk: 'Поговорить', rest: 'Отдых', travel: 'Перейти', close: 'Назад', interact: 'Взаимодействие', next: 'Сменить объект', map: 'Карта', resume: 'Продолжить', move: 'Движение', controls: 'WASD или стрелки — движение, E — взаимодействие', paused: 'Пауза' },
});

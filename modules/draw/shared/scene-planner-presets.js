import { updateScenePlannerPresetOpenings } from './scene-planner-opening-migration.js';

export const PHYSICAL_POV_PRESET_NAME = 'Physical POV • Through Your Eyes | V5 Curated EN 1.0';
export const PHYSICAL_STATS_POV_PRESET_NAME = 'Physical POV • Through Your Eyes | V5 Curated EN 1.1 • Stats';
const PHYSICAL_POV_PROMPT_VERSION = 16;
const PHYSICAL_STATS_POV_PROMPT_VERSION = 17;

export const SCENE_PLANNER_PRESET_NAMES = Object.freeze({
    normal: '新版-完整规则',
    pov: '新版-第一人称完整规则',
    physicalPov: PHYSICAL_POV_PRESET_NAME,
    physicalStatsPov: PHYSICAL_STATS_POV_PRESET_NAME,
});

export function isPovPromptPreset(name) {
    return name === SCENE_PLANNER_PRESET_NAMES.pov
        || name === SCENE_PLANNER_PRESET_NAMES.physicalPov
        || name === SCENE_PLANNER_PRESET_NAMES.physicalStatsPov
        || name === '默认-第一人称完整规则';
}

function selectAfterInstall(existing, selectedId, added) {
    const physical = added.find(preset => preset.builtin === 'physicalStatsPov')
        || added.find(preset => preset.builtin === 'physicalPov');
    if (!existing.length && physical) return physical.id;
    const current = existing.find(preset => preset?.id === selectedId);
    return isPovPromptPreset(current?.name) ? added[1].id : added[0].id;
}

export function promptPresetKind(preset) {
    if (['normal', 'pov', 'physicalPov', 'physicalStatsPov'].includes(preset?.builtin)) return preset.builtin;
    if (preset?.name === PHYSICAL_STATS_POV_PRESET_NAME || preset?.id === 'prompt-physical-pov-v5-en-1.1' || preset?.id === 'prompt-physical-stats-v5-en-1.1') return 'physicalStatsPov';
    if (preset?.name === PHYSICAL_POV_PRESET_NAME || preset?.id === 'prompt-physical-pov-v5-en') return 'physicalPov';
    if (isPovPromptPreset(preset?.name)) return 'pov';
    return preset?.name === SCENE_PLANNER_PRESET_NAMES.normal ? 'normal' : null;
}

/** Never override a valid saved choice. A missing selection uses the newest bundled POV. */
export function resolveNovelPromptPreset({ promptPresets = [], selectedPromptPresetId } = {}) {
    return promptPresets.find(p => p.id === selectedPromptPresetId)
        ?? promptPresets.find(p => p.name === PHYSICAL_STATS_POV_PRESET_NAME)
        ?? promptPresets.find(p => promptPresetKind(p) === 'physicalStatsPov')
        ?? promptPresets.find(p => p.name === PHYSICAL_POV_PRESET_NAME)
        ?? promptPresets.find(p => promptPresetKind(p) === 'physicalPov')
        ?? promptPresets[0] ?? null;
}

function createPhysicalPreset(defaults, { kind, name, topKey, rulesKey, guideKey }) {
    const topSystem = typeof defaults?.[topKey] === 'string' ? defaults[topKey].trim() : '';
    const sceneRules = typeof defaults?.[rulesKey] === 'string' ? defaults[rulesKey].trim() : '';
    const guide = typeof defaults?.[guideKey] === 'string' ? defaults[guideKey].trim() : '';
    if (!topSystem || !sceneRules || !guide) return null;
    return {
        id: `prompt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        name,
        builtin: kind,
        topSystem,
        sceneRules,
        modelGuideOverrides: { v5: guide },
    };
}

function createPhysicalPovPreset(defaults) {
    return createPhysicalPreset(defaults, {
        kind: 'physicalPov', name: PHYSICAL_POV_PRESET_NAME,
        topKey: 'physicalTopSystem', rulesKey: 'physicalSceneRules', guideKey: 'physicalV5Guide',
    });
}

function createPhysicalStatsPovPreset(defaults) {
    return createPhysicalPreset(defaults, {
        kind: 'physicalStatsPov', name: PHYSICAL_STATS_POV_PRESET_NAME,
        topKey: 'physicalStatsTopSystem', rulesKey: 'physicalStatsSceneRules', guideKey: 'physicalStatsV5Guide',
    });
}

/** Fresh editable copies; the provider supplies its own guide representation. */
export function createScenePlannerDefaultPresets(defaults) {
    const presets = [false, true].map(pov => ({
        id: `prompt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        name: pov ? SCENE_PLANNER_PRESET_NAMES.pov : SCENE_PLANNER_PRESET_NAMES.normal,
        topSystem: pov ? defaults.topSystemPov : defaults.topSystem,
        sceneRules: defaults.sceneRules,
        ...(typeof defaults.tagGuideContent === 'string'
            ? { tagGuideContent: defaults.tagGuideContent }
            : { modelGuideOverrides: {} }),
    }));
    const physicalPov = createPhysicalPovPreset(defaults);
    if (physicalPov) presets.push(physicalPov);
    const stats = createPhysicalStatsPovPreset(defaults);
    if (stats) presets.push(stats);
    return presets;
}

export function installScenePlannerPresets(settings, defaults, targetVersion, { installVersion }) {
    if (!Number.isInteger(targetVersion) || targetVersion <= 0) {
        throw new TypeError('targetVersion is required');
    }
    const source = settings && typeof settings === 'object' && !Array.isArray(settings) ? settings : {};
    if (Number(source._promptTemplateVersion) >= targetVersion) {
        return { settings: source, installed: false, changed: false };
    }
    for (const key of ['topSystem', 'topSystemPov', 'sceneRules']) {
        if (typeof defaults?.[key] !== 'string' || !defaults[key].trim()) {
            throw new Error(`Шаблон промпта ещё не загружен: ${key}`);
        }
    }
    if (Object.hasOwn(defaults, 'tagGuideContent') && !defaults.tagGuideContent?.trim()) {
        throw new Error('Шаблон промпта ещё не загружен: tagGuideContent');
    }
    const existing = Array.isArray(source.promptPresets) ? source.promptPresets : [];
    const version = Number(source._promptTemplateVersion) || 0;
    const ensurePhysical = list => {
        let result = [...list];
        const addOnce = preset => {
            if (!preset) return;
            const found = result.find(p => promptPresetKind(p) === preset.builtin
                || p?.name === preset.name
                || (p?.topSystem === preset.topSystem && p?.sceneRules === preset.sceneRules));
            if (!found) result.push(preset);
            else if (!found.builtin) result = result.map(p => p === found ? { ...p, builtin: preset.builtin } : p);
        };
        if (version < PHYSICAL_POV_PROMPT_VERSION) addOnce(createPhysicalPovPreset(defaults));
        if (version < PHYSICAL_STATS_POV_PROMPT_VERSION) addOnce(createPhysicalStatsPovPreset(defaults));
        return result;
    };
    if (existing.length && version >= installVersion) {
        return {
            settings: {
                ...source,
                promptPresets: ensurePhysical(updateScenePlannerPresetOpenings(existing, defaults)),
                _promptTemplateVersion: targetVersion,
            },
            installed: false,
            changed: true,
        };
    }
    const added = createScenePlannerDefaultPresets(defaults);
    const existingNames = new Set(existing.map(preset => preset?.name));
    const hasExistingDefaults = added.some(preset => existingNames.has(preset.name));
    const missing = added.filter(preset => !existingNames.has(preset.name));
    const selected = existing.find(p => p?.id === source.selectedPromptPresetId);
    const selectedPromptPresetId = hasExistingDefaults
        ? (selected?.id ?? existing.find(p => added.some(item => item.name === p?.name))?.id)
        : selectAfterInstall(existing, source.selectedPromptPresetId, added);
    return {
        settings: {
            ...source,
            promptPresets: [...existing, ...missing],
            selectedPromptPresetId,
            _promptTemplateVersion: targetVersion,
        },
        installed: !hasExistingDefaults,
        changed: true,
    };
}

export const SCENE_PLANNER_PRESET_INSTALL_NOTICE =
    `Пресеты промптов обновлены: сейчас используется серия «${SCENE_PLANNER_PRESET_NAMES.normal}»; старые пресеты остались в списке, и к ним можно вернуться в любой момент.`;

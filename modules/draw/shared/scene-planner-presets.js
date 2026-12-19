import { updateScenePlannerPresetOpenings } from './scene-planner-opening-migration.js';

export const PHYSICAL_POV_PRESET_NAME = 'Physical POV • Through Your Eyes | V5 Curated EN 1.0';

export const SCENE_PLANNER_PRESET_NAMES = Object.freeze({
    normal: '新版-完整规则',
    pov: '新版-第一人称完整规则',
    physicalPov: PHYSICAL_POV_PRESET_NAME,
});

export function isPovPromptPreset(name) {
    return name === SCENE_PLANNER_PRESET_NAMES.pov
        || name === SCENE_PLANNER_PRESET_NAMES.physicalPov
        || name === '默认-第一人称完整规则';
}

/**
 * The initial scene-plan preset upgrade lands on a new copy: old rules do not match the tool
 * contract, so leaving any legacy or custom preset active would break drawing silently.
 * A first-person selection keeps its perspective; everything else gets the normal copy.
 */
function selectAfterInstall(existing, selectedId, added) {
    const physical = added.find(preset => preset.builtin === 'physicalPov');
    if (!existing.length && physical) return physical.id;
    const current = existing.find(preset => preset?.id === selectedId);
    return isPovPromptPreset(current?.name) ? added[1].id : added[0].id;
}

export function promptPresetKind(preset) {
    if (['normal', 'pov', 'physicalPov'].includes(preset?.builtin)) return preset.builtin;
    if (preset?.name === PHYSICAL_POV_PRESET_NAME || preset?.id === 'prompt-physical-pov-v5-en') return 'physicalPov';
    if (isPovPromptPreset(preset?.name)) return 'pov';
    return preset?.name === SCENE_PLANNER_PRESET_NAMES.normal ? 'normal' : null;
}

/** Never override a valid saved choice. A missing selection uses the bundled first-person default. */
export function resolveNovelPromptPreset({ promptPresets = [], selectedPromptPresetId } = {}) {
    return promptPresets.find(p => p.id === selectedPromptPresetId)
        ?? promptPresets.find(p => p.name === PHYSICAL_POV_PRESET_NAME)
        ?? promptPresets.find(p => promptPresetKind(p) === 'physicalPov')
        ?? promptPresets[0] ?? null;
}

function createPhysicalPovPreset(defaults) {
    const topSystem = typeof defaults?.physicalTopSystem === 'string' ? defaults.physicalTopSystem.trim() : '';
    const sceneRules = typeof defaults?.physicalSceneRules === 'string' ? defaults.physicalSceneRules.trim() : '';
    const guide = typeof defaults?.physicalV5Guide === 'string' ? defaults.physicalV5Guide.trim() : '';
    if (!topSystem || !sceneRules || !guide) return null;
    return {
        id: `prompt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        name: PHYSICAL_POV_PRESET_NAME,
        builtin: 'physicalPov',
        topSystem,
        sceneRules,
        modelGuideOverrides: { v5: guide },
    };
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
    // NovelAI also ships a complete English Physical POV preset (opening + rules + V5 guide).
    // Other providers do not pass these defaults, so their two-preset lists stay unchanged.
    const physicalPov = createPhysicalPovPreset(defaults);
    if (physicalPov) presets.push(physicalPov);
    return presets;
}

/**
 * Configuration-load boundary only. Persist the returned settings as one snapshot so
 * the offered presets and the existing template-version marker commit together.
 * The marker, not preset names or presence, prevents deleted/renamed copies returning.
 * installVersion is the provider's initial scene-plan preset release. Later content
 * updates only replace untouched openings, without adding copies or changing selection.
 *
 * A later preset release may add a missing bundled copy without duplicating presets the
 * user already has (matched by name) and without replacing the current selection.
 */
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
    if (existing.length && Number(source._promptTemplateVersion) >= installVersion) {
        const promptPresets = updateScenePlannerPresetOpenings(existing, defaults);
        // Add only this release's new template, never resurrect the original pair or change selection.
        const physical = createPhysicalPovPreset(defaults);
        if (physical && Number(source._promptTemplateVersion) < 16) {
            const index = promptPresets.findIndex(p => promptPresetKind(p) === 'physicalPov'
                || p?.topSystem === physical.topSystem || p?.sceneRules === physical.sceneRules);
            if (index < 0) promptPresets.push(physical);
            else promptPresets[index] = { ...promptPresets[index], builtin: 'physicalPov' };
        }
        return {
            settings: {
                ...source,
                promptPresets,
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

/** Load-time toast after an install into existing settings. */
export const SCENE_PLANNER_PRESET_INSTALL_NOTICE =
    `Пресеты промптов обновлены: сейчас используется серия «${SCENE_PLANNER_PRESET_NAMES.normal}»; старые пресеты остались в списке, и к ним можно вернуться в любой момент.`;

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
    PHYSICAL_POV_PRESET_NAME,
    PHYSICAL_STATS_POV_PRESET_NAME,
    createScenePlannerDefaultPresets,
    installScenePlannerPresets,
    resolveNovelPromptPreset,
} from '../../../shared/scene-planner-presets.js';
import { migrateLegacyNovelPromptSettings } from '../novel-prompt-migration.js';

const DEFAULTS = Object.freeze({
    topSystem: 'normal opening',
    topSystemPov: 'pov opening',
    sceneRules: 'normal rules',
    physicalTopSystem: 'physical opening',
    physicalSceneRules: 'physical rules',
    physicalV5Guide: 'physical v5 guide',
    physicalStatsTopSystem: 'physical stats opening',
    physicalStatsSceneRules: 'physical stats rules',
    physicalStatsV5Guide: 'physical stats v5 guide',
});

function preset(id, name, extra = {}) {
    return { id, name, topSystem: `${name} opening`, sceneRules: `${name} rules`, modelGuideOverrides: {}, ...extra };
}

function byName(list, name) {
    return list.find(item => item.name === name);
}

test('default presets include Physical POV only when the provider supplies its content', () => {
    const novel = createScenePlannerDefaultPresets(DEFAULTS);
    assert.deepEqual(novel.map(item => item.name), ['新版-完整规则', '新版-第一人称完整规则', PHYSICAL_POV_PRESET_NAME, PHYSICAL_STATS_POV_PRESET_NAME]);
    const physical = novel[2];
    assert.equal(novel[3].topSystem, 'physical stats opening');
    assert.equal(novel[3].modelGuideOverrides.v5, 'physical stats v5 guide');
    assert.equal(physical.topSystem, 'physical opening');
    assert.equal(physical.sceneRules, 'physical rules');
    assert.equal(physical.modelGuideOverrides.v5, 'physical v5 guide');

    const other = createScenePlannerDefaultPresets({ topSystem: 'o', topSystemPov: 'p', sceneRules: 'r' });
    assert.deepEqual(other.map(item => item.name), ['新版-完整规则', '新版-第一人称完整规则']);
});

test('fresh NovelAI install offers all four prompt presets and selects Physical POV 1.1', () => {
    const upgrade = migrateLegacyNovelPromptSettings({}, DEFAULTS, 17);
    const names = upgrade.settings.promptPresets.map(item => item.name);
    assert.deepEqual(names, ['新版-完整规则', '新版-第一人称完整规则', PHYSICAL_POV_PRESET_NAME, PHYSICAL_STATS_POV_PRESET_NAME]);
    assert.equal(upgrade.settings._promptTemplateVersion, 17);
    assert.equal(byName(upgrade.settings.promptPresets, PHYSICAL_STATS_POV_PRESET_NAME).id, upgrade.settings.selectedPromptPresetId);
    assert.equal(upgrade.installed, true);
    const { promptPresets } = upgrade.settings;
    assert.equal(resolveNovelPromptPreset({ promptPresets, selectedPromptPresetId: 'missing' }).builtin, 'physicalStatsPov');
    assert.equal(resolveNovelPromptPreset({ promptPresets, selectedPromptPresetId: promptPresets[0].id }), promptPresets[0]);
});

test('upgrade from template v14 adds Physical POV without touching presets or selection', () => {
    const normal = preset('normal', '新版-完整规则');
    const pov = preset('pov', '新版-第一人称完整规则');
    const saved = {
        _promptTemplateVersion: 14,
        promptPresets: [normal, pov],
        selectedPromptPresetId: 'pov',
    };
    const upgrade = migrateLegacyNovelPromptSettings(saved, DEFAULTS, 17);
    assert.deepEqual(upgrade.settings.promptPresets.map(item => item.name), [normal.name, pov.name, PHYSICAL_POV_PRESET_NAME, PHYSICAL_STATS_POV_PRESET_NAME]);
    assert.equal(upgrade.settings.selectedPromptPresetId, 'pov');
    assert.equal(upgrade.settings.promptPresets[0].topSystem, normal.topSystem);
    assert.equal(upgrade.settings._promptTemplateVersion, 17);
    assert.equal(upgrade.installed, false);
});

test('a manually imported Physical POV is not duplicated by the bundled copy', () => {
    const normal = preset('normal', '新版-完整规则');
    const pov = preset('pov', '新版-第一人称完整规则');
    const manual = preset('manual-physical', PHYSICAL_POV_PRESET_NAME, { modelGuideOverrides: { v5: 'manual guide' } });
    const saved = {
        _promptTemplateVersion: 14,
        promptPresets: [normal, pov, manual],
        selectedPromptPresetId: 'manual-physical',
    };
    const upgrade = migrateLegacyNovelPromptSettings(saved, DEFAULTS, 15);
    assert.equal(upgrade.settings.promptPresets.length, 4);
    assert.equal(upgrade.settings.promptPresets.filter(item => item.name === PHYSICAL_POV_PRESET_NAME).length, 1);
    assert.equal(upgrade.settings.promptPresets[2].id, 'manual-physical');
    assert.equal(upgrade.settings.selectedPromptPresetId, 'manual-physical');
    assert.equal(upgrade.settings._promptTemplateVersion, 15);
});

test('bundled Physical POV markdown sources match the published importable preset', async () => {
    const read = path => readFile(new URL(path, import.meta.url), 'utf8');
    const published = JSON.parse(await read('../../../../../presets/pov-physical-v5-en.json'));
    assert.equal((await read('../../../shared/prompts/opening-physical-pov.md')).trim(), published.topSystem.trim());
    assert.equal((await read('../../../shared/prompts/scene-rules-physical.md')).trim(), published.sceneRules.trim());
    assert.equal((await read('../提示词编写指南-V5-physical.md')).trim(), published.modelGuideOverrides.v5.trim());
});

test('upgrading a custom-only list preserves selection, deleted defaults and renamed Physical POV', () => {
    const custom = preset('my', 'Мой ракурс');
    const old = { _promptTemplateVersion: 14, promptPresets: [custom], selectedPromptPresetId: 'my' };
    const upgraded = migrateLegacyNovelPromptSettings(old, DEFAULTS, 17).settings;
    assert.equal(upgraded.selectedPromptPresetId, 'my');
    assert.deepEqual(upgraded.promptPresets.map(p => p.name), ['Мой ракурс', PHYSICAL_POV_PRESET_NAME, PHYSICAL_STATS_POV_PRESET_NAME]);
    const renamed = { ...upgraded.promptPresets[1], name: 'Мой POV' };
    const retry = list => migrateLegacyNovelPromptSettings({ ...old, _promptTemplateVersion: 15, promptPresets: list }, DEFAULTS, 17).settings;
    assert.equal(retry([custom]).promptPresets.length, 3);
    assert.deepEqual(retry([custom, renamed]).promptPresets.slice(0, 2), [custom, renamed]);
    assert.equal(migrateLegacyNovelPromptSettings({ ...upgraded, promptPresets: [custom] }, DEFAULTS, 18).settings.promptPresets.length, 1);
});

test('incremental install keeps a valid selection and drops the old default notice', () => {
    const saved = {
        _promptTemplateVersion: 14,
        promptPresets: [preset('normal', '新版-完整规则'), preset('pov', '新版-第一人称完整规则')],
        selectedPromptPresetId: 'normal',
    };
    const result = installScenePlannerPresets(saved, DEFAULTS, 15, { installVersion: 15 });
    assert.equal(result.settings.selectedPromptPresetId, 'normal');
    assert.deepEqual(result.settings.promptPresets.map(item => item.name), ['新版-完整规则', '新版-第一人称完整规则', PHYSICAL_POV_PRESET_NAME, PHYSICAL_STATS_POV_PRESET_NAME]);
    assert.equal(result.installed, false);
    assert.equal(result.changed, true);
});

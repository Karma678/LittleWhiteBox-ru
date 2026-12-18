// Ready styles imported from Sable Images. Kept as ordinary NovelAI params presets:
// existing presets are never replaced, the list only appends the ones still missing.

export const SABLE_NEGATIVE = 'lowres, artistic error, worst quality, bad quality, jpeg artifacts, very displeasing, watermark, logo, signature, text, speech bubble, bad anatomy, bad hands, extra digits, fewer digits, animal ears, flat color, flat shading, plastic skin, airbrushed';

export const SABLE_STYLE_PRESETS = Object.freeze([
    {
        id: 'sable-house-45',
        name: 'House 4.5 (Sable)',
        positivePrefix: '0.8::lart_art1 ::, 1.6::zero_q_0q::, 0.7::etceteraart::, 1.3::dang0_23 ::, 0.9::lesly_oh::, 0.5::sasha_khmel::, -2::multiple images::, intricate details, perfect anatomy, realistic, highres_quality, ultra_detail, sidelighting, volumetric_shadow, chiaroscuro, photorealistic_background, depth_of_field, masterpiece, best quality, very aesthetic, absurdres, highly detailed, sharp focus',
        negativePrefix: SABLE_NEGATIVE,
        params: {
            model: 'nai-diffusion-4-5-full', sampler: 'k_euler_ancestral', scheduler: 'karras',
            steps: 28, scale: 5, width: 1216, height: 832, seed: -1,
            qualityToggle: true, autoSmea: false, ucPreset: 0, cfg_rescale: 0,
            variety_boost: false, sm: false, sm_dyn: false, decrisper: false,
        },
    },
    {
        id: 'sable-house-v5',
        name: 'House V5 (Sable)',
        positivePrefix: '0.85::sasha khmel::, 1.0::en (e898n) ::, 0.4::quilm::, 0.7::lart_art1 ::, 0.7::cuso4 suiwabutu ::, sanbonzakura, 0.5::zero_q_0q ::, muted colors, masterpiece, best quality, highly detailed, absurdres, defined anatomy, very aesthetic, 1.5::cinematic filter::, clean lineart, clean coloring, sharp focus, 0.9::teeniika::, photorealistic, high complexity, depthness',
        negativePrefix: SABLE_NEGATIVE,
        params: {
            model: 'nai-diffusion-5-curated', sampler: 'k_euler_ancestral', scheduler: 'karras',
            steps: 28, scale: 5, width: 1216, height: 832, seed: -1,
            qualityToggle: true, autoSmea: false, ucPreset: 0, cfg_rescale: 0,
            variety_boost: false, sm: false, sm_dyn: false, decrisper: false,
        },
    },
    {
        id: 'sable-pastel-v5',
        name: 'V5 — Пастельная акварель (Sable)',
        positivePrefix: '1.3::artist:kitunegasak::, 0.8::pastel colors::, soft colors, pink theme, 1.2::watercolor (medium)::, soft brush, blotchy, painterly, soft lineart, grey lineart, thin lineart, flat color, simple shading, 1.1::color contrast::, deep colors, dark accents, rich colors, rounded shapes, white skin, black eyes, large eyes, empty eyes, lower eyelashes, expressionless, blurry background, halftone, very aesthetic, masterpiece, best quality, absurdres, year 2025, highres',
        negativePrefix: SABLE_NEGATIVE,
        params: {
            model: 'nai-diffusion-5-curated', sampler: 'k_euler_ancestral', scheduler: 'karras',
            steps: 28, scale: 5, width: 1216, height: 832, seed: -1,
            qualityToggle: true, autoSmea: false, ucPreset: 0, cfg_rescale: 0,
            variety_boost: false, sm: false, sm_dyn: false, decrisper: false,
        },
    },
]);

/** Append only the Sable presets the user does not have yet (same id or same name is left alone). */
export function mergeSableStylePresets(presets, normalize = value => value) {
    const list = Array.isArray(presets) ? presets : [];
    const knownIds = new Set(list.map(preset => preset?.id).filter(Boolean));
    const knownNames = new Set(list.map(preset => String(preset?.name || '').trim()).filter(Boolean));
    const added = [];
    for (const preset of SABLE_STYLE_PRESETS) {
        if (knownIds.has(preset.id) || knownNames.has(preset.name.trim())) continue;
        added.push(normalize({ ...preset, params: { ...preset.params } }, list.length + added.length));
    }
    return [...list, ...added];
}

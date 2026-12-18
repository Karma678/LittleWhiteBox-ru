// What NovelAI's /user/subscription says about the token: plan and Anlas left.
// Pure; the request itself lives in novel-draw.js next to the connection test.

const NAI_TIERS = Object.freeze(['Paper', 'Tablet', 'Scroll', 'Opus']);
export const NOVEL_REFERENCE_COST = 5;

export function normalizeNovelAccount(data) {
    if (!data || typeof data !== 'object' || data.error) return null;
    if (data.tier === undefined || data.tier === null) return null;
    const left = data.trainingStepsLeft || {};
    const anlas = (Number(left.fixedTrainingStepsLeft) || 0) + (Number(left.purchasedTrainingSteps) || 0);
    return {
        tier: Number(data.tier),
        tierName: NAI_TIERS[data.tier] ?? String(data.tier),
        active: data.active === true,
        anlas,
    };
}

export function formatNovelAccountStatus(account) {
    if (!account) return '';
    const active = account.active === false ? ' (не активна)' : '';
    return `Токен принят. План: ${account.tierName}${active}, Anlas: ${account.anlas}. Референс: ${NOVEL_REFERENCE_COST} Anlas за каждый на каждую картинку. Обычный кадр на Opus до 1 МП / 28 шагов — 0 Anlas; иначе и на других планах — по тарифу NovelAI.`;
}

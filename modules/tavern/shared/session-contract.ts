export type TavernContractTier = 'silent-operations' | 'fate-arbitration';

export type TavernContractPermissionKey =
    | 'memoryArchiving'
    | 'cartographyEngine'
    | 'statusPanel'
    | 'actionChecks'
    | 'randomEncounters';

export interface TavernSessionContract {
    memoryArchiving: boolean;
    cartographyEngine: boolean;
    statusPanel: boolean;
    actionChecks: boolean;
    randomEncounters: boolean;
}

export interface TavernContractManagerPromptOptions {
    includeMemory: boolean;
    includeCartography: boolean;
    includeStatus: boolean;
}

export interface TavernContractRuntimeCapability {
    includeMemoryFiles?: boolean;
    includeStructuredStates?: boolean;
    includeStatusStates?: boolean;
    includeActionChecks?: boolean;
    includeRandomEncounters?: boolean;
    automaticManagerWork?: boolean;
    managerPromptMemory?: boolean;
    managerPromptCartography?: boolean;
    managerPromptStatus?: boolean;
}

export interface TavernSessionContractRuntime {
    contract: TavernSessionContract;
    enabledKeys: TavernContractPermissionKey[];
    includeMemoryFiles: boolean;
    includeStructuredStates: boolean;
    includeStatusStates: boolean;
    includeActionChecks: boolean;
    includeRandomEncounters: boolean;
    hasAutomaticManagerWork: boolean;
    managerPromptOptions: TavernContractManagerPromptOptions;
}

export interface TavernContractMandateDefinition {
    key: TavernContractPermissionKey;
    tier: TavernContractTier;
    icon: string;
    title: string;
    summary: string;
    description: string;
}

export const DEFAULT_TAVERN_SESSION_CONTRACT: TavernSessionContract = {
    memoryArchiving: true,
    cartographyEngine: true,
    statusPanel: true,
    actionChecks: true,
    randomEncounters: true,
};

export const TAVERN_SESSION_CONTRACT_KEYS: TavernContractPermissionKey[] = [
    'memoryArchiving',
    'cartographyEngine',
    'statusPanel',
    'actionChecks',
    'randomEncounters',
];

export const TAVERN_CONTRACT_TIER_LABELS: Record<TavernContractTier, string> = {
    'silent-operations': 'Скрытые операции',
    'fate-arbitration': 'Арбитраж судьбы',
};

export const TAVERN_CONTRACT_MANDATES: TavernContractMandateDefinition[] = [
    {
        key: 'memoryArchiving',
        tier: 'silent-operations',
        icon: '📓',
        title: 'Архив памяти',
        summary: '',
        description: 'Разрешить агенту управлять вашей долговременной памятью. Он будет незаметно поддерживать, сжимать и извлекать контекст — чтобы история никогда не забывалась.',
    },
    {
        key: 'cartographyEngine',
        tier: 'silent-operations',
        icon: '🗺️',
        title: 'Движок картографии',
        summary: '',
        description: 'Разрешить агенту создавать, обновлять и отрисовывать пространственные данные, пока вы исследуете мир. По мере развития сюжета регионы, ориентиры и точки интереса будут постепенно появляться на панели приложения.',
    },
    {
        key: 'statusPanel',
        tier: 'silent-operations',
        icon: '📋',
        title: 'Профиль персонажа',
        summary: '',
        description: 'Разрешить агенту вести панель состояния. Атрибуты, состояния, вещи и близость в отношениях будут незаметно записываться и обновляться.',
    },
    {
        key: 'actionChecks',
        tier: 'fate-arbitration',
        icon: '🎲',
        title: 'Проверка действий',
        summary: '',
        description: 'Когда вы берётесь за неопределённое — убедить незнакомца, перелезть через стену, расшифровать руны — решают кости, а не ИИ. Один по-настоящему случайный бросок определяет исход, и история покоряется судьбе.',
    },
    {
        key: 'randomEncounters',
        tier: 'fate-arbitration',
        icon: '⚔️',
        title: 'Случайные встречи',
        summary: '',
        description: 'Разрешить миру преподносить сюрпризы. Время от времени в темноте катится невидимая кость. Когда она останавливается, происходит неожиданное — засада на пути, знамение в небе, письмо, подсунутое под дверь.',
    },
];

export const TAVERN_CONTRACT_RUNTIME_CAPABILITIES: Record<TavernContractPermissionKey, TavernContractRuntimeCapability> = {
    memoryArchiving: {
        includeMemoryFiles: true,
        automaticManagerWork: true,
        managerPromptMemory: true,
    },
    cartographyEngine: {
        includeStructuredStates: true,
        automaticManagerWork: true,
        managerPromptCartography: true,
    },
    statusPanel: {
        includeStatusStates: true,
        automaticManagerWork: true,
        managerPromptStatus: true,
    },
    actionChecks: {
        includeActionChecks: true,
    },
    randomEncounters: {
        includeRandomEncounters: true,
    },
};

export function normalizeTavernSessionContract(value: unknown): TavernSessionContract {
    const source = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
    return {
        memoryArchiving: 'memoryArchiving' in source ? Boolean(source.memoryArchiving) : DEFAULT_TAVERN_SESSION_CONTRACT.memoryArchiving,
        cartographyEngine: 'cartographyEngine' in source ? Boolean(source.cartographyEngine) : DEFAULT_TAVERN_SESSION_CONTRACT.cartographyEngine,
        statusPanel: 'statusPanel' in source ? Boolean(source.statusPanel) : DEFAULT_TAVERN_SESSION_CONTRACT.statusPanel,
        actionChecks: 'actionChecks' in source ? Boolean(source.actionChecks) : DEFAULT_TAVERN_SESSION_CONTRACT.actionChecks,
        randomEncounters: 'randomEncounters' in source ? Boolean(source.randomEncounters) : DEFAULT_TAVERN_SESSION_CONTRACT.randomEncounters,
    };
}

export function hasTavernSessionContractOverride(value: unknown): value is Partial<TavernSessionContract> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {return false;}
    return TAVERN_SESSION_CONTRACT_KEYS.some((key) => Object.prototype.hasOwnProperty.call(value, key));
}

export function mergeTavernSessionContract(
    current: Partial<TavernSessionContract> | null | undefined,
    override: Partial<TavernSessionContract> | null | undefined,
): TavernSessionContract {
    return normalizeTavernSessionContract({
        ...normalizeTavernSessionContract(current),
        ...(hasTavernSessionContractOverride(override) ? override : {}),
    });
}

export function countActiveTavernSessionContract(value: Partial<TavernSessionContract> | null | undefined): number {
    const contract = normalizeTavernSessionContract(value);
    return Object.values(contract).filter(Boolean).length;
}

export function getTavernContractMandateDefinition(key: TavernContractPermissionKey): TavernContractMandateDefinition | undefined {
    return TAVERN_CONTRACT_MANDATES.find((mandate) => mandate.key === key);
}

export function resolveTavernSessionContractRuntime(
    value: Partial<TavernSessionContract> | null | undefined,
): TavernSessionContractRuntime {
    const contract = normalizeTavernSessionContract(value);
    const enabledKeys = TAVERN_SESSION_CONTRACT_KEYS.filter((key) => contract[key]);
    const runtime = enabledKeys.reduce<TavernSessionContractRuntime>((current, key) => {
        const capability = TAVERN_CONTRACT_RUNTIME_CAPABILITIES[key];
        if (!capability) {return current;}
        return {
            ...current,
            includeMemoryFiles: current.includeMemoryFiles || capability.includeMemoryFiles === true,
            includeStructuredStates: current.includeStructuredStates || capability.includeStructuredStates === true,
            includeStatusStates: current.includeStatusStates || capability.includeStatusStates === true,
            includeActionChecks: current.includeActionChecks || capability.includeActionChecks === true,
            includeRandomEncounters: current.includeRandomEncounters || capability.includeRandomEncounters === true,
            hasAutomaticManagerWork: current.hasAutomaticManagerWork || capability.automaticManagerWork === true,
            managerPromptOptions: {
                includeMemory: current.managerPromptOptions.includeMemory || capability.managerPromptMemory === true,
                includeCartography: current.managerPromptOptions.includeCartography || capability.managerPromptCartography === true,
                includeStatus: current.managerPromptOptions.includeStatus || capability.managerPromptStatus === true,
            },
        };
    }, {
        contract,
        enabledKeys,
        includeMemoryFiles: false,
        includeStructuredStates: false,
        includeStatusStates: false,
        includeActionChecks: false,
        includeRandomEncounters: false,
        hasAutomaticManagerWork: false,
        managerPromptOptions: {
            includeMemory: false,
            includeCartography: false,
            includeStatus: false,
        },
    });
    return runtime;
}

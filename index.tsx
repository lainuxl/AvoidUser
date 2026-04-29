import { addContextMenuPatch, NavContextMenuPatchCallback, removeContextMenuPatch } from "@api/ContextMenu";
import { DataStore } from "@api/index";
import { definePluginSettings } from "@api/Settings";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType } from "@utils/types";
import { findByPropsLazy, findStoreLazy } from "@webpack";
import { ChannelStore, FluxDispatcher, Menu, SelectedChannelStore, UserStore } from "@webpack/common";

const logger = new Logger("AvoidUsers");
const STORAGE_KEY = "AvoidUsers_List";
const NAMES_KEY = "AvoidUsers_Names";

const VoiceStateStore = findStoreLazy("VoiceStateStore");
const GuildChannelStore = findStoreLazy("GuildChannelStore");
const VoiceActions = findByPropsLazy("selectVoiceChannel", "disconnect");
const PermissionStore = findStoreLazy("PermissionStore");

const CONNECT = 1n << 20n;
const VIEW_CHANNEL = 1n << 10n;

let avoided = new Set<string>();
let names = new Map<string, string>();
const userChannelCache = new Map<string, string>();
let cooldownUntil = 0;

const translations = {
    ru: {
        languageDesc: "Язык интерфейса плагина",
        modeDesc: "Когда переходить в другой голосовой канал",
        modeMyChannel: "Только если зашёл в мой канал",
        modeAnyChannel: "Если зашёл в любой канал на сервере",
        actionDesc: "Что делать, когда срабатывает условие",
        actionMove: "Перейти в другой голосовой канал",
        actionDisconnect: "Отключиться от голоса",
        targetDesc:
            "Категории, внутри которых искать пустой голосовой канал (по одной паре на строку, формат guildId:categoryId). Можно несколько категорий на один сервер. Если для текущего сервера ничего не задано — берётся первый пустой голосовой канал на сервере.",
        showListDesc: "Показывать текущий список в логах при запуске",
        addUser: "Добавить в список избегаемых",
        removeUser: "Убрать из списка избегаемых",
        manageList: "Список избегаемых пользователей",
    },
    en: {
        languageDesc: "Plugin UI language",
        modeDesc: "When to switch voice channel",
        modeMyChannel: "Only when they join my channel",
        modeAnyChannel: "When they join any channel on the server",
        actionDesc: "Action to take when triggered",
        actionMove: "Move to another voice channel",
        actionDisconnect: "Disconnect from voice",
        targetDesc:
            "Categories to search for an empty voice channel inside (one pair per line, format guildId:categoryId). Multiple categories per guild are allowed. If nothing is set for the current server, the first empty voice channel anywhere on the server is used.",
        showListDesc: "Print the current list to logs on startup",
        addUser: "Add to avoid list",
        removeUser: "Remove from avoid list",
        manageList: "Avoided users list",
    },
} as const;

type LangKey = keyof typeof translations.ru;

function t(key: LangKey): string {
    const lang = (settings?.store?.language as keyof typeof translations) ?? "ru";
    return translations[lang]?.[key] ?? translations.ru[key];
}

const settings = definePluginSettings({
    language: {
        type: OptionType.SELECT,
        get description() { return t("languageDesc"); },
        options: [
            { label: "Русский", value: "ru", default: true },
            { label: "English", value: "en" },
        ],
    },
    mode: {
        type: OptionType.SELECT,
        get description() { return t("modeDesc"); },
        options: [
            { get label() { return t("modeMyChannel"); }, value: "myChannel" },
            { get label() { return t("modeAnyChannel"); }, value: "anyChannel", default: true },
        ],
    },
    action: {
        type: OptionType.SELECT,
        get description() { return t("actionDesc"); },
        options: [
            { get label() { return t("actionMove"); }, value: "move", default: true },
            { get label() { return t("actionDisconnect"); }, value: "disconnect" },
        ],
    },
    targets: {
        type: OptionType.STRING,
        get description() { return t("targetDesc"); },
        default: "",
    },
    showListOnStart: {
        type: OptionType.BOOLEAN,
        get description() { return t("showListDesc"); },
        default: false,
    },
    avoidedList: {
        type: OptionType.STRING,
        get description() { return t("manageList"); },
        default: "",
    },
});

function parseTargetMap(raw: string): Map<string, Set<string>> {
    const map = new Map<string, Set<string>>();
    for (const r of (raw || "").split(/[\n,]/)) {
        const line = r.trim();
        if (!line) continue;
        const [g, c] = line.split(":").map(s => s.trim());
        if (!g || !c) continue;
        let set = map.get(g);
        if (!set) {
            set = new Set();
            map.set(g, set);
        }
        set.add(c);
    }
    return map;
}

async function loadStorage() {
    const stored = await DataStore.get<string[]>(STORAGE_KEY);
    avoided = new Set(stored ?? []);

    const storedNames = await DataStore.get<Record<string, string>>(NAMES_KEY);
    names = new Map(Object.entries(storedNames ?? {}));

    syncListSetting();

    if (settings.store.showListOnStart && avoided.size) {
        logger.info(`Загружено ${avoided.size} избегаемых пользователей: ${formatList()}`);
    }
}

async function saveList() {
    await DataStore.set(STORAGE_KEY, [...avoided]);
    const obj: Record<string, string> = {};
    for (const id of avoided) {
        const n = names.get(id);
        if (n) obj[id] = n;
    }
    await DataStore.set(NAMES_KEY, obj);
    syncListSetting();
}

function formatList(): string {
    return [...avoided]
        .map(id => {
            const name = names.get(id);
            return name ? `${name} (${id})` : id;
        })
        .join(", ");
}

function syncListSetting() {
    const lines = [...avoided].map(id => {
        const n = names.get(id);
        return n ? `${id} — ${n}` : id;
    });
    settings.store.avoidedList = lines.join("\n");
}

async function addAvoided(userId: string, displayName?: string) {
    avoided.add(userId);
    if (displayName) names.set(userId, displayName);
    await saveList();
    logger.info(`Добавлен в список избегаемых: ${displayName ?? userId}`);
}

async function removeAvoided(userId: string) {
    avoided.delete(userId);
    names.delete(userId);
    await saveList();
    logger.info(`Удалён из списка избегаемых: ${userId}`);
}

function getMyVoice(): { guildId: string; channelId: string } | null {
    const me = UserStore.getCurrentUser();
    if (!me) return null;
    const channelId = SelectedChannelStore.getVoiceChannelId();
    if (!channelId) return null;
    const channel = ChannelStore.getChannel(channelId);
    if (!channel?.guild_id) return null;
    return { guildId: channel.guild_id, channelId };
}

function canJoinChannel(channel: any): boolean {
    if (!channel) return false;
    try {
        return PermissionStore.can?.(CONNECT | VIEW_CHANNEL, channel) ?? true;
    } catch {
        return true;
    }
}

function isChannelEmpty(channelId: string): boolean {
    try {
        const states = VoiceStateStore.getVoiceStatesForChannel?.(channelId) ?? {};
        const list = Array.isArray(states) ? states : Object.values(states);
        for (const vs of list as any[]) {
            const uid = vs?.userId ?? vs?.user?.id;
            if (uid) return false;
        }
        return true;
    } catch {
        return false;
    }
}

function findMoveTarget(guildId: string, currentChannelId: string): string | null {
    const categories = parseTargetMap(settings.store.targets).get(guildId);

    try {
        const channels = GuildChannelStore.getChannels(guildId);
        const voiceChannels: any[] = channels?.VOCAL ?? [];

        const pickFrom = (predicate: (ch: any) => boolean): string | null => {
            for (const entry of voiceChannels) {
                const ch = entry?.channel ?? entry;
                if (!ch?.id || ch.id === currentChannelId) continue;
                if (!predicate(ch)) continue;
                if (!canJoinChannel(ch)) continue;
                if (!isChannelEmpty(ch.id)) continue;
                return ch.id as string;
            }
            return null;
        };

        if (categories?.size) {
            return pickFrom(ch => {
                const parent = ch.parent_id ?? ch.parentId;
                return !!parent && categories.has(parent);
            });
        }

        return pickFrom(() => true);
    } catch (e) {
        logger.warn("Не удалось получить список голосовых каналов сервера", e);
    }
    return null;
}

function hasAvoidedIn(states: any[]): boolean {
    const myId = UserStore.getCurrentUser()?.id;
    for (const vs of states) {
        const uid = vs?.userId ?? vs?.user?.id;
        if (!uid || uid === myId) continue;
        if (avoided.has(uid)) return true;
    }
    return false;
}

function escape(guildId: string, currentChannelId: string) {
    const now = Date.now();
    if (now < cooldownUntil) return;
    cooldownUntil = now + 1500;

    if (settings.store.action === "disconnect") {
        try {
            VoiceActions.disconnect();
            logger.info("Отключён от голоса (избегаемый пользователь рядом)");
        } catch (e) {
            logger.error("Не удалось отключиться от голоса", e);
        }
        return;
    }

    const target = findMoveTarget(guildId, currentChannelId);
    if (!target) {
        try {
            VoiceActions.disconnect();
            logger.info("Не нашёл безопасного канала — отключён от голоса");
        } catch (e) {
            logger.error("Не удалось отключиться от голоса", e);
        }
        return;
    }

    try {
        VoiceActions.selectVoiceChannel(target);
        logger.info(`Переход в безопасный канал ${target}`);
    } catch (e) {
        logger.error("Не удалось перейти в другой канал", e);
    }
}

function handleVoiceStates({ voiceStates }: { voiceStates: any[] }) {
    if (!voiceStates?.length || !avoided.size) return;
    const me = UserStore.getCurrentUser();
    if (!me) return;
    const myVoice = getMyVoice();
    if (!myVoice) {
        for (const vs of voiceStates) {
            const uid: string = vs.userId;
            if (vs.channelId) userChannelCache.set(uid, vs.channelId);
            else userChannelCache.delete(uid);
        }
        return;
    }

    const mode = settings.store.mode;

    for (const vs of voiceStates) {
        const userId: string = vs.userId;
        const channelId: string | null = vs.channelId ?? null;

        const prev = userChannelCache.get(userId);
        if (channelId) userChannelCache.set(userId, channelId);
        else userChannelCache.delete(userId);

        if (userId === me.id) continue;
        if (!avoided.has(userId)) continue;
        if (!channelId) continue;
        if (channelId === prev) continue;

        const ch = ChannelStore.getChannel(channelId);
        if (ch?.guild_id !== myVoice.guildId) continue;

        if (mode === "myChannel" && channelId !== myVoice.channelId) continue;

        escape(myVoice.guildId, myVoice.channelId);
        return;
    }
}

function checkOnSelfMove() {
    if (!avoided.size) return;
    const myVoice = getMyVoice();
    if (!myVoice) return;
    const mode = settings.store.mode;

    try {
        if (mode === "myChannel") {
            const states = VoiceStateStore.getVoiceStatesForChannel?.(myVoice.channelId) ?? {};
            const list = Array.isArray(states) ? states : Object.values(states);
            if (hasAvoidedIn(list as any[])) {
                escape(myVoice.guildId, myVoice.channelId);
            }
            return;
        }

        const all = VoiceStateStore.getAllVoiceStates?.();
        const guildStates = all?.[myVoice.guildId];
        if (!guildStates) return;
        for (const uid of Object.keys(guildStates)) {
            if (avoided.has(uid)) {
                escape(myVoice.guildId, myVoice.channelId);
                return;
            }
        }
    } catch (e) {
        logger.warn("Ошибка при проверке голосового состояния", e);
    }
}

const userContext: NavContextMenuPatchCallback = (children, props: any) => {
    const user = props?.user;
    if (!user) return;
    if (user.id === UserStore.getCurrentUser()?.id) return;

    const isAvoided = avoided.has(user.id);
    const displayName = user.globalName || user.username || user.id;

    children.push(
        <Menu.MenuGroup>
            <Menu.MenuItem
                key="vc-avoidusers-toggle"
                id="vc-avoidusers-toggle"
                label={isAvoided ? t("removeUser") : t("addUser")}
                color={isAvoided ? "danger" : undefined}
                action={async () => {
                    if (isAvoided) await removeAvoided(user.id);
                    else await addAvoided(user.id, displayName);
                }}
            />
        </Menu.MenuGroup>,
    );
};

export default definePlugin({
    name: "AvoidUsers",
    description:
        "Список пользователей, которых вы хотите избегать. Добавляйте по ПКМ. Когда такой пользователь заходит в голосовой канал — вы автоматически переходите в другой голосовой канал на этом же сервере (или отключаетесь). Список сохраняется между перезапусками.",
    authors: [{ name: "fx", id: 0n }],
    settings,

    async start() {
        await loadStorage();

        try {
            const all = VoiceStateStore.getAllVoiceStates?.();
            if (all) {
                for (const guildId of Object.keys(all)) {
                    for (const uid of Object.keys(all[guildId])) {
                        const ch = all[guildId][uid]?.channelId;
                        if (ch) userChannelCache.set(uid, ch);
                    }
                }
            }
        } catch (e) {
            logger.warn("Не удалось предзаполнить кеш голосовых состояний", e);
        }

        checkOnSelfMove();

        FluxDispatcher.subscribe("VOICE_STATE_UPDATES", handleVoiceStates);
        addContextMenuPatch("user-context", userContext);
        addContextMenuPatch("guild-context", userContext);
    },

    stop() {
        FluxDispatcher.unsubscribe("VOICE_STATE_UPDATES", handleVoiceStates);
        removeContextMenuPatch("user-context", userContext);
        removeContextMenuPatch("guild-context", userContext);
        userChannelCache.clear();
    },
});

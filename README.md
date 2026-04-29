# AvoidUsers

A Vencord userplugin that lets you build a personal **avoid list** of Discord users. The moment any of them joins a voice channel on the server you're currently sitting in voice on, you're automatically moved to another voice channel (or disconnected).

Vencord-плагин, который ведёт твой персональный **список избегаемых** пользователей. Как только кто-то из них заходит в голосовой канал на сервере, где ты сейчас в войсе — ты автоматически переходишь в другой голосовой канал (или отключаешься).

---

## What it does / Что делает

#### EN
- **Right-click any user** → "Add to avoid list" / "Remove from avoid list".
- When an avoided user joins voice on the server you're currently connected to, the plugin **moves you to an empty voice channel** on that same server.
- If no empty channel is available — **disconnects** you from voice instead.
- The avoid list is **persistent** — it survives Discord restarts (stored in Vencord's `DataStore`).
- Two trigger modes: **any voice channel** on the server (default) or **only your channel**.
- Two reactions: **move** to another channel (default) or just **disconnect**.
- Optional **target categories** per server — only consider voice channels under those categories when picking where to escape to.
- Fully **client-side** — no server permissions, no one else sees anything.

#### RU
- **ПКМ по пользователю** → «Добавить в список избегаемых» / «Убрать из списка избегаемых».
- Когда избегаемый заходит в войс на сервере, где ты сейчас в голосе, плагин **переводит тебя в пустой голосовой канал** на этом же сервере.
- Если пустых каналов нет — **отключает** от голоса.
- Список **сохраняется** между перезапусками Discord (в `DataStore` Vencord).
- Два режима срабатывания: **любой голосовой канал** на сервере (по умолчанию) или **только мой канал**.
- Два варианта действия: **переход** в другой канал (по умолчанию) или просто **отключение**.
- Опциональные **целевые категории** для каждого сервера — пустой войс будет искаться только в указанных категориях.
- Работает **полностью на клиенте** — права на сервере не нужны, никто ничего не видит.

---

## Installation / Установка

#### EN
This is a Vencord **userplugin**. You need a custom Vencord build with userplugins enabled.

1. Clone Vencord and place this folder under `src/userplugins/AvoidUsers/`.
2. Build & install Vencord with `pnpm install && pnpm build && pnpm inject`.
3. Restart Discord, open Vencord settings → Plugins, enable **AvoidUsers**.

Full custom plugin guide: <https://docs.vencord.dev/installing/custom-plugins/>

#### RU
Это Vencord **userplugin**. Нужна кастомная сборка Vencord с включённой поддержкой userplugins.

1. Склонируй Vencord и положи папку плагина в `src/userplugins/AvoidUsers/`.
2. Собери и установи Vencord: `pnpm install && pnpm build && pnpm inject`.
3. Перезапусти Discord, открой настройки Vencord → Plugins, включи **AvoidUsers**.

Полный гайд по кастомным плагинам: <https://docs.vencord.dev/installing/custom-plugins/>

#### Folder layout / Структура папки
```
Vencord/
└── src/
    └── userplugins/
        └── AvoidUsers/
            ├── index.tsx
            └── README.md
```

#### Build commands / Команды сборки
```bash
git clone https://github.com/Vendicated/Vencord
cd Vencord
# put AvoidUsers into src/userplugins/
pnpm install
pnpm build
pnpm inject
```

---

## Usage / Использование

#### EN
1. Right-click any user (member list, message author, voice channel member, profile, etc.).
2. Click **"Add to avoid list"**.
3. Done. Now whenever this user joins a voice channel on the server you're connected to, you'll be moved away.

To remove someone — right-click them again and pick **"Remove from avoid list"**.

#### RU
1. Правый клик по любому пользователю (список участников, автор сообщения, юзер в войсе, профиль и т.д.).
2. Нажми **«Добавить в список избегаемых»**.
3. Готово. Теперь когда этот юзер зайдёт в войс на сервере, где ты в голосе — тебя автоматически уведёт.

Чтобы убрать кого-то — правый клик и **«Убрать из списка избегаемых»**.

---

## Configuration / Настройка

#### EN
Open Vencord → Plugins → AvoidUsers settings.

| Setting | Description |
|---|---|
| **Language** | UI language for context menus and setting descriptions (RU / EN). |
| **Mode** | When to switch: `When they join any channel on the server` (default) or `Only when they join my channel`. |
| **Action** | What to do: `Move to another voice channel` (default) or `Disconnect from voice`. |
| **Target categories** | Optional list of `guildId:categoryId` (one per line, multiple categories per guild allowed). For listed servers — pick the first empty voice channel **inside any of these categories**. For unlisted ones — first empty voice channel anywhere on the server. |
| **Show list on startup** | Print the loaded avoid list to the dev console on plugin start. |
| **Avoided users list** | Read-only view of the current list (auto-updated when you add/remove via right-click). |

#### RU
Vencord → Plugins → AvoidUsers → шестерёнка.

| Настройка | Описание |
|---|---|
| **Язык** | Язык интерфейса плагина (контекст-меню и описания настроек). RU / EN. |
| **Режим** | Когда срабатывать: `Если зашёл в любой канал на сервере` (по умолчанию) или `Только если зашёл в мой канал`. |
| **Действие** | Что делать: `Перейти в другой голосовой канал` (по умолчанию) или `Отключиться от голоса`. |
| **Целевые категории** | Опционально: `guildId:categoryId` по строкам (можно несколько категорий на сервер). Для указанных серверов — берётся первый пустой голосовой **внутри одной из этих категорий**. Для остальных — первый пустой голосовой на сервере. |
| **Показывать список при запуске** | Выводить загруженный список в dev-консоль при старте плагина. |
| **Список избегаемых** | Только для просмотра — текущий список (обновляется автоматически при добавлении/удалении через ПКМ). |

#### Example targets / Пример целевых категорий
```
123456789012345678:1396943688642592890
123456789012345678:1396943700000000000
987654321098765432:222222222222222222
```
Server `123…` has two configured categories — the plugin picks the first empty voice channel inside either of them. Server `987…` has one category. На остальных серверах берётся любой пустой голосовой.

---

## Behavior details / Детали поведения

#### EN
- **Trigger:** the plugin reacts only when the avoided user **changes voice channel** (joins or moves), not on mic/video toggles. Mode `myChannel` only fires if they enter exactly your channel; mode `anyChannel` fires for any voice channel on your server.
- **Target selection:**
  1. If one or more `guildId:categoryId` rows are set for the current server — only voice channels whose `parent_id` is one of those categories are considered. The plugin takes the first one that is **completely empty** and joinable (CONNECT + VIEW_CHANNEL).
  2. If no categories are configured for this server — the first empty joinable voice channel anywhere on the server.
  3. If nothing matches — disconnect from voice.
- **Cooldown:** there's a 1.5s debounce so multiple voice events in a row don't bounce you between channels.
- **On plugin start:** if you're already in voice and an avoided user is already on the server (or in your channel, depending on mode), the plugin triggers immediately.
- **You leave voice:** if you're not in any voice channel, the plugin does nothing — it only acts while you're connected.

#### RU
- **Триггер:** плагин реагирует только на **смену голосового канала** избегаемым (заход / переход), а не на переключение микро/видео. Режим `myChannel` срабатывает только если он зашёл именно в твой канал; режим `anyChannel` — на любой войс твоего сервера.
- **Выбор канала:**
  1. Если для текущего сервера в **Целевых категориях** задана одна или несколько строк `guildId:categoryId` — рассматриваются только голосовые каналы, чей `parent_id` равен одной из этих категорий. Берётся первый **полностью пустой** и куда можно зайти (CONNECT + VIEW_CHANNEL).
  2. Если для сервера ничего не задано — первый пустой голосовой канал на сервере.
  3. Если ничего не подошло — отключение от голоса.
- **Кулдаун:** 1.5 с между переходами, чтобы не прыгать между каналами при пачке событий.
- **При запуске плагина:** если ты уже в голосе и избегаемый уже сидит на сервере (или в твоём канале — зависит от режима), плагин сработает сразу.
- **Если ты не в войсе:** плагин ничего не делает. Реагирует только пока ты подключен к голосу.

---

## Privacy / Приватность

#### EN
- The avoid list is **stored locally** in Vencord's `DataStore` (IndexedDB). It never leaves your machine.
- Display names of added users are saved alongside their IDs purely so the settings list is readable.
- Other users and Discord's servers cannot tell that you've added someone — there's no API call, only your client switches channels.

#### RU
- Список избегаемых **хранится локально** в `DataStore` Vencord (IndexedDB). Никуда не уходит.
- Имена сохраняются рядом с ID просто чтобы список в настройках был читаемым.
- Другие пользователи и сервера Discord не могут узнать, что ты кого-то добавил — никаких API-запросов, переходит только твой клиент.

---

## How it works / Как работает

#### EN
- Subscribes to `VOICE_STATE_UPDATES` via `FluxDispatcher` and tracks each user's previous voice channel to detect real channel changes.
- Your current voice channel is read from `SelectedChannelStore.getVoiceChannelId()` and `ChannelStore.getChannel(...)` to find the guild.
- Voice channel list comes from `GuildChannelStore.getChannels(guildId).VOCAL`. Emptiness is checked via `VoiceStateStore.getVoiceStatesForChannel(channelId)`.
- Permissions are checked via `PermissionStore.can(CONNECT | VIEW_CHANNEL, channel)`.
- Channel switch is performed by `selectVoiceChannel(channelId)`; disconnect by `disconnect()` from the voice actions module.
- Persistent state (IDs + display names) is stored in Vencord `DataStore` keys `AvoidUsers_List` and `AvoidUsers_Names`.

#### RU
- Подписка на `VOICE_STATE_UPDATES` через `FluxDispatcher`, для каждого юзера запоминается предыдущий канал — чтобы ловить именно смену канала, а не лишние события.
- Текущий голосовой канал читается из `SelectedChannelStore.getVoiceChannelId()` и `ChannelStore.getChannel(...)` для определения сервера.
- Список голосовых каналов — `GuildChannelStore.getChannels(guildId).VOCAL`. Пустой ли канал — проверяется через `VoiceStateStore.getVoiceStatesForChannel(channelId)`.
- Права проверяются через `PermissionStore.can(CONNECT | VIEW_CHANNEL, channel)`.
- Переход выполняется `selectVoiceChannel(channelId)`, отключение — `disconnect()` из модуля войс-экшенов.
- Персистентное состояние (ID + имена) хранится в `DataStore` Vencord под ключами `AvoidUsers_List` и `AvoidUsers_Names`.

---

## No permissions required / Права на сервере не нужны

#### EN
Everything happens on your client. No nitro, no admin, no nothing.

| Feature | Server permission needed |
|---|---|
| Add / remove from avoid list | None |
| Detecting an avoided user joining voice | None (Discord already broadcasts voice states) |
| Moving yourself to another channel | Only `Connect` + `View Channel` on the target |
| Disconnect | None |
| Persistence | None |

#### RU
Всё происходит у тебя на клиенте. Ни нитро, ни админки, ничего.

| Фича | Право на сервере |
|---|---|
| Добавить / убрать из списка | Не нужно |
| Заметить заход избегаемого в войс | Не нужно (Discord и так рассылает войс-стейты) |
| Перейти в другой канал | Только `Connect` + `View Channel` в целевом |
| Отключиться от голоса | Не нужно |
| Сохранение списка | Не нужно |

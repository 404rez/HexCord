// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Kernixcord / AutoTranslateTC by feelslove. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const phrases: Record<string, string[]> = {
    "Search plugins and commands": ["Buscar plugins y comandos", "Искать плагины и команды", "搜索插件和命令"],
    "Search plugins": ["Buscar plugins", "Искать плагины", "搜索插件"],
    "Search names or projects": ["Buscar nombres o proyectos", "Искать названия или проекты", "搜索名称或项目"],
    "Search catalog": ["Buscar en el catálogo", "Поиск по каталогу", "搜索目录"],
    "Search types": ["Buscar tipos", "Искать типы", "搜索类型"],
    "Search tags": ["Buscar etiquetas", "Искать метки", "搜索标签"],
    "Filter by status": ["Filtrar por estado", "Фильтр по статусу", "按状态筛选"],
    "Filter by tags": ["Filtrar por etiquetas", "Фильтр по меткам", "按标签筛选"],
    "Filter by source or behavior": ["Filtrar por origen o función", "Фильтр по источнику или функции", "按来源或功能筛选"],
    "No matches": ["Sin resultados", "Ничего не найдено", "无匹配项"],
    "Previous": ["Anterior", "Назад", "上一页"],
    "Next": ["Siguiente", "Далее", "下一页"],
    "All": ["Todos", "Все", "全部"],
    "All types": ["Todos los tipos", "Все типы", "所有类型"],
    "Enabled": ["Activos", "Включённые", "已启用"],
    "Disabled": ["Inactivos", "Выключенные", "已禁用"],
    "Favorites": ["Favoritos", "Избранное", "收藏"],
    "Built-in": ["Integrados", "Встроенные", "内置"],
    "Copy": ["Copiar", "Копирование", "复制"],
    "Chat": ["Chat", "Чат", "聊天"],
    "Local": ["Local", "Локальные", "本地"],
    "Style": ["Estilo", "Оформление", "样式"],
    "Sends": ["Envíos", "Отправка", "发送"],
    "Patch": ["Parche", "Патч", "补丁"],
    "Reset filters": ["Restablecer filtros", "Сбросить фильтры", "重置筛选"],
    "Compact view": ["Vista compacta", "Компактный вид", "紧凑视图"],
    "Back to plugins": ["Volver a plugins", "Вернуться к плагинам", "返回插件"],
    "Library and chat controls": ["Biblioteca y chat", "Библиотека и чат", "插件库和聊天控制"],
    "Library accent": ["Color de la biblioteca", "Цвет библиотеки", "插件库强调色"]
};

const settings = definePluginSettings({
    language: { type: OptionType.SELECT, description: "Language for library controls.", options: [
        { label: "Español", value: 0, default: true }, { label: "Русский", value: 1 }, { label: "中文", value: 2 }
    ], onChange: () => { if (observer) { restore(); translate(); } } }
});

let observer: MutationObserver | undefined;
const originals = new Map<Node, [string, string]>();
function translate() {
    const lang = settings.store.language;
    for (const node of originals.keys()) if (!(node instanceof Attr ? node.ownerElement?.isConnected : node.isConnected)) originals.delete(node);
    const apply = (node: Node) => {
        const original = node.nodeValue;
        if (!original || !Object.hasOwn(phrases, original)) return;
        const translated = phrases[original][lang];
        if (!translated || translated === original) return;
        originals.set(node, [original, translated]);
        node.nodeValue = translated;
    };
    document.querySelectorAll(".pd-shell :is(.pd-tools input,.pd-popup input,.pd-trigger,.pd-trigger span,.pd-choice,.pd-sub button,.pd-options summary,.pd-preferences>span,.pd-catalog-link,.pd-popup .pd-hint)").forEach(el => {
        for (const node of el.childNodes) if (node.nodeType === Node.TEXT_NODE) apply(node);
        for (const attr of ["aria-label", "placeholder"]) {
            const node = el.getAttributeNode(attr);
            if (node) apply(node);
        }
    });
}
function restore() {
    for (const [node, [original, translated]] of originals) if (node.nodeValue === translated) node.nodeValue = original;
    originals.clear();
}

export default definePlugin({
    name: "AutoTranslateTC",
    description: "Translate HexCord library controls and search labels into Spanish, Russian or Chinese.",
    authors: [{ name: "feelslove", id: 0n }],
    tags: ["Accessibility", "Utility"],
    settings,
    start() {
        translate();
        observer = new MutationObserver(records => {
            if (records.some(r => r.target.parentElement?.closest(".pd-shell") ||
                Array.from(r.addedNodes).some(node => node instanceof Element && (node.matches(".pd-shell") || node.querySelector(".pd-shell")))))
                translate();
        });
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    },
    stop() { observer?.disconnect(); observer = undefined; restore(); }
});

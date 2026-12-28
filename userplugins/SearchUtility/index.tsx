// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / SearchUtility by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, RequiredMessageOption, sendBotMessage } from "@api/Commands";
import { Menu } from "@webpack/common";

const engines = {
    DuckDuckGo: "https://duckduckgo.com/?q=",
    Google: "https://www.google.com/search?q=",
    Bing: "https://www.bing.com/search?q=",
    Wikipedia: "https://en.wikipedia.org/wiki/Special:Search?search=",
    YouTube: "https://www.youtube.com/results?search_query="
};
const choices = Object.keys(engines);
const settings = definePluginSettings({
    engine: { type: OptionType.SELECT, description: "Default web search engine.",
        options: choices.map(value => ({ label: value, value, default: value === "DuckDuckGo" })) }
});
function open(engine: string, query: string) {
    if (!query.trim() || !Object.hasOwn(engines, engine)) return;
    window.open(engines[engine as keyof typeof engines] + encodeURIComponent(query), "_blank", "noopener,noreferrer");
}

export default definePlugin({
    name: "SearchUtility",
    description: "Open web searches from selected message text or /websearch with a choice of engines.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Commands", "Utility"],
    settings,
    dependencies: ["CommandsAPI"],
    commands: [{
        name: "websearch",
        description: "Open a browser search using the selected provider.",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [RequiredMessageOption, {
            name: "engine", description: "Provider", type: ApplicationCommandOptionType.STRING,
            choices: choices.map(name => ({ name, label: name, value: name }))
        }],
        execute(opts) { open(findOption(opts, "engine", settings.store.engine), findOption(opts, "message", "")); }
    }],
    contextMenus: {
        message(children) {
            const text = window.getSelection()?.toString().trim();
            if (!text) return;
            children.push(<Menu.MenuItem id="hc-search-web" label="Search selected text">
                {choices.map(engine => <Menu.MenuItem key={engine} id={"hc-search-" + engine} label={engine}
                    action={() => open(engine, text)} />)}
            </Menu.MenuItem>);
        }
    }
});

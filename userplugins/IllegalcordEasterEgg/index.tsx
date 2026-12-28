// HexCord adaptation of Illegalcord · src/illegalcordplugins/illegalcordEasterEgg/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings=definePluginSettings({
    jokes:{type:OptionType.STRING,default:"",description:"Additional loading lines separated by |"},
    customOnly:{type:OptionType.BOOLEAN,default:false,description:"Only display your custom lines when supplied"}
});

export default definePlugin({
    name: "IllegalcordEasterEgg",
    description: "Rotate custom loading screen jokes with optional additions of your own.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    patches:[{find:"#{intl::LOADING_DID_YOU_KNOW}",replacement:[
        {match:/(?<=_loadingText=\(function\(\)\{)/,replace:"return $self.getQuote();"},
        {match:/(?<=_eventLoadingText=\(function\(\)\{)/,replace:"return $self.getQuote();",noWarn:true}
    ]}],
    getQuote(){
        const list=settings.store.jokes.split("|").map(s=>s.trim().slice(0,160)).filter(Boolean);
        if(!list.length || !settings.store.customOnly) list.push("Untangling the last headphone cable…","Counting the threads in the HexCord star…","Looking for the tab that is playing audio…");
        return list[Math.floor(Math.random()*list.length)];
    }
});

// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Kernixcord / WordBomb by feelslove. Copyright 2024–2026 Vendicated and contributors.
import type { RenderModalProps } from "@vencord/discord-types";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Button } from "@components/Button";
import { closeModal, Modal, openModal, TextInput, useState } from "@webpack/common";

const settings = definePluginSettings({
    words: { type: OptionType.STRING, description: "Additional words separated by spaces or commas.", default: "" }
});
const bank = "adventure airplane alphabet anchor animal apple apartment avenue banana bargain beach bicycle bridge bright butter camera candle castle celebration challenge chance chapter charity chocolate city clock cloud coffee computer conversation country crowd dance danger dark diamond dictionary dinner dragon dream driver eagle early earth education elephant energy engine evening example family feather festival flower forest friend future game garden glass government grass guitar happiness history holiday hospital house island jacket journey judge jungle keyboard kitchen knowledge lamp language library light machine magic market mountain music nation nature night ocean office orange paper party picture planet popular practice question quick quiet rabbit rain rainbow random river road rocket school science screen season secret silver snow space spring star station stone story summer sunshine table telephone theater thought tomorrow train travel umbrella universe valley village violin water winter world yellow zebra soleil pomme banane ordinateur clavier souris ecran chaise fenetre voiture avion bateau velo moto".split(" ");
const key = "hc-word-practice";
const used = new Set<string>();

export function candidates(text: string) {
    const letters = new Set([...used].join(""));
    const score = (word: string) => new Set([...word].filter(letter => !letters.has(letter))).size;
    const words = new Set([...bank, ...settings.store.words.toLowerCase().split(/[\s,]+/)]);
    return [...words].filter(word => word && word.includes(text.toLowerCase()) && !used.has(word))
        .sort((a, b) => score(b) - score(a) || a.localeCompare(b)).slice(0, 15);
}

function show() {
    function Panel({ props }: { props: RenderModalProps; }) {
        const [query, change] = useState("");
        const [, refresh] = useState(0);
        const remaining = [..."abcdefghijklmnopqrstuvwxyz"].filter(letter => ![...used].join("").includes(letter));
        return <Modal {...props} title="WordBomb practice" size="sm">
            <TextInput autoFocus aria-label="Syllable" value={query} onChange={change} placeholder="Enter a syllable" />
            <p style={{ color: "var(--text-normal)", marginBlock: 12 }}>Unused letters · {remaining.join(" ") || "Complete!"}</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {candidates(query).map(word => <Button key={word} variant="secondary" onClick={() => {
                    used.add(word); refresh(n => n + 1);
                }}>{word}</Button>)}
            </div>
            <Button onClick={() => { used.clear(); refresh(n => n + 1); }}>Reset round</Button>
        </Modal>;
    }
    openModal(props => <Panel props={props} />, { modalKey: key });
}

export default definePlugin({
    name: "WordBomb",
    description: "Track used letters and search a word bank by syllable for WordBomb practice.",
    authors: [{ name: "feelslove", id: 0n }],
    tags: ["Fun", "Utility"],
    settings,
    toolboxActions: { "WordBomb practice": show },
    settingsAboutComponent: () => <Button onClick={show}>Open practice</Button>,
    stop() { used.clear(); closeModal(key); }
});

/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Kittycord KittyPet.
import definePlugin, { OptionType } from "@utils/types";
import { UserStore } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    pet: { type: OptionType.SELECT, description: "Companion", options: [
        { label: "Cat", value: "🐈", default: true }, { label: "Dog", value: "🐕" }, { label: "Fox", value: "🦊" },
        { label: "Penguin", value: "🐧" }, { label: "Bunny", value: "🐇" }, { label: "Ghost", value: "👻" }
    ], onChange: render },
    name: { type: OptionType.STRING, default: "Bean", description: "Pet name", onChange: render },
    points: { type: OptionType.CUSTOM, default: {} as Record<string, number> },
    size: { type: OptionType.SLIDER, markers: [22, 30, 36, 42], default: 30, description: "Size", onChange: render },
    roam: { type: OptionType.BOOLEAN, default: true, description: "Walk along the lower edge when motion is allowed", onChange: render },
    accessory: { type: OptionType.BOOLEAN, description: "Show a star at level 2 and a crown at level 5", default: true, onChange: render }
});
let pet: HTMLButtonElement | undefined, timer: ReturnType<typeof setInterval> | undefined;
let last = 0, reaction = "";
function render() {
    if (!pet) return;
    const s = settings.store;
    const level = Math.floor((s.points[s.pet] ?? 0) / 5) + 1;
    const mood = Date.now() - last < 4000 ? reaction : Date.now() - last > 90000 ? "💤" : "";
    const hat = s.accessory && level >= 2 ? level >= 5 ? "👑" : "⭐" : "";
    pet.title = s.name.slice(0, 40) + " · Level " + level;
    pet.setAttribute("aria-label", "Pet " + pet.title);
    pet.textContent = s.pet + (mood || hat || "");
    pet.style.fontSize = s.size + "px";
}
function walk() {
    if (!pet) return;
    render();
    if (pet.matches(":hover,:focus") || !settings.store.roam || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    pet.style.left = 5 + Math.random() * 76 + "vw";
}
function react(text: string) { last = Date.now(); reaction = text; render(); }

export default definePlugin({
    name: "KittyPet",
    description: "Adopt a wandering desktop companion inside Discord. Pet it to level up and unlock accessories.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() {
        last = Date.now();
        pet ??= document.createElement("button");
        pet.style.cssText = "position:fixed;left:8vw;bottom:8px;z-index:10;line-height:1.1;transition:left 3s ease-in-out";
        pet.onclick = () => {
            const { pet: id, points } = settings.store;
            settings.store.points = { ...points, [id]: (points[id] ?? 0) + 1 };
            react("💕");
        };
        document.body.append(pet);
        render();
        timer ??= setInterval(walk, 5000);
    },
    flux: { MESSAGE_CREATE({ message }) {
        const id = UserStore.getCurrentUser()?.id;
        if (id && message?.mentions?.some(m => (typeof m === "string" ? m : m.id) === id)) react("❗");
    } },
    stop() { clearInterval(timer); timer = undefined; pet?.remove(); pet = undefined; reaction = ""; }
});

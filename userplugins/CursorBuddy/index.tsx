/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord CursorBuddy.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";

const settings = definePluginSettings({
    pet: { type: OptionType.SELECT, description: "Companion", options: [
        { label: "Cat", value: "🐈", default: true }, { label: "Horse", value: "🐎" }, { label: "Dog", value: "🐕" }
    ] },
    size: { type: OptionType.SLIDER, markers: [14, 18, 24, 32, 40], default: 24, description: "Size in pixels" },
    speed: { type: OptionType.SLIDER, markers: [1, 2, 3, 4, 5], default: 3, description: "Follow speed" }
});
let pet: HTMLElement | undefined;
function move(e: PointerEvent) {
    if (!pet || e.pointerType === "touch") return;
    pet.textContent = settings.store.pet;
    pet.style.fontSize = settings.store.size + "px";
    pet.style.transition = matchMedia("(prefers-reduced-motion: reduce)").matches ? "none" :
        "transform " + (650 - 100 * settings.store.speed) + "ms ease-out";
    pet.style.transform = "translate(" + (e.clientX + 15) + "px," + (e.clientY + 10) + "px)";
    pet.hidden = false;
}
function hide() { if (pet) pet.hidden = true; }
export default definePlugin({
    name: "CursorBuddy",
    description: "Follow the pointer with a small animal companion. Choose its size, speed and character.",
    authors: [{ name: "Ven, adryd, nexpid and ZcraftElite", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() {
        pet ??= document.createElement("span");
        pet.setAttribute("aria-hidden", "true");
        pet.style.cssText = "position:fixed;left:0;top:0;z-index:2147483646;pointer-events:none;user-select:none";
        document.body.append(pet);
        document.addEventListener("pointermove", move);
        document.documentElement.addEventListener("pointerleave", hide);
        window.addEventListener("blur", hide);
    },
    stop() {
        document.removeEventListener("pointermove", move);
        document.documentElement.removeEventListener("pointerleave", hide);
        window.removeEventListener("blur", hide);
        pet?.remove();
        pet = undefined;
    }
});

/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
export function codes(text: string) {
    return [...new Set(Array.from(text.matchAll(/(?:^|[\s<(])(?:https?:\/\/)?(?:discord\.gg\/|(?:www\.)?discord(?:app)?\.com\/invite\/)([\w-]{2,64})/gi), m => m[1]))].slice(0, 5);
}

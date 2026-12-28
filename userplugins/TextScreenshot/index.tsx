// HexCord adaptation of OpenCord · src/testcordplugins/textScreenshot/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import { DraftType, SelectedChannelStore, UploadHandler, UserStore } from "@webpack/common";
let generation = 0;
async function draw(text: string) {
    const current = UserStore.getCurrentUser();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    ctx.font = "26px sans-serif";
    const lines: string[] = [];
    let line = "";
    for (const letter of text) {
        if (letter === "\n" || ctx.measureText(line + letter).width > 860) {
            lines.push(line);
            line = "";
        }
        if (letter !== "\n") line += letter;
    }
    lines.push(line);
    if (lines.length > 32) throw Error();
    canvas.width = 1024;
    canvas.height = 140 + 38 * lines.length;
    ctx.fillStyle = "#1c1d21";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = current.getAvatarURL(undefined,128);
    await img.decode().catch(() => undefined);
    if (img.naturalWidth) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(60,66,36,0,Math.PI*2);
        ctx.clip();
        ctx.drawImage(img,24,30,72,72);
        ctx.restore();
    }
    ctx.font = "bold 28px sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(current.globalName || current.username, 120, 56, 860);
    ctx.font = "26px sans-serif";
    ctx.fillStyle = "#e3e5e8";
    lines.forEach((v,i) => ctx.fillText(v,120,105+i*38));
    ctx.font = "20px sans-serif";
    ctx.fillStyle = "#bcc0c9";
    ctx.fillText("HexCord · Text card",120,canvas.height-24);
    return new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
}

export default definePlugin({
    name: "TextScreenshot",
    description: "Render text with your display name and avatar as a PNG card and open the upload preview with /txtss.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Commands"],
    dependencies: ["CommandsAPI"],
    stop() { generation++; },
    commands: [{
        name: "txtss",
        description: "Make a text card for upload",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [{ name: "text", type: ApplicationCommandOptionType.STRING, required: true, description: "Text to render" }],
        async execute(opts, ctx) {
            const job = ++generation;
            const owner = UserStore.getCurrentUser()?.id;
            try {
                const text = findOption(opts, "text", "").trim();
                if (!text || text.length > 1500) throw Error();
                const data = await draw(text);
                if (!data) throw Error();
                if (job === generation && SelectedChannelStore.getChannelId() === ctx.channel.id && UserStore.getCurrentUser()?.id === owner)
                    UploadHandler.promptToUpload([new File([data], "text-card.png", { type: "image/png" })], ctx.channel, DraftType.ChannelMessage);
            } catch { sendBotMessage(ctx.channel.id, { content: "Could not render the card. Use 1–1500 characters and up to 32 lines." }); }
        }
    }]
});

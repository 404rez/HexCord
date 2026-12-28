// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Equicord / MoreCommands by Arjix, amy, Samu, zyqunix, ShadyGoat, thororen, Korbo, nyx, Samwich, Fafa, JacobTm and voidbbg. Copyright 2024–2026 Vendicated and contributors.
import { ApplicationCommandInputType, findOption, RequiredMessageOption, sendBotMessage, VencordCommand } from "@api/Commands";
import definePlugin from "@utils/types";

function local(name: string, description: string, result: (input: string) => string): VencordCommand {
    return {
        name, description,
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: name === "flipcoin" ? [] : [RequiredMessageOption],
        execute(opts, ctx) {
            const input = findOption(opts, "message", "").trim();
            sendBotMessage(ctx.channel.id, { content: result(input).slice(0, 1800) });
        }
    };
}

function choose(items: string[]) {
    return items[Math.floor(Math.random() * items.length)];
}

function between(low: number, high: number) {
    if (!Number.isSafeInteger(low) || !Number.isSafeInteger(high) || low > high || high - low > 1_000_000_000)
        return "Use ascending integers with a span up to one billion.";
    return String(low + Math.floor(Math.random() * (high - low + 1)));
}

export default definePlugin({
    name: "MoreCommands",
    description: "Use /choose, /rolldice, /flipcoin, /ask and /randomnumber for local results.",
    authors: [{ name: "Arjix, amy, Samu, zyqunix, ShadyGoat, thororen, Korbo, nyx, Samwich, Fafa, JacobTm and voidbbg", id: 0n }],
    tags: ["Commands", "Fun"],
    dependencies: ["CommandsAPI"],
    commands: [
        local("choose", "Choose one comma-separated option.", input => {
            const choices = input.split(",").map(s => s.trim()).filter(Boolean);
            return choices.length > 1 ? choose(choices) : "Give at least two choices.";
        }),
        local("rolldice", "Roll a die with the given number of sides.", input => between(1, Number(input))),
        local("flipcoin", "Flip a coin.", () => choose(["Heads", "Tails"])),
        local("ask", "Give a random answer to a yes-or-no question.", () => choose(["Yes", "No", "Maybe", "Ask again later"])),
        local("randomnumber", "Pick an integer between two space-separated bounds.", input => {
            const args = input.split(/\s+/).map(Number);
            return args.length === 2 ? between(args[0], args[1]) : "Give two numbers.";
        })
    ]
});

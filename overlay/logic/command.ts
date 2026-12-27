// SPDX-License-Identifier: GPL-3.0-or-later
import { ApplicationCommandInputType, findOption, RequiredMessageOption, sendBotMessage, VencordCommand } from "@api/Commands";

import { runTransform } from "./tools";

export function makeCommand(key: string, name: string, description: string, local: boolean): VencordCommand {
    return {
        inputType: local ? ApplicationCommandInputType.BUILT_IN : ApplicationCommandInputType.BUILT_IN_TEXT,
        name, description, options: [RequiredMessageOption],
        execute(args, ctx) {
            const show = (text: string): void => {
                // Strip control characters and bidi overrides from local tool output.
                // oxlint-disable-next-line no-control-regex
                const plain = text.replaceAll("`","ˋ").replace(/[\u0000-\u0008\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, "�");
                sendBotMessage(ctx.channel.id, { content: "PrismDock · Only you\n```\n"+plain+"\n```" });
                // The pinned host checks for literal null to cancel text-command fallback.
                // @ts-expect-error Vencord's CommandReturnValue lacks that cancellation sentinel.
                return null;
            };
            try {
                const content = runTransform(key,findOption(args,"message",""));
                if (local) return show(content);
                if (/@(?:everyone|here)\b|<@(?:[!&])?\d+>/.test(content))
                    return show("Mentions cannot be sent with this formatter.");
                return { content };
            } catch (e) {
                return show(e instanceof Error ? e.message : "Invalid input");
            }
        }
    };
}

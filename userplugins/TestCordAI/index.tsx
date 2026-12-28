// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / TestCordAI by Nightcord. Copyright 2024–2026 Vendicated and contributors.
import type { RenderModalProps } from "@vencord/discord-types";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Button } from "@components/Button";
import { Menu, Modal, openModal, useEffect, useState } from "@webpack/common";
import { localModel, modelOption } from "./local";

const key = "hc-model-chat";
const model = localModel(key);
const settings = definePluginSettings({
    model: modelOption,
    instructions: { type: OptionType.STRING, description: "Instructions for replies.", default: "Answer clearly and concisely." },
    creative: { type: OptionType.BOOLEAN, description: "Increase response variety.", default: false }
});
type Turn = { role: "user" | "assistant"; content: string; };

function open(input = "") {
    model.stop();
    function Panel({ props }: { props: RenderModalProps; }) {
        const [turns, setTurns] = useState<Turn[]>([]);
        const [text, setText] = useState(input);
        const [busy, setBusy] = useState(false);
        const [error, setError] = useState("");
        useEffect(() => model.cancel, []);
        async function send() {
            if (!text.trim() || busy) return;
            const next: Turn[] = [...turns.slice(-6), { role: "user", content: text.trim() }];
            setBusy(true);
            setError("");
            try {
                const reply = await model.run(settings.store.model, settings.store.instructions, next, settings.store.creative ? 0.7 : 0.2);
                if (reply) {
                    setTurns([...next, { role: "assistant", content: reply }]);
                    setText("");
                }
            } catch (e) { setError((e as Error).message); }
            finally { setBusy(false); }
        }
        return <Modal {...props} title="Local AI chat" size="md">
            <p style={{ color: "var(--text-muted)" }}>Ollama · {settings.store.model} · keeps up to four exchanges while open</p>
            <div role="log" style={{ color: "var(--text-normal)", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {turns.map((t, i) => <p key={i} style={{ marginBlock: 10 }}><strong>{t.role === "user" ? "You" : "Model"}</strong>{"\n"}{t.content}</p>)}
            </div>
            {error && <p role="alert" style={{ color: "var(--text-danger)" }}>{error}</p>}
            <textarea rows={4} aria-label="Question" disabled={busy} maxLength={4000} value={text}
                onChange={event => setText(event.currentTarget.value)}
                style={{ color: "var(--text-normal)", background: "var(--background-secondary)", width: "100%", marginBlock: 10 }} />
            <div style={{ display: "flex", gap: 8 }}>
                <Button onClick={busy ? model.cancel : send}>{busy ? "Cancel generation" : "Ask local model"}</Button>
                <Button variant="secondary" onClick={() => { model.cancel(); setTurns([]); setText(""); setError(""); }}>Clear</Button>
            </div>
        </Modal>;
    }
    openModal(props => <Panel props={props} />, { modalKey: key });
}

export default definePlugin({
    name: "TestCordAI",
    description: "Open a local Ollama conversation from the toolbox or a message. Requires a running local model.",
    authors: [{ name: "Nightcord", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    toolboxActions: { "Local AI chat": () => open() },
    settingsAboutComponent: () => <Button onClick={() => open()}>Open local AI chat</Button>,
    stop: model.stop,
    flux: { LOGOUT: model.stop },
    contextMenus: {
        message(children, { message }) {
            if (!message?.content || message.blocked) return;
            children.push(<Menu.MenuItem id="hc-chat-prompt" label="Ask local AI about message" action={() => open(message.content)} />);
        }
    }
});

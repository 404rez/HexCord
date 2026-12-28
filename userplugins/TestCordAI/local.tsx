// SPDX-License-Identifier: GPL-3.0-or-later
import type { RenderModalProps } from "@vencord/discord-types";
import { Button } from "@components/Button";
import { copyToClipboard } from "@utils/clipboard";
import { OptionType } from "@utils/types";
import { closeModal, Modal, openModal, showToast, useEffect, useState } from "@webpack/common";

export const modelOption = {
    type: OptionType.STRING as const,
    description: "Installed local Ollama model. Requires a local server accepting requests from Discord.",
    default: "llama3.2"
};
type Turn = { role: "user" | "assistant"; content: string; };
const endpoint = "http://127.0.0.1:11434/api/chat";
const maximum = 12000;

// A separate controller per plugin keeps closing one window independent of others.
export function localModel(key: string) {
    let current: AbortController | undefined;
    function cancel() {
        current?.abort();
        current = undefined;
    }
    function stop() {
        cancel();
        closeModal(key);
    }
    async function run(model: string, instruction: string, turns: Turn[], temperature = 0.2) {
        if (!/^[\w.-]+(?::[\w.-]+)?$/.test(model) || /cloud/i.test(model))
            throw Error("Choose a local Ollama model name and optional tag.");
        if (turns.reduce((sum, t) => sum + t.content.length, 0) > maximum) throw Error("Shorten the input or clear the conversation.");
        cancel();
        const active = current = new AbortController();
        try {
            const response = await fetch(endpoint, {
                method: "POST", redirect: "error", credentials: "omit", referrerPolicy: "no-referrer",
                signal: AbortSignal.any([active.signal, AbortSignal.timeout(90000)]),
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    model, stream: false, messages: [{ role: "system", content: instruction.slice(0, 1800) }, ...turns],
                    options: { temperature, num_predict: 600 }
                })
            });
            if (!response.ok) throw Error("Model unavailable");
            const text = (await response.json()).message?.content;
            if (active.signal.aborted) return;
            if (typeof text !== "string" || !text.trim()) throw Error("Empty response");
            return text.trim().slice(0, 8000);
        } catch {
            if (!active.signal.aborted) throw Error("Local model unavailable. Check Ollama, model name and Discord origin access.");
        } finally { if (current === active) current = undefined; }
    }

    function preview(title: string, model: string, instruction: string, source: string, temperature = 0.2) {
        if (!source.trim()) return showToast({ text: "No eligible text found." });
        stop();
        function Panel({ props }: { props: RenderModalProps; }) {
            const [text, setText] = useState(source.slice(0, maximum));
            const [reply, setReply] = useState("");
            const [running, setRunning] = useState(false);
            const [error, setError] = useState("");
            useEffect(() => cancel, []);
            async function generate() {
                if (running || !text.trim()) return;
                setRunning(true);
                setError("");
                setReply("");
                try {
                    const result = await run(model, instruction, [{ role: "user", content: text }], temperature);
                    if (result) setReply(result);
                } catch (e) { setError((e as Error).message); }
                finally { setRunning(false); }
            }
            return <Modal {...props} title={title} size="md">
                <p style={{ color: "var(--text-muted)" }}>Review the text before sending it to Ollama on this device ({model}).</p>
                <textarea aria-label="Model input" rows={6} disabled={running} maxLength={maximum} value={text}
                    style={{ color: "var(--text-normal)", background: "var(--background-secondary)", width: "100%", marginBlock: 10 }}
                    onChange={event => { setText(event.currentTarget.value); setReply(""); }} />
                <Button onClick={running ? cancel : generate}>{running ? "Cancel generation" : "Generate"}</Button>
                {error && <p role="alert" style={{ color: "var(--text-danger)" }}>{error}</p>}
                {reply && <div>
                    <p role="status" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "var(--text-normal)" }}>{reply}</p>
                    <Button onClick={() => copyToClipboard(reply)}>Copy result</Button>
                </div>}
            </Modal>;
        }
        openModal(props => <Panel props={props} />, { modalKey: key });
    }
    return { run, preview, stop, cancel };
}

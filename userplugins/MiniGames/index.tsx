// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Kittycord / MiniGames by Kittycord. Copyright 2024–2026 Vendicated and contributors.
import { insertTextIntoChatInputBox } from "@utils/discord";
import definePlugin from "@utils/types";
import { ChannelStore, DraftStore, DraftType, Menu, SelectedChannelStore, showToast, UserStore } from "@webpack/common";

const prefix = "Tic-tac-toe • ";
const lines = ["012", "345", "678", "036", "147", "258", "048", "246"];
function winner(board: string[]) {
    for (const [a, b, c] of lines.map(line => line.split("").map(Number)))
        if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
}
function move(id: string, moves: string) {
    if (SelectedChannelStore.getChannelId() !== id) return;
    if (DraftStore.getDraft(id, DraftType.ChannelMessage)?.trim())
        return showToast({ text: "Clear your draft before taking a turn." });
    insertTextIntoChatInputBox(prefix + moves);
}

export default definePlugin({
    name: "MiniGames",
    description: "Start a turn-based tic-tac-toe game in a DM from the composer menu. Moves create drafts.",
    authors: [{ name: "Kittycord", id: 0n }],
    tags: ["Chat", "Fun"],
    dependencies: ["MessageAccessoriesAPI"],
    contextMenus: {
        "textarea-context"(children) {
            const id = SelectedChannelStore.getChannelId();
            if (id && ChannelStore.getChannel(id)?.isDM())
                children.push(<Menu.MenuItem id="hc-tic" label="Invite to tic-tac-toe"
                    subtext="Insert a DM draft. Your friend plays X first with MiniGames."
                    action={() => move(id, "start")} />);
        }
    },
    renderMessageAccessory({ message }) {
        if (!message?.content?.startsWith(prefix) || !ChannelStore.getChannel(message.channel_id)?.isDM()) return null;
        const raw = message.content.slice(prefix.length);
        const moves = raw === "start" ? "" : raw;
        if (raw !== "start" && !/^[1-9]{1,9}$/.test(moves)) return null;
        const board = Array<string>(9).fill("");
        let turn = "X";
        for (const index of moves) {
            const i = Number(index) - 1;
            if (winner(board) || board[i]) return null;
            board[i] = turn;
            turn = turn === "X" ? "O" : "X";
        }
        const won = winner(board);
        const waiting = message.author.id === UserStore.getCurrentUser()?.id;
        return <div>
            <strong>{won ? won + " wins" : moves.length === 9 ? "Draw" : waiting ? "Waiting for " + turn : "Your turn as " + turn}</strong>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,36px)", gap: 2 }}>
                {board.map((cell, index) => <button key={index} aria-label={"Square " + (index + 1) + " " + (cell || "empty")}
                    style={{ color: "var(--text-normal)", background: "var(--background-modifier-hover)", height: 36 }}
                    disabled={!!cell || !!won || waiting}
                    onClick={() => move(message.channel_id, moves + (index + 1))}>{cell || "·"}</button>)}
            </div>
        </div>;
    }
});

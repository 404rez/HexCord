// SPDX-License-Identifier: GPL-3.0-or-later
import "./releases.css";
import { NoticeColors, showNotice } from "@api/Notices";
import { FormSwitch } from "@components/FormSwitch";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { React } from "@webpack/common";
import release from "./release.json";

type Summary = { latest: string; current: string; downloads: number; };
type Bridge = { activity(enabled?: boolean): Promise<boolean>; check(): Promise<Summary>; install(version: string): Promise<void>; };
const bridge = (window as Window & { HexCordUpdates?: Bridge; }).HexCordUpdates;
let timer: ReturnType<typeof setInterval> | undefined;
let notified = "";
let installing = false;
let installed = "";

function announce(version: string, failed = false) {
    const text = failed ? "Update failed. Try again or repair HexCord with the installer." :
        "You're using HexCord " + release.version + ". Version " + version + " is available.";
    showNotice({
        color: NoticeColors.INFO,
        message: <span className="hc-update-copy">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="8" cy="8" r="8" fill="currentColor"/>
                <path d="M8 4v2m0 1v5" stroke="#033465" strokeWidth="2"/>
            </svg>{text}
        </span>,
        buttonText: failed ? "Try again" : "Install update",
        async callback({ event, dismiss }) {
            if (!event.isTrusted || installing || !bridge) return;
            const button = event.currentTarget;
            button.disabled = true;
            button.textContent = "Installing…";
            installing = true;
            try {
                await bridge.install(version);
                installed = version;
                await dismiss();
                showNotice({ message: "HexCord " + version + " installed. Restart your Discord clients to finish.", buttonText: "Got it" });
            } catch {
                await dismiss();
                announce(version, true);
            } finally { installing = false; }
        }
    });
}

async function check() {
    if (!bridge || installed) return;
    try {
        const { latest } = await bridge.check();
        if (!timer || latest === release.version || latest === notified) return;
        notified = latest;
        announce(latest);
    } catch (error) { console.warn("HexCord release check failed", error); }
}

export function startReleases() {
    if (!bridge || timer) return;
    timer = setInterval(check, 6 * 60 * 60_000);
    void check();
}
export function stopReleases() {
    clearInterval(timer);
    timer = undefined;
}

export function ReleaseInfo() {
    const [sharing, setSharing] = React.useState(false);
    const [problem, setProblem] = React.useState(false);
    async function activity(enabled?: boolean) {
        if (!bridge) return;
        try {
            setSharing(await bridge.activity(enabled));
            setProblem(false);
        } catch { setProblem(true); }
    }
    const [stats, setStats] = React.useState<Summary | null>(null);
    const [error, setError] = React.useState(false);
    React.useEffect(() => {
        let live = true;
        void activity();
        bridge?.check().then(data => { if (live) setStats(data); }, () => { if (live) setError(true); });
        return () => { live = false; };
    }, []);
    if (!bridge) return null;
    return <section className="hc-release-info">
        <Heading>HexCord {release.version}</Heading>
        <Paragraph>{stats ? stats.downloads.toLocaleString() + " Windows installer downloads on GitHub" :
            error ? "Release information unavailable" : "Checking GitHub releases…"}</Paragraph>
        {stats && stats.latest !== release.version && (installed
            ? <Paragraph>Restart Discord to finish.</Paragraph>
            : <button style={{ color: "var(--text-link)", paddingTop: 8 }} onClick={() => announce(stats.latest)}>Show update</button>)}
        <FormSwitch title="Share installation activity" value={sharing} onChange={activity}
            description="Every minute while Discord runs, send a random installation ID to the HexCord relay for online and 30-day counts. All channels share one ID. No Discord account data or messages. Turn off to stop sending and clear the local ID."/>
        {problem && <Paragraph>Could not access the sharing preference. Try again.</Paragraph>}
    </section>;
}

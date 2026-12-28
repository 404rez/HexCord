// SPDX-License-Identifier: GPL-3.0-or-later
// Share one wrapper per browser API. Never request capture independently.
type Method = "getDisplayMedia" | "getUserMedia";
type Listener = (track: MediaStreamTrack) => () => void;
const hooks = new Map<Method, { listeners: Set<(track: MediaStreamTrack) => void>; restore(): void; }>();
export function observe(method: Method, apply: Listener) {
    const devices = navigator.mediaDevices;
    if (!devices?.[method]) throw Error("Browser capture API unavailable");
    if (!hooks.has(method)) {
        const original = devices[method];
        const listeners = new Set<(track: MediaStreamTrack) => void>();
        const capture = async function (this: MediaDevices, ...args: unknown[]) {
            const stream: MediaStream = await Reflect.apply(original, this, args);
            const tracks = method === "getDisplayMedia" ? stream.getVideoTracks() : stream.getAudioTracks();
            for (const track of tracks) for (const listener of listeners) {
                try { listener(track); } catch (e) { console.warn("Capture option unavailable", e); }
            }
            return stream;
        };
        const own = Object.getOwnPropertyDescriptor(devices, method);
        devices[method] = capture;
        hooks.set(method, { listeners, restore() {
            if (devices[method] !== capture) return;
            if (own) Object.defineProperty(devices, method, own);
            else Reflect.deleteProperty(devices, method);
        } });
    }
    const hook = hooks.get(method)!;
    const tracks = new Map<MediaStreamTrack, () => void>();
    const listening = (track: MediaStreamTrack) => {
        if (tracks.has(track) || track.readyState === "ended") return;
        const revert = apply(track);
        function clean() {
            tracks.delete(track);
            track.removeEventListener("ended", clean);
            revert();
        }
        track.addEventListener("ended", clean);
        tracks.set(track, clean);
    };
    hook.listeners.add(listening);
    // MediaStreamTrack.stop() does not fire ended.
    const interval = setInterval(() => {
        for (const [t, clean] of tracks) if (t.readyState === "ended") clean();
    }, 5000);
    return () => {
        clearInterval(interval);
        if (!hook.listeners.delete(listening)) return;
        if (!hook.listeners.size) { hook.restore(); hooks.delete(method); }
        for (const clean of tracks.values()) clean();
    };
}

export function constrain(track: MediaStreamTrack, options: MediaTrackConstraints, error: () => void) {
    const before = track.getConstraints();
    let active = true;
    const applied = track.applyConstraints({ ...before, ...options }).then(() => true, () => {
        if (active) error();
        return false;
    });
    return () => {
        active = false;
        applied.then(ok => {
            if (!ok || track.readyState !== "live") return;
            const current: Record<string, unknown> = track.getConstraints() as Record<string, unknown>;
            for (const [k, v] of Object.entries(options)) {
                if (JSON.stringify(current[k]) !== JSON.stringify(v)) continue;
                if (k in before) current[k] = (before as Record<string, unknown>)[k];
                else delete current[k];
            }
            track.applyConstraints(current).catch(error);
        });
    };
}

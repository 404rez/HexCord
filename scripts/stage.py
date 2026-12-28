"""Install the HexCord overlay in a dedicated checkout of the pinned host."""
import base64
import csv
import hashlib
import json
from pathlib import Path
import re
import shutil
import sys
import tempfile

from adapters import generate, HERE, OVERLAY, family_plugins

PINS = json.loads((OVERLAY / "host.json").read_text())
NAMES = re.compile(r"""definePlugin\(\s*\{\s*["']?name["']?\s*:\s*["'`]([^"'`]+)["'`]""")


def normalized(name):
    return re.sub("[^a-z0-9]", "", name.casefold())


def check_plugins(folders):
    aliases = json.loads((HERE / "catalog/aliases.json").read_text())
    seen = {}
    for folder in folders:
        for path in folder.rglob("*.ts*"):
            if not path.name.endswith((".ts", ".tsx")):
                continue
            body = path.read_text(encoding="utf-8")
            for name in NAMES.findall(body):
                key = normalized(name)
                key = aliases.get(key,key)
                # Same action, different names in separate forks.
                key = {"doubleclickedit":"messageclickactions"}.get(key,key)
                if not key or key in seen:
                    raise ValueError(f"Duplicate or invalid ID {name} in {path} and {seen.get(key)}")
                seen[key] = path
    return seen


def panel(body):
    body = body.replace('import { Divider } from "@components/Divider";','import { entry, matchesRelated, matchesSource, PrismPanel } from "./PrismPanel";')
    body = body.replace('React, SearchableSelect, Select, TextInput, Tooltip','React, Tooltip')
    body = body.replace('import ErrorBoundary from "@components/ErrorBoundary";','')
    body = body.replace('import { isTruthy } from "@utils/guards";','')
    body = body.replace('    const hasUserPlugins = useMemo(() => !IS_STANDALONE && Object.values(PluginMeta).some(m => m.userPlugin), []);','''    const [source, setSource] = useState("All");
    const [compact, setCompact] = useState(false);''')
    body = body.replace("if (!pluginFilter(p))", "if (!matchesSource(p.name, source) || !pluginFilter(p))")
    body = body.replace("requiredPlugins.push(","requiredPlugins.push(entry(p.name,").replace("plugins.push(","plugins.push(entry(p.name,")
    body = body.replace('                </Tooltip>\n            );','                </Tooltip>, isPluginEnabled(p.name)));')
    body = body.replace('                    key={p.name}\n                />\n            );','                    key={p.name}\n                />, isPluginEnabled(p.name)));')
    body = body.replace("plugin.name.toLowerCase().includes(search) ||", "matchesRelated(plugin.name, search) || plugin.name.toLowerCase().includes(search) ||")
    left = body.index("    return (\n        <SettingsTab>")
    right = body.index("function makeDependencyList")
    return body[:left] + """    const available = sortedPlugins.filter(p => !p.hidden && (p.settings || !p.name.endsWith("API") || showApi));
    return (
        <SettingsTab>
            <PrismPanel
                accent={settings.plugins.Settings.hexCordAccent ?? "Silver"}
                onAccent={tone => { settings.plugins.Settings.hexCordAccent = tone; }}
                enabled={available.filter(p => isPluginEnabled(p.name)).length}
                total={available.length}
                source={source} onSource={setSource}
                statuses={["Show all","Show favorites","Show enabled","Show disabled","Show new","Show user plugins","Show API plugins"]}
                status={searchValue.status}
                onStatus={status => setSearchValue(prev => ({ ...prev, status }))}
                search={searchValue.value} onSearch={onSearch}
                compact={compact} setCompact={setCompact}
                onClear={() => {
                    setSearchValue({ value:"", tags:[], status:SearchStatus.ALL });
                    setSource("All");
                }}
                changes={changes.hasChanges && <ReloadRequiredCard required />}
                controls={<UIElementsButton />}
                tagOptions={PluginTags} tags={searchValue.tags}
                onTags={tags=>setSearchValue(prev=>({...prev,tags:PluginTags.filter(t=>tags.includes(t))}))}
                cards={plugins} locked={requiredPlugins}
                empty={<ExcludedPluginsList search={search} />}
            />
        </SettingsTab>
    );
}

""" + body[right:]


def stage(base):
    src = base / "src"
    for dest in [src/"userplugins",src/"hexcord"]:
        if dest.exists() or dest.is_symlink():
            raise FileExistsError("Use a fresh build tree without "+str(dest))
    files = {}
    for name,digest in PINS.items():
        text = (base/name).read_text(encoding="utf-8")
        if hashlib.sha256(text.encode()).hexdigest() != digest:
            raise ValueError("Unexpected upstream source: "+name)
        files[name] = text
    with tempfile.TemporaryDirectory() as work:
        staging = Path(work)
        groups = generate(staging)
        origins = {name: repo for name, (_, _, repo) in family_plugins().items()}
        stock = check_plugins([src/"plugins"])
        combined = check_plugins([src/"plugins",staging/"userplugins"])
        if len(stock)!=189 or len(combined)-len(stock)!=len(groups):
            raise ValueError("Unexpected plugin set. Check the upstream revision.")
        tab = "src/components/settings/tabs/plugins/"
        files[tab+"index.tsx"] = panel(files[tab+"index.tsx"])
        rows=json.loads((HERE/"studio/catalog.js").read_text(encoding="utf8").split(" = ",1)[1].strip().rstrip(";"))
        extra={normalized(n) for n in groups}
        related=json.loads((HERE/"catalog/combined15.json").read_text())
        names={name for path in set(combined.values()) for name in NAMES.findall(path.read_text(encoding="utf8"))}
        if set(related.values()) - names:
            raise ValueError(f"Unknown destinations: {set(related.values()) - names}")
        with (HERE/"catalog/backlog.csv").open(encoding="utf8") as stream:
            notes={r["catalog_key"]:[r["review"],r["reason"]] for r in csv.DictReader(stream)}
        if set(notes)!={key for key,_,repos,*_ in rows if "Vencord" not in repos and key not in extra}:
            raise ValueError("Missing catalog decisions")
        catalog=[[name,repos,"Built-in" if "Vencord" in repos else "HexCord" if key in extra else "Catalog only",related.get(key,""),*notes.get(key,["",""])] for key,name,repos,*_ in rows]
        if len(set(r[0] for r in catalog))!=len(rows) or sum(r[2]=="HexCord" for r in catalog)!=len(groups):
            raise ValueError("Check catalog mapping")
        for ext in ["tsx","css"]:
            file = "PrismPanel."+ext
            if (base/tab/file).exists():
                raise FileExistsError(file)
            files[tab+file] = (OVERLAY/file).read_text(encoding="utf-8").replace("/* PD_ORIGINS */ {}",json.dumps(origins)).replace("/* PD_GROUPS */ {}",json.dumps(groups)).replace("/* PD_CATALOG */ []",json.dumps(catalog)).replace("/* PD_RELATED */ {}",json.dumps(related)).replace("PD_ICON", base64.b64encode((OVERLAY/"icon.png").read_bytes()).decode())
        path = "src/plugins/_api/badges/index.tsx"
        files[path] = files[path].replace(
            'replace: "?[...$1,...$self.getDirectoryBadges($2)]"',
            'replace: "?$self.displayDirectory($1,$2)"'
        ).replace(
            r'match: /getBadges\(\)\{.{0,100}?return\[/,',
            r'match: /(getBadges\(\)\{)(.{0,100}?return\[)/,'
        ).replace(
            'replace: "$&...$self.getBadges(this),"',
            'replace: "$1const hcAdded=$self.getBadges(this),hcOwn=hcAdded.filter(b=>b.id?.startsWith?.(\'hexcord-larp-\'));if(hcOwn.length)return hcOwn;$2...hcAdded,"'
        ).replace("return DirectoryBadges[id] ??= {", "return DirectoryBadges[id] = {").replace("    getDirectoryBadges(userId: string) {", """    displayDirectory(native: unknown[], userId: string) {
        const added = this.getDirectoryBadges(userId);
        const local = added.filter(b => b.badge_id.startsWith("vc-" + userId + "-hexcord-larp-"));
        return local.length ? local : [...native, ...added];
    },

    getDirectoryBadges(userId: string) {""")
        path = "src/plugins/_core/settings.tsx"
        files[path] = files[path].replace('useTitle: () => "Vencord Settings"', 'useTitle: () => "HexCord"')
        files[path] = (files[path].replace('title: "Vencord"', 'title: "HexCord"')
                       .replace('panelTitle: "Vencord ', 'panelTitle: "HexCord ')
                       .replace('Vencord $', 'HexCord 2.2 $')
                       .replace('the Vencord settings', 'the HexCord settings')
                       .replace('Vencord info (Vencord,', 'HexCord info (HexCord,'))
        marker = "            ...this.customEntries.map(buildEntry),"
        if files[path].count(marker) != 1:
            raise ValueError("Cannot locate the final settings entry")
        files[path] = files[path].replace(marker, marker + """
            buildEntry({
                key: "hexcord_larp",
                title: "Larp",
                Component: LarpTab,
                Icon: LarpIcon
            }),""")
        files[path] = ('import { startReleases, stopReleases } from "../../hexcord/releases";\n'
                       'import { startCommunity, stopCommunity } from "../../hexcord/community";\n'
                       'import { larpTitle, LarpIcon, LarpTab, startLarp, stopLarp, larpProfile, larpUser, useLarpRow, useLarpName } from "../../hexcord/larp";\n' +
                       files[path].replace("    required: true,", """    required: true,
    dependencies: ["MessageAccessoriesAPI", "MessageUpdaterAPI", "BadgeAPI", "NoticesAPI"],
    start() { void startCommunity(); startLarp(); startReleases(); },
    stop() { stopReleases(); stopLarp(); stopCommunity(); },"""))
        for field in ("title", "panelTitle"):
            files[path] = files[path].replace(f"useTitle: () => {field},",
                f'useTitle: key === "hexcord_larp" ? larpTitle : () => {field},')
        files[path] = files[path].replace("useSearchTerms: () => [title]",
            'useSearchTerms: () => key === "hexcord_larp" ? [title, larpTitle()] : [title]')
        files[path] = files[path].replace("    patches: [", r"""    useLarpName,
    larpProfile,
    larpUser,
    useLarpRow,
    patches: [
        {
            find: "#{intl::USER_PROFILE_PRONOUNS}",
            replacement: {
                // Canary renders the display name and forced username in separate components.
                match: /(?<=user:)\i(?=,(?:guildId:\i,displayName:\i,.{0,100}onClickDisplayName:\i,trailing:|usernameIcon:\i,forceUsername:!0,))/g,
                replace: "$self.larpUser($&)"
            }
        },
        {
            find: '"BadgeMiniTooltip"',
            replacement: {
                match: /(?=if\(0===\i\.length&&!\i\)return null;let \i=\i\?0:Math\.max\(\i\.length-6,0\))/,
                replace: "const hcRow=$self.useLarpRow(arguments[0]);if(hcRow)return hcRow;"
            }
        },
        {
            find: '"data-username-has-gradient"',
            replacement: {
                match: /(?<=function \i\((\i)\)\{)(?=let\{author:\i,message:\i,channel:\i,userOverride:)/,
                replace: "$1=$self.useLarpName($1);"
            }
        },
        {
            find: "this.isUsingGuildMemberBanner()",
            replacement: {
                match: /(?<=\.getGuildMemberProfile\(\i,\i\);return .{0,60}?null:)\i\(\i,\i\)/,
                replace: "$self.larpProfile($&)"
            }
        },""", 1)
        tabdir = "src/components/settings/tabs/vencord/"
        path = tabdir+"index.tsx"
        body = files[path]
        body = body[:body.index("const DEFAULT_DONATE_IMAGE")] + body[body.index("type KeysOfType"):]
        body = body[:body.index("    const donateImage")] + "    return (\n        <SettingsTab>\n" + body[body.index("            <section>",body.index("    const donateImage")):]
        body = re.sub(r'^import \{ (SpecialCard|openContributorModal|gitRemote|isPluginDev|DonateButtonComponent, isDonor) \} from .*\n', '',body,flags=re.M)
        files[path] = (body.replace('React, useMemo, UserStore', 'React')
                       .replace('"https://github.com/" + gitRemote','"https://github.com/404rez/HexCord"')
                       .replace('supported by Vencord','supported by HexCord')
                       .replace('"Vencord Settings"', '"HexCord Settings"'))
        files[path] = ('import { ReleaseInfo } from "../../../../hexcord/releases";\n' +
                       files[path].replace("<SettingsTab>", "<SettingsTab>\n            <ReleaseInfo />"))
        path = tabdir+"NotificationSettings.tsx"
        files[path] = files[path].replace("by Vencord.", "by HexCord.").replace("Vencord Notifications","HexCord Notifications").replace("use Vencord notifications","use HexCord notifications")
        path = "src/main/utils/constants.ts"
        body = files[path]
        files[path] = (body[:body.index("export const DATA_DIR")] +
                       'export const DATA_DIR = join(app.getPath("appData"), "HexCord");\n' +
                       body[body.index("export const SETTINGS_DIR"):])
        path = "src/main/patcher.ts"
        body = files[path].replace('import { onceDefined } from "@shared/onceDefined";\n', "")
        files[path] = body[:body.index("    // Patch appSettings")] + body[body.index("    process.env.DATA_DIR"):]
        files[path] = files[path].replace('join(app.getPath("userData"), "..", "Vencord")',
                                          'join(app.getPath("appData"), "HexCord")')
        path = "src/api/Settings.ts"
        files[path] = files[path].replace("autoUpdate: true,", "autoUpdate: false,")
        shutil.copyfile(OVERLAY/"icon.png",base/"browser/icon.png")
        for filename in ["browser/manifest.json","browser/manifestv2.json"]:
            manifest = json.loads(files[filename])
            manifest.update(homepage_url="https://github.com/404rez/HexCord",name="HexCord for Discord",description=f"HexCord with {len(groups)} optional plugins.",author="404rez and upstream contributors")
            files[filename] = json.dumps(manifest,indent=4)+"\n"
        # Keep the host dispatcher and its event ordering intact outside the two snapshot readers.
        hook = 'import { runtime as hcRuntime } from "../hexcord/orchestration";\n'
        path = "src/api/PluginManager.ts"
        files[path] = hook + files[path].replace(
            "const res = handler!.apply(p, arguments as any);",
            """if (event === "VOICE_STATE_UPDATES" && hcRuntime.options &&
                        hcRuntime.defer(p.name, () => {
                            if (!p.started) return;
                            try { handler!.call(p, {} as any); }
                            catch (error) { logger.error(p.name, error); }
                        })) return;
                    const res = handler!.apply(p, arguments as any);"""
        ).replace("subscribedFluxEventsPlugins.delete(p.name);", "hcRuntime.cancel(p.name);\n        subscribedFluxEventsPlugins.delete(p.name);")
        files[path] = files[path].replace(
            "export function subscribePluginFluxEvents(",
            "const hcOriginalFlux = new WeakMap<Function, Function>();\nexport function subscribePluginFluxEvents("
        ).replace("fluxDispatcher.subscribe(event as FluxEvents, wrappedHandler);",
                  "hcOriginalFlux.set(wrappedHandler, handler!);\n            fluxDispatcher.subscribe(event as FluxEvents, wrappedHandler);"
        ).replace("fluxDispatcher.unsubscribe(event as FluxEvents, handler!);",
                  "fluxDispatcher.unsubscribe(event as FluxEvents, handler!);\n            const original = hcOriginalFlux.get(handler!);\n            if (original) p.flux[event] = original as typeof handler;")
        path = "src/api/ContextMenu.ts"
        files[path] = hook + re.sub(
            r"(?m)^( +)try \{\n( +)(patch\(props\..*;)\n\1\} catch \(err\) \{",
            r"\1if (hcRuntime.blocked(patch, props.navId)) continue;\n\1try {\n\2\3\n\2hcRuntime.success(patch, props.navId);\n\1} catch (err) {\n\2hcRuntime.failed(patch, props.navId, err);",
            files[path]).replace("const results = navIds.map(id => navPatches", "for (const id of navIds) hcRuntime.success(patch, id);\n    const results = navIds.map(id => navPatches").replace(
                "return globalPatches.delete(patch);", "hcRuntime.forget(patch);\n    return globalPatches.delete(patch);")
        if files[path].count("hcRuntime.blocked") != 2:
            raise ValueError("Unexpected menu hooks")
        path = "src/main/patcher.ts"
        files[path] = ('import { registerUpdates } from "../hexcord/releaseMain";\n' +
                       files[path].replace("if (!IS_VANILLA) {", """if (!IS_VANILLA) {
    if (IS_DISCORD_DESKTOP) registerUpdates(electron.ipcMain, join(app.getPath("appData"), "HexCord"), __filename);"""))
        files["src/preload.ts"] = files["src/preload.ts"].replace(
            '    contextBridge.exposeInMainWorld("VencordNative", VencordNative);',
            """    contextBridge.exposeInMainWorld("VencordNative", VencordNative);
    if (IS_DISCORD_DESKTOP) contextBridge.exposeInMainWorld("HexCordUpdates", {
        check: () => ipcRenderer.invoke("hc-check-release"),
        activity: (enabled?: boolean) => {
            if (enabled !== undefined && !navigator.userActivation.isActive) throw Error("Click the activity switch");
            return ipcRenderer.invoke("hc-activity", enabled);
        },
        install: (version: string) => {
            if (!navigator.userActivation.isActive) throw Error("Click Install update to proceed");
            return ipcRenderer.invoke("hc-install-release", version);
        }
    });""")
        files["src/preload.ts"] = files["src/preload.ts"].replace(
            "import { contextBridge, webFrame }", "import { contextBridge, ipcRenderer, webFrame }"
        ).replace('    invoke(IpcEvents.INIT_FILE_WATCHERS);',
                  '    ipcRenderer.on("hexcord-release-memory", () => webFrame.clearCache());\n'
                  '    invoke(IpcEvents.INIT_FILE_WATCHERS);')
        for name,text in files.items():
            (base/name).write_text(text,encoding="utf-8")
        for folder in ["hexcord","userplugins"]:
            shutil.copytree(staging/folder,src/folder)
        print(f"{len(stock)} base declarations including internal modules + {len(groups)} additions.")

if __name__ == "__main__":
    stage(Path(sys.argv[1]).resolve())

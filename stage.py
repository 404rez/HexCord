"""Install the PrismDock overlay in a dedicated checkout of the pinned host."""
import base64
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
    aliases = json.loads((HERE / "aliases.json").read_text())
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
                key = {"copyprofileid":"copyuserurls", "talkinreverse":"reversetext",
                       "doubleclickedit":"messageclickactions"}.get(key,key)
                if not key or key in seen:
                    raise ValueError(f"Duplicate or invalid ID {name} in {path} and {seen.get(key)}")
                seen[key] = path
    return seen


def panel(body):
    body = body.replace('import { Divider } from "@components/Divider";','import { entry, matchesSource, PrismPanel } from "./PrismPanel";')
    body = body.replace('React, SearchableSelect, Select, TextInput, Tooltip','React, Tooltip')
    body = body.replace('import ErrorBoundary from "@components/ErrorBoundary";','')
    body = body.replace('import { isTruthy } from "@utils/guards";','')
    body = body.replace('    const hasUserPlugins = useMemo(() => !IS_STANDALONE && Object.values(PluginMeta).some(m => m.userPlugin), []);','''    const [source, setSource] = useState("All");
    const [compact, setCompact] = useState(false);''')
    body = body.replace("if (!pluginFilter(p))", "if (!matchesSource(p.name, source) || !pluginFilter(p))")
    body = body.replace("requiredPlugins.push(","requiredPlugins.push(entry(p.name,").replace("plugins.push(","plugins.push(entry(p.name,")
    body = body.replace('                </Tooltip>\n            );','                </Tooltip>, isPluginEnabled(p.name)));')
    body = body.replace('                    key={p.name}\n                />\n            );','                    key={p.name}\n                />, isPluginEnabled(p.name)));')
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
    for dest in [src/"userplugins",src/"prismdock"]:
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
        rows=json.loads((HERE/"catalog.js").read_text(encoding="utf8").split(" = ",1)[1].strip().rstrip(";"))
        extra={normalized(n) for n in groups}
        catalog=[[name,repos,"Built-in" if "Vencord" in repos else "HexCord" if key in extra else "Catalog only"] for key,name,repos,*_ in rows]
        if len(set(r[0] for r in catalog))!=len(rows) or sum(r[2]=="HexCord" for r in catalog)!=len(groups):
            raise ValueError("Check catalog mapping")
        for ext in ["tsx","css"]:
            file = "PrismPanel."+ext
            if (base/tab/file).exists():
                raise FileExistsError(file)
            files[tab+file] = (OVERLAY/file).read_text(encoding="utf-8").replace("/* PD_ORIGINS */ {}",json.dumps(origins)).replace("/* PD_GROUPS */ {}",json.dumps(groups)).replace("/* PD_CATALOG */ []",json.dumps(catalog)).replace("PD_ICON", base64.b64encode((OVERLAY/"icon.png").read_bytes()).decode())
        path = "src/plugins/_core/settings.tsx"
        files[path] = files[path].replace('useTitle: () => "Vencord Settings"', 'useTitle: () => "HexCord"')
        files[path] = (files[path].replace('title: "Vencord"', 'title: "HexCord"')
                       .replace('panelTitle: "Vencord ', 'panelTitle: "HexCord ')
                       .replace('Vencord $', 'HexCord 1.4 $')
                       .replace('the Vencord settings', 'the HexCord settings')
                       .replace('Vencord info (Vencord,', 'HexCord info (HexCord,'))
        tabdir = "src/components/settings/tabs/vencord/"
        path = tabdir+"index.tsx"
        body = files[path]
        body = body[:body.index("const DEFAULT_DONATE_IMAGE")] + body[body.index("type KeysOfType"):]
        body = body[:body.index("    const donateImage")] + "    return (\n        <SettingsTab>\n" + body[body.index("            <section>",body.index("    const donateImage")):]
        body = re.sub(r'^import \{ (SpecialCard|openContributorModal|gitRemote|isPluginDev|DonateButtonComponent, isDonor) \} from .*\n', '',body,flags=re.M)
        files[path] = (body.replace('React, useMemo, UserStore', 'React')
                       .replace('"https://github.com/" + gitRemote','"https://github.com/404rez/PrismDock"')
                       .replace('supported by Vencord','supported by HexCord')
                       .replace('"Vencord Settings"', '"HexCord Settings"'))
        path = tabdir+"NotificationSettings.tsx"
        files[path] = files[path].replace("by Vencord.", "by HexCord.").replace("Vencord Notifications","HexCord Notifications").replace("use Vencord notifications","use HexCord notifications")
        path = "src/main/utils/constants.ts"
        body = files[path]
        files[path] = (body[:body.index("export const DATA_DIR")] +
                       'export const DATA_DIR = join(app.getPath("appData"), "PrismDock");\n' +
                       body[body.index("export const SETTINGS_DIR"):])
        path = "src/main/patcher.ts"
        body = files[path].replace('import { onceDefined } from "@shared/onceDefined";\n', "")
        files[path] = body[:body.index("    // Patch appSettings")] + body[body.index("    process.env.DATA_DIR"):]
        files[path] = files[path].replace('join(app.getPath("userData"), "..", "Vencord")',
                                          'join(app.getPath("appData"), "PrismDock")')
        path = "src/api/Settings.ts"
        files[path] = files[path].replace("autoUpdate: true,", "autoUpdate: false,")
        shutil.copyfile(OVERLAY/"icon.png",base/"browser/icon.png")
        for filename in ["browser/manifest.json","browser/manifestv2.json"]:
            manifest = json.loads(files[filename])
            manifest.update(homepage_url="https://github.com/404rez/PrismDock",name="HexCord for Discord",description=f"HexCord with {len(groups)} optional plugins.",author="404rez and upstream contributors")
            files[filename] = json.dumps(manifest,indent=4)+"\n"
        # A one-way request from the main process. No additional renderer IPC exports.
        files["src/preload.ts"] = files["src/preload.ts"].replace(
            "import { contextBridge, webFrame }", "import { contextBridge, ipcRenderer, webFrame }"
        ).replace('    invoke(IpcEvents.INIT_FILE_WATCHERS);',
                  '    ipcRenderer.on("hexcord-release-memory", () => webFrame.clearCache());\n'
                  '    invoke(IpcEvents.INIT_FILE_WATCHERS);')
        for name,text in files.items():
            (base/name).write_text(text,encoding="utf-8")
        for folder in ["prismdock","userplugins"]:
            shutil.copytree(staging/folder,src/folder)
        print(f"{len(stock)} base declarations including internal modules + {len(groups)} additions.")

if __name__ == "__main__":
    stage(Path(sys.argv[1]).resolve())

"""Generate narrow Vencord adapters only for explicitly selected features."""
from pathlib import Path
import json
import re
import shutil

HERE = Path(__file__).resolve().parents[1]
OVERLAY = HERE / "overlay"
HEADER = "// SPDX-License-Identifier: GPL-3.0-or-later\n"
IMPORT = 'import definePlugin from "@utils/types";\n'


def read(name):
    return json.loads((OVERLAY / (name + ".json")).read_text(encoding="utf-8"))


def adapters():
    for name, (description, css) in read("visuals").items():
        if re.search(r"url\s*\(|@import|expression\s*\(|\\\\", css, re.I):
            raise ValueError(f"Disallowed CSS in {name}")
        yield name, "Style", description, IMPORT + 'import managedStyle from "./style.css?managed";', 'tags: ["Appearance"], managedStyle', css

    commands = {"bold", "vaporwave"}
    for name, (cmd, description, mode) in read("commands").items():
        if cmd in commands or mode not in {"send", "local"} or not re.fullmatch("[a-z][a-z0-9]+", cmd):
            raise ValueError(cmd)
        commands.add(cmd)
        args = ", ".join(json.dumps(s) for s in (name.lower(), cmd, description, mode == "local"))
        yield name, "Local" if mode == "local" else "Sends", "/"+cmd+" · "+description, IMPORT+'import { makeCommand } from "../../hexcord/command";', f'tags: ["Commands"], dependencies: ["CommandsAPI"], commands: [makeCommand({args})]', None

    for name,(target,label,description) in read("clipboard").items():
        imports=IMPORT+'import { copyMenu } from "../../hexcord/copyMenu";'
        code = 'tags: ["Utility"], contextMenus: { %s: copyMenu(%s, %s) }' % tuple(json.dumps(x) for x in (target,name,label))
        yield name, "Copy", description, imports, code, None

    for name,description in read("interactions").items():
        imports=IMPORT+'import { '+name+' } from "../../hexcord/interactions";'
        yield name,"Local" if name=="MediaPlaybackSpeed" else "Style",description,imports,'tags: ["Utility"], ...'+name,None

    for name,(cmd,desc) in read("tools").items():
        imports=IMPORT+'import { makeTool } from "../../hexcord/library";'
        code='tags: ["Commands"], dependencies: ["CommandsAPI"], commands: [makeTool(%s, %s)]' % (json.dumps(cmd),json.dumps(desc))
        yield name,"Local" if name!="IconExport" else "Copy","/"+cmd+" \u00b7 "+desc,imports,code,None
    yield "ServerSearch","Local","Open quick switcher from the server list.",IMPORT+'import { mountSearch, unmountSearch } from "../../hexcord/library";','tags: ["Utility"], dependencies: ["ServerListAPI"], start: mountSearch, stop: unmountSearch',None

    for name, description in read("details").items():
        imports = IMPORT + 'import { addMessageAccessory, removeMessageAccessory } from "@api/MessageAccessories";\nimport { detail } from "../../hexcord/details";'
        code = """tags: ["Chat"], dependencies: ["MessageAccessoriesAPI"],
    start() {
        addMessageAccessory("hc-NAME", props => {
            if (!props.message) return null;
            const result = detail("NAME", props.message);
            return result ? <div className="hc-detail">{result}</div> : null;
        });
    },
    stop() { removeMessageAccessory("hc-NAME"); }""".replace("NAME", name)
        yield name, "Chat", description, imports, code, None

    for name, description in read("badges").items():
        imports = IMPORT + """import { addMessageAccessory, removeMessageAccessory } from "@api/MessageAccessories";
import { badge } from "../../hexcord/badges";"""
        code = """tags: ["Chat"], dependencies: ["MessageAccessoriesAPI"],
    start() {
        addMessageAccessory("pd-NAME", props => {
            if (!props.message) return null;
            const label = badge("NAME", props.message, props.channel?.type);
            return label ? <span className="pd-label">{label}</span> : null;
        });
    },
    stop() {
        removeMessageAccessory("pd-NAME");
    }""".replace("NAME", name)
        if name == "ChannelBadges":
            imports += '\nimport { ChannelStore } from "@webpack/common";'
            code = code.replace("props.channel?.type", "props.channel?.type ?? ChannelStore.getChannel(props.message.channel_id)?.type")
        yield name, "Chat", description, imports, code, None


def family_plugins():
    plugins = {}
    for family in ("nav", "appearance", "messaging", "utilities", "media", "productivity",
                   "alerts09", "people09", "paths09", "work09", "visuals09", "audio09", "chat09", "text09",
                   "local09", "extras09", "tools09", "messages09", "chat10", "visuals10", "paths10", "core10", "chat11", "visuals11", "paths11", "core11", "core12", "chat12", "visuals12", "paths12", "chat13", "paths13", "visuals13", "core13", "chat14", "media14", "visuals14", "core14", "chat15", "media15", "profile15", "core15", "safe16", "media16", "catalog17", "backlog18", "backlog19", "backlog20", "backlog21", "backlog22"):
        for name, metadata in json.loads((HERE / "catalog" / (family + ".json")).read_text(encoding="utf-8")).items():
            if name in plugins or metadata[0] not in {"Local", "Chat", "Style", "Sends", "Copy", "Patch"}:
                raise ValueError(f"Invalid or duplicate family plugin {name}")
            plugins[name] = metadata
    return plugins


def generate(src):
    dest = src / "userplugins"
    shutil.copytree(HERE / "userplugins",dest)
    shutil.copytree(OVERLAY / "logic", src / "hexcord")
    groups = {p.name[0].upper()+p.name[1:]: ("Style" if (p/"style.css").exists() else "Chat" if p.name=="wordCount" else "Sends") for p in dest.iterdir()}
    groups.update({name:"Patch" for name in read("ports")})
    for name, (category, _, _) in family_plugins().items():
        if name not in groups or groups[name] == "Patch":
            raise ValueError(f"Missing or conflicting plugin {name}")
        groups[name] = category
    for name, group, description, imports, code, css in adapters():
        if not re.fullmatch("[A-Za-z][A-Za-z0-9]+",name) or name in groups:
            raise ValueError(name)
        groups[name] = group
        folder = dest / name
        folder.mkdir()
        if css:
            (folder/"style.css").write_text(css+"\n",encoding="utf-8")
        program = HEADER + imports + """

export default definePlugin({
    name: %s,
    description: %s,
    authors: [{ name: "HexCord", id: 0n }],
    %s
});
""" % (json.dumps(name), json.dumps(description), code)
        (folder/("index.tsx" if group=="Chat" else "index.ts")).write_text(program,encoding="utf-8")
    return groups

"""Build the Windows GUI from the pinned GPL installer and tested desktop output."""
import hashlib
import os
import re
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

HERE = Path(__file__).resolve().parent
SHA = "5ec616ffba2a3ec9d9f41c3e6bdc0e32e712adb62d1d269378aa09e56f6aafa4"


def customize(root):
    engine = root / "installer"
    shutil.copyfile(HERE.parent / "overlay/icon.png", root / "gui/icon.png")
    theme = root / "gui/theme.go"
    light = "e6e7ea f7f7f8 e2e3e7 d5d7dc c6c8cd f6ecda fce5e7 28292c 17181a 5a5b60 47484d 35363b 23252a 982e32 704519 313236 36383c 27282a".split()
    dark = "0f1012 17181a 222326 303135 44454a 282729 382325 e2e3e7 f5f5f6 a4a5ac b4b6bd c8c9ce f3f4f6 ff939c e4c694 e1e3e9 d2d4d9 e0e1e4".split()
    colors = iter(zip(light, dark, strict=True))
    def palette(match):
        a,b = next(colors)
        return f'themeColor("#{a}", "#{b}")'
    source = re.sub(r'themeColor\("#\w+", "#\w+"\)', palette, theme.read_text(encoding="utf8"))
    theme.write_text(source, encoding="utf8")
    for helper in HERE.glob("*.go"):
        shutil.copyfile(helper, engine / helper.name)
    patch = engine / "patcher.go"
    src = patch.read_text(encoding="utf8")
    patch.write_text(src[:src.index("func init()")] + src[src.index("//region Patch"):], encoding="utf8")
    downloader = engine / "github_downloader.go"
    src = downloader.read_text(encoding="utf8")
    src = src.replace('os.Getenv("VENCORD_DEV_INSTALL") == "1"', "true")
    downloader.write_text(src, encoding="utf8")
    health = engine / "health.go"
    src = health.read_text(encoding="utf8").replace("!IsDevInstall && !BuildsComplete()", "!BuildsComplete()")
    src = src.replace("Vencord", "PrismDock").replace("download a fresh copy", "restore the bundled copy")
    src = src.replace("if !BuildsComplete() {", 'if BuildsComplete() && !BundleMatches() { return "Different build detected. Use Repair to install this version." }\n\tif !BuildsComplete() {')
    health.write_text(src, encoding="utf8")
    for name in ("gui", "actions", "dialogs", "installs", "diagnostics"):
        file = root / "gui" / (name + ".go")
        src = file.read_text(encoding="utf8")
        if name == "actions":
            start = src.index("ui.Spacer()")
            src = src[:start] + src[src.index("\n\t})", start):]
            pos = src.index("info := a.release.Get()")
            src = src[:pos] + '''if d.Conflict() {
                ui.Text("Other mod or unexpected files detected. Restore Discord with the original installer first.").Style(small, s.TextColor(yellow))
                return
            }
            ''' + src[pos:]
            src = src.replace("if !kind.availableFor(choice)", "if choice.Conflict() || !kind.availableFor(choice) || (kind == install && choice.IsPatched) || (kind == repair && !choice.IsPatched)")
            src = src.replace("return target.Patch(", "if err := installer.StageBundle(); err != nil { return err }; return target.Patch(")
        if name == "installs":
            src = src.replace('case issue != "":', '''case d.Conflict():
                status("Check installation", "warning", yellow)
            case issue == "Different build detected. Use Repair to install this version.":
                status("Different build", "warning", yellow)
            case issue != "":''')
        if name == "gui":
            src = src.replace("https://vencord.dev/support", "https://github.com/404rez/PrismDock/issues")
            src = src.replace("Only download Vencord from GitHub or vencord.dev. Other sites are malicious.",
                              "Unofficial mod. Using it can put your Discord account at risk.")
            src = src.replace("If you downloaded Vencord from another source, delete or uninstall it immediately, run a malware scan, and change your Discord password.",
                              "Run without administrator privileges. Save your work first. Discord may close and switch from Phoenix to the classic app.")
        header, body = src.split("package gui", 1)
        body = body.replace("Vencord", "PrismDock").replace("Vendicated/PrismDock", "Vendicated/Vencord")
        body = body.replace("github.com/PrismDock/Installer", "github.com/Vencord/Installer")
        body = body.replace("Dev Install", "PrismDock 0.3 (Vencord-based)")
        body = body.replace('urlLink("vencord.dev", "https://vencord.dev")', 'urlLink("Guide", "https://github.com/404rez/PrismDock#readme")')
        body = body.replace("https://github.com/Vendicated/Vencord","https://github.com/404rez/PrismDock")
        body = body.replace("https://github.com/Vencord/Installer","https://github.com/404rez/PrismDock")
        body = body.replace("PrismDock 0.3 (Vencord-based)", "Windows   /   1.9.0")
        body = body.replace("PrismDock","HexCord").replace("404rez/HexCord","404rez/PrismDock")
        body = body.replace("Support & FAQ","Issues").replace("Select a Discord Install","Choose a client")
        body = body.replace("textSize(40)", "textSize(29)").replace("#f5edca, #282828","#f7f7f8, #17181a")
        if name == "gui":
            body = body.replace("ui.Image(icon).Style(s.Width(60), s.Height(60)", "ui.Image(icon).Style(s.Width(46), s.Height(46), s.Background(s.Hex(\"#17181a\")), s.Radius(10)")
            body = body.replace('ui.Text(windowTitle)', 'ui.Text("HexCord")')
            body = body.replace('s.TextColor(yellow))', 's.TextColor(grey2))')
        file.write_text(header + "package gui" + body, encoding="utf8")


def build(archive, dist, output):
    if hashlib.sha256(archive.read_bytes()).hexdigest() != SHA:
        raise ValueError("Expected the pinned Installer v1.6.1 source archive")
    if "Updater Disabled: true" not in (dist / "patcher.js").read_text(encoding="utf8")[:256]:
        raise ValueError("Rebuild with --disable-updater")
    if "HexCord" not in (dist / "renderer.js").read_text(encoding="utf8"):
        raise ValueError("Expected a PrismDock desktop build")
    with tempfile.TemporaryDirectory() as work:
        with zipfile.ZipFile(archive) as source:
            source.extractall(work)
        root = Path(work) / "Installer-1.6.1"
        customize(root)
        bundle = root / "installer/prismdist"
        bundle.mkdir()
        (bundle / "owner.txt").write_bytes(b"PrismDock")
        shutil.copyfile(HERE.parent / "LICENSE", bundle / "LICENSE")
        for name in ("patcher.js", "preload.js", "renderer.js", "renderer.css",
                     "patcher.js.LEGAL.txt", "renderer.js.LEGAL.txt"):
            if not (dist / name).stat().st_size:
                raise ValueError(name)
            shutil.copyfile(dist / name, bundle / name)
        env = dict(os.environ, CGO_ENABLED="0")
        for args in (["test", "-count=1", "-v", "./installer"],
                     ["build", "-trimpath", "-ldflags=-s -w -H=windowsgui", "-o", str(output.resolve()), "."]):
            subprocess.run(["go", args[0], "-mod=readonly", "-tags=static", *args[1:]],
                           env=env, cwd=root, check=True)


if __name__ == "__main__":
    build(*map(Path, sys.argv[1:]))

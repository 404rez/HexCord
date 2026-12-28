"""Exercise a disposable Chromium profile. Never load a Discord URL."""
from pathlib import Path
import tempfile
import sys
from playwright.sync_api import sync_playwright

directory = Path(__file__).resolve().parents[1]
extension = Path(sys.argv[1]).resolve() / "dist/chromium-unpacked"
with sync_playwright() as pw, tempfile.TemporaryDirectory() as profile:
    ctx = pw.chromium.launch_persistent_context(profile,channel="chromium",headless=True,offline=True,
        args=[f"--disable-extensions-except={extension}", f"--load-extension={extension}", "--disable-background-networking"])
    try:
        worker=ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event("serviceworker", timeout=10000)
        assert worker.evaluate("chrome.runtime.getManifest().name")=="HexCord for Discord"
        print("Extension registered")
        tab=ctx.new_page()
        errors=[]
        tab.on("pageerror",lambda e: errors.append(str(e)))
        tab.goto((directory/"studio/index.html").as_uri())
        tab.set_default_timeout(2500)
        assert tab.locator('input:checked').count()==2
        tab.click("#clear")
        assert tab.is_disabled("#download")
        for box in tab.locator('input[type=checkbox]').all():
            box.check()
        assert tab.locator('input:checked').count()==6
        assert tab.locator('.mention_demo').evaluate("e => getComputedStyle(e).backgroundImage.includes('linear-gradient')")
        with tab.expect_download() as dl:
            tab.click("#download")
        css=dl.value.path().read_text(encoding="utf-8")
        assert css.count("MallCord CompactCompose")==1 and "url(" not in css
        tab.reload()
        assert tab.locator('input:checked').count()==6
        tab.click("#reset")
        tab.click("#browse")
        assert tab.locator("details").count()==40
        tab.click("#more")
        assert tab.locator("details").count()==80
        for option,n in [("HexCord",733),("Vencord",168),("Catalog only",266)]:
            tab.select_option("#coverage",option)
            assert tab.locator("#count").inner_text().startswith(str(n)+" groups")
        tab.select_option("#coverage","HexCord")
        tab.fill("#query","CompactCompose")
        assert tab.locator("details").count()==1
        tab.select_option("#source","OpenCord")
        tab.select_option("#signal","copies")
        assert tab.locator("details").count()==1
        tab.fill("#query","xyznevermatches")
        assert tab.locator("details").count()==0
        tab.click("#studio")
        for width in [390,1280]:
            tab.set_viewport_size({"width":width,"height":820})
            assert tab.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors,errors
        print("Preview, export, settings, catalog, filters, layout passed")
    finally:
        ctx.close()

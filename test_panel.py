"""Exercise the actual panel with fixture data and no Discord session."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

qa=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chromium",headless=True)
    page=browser.new_page(offline=True,viewport={"width":1040,"height":810})
    page.set_default_timeout(2500)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.goto((qa/"index.html").as_uri())
    page.wait_for_selector(".pd-entry")
    assert page.locator(".pd-entry").count()==104
    page.screenshot(path=str(qa/"settings.png"))
    for tone in ["Crimson","Mint","Lavender","Silver"]:
        page.get_by_role("button",name=tone,exact=True).click()
        assert page.locator(".pd-shell").get_attribute("data-tone")==tone
    for name,count in [("Sends",19),("Style",41),("Patch",15),("Chat",7),("Local",16),("Built-in",2),("Copy",6),("All",106)]:
        page.get_by_role("button",name=name,exact=True).click()
        assert page.locator(".pd-entry").count()==count,name
    page.get_by_role("searchbox").fill("calc")
    assert page.locator(".pd-entry").count()==1
    page.keyboard.press("Escape")
    assert page.get_by_role("searchbox").input_value()==""
    page.get_by_role("searchbox").fill("calc")
    page.get_by_label("Calculator").uncheck()
    page.locator("select").select_option("1")
    assert page.get_by_text("No matches").is_visible()
    page.get_by_role("button",name="Reset filters").click()
    assert page.locator(".pd-entry").count()==106
    assert page.get_by_label("CommandsAPI").is_disabled()
    page.get_by_role("button",name="Compact view").click()
    assert page.locator(".vc-addon-note").first.is_hidden()
    for compact in [True,False]:
        for w in [320,390,768,1024,1440]:
            page.set_viewport_size({"width":w,"height":800})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), w
        page.get_by_role("button",name="Compact view").click()
    assert not errors,errors
    browser.close()
    print("Panel filters, search, sample toggle, disabled dependency, density and responsive widths passed")

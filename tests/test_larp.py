"""Exercise staged LarpTools UI, decoration callbacks and account-scoped IndexedDB."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

qa=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chromium",headless=True)
    page=browser.new_page(viewport={"width":950,"height":810})
    page.set_default_timeout(3500)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda req:errors.append(req.url) if req.url.startswith(("https:","http:")) else None)
    page.goto((qa/"larp.html").as_uri())
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    assert page.evaluate("""()=>{
        let count=0;
        const random=Math.random;
        try {
            for (const id of badgeKeys) {
                const range=tierRange(id);
                if (!range) continue;
                count++;
                const config=id.startsWith("boost_")?{boost:+id.slice(6)}:id.startsWith("nitro_")?{nitro:+id.slice(6)}:{badges:[id]};
                if (!(range.end>range.min)) throw Error(id);
                Math.random=()=>0;
                if(normalize(config).totals[id]!==range.min) throw Error(id);
                Math.random=()=>0.999999999;
                if(normalize(config).totals[id]!==range.end-1) throw Error(id);
                if(id.includes("standout")&&(range.min!==75||range.end!==150))throw Error(id);
                if(normalize({...config,totals:{[id]:range.end}}).totals[id]>=range.end)throw Error(id);
            }
        } finally {Math.random=random;}
        return count;
    }""")==63
    page.evaluate("""() => {
        const dialog=document.createElement("section");
        dialog.id="settings-fixture";
        dialog.setAttribute("role","dialog");
        dialog.hidden=true;
        dialog.innerHTML='<div class="hiddenVisually_test"><h1>Larp</h1></div><div class="breadcrumbText_test">Larp</div><div aria-current="page" data-list-item-id="settings-sidebar___hexcord_larp_panel"><div>Larp</div></div>';
        document.body.append(dialog);
    }""")
    def sidebar(title):
        page.wait_for_function("title => window.sidebarTitle() === title", arg=title)
    click("Tab name")
    field=page.get_by_label("Sidebar name")
    icon=page.locator("#qa-icon [data-tab-icon]")
    expect(icon).to_have_attribute("data-tab-icon","mask")
    choices=page.locator(".hl-icon-grid button")
    expect(choices).to_have_count(178)
    assert choices.evaluate_all("buttons => buttons.every(b=>b.querySelector('svg').getBBox().width>0)")
    assert page.evaluate("normalize({tabIcon:'constructor'}).tabIcon")=="mask"
    search_icons=page.get_by_label("Search icons")
    search_icons.fill("not-an-icon")
    expect(choices).to_have_count(0)
    search_icons.fill("CROWN")
    expect(choices).to_have_count(1)
    choices.first.click()
    expect(page.locator(".hl-tab-preview svg")).to_have_attribute("data-tab-icon","crown")
    expect(icon).to_have_attribute("data-tab-icon","mask")
    field.fill("  My profile  ")
    sidebar("Larp")
    click("Save changes")
    sidebar("My profile")
    expect(page.locator(".hl-root h2")).to_have_text("My profile")
    expect(page.locator("#settings-fixture")).to_have_text("My profile"*3)
    page.reload()
    sidebar("My profile")
    click("Tab name")
    expect(icon).to_have_attribute("data-tab-icon","crown")
    click("Reset icon")
    click("Reset name")
    click("Discard")
    expect(field).to_have_value("My profile")
    expect(page.locator(".hl-tab-preview svg")).to_have_attribute("data-tab-icon","crown")
    click("Reset icon")
    expect(field).to_have_value("My profile")
    field.fill("   ")
    click("Save changes")
    sidebar("Larp")
    expect(icon).to_have_attribute("data-tab-icon","mask")
    click("Badges")
    toggle=page.get_by_role("switch",name="Enable Larp")
    alias=page.get_by_label("Local display name")
    expect(toggle).to_have_attribute("aria-checked","false")
    toggle.click()
    click("Identity")
    alias.fill("Nox")
    page.get_by_label("About me",exact=True).fill("Collecting late nights and good company.")
    username=page.get_by_label("Username",exact=True)
    username.fill("@nightowl")
    assert page.get_by_role("switch").count()==1
    assert page.get_by_text("Appearance",exact=True).count()==0
    assert not page.evaluate("expandLarpBadges()")
    click("Badges")
    buttons=page.locator(".hl-tiers button")
    assert buttons.count()==17 and page.locator(".hl-options button").count()==61
    assert page.locator(".hl-root img").evaluate_all("async imgs=>{await Promise.all(imgs.map(i=>i.decode()));return imgs.length===78 && imgs.every(i=>i.naturalWidth>0)}")
    buttons.nth(7).click()
    buttons.nth(14).click()
    click("Quests")
    click("Discord Staff")
    assert not page.evaluate("localBadges('100')")
    click("Save changes")
    expect(page.get_by_role("status")).to_contain_text("Applied locally")
    page.mouse.move(0,0)
    page.evaluate("scrollTo(0,0)")
    page.screenshot(path=str(qa/"larp-badges.png"))
    assert len(page.evaluate("localBadges('100')"))==4
    assert page.evaluate("!localBadges('101').length && name101.nick==='Original' && name100.nick==='Nox' && !name100.colorString && expandLarpBadges()")
    assert page.evaluate("""()=>{
        const p={userId:"100",bio:"old"},other={userId:"200"};
        const user={id:"100",username:"rez"}, guest={id:"101",username:"guest"};
        return larpUser(user).username==="nightowl" && larpUser(user).globalName==="Nox" &&
            user.username==="rez" && larpUser(guest)===guest && larpProfile(p).bio.startsWith("Collecting") && p.bio==="old" && larpProfile(other)===other;
    }""")
    search=page.get_by_role('searchbox')
    search.fill("streaming")
    assert page.locator(".hl-options button").count()==10
    search.fill("golden bug")
    click("Golden Bug Hunter")
    search.fill("")
    click("Selected (5)")
    assert page.locator(".hl-options button").count()==3
    click("Clear all")
    click("Discard")
    click("Identity")
    page.screenshot(path=str(qa/"larp-identity.png"))
    assert page.locator("aside,.hl-sample,.hl-chat").count()==0
    page.evaluate("""async()=>seedLarp("hexcord.larp.v1.101",{
        enabled:true,profile:false,colorName:true,colorBanner:true,username:"@second",
        badges:["profile_lootbox","early_supporter","quest_completed","apps_premium_app",
                "guild_tags_wind","legacy_certified_moderator","nitro_variants_classic_nitro"]
    })""")
    page.evaluate("switchAccount('101')")
    click("Identity")
    expect(alias).to_have_value("")
    expect(username).to_have_value("second")
    assert page.evaluate("localBadges('101')")==["hexcord-larp-early_supporter","hexcord-larp-quest_completed","hexcord-larp-certified_mod"]
    assert page.evaluate("larpUser({id:'101',username:'guest'}).globalName==='guest' && !name101.colorString")
    assert not page.evaluate("localBadges('100')")
    page.evaluate("switchAccount('100')")
    click("Identity")
    expect(alias).to_have_value("Nox")
    expect(username).to_have_value("nightowl")
    username.fill("hey")
    alias.fill("rez")
    page.evaluate("""()=>{
        document.body.insertAdjacentHTML("afterbegin", '<div id="demo"><div role="dialog"><div class="categories_test"><div class="baseControlItemTrailingElement_test"><div class="stack_test"><div id="accountValue" class="defaultColor_test">rez</div><button>Edit username</button></div></div><input value="rez"></div></div><div class="userProfileOuter_x"><div class="displayName_x">rez</div><span class="userTagUsername_x">rez</span><div class="badgeList_x"><img><button>+4</button></div></div><div class="panels_x"><div class="nameTag_x"><span class="title_x">rez</span><span class="username_x">@rez</span></div></div><div class="username_x" id="untouched">rez</div></div>');
        const img=document.querySelector("#demo img");img.src=badgeData("100")[0].iconSrc;
    }""")
    click("Save changes")
    expect(page.locator(".userTagUsername_x")).to_have_text("hey")
    expect(page.locator(".panels_x .username_x")).to_have_text("@hey")
    expect(page.locator("#accountValue")).to_have_text("hey")
    expect(page.locator("#demo input")).to_have_value("rez")
    page.evaluate("document.querySelector('#accountValue').firstChild.data='rez'")
    expect(page.locator("#accountValue")).to_have_text("hey")
    page.evaluate("()=>{window.nativeEdit=false; document.querySelector('#demo button').onclick=()=>window.nativeEdit=true;}")
    click("Edit username")
    field=page.locator(".hl-username input")
    expect(field).to_have_value("hey")
    field.fill("unsaved")
    page.locator(".hl-username").get_by_text("Cancel").click()
    for before,after in [("hey","localname"),("localname","hey")]:
        click("Edit username")
        expect(field).to_have_value(before)
        field.fill(after)
        click("Done")
        expect(page.locator("#accountValue")).to_have_text(after)
        assert not page.evaluate("window.nativeEdit")
    click("Edit username")
    click("Edit Discord account")
    assert page.evaluate("window.nativeEdit")
    expect(page.locator("#demo input")).to_have_value("rez")
    expect(page.locator(".hl-username")).to_have_count(0)
    expect(page.locator("#untouched")).to_have_text("rez")
    expect(page.locator(".displayName_x")).to_have_text("rez")
    expect(page.locator(".badgeList_x")).to_be_hidden()
    expect(page.locator(".hl-local>button")).to_have_count(4)
    page.evaluate("document.querySelector('#demo').remove()")
    click("Badges")
    click("Phenomenon · 5,000+ hours")
    click("Early Supporter")
    click("HypeSquad Bravery")
    click("Last Meadow")
    click("Save changes")
    expect(page.get_by_role("status")).to_contain_text("Applied locally")
    page.evaluate("""()=>{for(const id of ["100","101"]){
        const el=document.createElement("div");el.id="row"+id;document.body.prepend(el);mountRow(el,id);
    }}""")
    expect(page.locator("#row100 .hl-local>button")).to_have_count(7)
    expect(page.locator("#row101 .hl-local")).to_have_count(0)
    expect(page.locator("#row100 .hl-local>button").last).to_have_text("+2")
    row=page.locator("#row100 .hl-local")
    row.locator(":scope>button").first.hover()
    expect(row.locator(".hl-tip strong")).to_contain_text("Nitro")
    assert page.evaluate("""()=> {
        const start=new Date(badgeData("100").find(b=>b.id.endsWith("nitro_8")).obtainedAt);
        const duration=Number(badgeData("100").find(b=>b.id.endsWith("nitro_8")).detail.split(" · ")[1].split(" ")[0]);
        const shown=document.querySelector("#row100 .hl-tip small").textContent;
        const [day,month,year]=shown.replace("Subscriber since ","").split("/").map(Number);
        return year>1900 && day>=1 && (start.getFullYear()-year)*12+start.getMonth()+1-month===duration;
    }""")
    pencil=row.locator(".hl-pencil button")
    pencil.hover()
    expect(row.get_by_role("tooltip")).to_have_text("Customise your badges")
    page.evaluate("window.noTooltipHost=true")
    row.locator(":scope>button").first.hover()
    expect(row.locator(".hl-backup:popover-open strong")).to_contain_text("Nitro")
    pencil.hover()
    expect(row.locator(".hl-backup:popover-open")).to_have_text("Customise your badges")
    page.evaluate("window.noTooltipHost=false")
    pencil.click()
    quick=page.locator(".hl-quick")
    expect(quick.locator(".hl-tile button")).to_have_count(8)
    tiles=quick.locator(".hl-tile button")
    initial=tiles.first.get_attribute("aria-label")
    cells=quick.locator(".hl-tile")
    cells.nth(1).hover()
    expect(tiles.nth(1)).to_have_css("opacity","1")
    expect(tiles.first).to_have_css("pointer-events","none")
    expect(tiles.nth(1)).to_have_css("pointer-events","auto")
    tiles.nth(1).click()
    expect(tiles.nth(1)).to_have_attribute("aria-expanded","true")
    actions=quick.get_by_role("menu")
    expect(actions).to_have_css("animation-name","none")
    expect(actions).to_have_css("width","176px")
    expect(actions.get_by_role("menuitem").first).to_have_css("height","36px")
    page.keyboard.press("ArrowDown")
    expect(actions.get_by_role("menuitem").last).to_be_focused()
    page.keyboard.press("Escape")
    expect(tiles.nth(1)).to_have_attribute("aria-expanded","false")
    cells.first.drag_to(cells.nth(1))
    expect(tiles.nth(1)).to_have_attribute("aria-label",initial)
    tiles.nth(1).press("ArrowLeft")
    expect(tiles.first).to_have_attribute("aria-label",initial)
    cells.first.click(button="right")
    menu=quick.get_by_role("menu")
    expect(menu.get_by_role("menuitem",name="View Badge Details")).to_be_visible()
    page.keyboard.press("Escape")
    expect(menu).to_have_count(0)
    cells.first.hover()
    tiles.first.click()
    menu.get_by_role("menuitem",name="Hide Badge",exact=True).click()
    expect(quick.locator(".hl-eye")).to_have_count(1)
    expect(row.locator(":scope>button").last).to_have_text("+1")
    expect(row.locator(":scope>button").first).not_to_have_attribute("aria-label",initial)
    expect(quick).to_be_visible()
    click("View Badges")
    click("Close")
    expect(row.locator(":scope>button").last).to_have_text("+1")
    row.hover()
    pencil.click()
    expect(quick.locator(".hl-eye")).to_have_count(1)
    cells.last.hover()
    expect(cells.last.locator(".hl-eye")).to_have_css("opacity","1")
    tiles.last.click()
    menu.get_by_role("menuitem",name="Unhide Badge").click()
    expect(quick.locator(".hl-eye")).to_have_count(0)
    expect(row.locator(":scope>button").last).to_have_text("+2")
    page.keyboard.press("Escape")
    expect(row.locator(":scope>button").last).to_have_text("+1")
    row.hover()
    pencil.click()
    cells.last.hover()
    tiles.last.click()
    menu.get_by_role("menuitem",name="Unhide Badge").click()
    cells.last.drag_to(cells.first)
    expect(tiles.first).to_have_attribute("aria-label",initial)
    quick.evaluate("el=>Promise.allSettled(el.getAnimations({subtree:true}).map(a=>a.finished))")
    cells.first.hover()
    tiles.first.click()
    menu.get_by_role("menuitem",name="View Badge Details").click()
    expect(page.locator(".hl-detail strong")).to_have_text("Nitro Opal")
    click("Close")
    row.hover()
    pencil.click()
    click("View Badges")
    click("Close")
    page.locator("#row100 .hl-local>button").last.click()
    viewer=page.get_by_role("dialog",name="Your badges")
    viewer.get_by_role("button", name="Phenomenon · 5,000+ hours").click()
    expect(viewer.locator(".hl-levels>.hl-level")).to_have_count(10)
    expect(viewer.locator(".hl-progress")).to_contain_text("Highest tier")
    amount=viewer.locator(".hl-detail>small").last.inner_text().split(" streamed")[0]
    assert 5000<=int(amount.split()[0].replace(",",""))<10000 and amount.endswith(" hours")
    assert amount in page.evaluate("badgeData('100').find(b=>b.id.includes('phenomenon')).detail")
    expect(viewer.get_by_text("Manage in Larp",exact=False)).to_have_count(0)
    viewer.screenshot(path=str(qa/"larp-viewer.png"))
    def check_static_level(level):
        detail=viewer.locator(".hl-detail")
        expect(detail.locator(".hl-levels :is(button,a,[tabindex],[aria-pressed])")).to_have_count(0)
        choice=detail.locator(".hl-level").nth(level)
        def snapshot():
            return [detail.inner_text(), detail.locator(":scope > img").get_attribute("src"),
                    detail.locator("progress").evaluate("p=>[p.value,p.max]"),
                    viewer.locator('.hl-tiles [aria-pressed=true] img').get_attribute("src"),
                    page.locator("#row100 img").evaluate_all("imgs=>imgs.map(img=>img.src)")]
        before=snapshot()
        choice.hover()
        assert choice.evaluate("el=>getComputedStyle(el).cursor")=="default"
        choice.click()
        assert snapshot()==before
    check_static_level(1)
    check_static_level(5)
    assert page.evaluate("localBadges('100').some(k=>k.includes('phenomenon'))")
    viewer.locator(".hl-tiles").first.locator("button").first.click()
    check_static_level(2)
    expect(viewer.locator(".hl-detail strong")).to_have_text("Nitro Opal")
    nitro=viewer.locator(".hl-detail>small").last.inner_text()
    assert nitro.startswith("Subscriber since ") and "Unlocked" in nitro
    expect(viewer.get_by_role("button",name="Nitro Home")).to_be_visible()
    assert page.evaluate("localBadges('100').includes('hexcord-larp-nitro_8')")
    viewer.locator(".hl-tiles").last.locator("button").first.click()
    expect(viewer.locator(".hl-detail>small").last).to_have_text("Available to unlock")
    viewer.get_by_role("button", name="Early Supporter").click()
    expect(viewer.locator("p")).to_contain_text("subscription")
    viewer.get_by_role("button",name="Customise Your Badges").click()
    viewer.locator(".hl-tiles button").nth(1).press("ArrowLeft")
    viewer.get_by_role("button", name="Early Supporter").click()
    viewer.get_by_role("button",name="Save changes").click()
    expect(viewer).to_be_hidden()
    expect(page.locator("#row100 .hl-local>button").last).to_have_text("+1")
    page.locator("#row100 .hl-local>button").first.click()
    expect(viewer.locator(".hl-detail strong")).to_have_text("Level 7")
    page.keyboard.press("Escape")
    expect(viewer).to_be_hidden()
    page.reload()
    click("Identity")
    expect(alias).to_have_value("rez")
    expect(username).to_have_value("hey")
    assert len(page.evaluate("localBadges('100')"))==8
    assert amount in page.evaluate("badgeData('100').find(b=>b.id.includes('phenomenon')).detail")
    click("Badges")
    expect(buttons.nth(7)).to_have_attribute("aria-pressed","true")
    assert buttons.nth(7).locator("img").get_attribute("src")==page.evaluate("badgeData('100').find(b=>b.id.endsWith('nitro_8')).iconSrc")
    buttons.nth(2).click()
    click("Standout · 75 hours")
    click("Save changes")
    expect(page.get_by_role("status")).to_contain_text("Applied locally")
    assert len(page.evaluate("localBadges('100')"))==8
    assert page.evaluate("localBadges('100').some(k=>k.includes('standout')) && !localBadges('100').some(k=>k.includes('phenomenon'))")
    assert page.evaluate("localBadges('100').includes('hexcord-larp-nitro_3')")
    assert 6<=int(page.evaluate("badgeData('100').find(b=>b.id.endsWith('nitro_3')).detail").split(" · ")[1].split()[0])<12
    page.set_viewport_size({"width":390,"height":800})
    for tab in ["Identity","Badges"]:
        click(tab)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    click("Reset")
    click("Discard")
    page.evaluate("""()=>{
        document.body.insertAdjacentHTML("afterbegin",'<div class="userProfileOuter_x"><span class="userTagUsername_x">rez</span><div class="badgeList_x"><img></div></div>');
        document.querySelector(".badgeList_x img").src=badgeData("100")[0].iconSrc;
    }""")
    expect(page.locator(".userTagUsername_x")).to_have_text("hey")
    expect(page.locator(".badgeList_x")).to_be_hidden()
    toggle.click()
    click("Save changes")
    expect(page.locator(".userTagUsername_x")).to_have_text("rez")
    expect(page.locator(".badgeList_x")).to_be_visible()
    expect(page.locator(".hl-local")).to_have_count(0)
    expect(page.get_by_role("status")).to_contain_text("Larp is off")
    assert not page.evaluate("localBadges('100')")
    assert page.evaluate("!expandLarpBadges() && larpUser({id:'100',username:'rez'}).username==='rez'")
    page.evaluate("""async()=>{
        await seedLarp("hexcord.larp.v1.102",{enabled:true,badges:badgeKeys.filter(k=>!k.startsWith("nitro_")&&!k.startsWith("boost_")).slice(0,21)});
        switchAccount("102");
        const el=document.createElement("div");el.id="many";document.body.prepend(el);mountRow(el,"102");
    }""")
    expect(page.locator("#many .hl-local>button")).to_have_count(7)
    expect(page.locator("#many .hl-local>button").last).to_have_text("+15")
    page.locator("#many .hl-local>button").last.click()
    expect(viewer.locator(".hl-tiles").first.locator("button")).to_have_count(21)
    viewer.locator(".hl-tiles").first.locator("button").last.click()
    assert viewer.evaluate("el=>el.scrollWidth<=el.clientWidth")
    page.evaluate("stopLarp()")
    assert page.evaluate("cleaned()")
    page.add_init_script("window.fixtureMini=true")
    page.reload()
    page.evaluate("switchAccount('103')")
    expect(toggle).to_have_attribute("aria-checked","false")
    toggle.click()
    click("Badges")
    page.evaluate("""()=>{const el=document.createElement("div");el.id="native";document.body.prepend(el);mountRow(el,"103")}""")
    for index,title,action,duration in [(0,"Bronze","Unlocked","1000ms"),(1,"Silver","Level up","1250ms")]:
        page.locator(".hl-tiers button").nth(index).click()
        click("Save changes")
        mini=page.locator("#native [data-mini='Nitro "+title+"']")
        mini.hover()
        expect(mini).to_have_attribute("data-label",action)
        expect(mini).to_have_attribute("data-time",duration)
        expect(mini.locator("[data-hero=small]")).to_have_count(1)
        if index:
            expect(mini.locator("[data-hero]")).to_have_attribute("data-prior","Bronze")
        page.mouse.move(0,0)
        expect(mini.locator("[data-hero]")).to_have_count(0)
        mini.hover()
        expect(mini.locator("[data-hero]")).to_have_count(0)
    assert not errors,errors
    browser.close()
print("Larp UI, 78 images, apply, per-account isolation, reload, responsive sizing and cleanup passed")

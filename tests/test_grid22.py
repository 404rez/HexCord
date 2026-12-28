"""Check mobile, desktop, keyboard focus, batch selection and real tool dialogs in the staged Chromium preview."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
qa=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',headless=True)
    page=browser.new_page(viewport={'width':980,'height':670})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((qa/'index.html').as_uri())
    def focus():
        page.get_by_role('searchbox').first.focus()
        assert page.evaluate("""[document.activeElement,document.activeElement.parentElement].every(el=>{
            const style=getComputedStyle(el);
            return style.outlineStyle==='none' && style.boxShadow==='none';
        })""")
    def grid(name,columns):
        focus()
        page.wait_for_function('n=>getComputedStyle(document.querySelector(".pd-community .pd-grid")).gridTemplateColumns.split(" ").length===n',arg=columns,timeout=3500)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.screenshot(path=str(qa/(name+'22.png')))
    focus()
    page.get_by_role('button',name='Community plugins').click()
    grid('browse',3)
    def check_popup(label,shot):
        trigger=page.get_by_role("button",name=label,exact=True)
        trigger.click()
        choices=page.locator(".pd-community .pd-popup")
        assert choices.is_visible()
        assert not page.locator(".pd-community select").count()
        assert choices.evaluate("el=>el.getBoundingClientRect().left>=0 && el.getBoundingClientRect().right<=innerWidth")
        if label=="Filter plugins":
            options=choices.get_by_role("radio").all_text_contents()
            assert len(options)==3+len({p['kind'] for p in json.loads(Path('overlay/logic/packages.json').read_text())})
            assert not any("New in" in o or "Release" in o for o in options)
        page.screenshot(path=str(qa/(shot+".png")))
        page.keyboard.press("ArrowDown")
        page.keyboard.press("Escape")
        assert trigger.evaluate("el=>el===document.activeElement && el.ariaExpanded==='false'")
        trigger.click()
        page.get_by_label("Search community").click()
        assert not choices.count()
    check_popup('Filter plugins','dropdown')
    page.get_by_role('button',name='Directory (').click()
    grid('directory',3)
    page.set_viewport_size({'width':390,'height':770})
    grid('mobile',1)
    check_popup('Repository status','status-mobile')
    page.get_by_role('button',name='Browse (').click()
    grid('phone',1)
    check_popup('Filter plugins','dropdown-mobile')
    page.set_viewport_size({'width':980,'height':670})
    page.get_by_label('Select CopyFolderId',exact=True).check()
    assert page.get_by_role('button',name='Review & install (1)').is_enabled()
    page.get_by_role('button',name='Clear selection').click()
    recipes=json.loads(Path('overlay/logic/recipes22.json').read_text())
    page.evaluate("""async recipes=>{
        for(const [name,rule] of Object.entries(recipes)){
            const release=batchTest21.activate22(name,JSON.stringify(rule));
            const items=[];
            previewMenus.get("message")(items,{message:{author:{id:"915",username:"Sara"},channel_id:"123",id:"990",content:"Hello world, hello again. https://example.org/link"}});
            items[0].props.children[0].props.action();
            const panel=document.querySelector('dialog[open]');
            if(!panel||!panel.textContent.includes(name)||/TypeError|ReferenceError/.test(panel.textContent))throw Error(name+" "+panel?.textContent);
            const press=label=>[...panel.querySelectorAll('button')].find(b=>b.textContent===label).click();
            if(name==='MessageBookmarks'){
                press('Save selection');press('Saved');
                if(!panel.textContent.includes("Hello world"))throw Error(name);
            }
            if(name==='MessageNotifier'){press('Start alerts');press('Stop alerts');}
            if(name==='Eqexportmessages'){
                press('Export JSON');
                if(!JSON.parse(await previewFile.text())[0].value.startsWith("Hello world"))throw Error(name);
            }
            release();
            if(document.querySelector('dialog[open]')||previewMenus.size)throw Error(name+" cleanup");
        }
    }""",recipes)
    assert not errors,errors
    print('Grid, focus, selection and',len(recipes),'tool dialogs passed')
    browser.close()

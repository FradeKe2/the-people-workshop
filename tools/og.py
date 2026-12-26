#!/usr/bin/env python3
"""Make the preview image of each locomotive (assets/og/<id>.jpg, 1200x630), shown when its page is shared.

    python3 tools/og.py            all locomotives
    python3 tools/og.py sp-gs-1    only this one
Needs: pip install playwright && playwright install chromium. Then run node tools/build.mjs.
"""
import base64, html, json, pathlib, sys, tempfile
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
raw = (ROOT / "assets/data.js").read_text(encoding="utf-8")
data = json.loads(raw[raw.index("{"):raw.rindex("}") + 1])
en = lambda v: v.get("en", "") if isinstance(v, dict) else (v or "")
e = lambda s: html.escape(str(s))
out = ROOT / "assets/og"; out.mkdir(exist_ok=True)

CSS = """
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#0c0d0f;color:#fff;font-family:Inter,"Helvetica Neue",Arial,sans-serif;position:relative;overflow:hidden}
.view{position:absolute;left:0;top:0;width:1200px;height:478px;overflow:hidden}
.pic{position:absolute;left:0;top:-62px;width:1200px;min-height:540px;object-fit:cover}
.none{background:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px) 0 0/24px 24px,linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px) 0 0/24px 24px,linear-gradient(#0c0d0f 45%,#3a0c13)}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,13,15,.62) 0,rgba(12,13,15,0) 28%,rgba(12,13,15,0) 90%,#0c0d0f 100%)}
.top{position:absolute;left:52px;right:52px;top:34px;display:flex;justify-content:space-between;align-items:center;font-size:27px;font-weight:600}
.brand{display:flex;gap:14px;align-items:center}
.tag{position:absolute;right:0;bottom:4px;font-weight:600;background:#9b111e;border-radius:10px;padding:9px 20px 10px;font-size:25px}
.tag.wip{background:#33363b}
.low{position:absolute;left:52px;right:52px;bottom:32px}
h1{font-size:66px;line-height:1.05;letter-spacing:-.03em;font-weight:700}
h1.long{font-size:56px}
p{margin-top:8px;font-size:32px;color:#dcdde1;font-weight:500}
.bar{position:absolute;left:0;right:0;bottom:0;height:10px;background:#9b111e}
"""
GEAR = '<svg width="38" height="38" viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="none" stroke="#d0202c" stroke-width="6" stroke-dasharray="5.5 5.5"/><circle cx="20" cy="20" r="5" fill="#fff"/></svg>'

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1200, "height": 630})
    for l in data["locos"]:
        if l.get("template") or (sys.argv[1:] and l["id"] not in sys.argv[1:]): continue
        wip = l.get("status") == "preparing"
        img = (l.get("images") or [None])[0]
        pic = f'<img class="pic" src="data:image/jpeg;base64,{base64.b64encode((ROOT / img).read_bytes()).decode()}">' if img else '<div class="pic none"></div>'
        sub = " · ".join(x for x in [l.get("wheels"), en(l.get("railway")), ", ".join(l.get("trainz", []))] if x)
        pg.set_content(f'<style>{CSS}</style><div class="view">{pic}<div class="shade"></div></div><div class="top"><span class="brand">{GEAR}The People Workshop</span></div>'
                       f'<div class="low"><h1 class="{"long" if len(l["name"]) > 30 else ""}">{e(l["name"])}</h1><p>{e(sub)}</p><span class="tag{" wip" if wip else ""}">{"In preparation for Trainz" if wip else "Free for Trainz"}</span></div><div class="bar"></div>')
        pg.wait_for_timeout(200)
        pg.screenshot(path=str(out / f'{l["id"]}.jpg'), type="jpeg", quality=86)
        print("assets/og/" + l["id"] + ".jpg")
    if not sys.argv[1:]:  # general preview image of the site
        l = next(x for x in data["locos"] if x.get("images") and x.get("status") != "preparing")
        src = base64.b64encode((ROOT / l["images"][0]).read_bytes()).decode()
        pg.set_content(f"""<style>*{{box-sizing:border-box;margin:0}}
body{{width:1200px;height:630px;color:#fff;font-family:Inter,Arial,sans-serif;display:grid;grid-template-columns:400px 1fr;gap:36px;align-items:center;padding:0 48px 0 56px;
background:linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px) 0 0/24px 24px,linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px) 0 0/24px 24px,linear-gradient(#0c0d0f 45%,#330d13)}}
.plate{{display:inline-block;font:700 19px "Liberation Mono",monospace;border:2px solid #fff;border-radius:8px;padding:8px 13px;background:#0c0d0f}}
h1{{font:700 71px/1.06 "Liberation Serif",Georgia,serif;margin:26px 0 22px}} p{{font-size:29px;line-height:1.3}}
.f{{position:relative}} img{{display:block;width:100%;border-radius:18px;border:2px solid #fff}} .c{{font:700 19px "Liberation Mono",monospace;margin-top:14px}}</style>
<div><span class="plate">WORKSHOP LOG · EST. 2026</span><h1>The People Workshop</h1><p>Free steam locomotives for Trainz. No payware.</p></div>
<div class="f"><img src="data:image/jpeg;base64,{src}"><div class="c">{e(l["name"])} · {e(l["wheels"])}</div></div>""")
        pg.wait_for_timeout(200); pg.screenshot(path=str(ROOT / "assets/og.jpg"), type="jpeg", quality=88); print("assets/og.jpg")
    b.close()

#!/usr/bin/env python3
"""Make the preview images shown when a page is shared (1200x630): assets/og.jpg and assets/og/<id>.jpg.

    python3 tools/og.py            all of them
    python3 tools/og.py sp-gs-1    only this locomotive
Needs Node, and: pip install playwright && playwright install chromium. Then run node tools/build.mjs.
"""
import base64, html, json, pathlib, subprocess, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
raw = (ROOT / "assets/data.js").read_text(encoding="utf-8")
data = json.loads(raw[raw.index("{"):raw.rindex("}") + 1])
en = lambda v: v.get("en", "") if isinstance(v, dict) else (v or "")
e = lambda s: html.escape(str(s))
b64 = lambda p: base64.b64encode((ROOT / p).read_bytes()).decode()
diagram = lambda l: subprocess.run(["node", "-e", "const {create}=require(process.argv[1]);process.stdout.write(create().wheels({wheels:process.argv[2]}))", str(ROOT / "assets/render.js"), l.get("wheels", "")], capture_output=True, text=True, check=True).stdout
(ROOT / "assets/og").mkdir(exist_ok=True)

CSS = "".join(f'@font-face{{font-family:Plex;font-weight:{w};src:url(data:font/woff2;base64,{b64(f"assets/fonts/plex-sans-{w}.woff2")})}}' for w in (400, 500)) + """
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#0d0d0f;color:#ecebe9;font:400 30px/40px Plex;position:relative;overflow:hidden}
img{position:absolute;left:0;top:0;width:1200px;height:500px;object-fit:cover;object-position:50% 62%;-webkit-mask-image:linear-gradient(#000 78%,transparent)}
.low{position:absolute;left:56px;right:56px;bottom:40px}
h1{font-weight:500;font-size:64px;line-height:72px;letter-spacing:-.02em}
.m{display:flex;align-items:center;gap:20px;color:#a9a8ab;margin-top:8px}.m svg{height:26px;width:auto}
.r{margin-left:auto}
.site img{top:130px;-webkit-mask-image:linear-gradient(transparent,#000 40%,#000 84%,transparent)}
.site .t{position:absolute;left:56px;top:44px}.site h1{font-size:84px;line-height:92px;letter-spacing:-.03em}
"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1200, "height": 630})
    def shot(body, out, cls=""):
        pg.set_content(f'<style>{CSS}</style><body class="{cls}">{body}'); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(200)
        pg.screenshot(path=str(ROOT / out), type="jpeg", quality=88); print(out)
    picture = lambda l: f'<img src="data:image/jpeg;base64,{b64(l["images"][0])}">' if l.get("images") else ""
    for l in data["locos"]:
        if l.get("template") or (sys.argv[1:] and l["id"] not in sys.argv[1:]): continue
        note = "In preparation for Trainz" if l.get("status") == "preparing" else "Free for Trainz"
        shot(f'{picture(l)}<div class="low"><h1>{e(l["name"])}</h1><div class="m">{diagram(l)}<span>{e(l["wheels"])}</span><span>{e(en(l["railway"]))}</span><span class="r">{note}</span></div></div>', f'assets/og/{l["id"]}.jpg')
    if not sys.argv[1:]:
        l = next(x for x in data["locos"] if x.get("images") and x.get("status") != "preparing")
        shot(f'{picture(l)}<div class="t"><h1>The People Workshop</h1><div class="m">Free steam locomotives for Trainz</div></div>', "assets/og.jpg", "site")
    b.close()

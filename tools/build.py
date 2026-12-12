#!/usr/bin/env python3
"""Regenerate feed.xml (RSS) and sitemap.xml from assets/data.js.

Run from the repository root after editing assets/data.js:
    python3 tools/build.py
"""
import json, pathlib, datetime
from email.utils import format_datetime
from xml.sax.saxutils import escape

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://fradeke2.github.io/the-people-workshop/"

raw = (ROOT / "assets/data.js").read_text(encoding="utf-8").strip()
data = json.loads(raw[raw.index("{"):raw.rindex("}") + 1])

def text(v, lang="en"):
    return v.get(lang) or v.get("en", "") if isinstance(v, dict) else (v or "")

def rfc822(d):
    y, m, day = map(int, d.split("-"))
    return format_datetime(datetime.datetime(y, m, day, 12, 0, tzinfo=datetime.timezone.utc))

items = []
for n in sorted(data.get("news", []), key=lambda n: n.get("date", ""), reverse=True):
    items.append(f"""    <item>
      <title>{escape(text(n["title"]))}</title>
      <link>{SITE}</link>
      <guid isPermaLink="false">{escape(n["date"] + "-" + text(n["title"]))}</guid>
      <pubDate>{rfc822(n["date"])}</pubDate>
      <description>{escape(text(n["text"]))}</description>
    </item>""")
for l in data.get("locos", []):
    if l.get("template") or not l.get("released"):
        continue
    items.append(f"""    <item>
      <title>{escape("New locomotive: " + l["name"])}</title>
      <link>{SITE}#loco-{l["id"]}</link>
      <guid isPermaLink="false">loco-{escape(l["id"])}-{escape(l.get("version", ""))}</guid>
      <pubDate>{rfc822(l["released"])}</pubDate>
      <description>{escape(text(l.get("desc")))}</description>
    </item>""")

last = max([n.get("date", "") for n in data.get("news", [])] or [datetime.date.today().isoformat()])
feed = f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>The People Workshop</title>
    <link>{SITE}</link>
    <description>High-quality steam locomotives for Trainz, free of charge whenever possible.</description>
    <language>en</language>
    <lastBuildDate>{rfc822(last)}</lastBuildDate>
{chr(10).join(items)}
  </channel>
</rss>
"""
(ROOT / "feed.xml").write_text(feed, encoding="utf-8")

sitemap = f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>{SITE}</loc>
    <lastmod>{last}</lastmod>
    <xhtml:link rel="alternate" hreflang="en" href="{SITE}"/>
    <xhtml:link rel="alternate" hreflang="fr" href="{SITE}fr/"/>
  </url>
  <url>
    <loc>{SITE}fr/</loc>
    <lastmod>{last}</lastmod>
    <xhtml:link rel="alternate" hreflang="en" href="{SITE}"/>
    <xhtml:link rel="alternate" hreflang="fr" href="{SITE}fr/"/>
  </url>
</urlset>
"""
(ROOT / "sitemap.xml").write_text(sitemap, encoding="utf-8")
print(f"feed.xml: {len(items)} item(s); sitemap.xml updated")

"""Fetch a podcast RSS feed and write it as JSON for the static site.

Usage: python3 scripts/fetch_feed.py [FEED_URL] [OUTPUT_PATH]

The feed URL defaults to the one in feed.json at the repo root. Standard
library only, so it runs on GitHub Actions without installing anything.
"""
import json
import os
import sys
import urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser

ITUNES = "{http://www.itunes.com/dtds/podcast-1.0.dtd}"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class _TextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data)


def html_to_text(value):
    """Feed descriptions are often HTML; the site shows them as plain text."""
    if not value:
        return ""
    parser = _TextExtractor()
    parser.feed(value)
    return " ".join("".join(parser.parts).split())


def _text(el, tag):
    found = el.find(tag)
    return (found.text or "").strip() if found is not None and found.text else ""


def _image(el):
    found = el.find(ITUNES + "image")
    if found is not None and found.get("href"):
        return found.get("href")
    return _text(el, "image/url")


def _iso_date(value):
    try:
        return parsedate_to_datetime(value).isoformat()
    except (TypeError, ValueError):
        return ""


def parse_feed(xml_bytes):
    channel = ET.fromstring(xml_bytes).find("channel")
    if channel is None:
        raise ValueError("Not an RSS feed: no <channel> element")
    show_image = _image(channel)
    episodes = []
    for item in channel.findall("item"):
        enclosure = item.find("enclosure")
        episodes.append({
            "title": _text(item, ITUNES + "title") or _text(item, "title"),
            "link": _text(item, "link"),
            "published": _iso_date(_text(item, "pubDate")),
            "summary": html_to_text(_text(item, "description") or _text(item, ITUNES + "summary")),
            "image": _image(item) or show_image,
            "audio": enclosure.get("url", "") if enclosure is not None else "",
            "duration": _text(item, ITUNES + "duration"),
            "episode": _text(item, ITUNES + "episode"),
        })
    episodes.sort(key=lambda e: e["published"], reverse=True)
    return {
        "show": {
            "title": _text(channel, "title"),
            "link": _text(channel, "link"),
            "summary": html_to_text(_text(channel, "description")),
            "image": show_image,
        },
        "episodes": episodes,
    }


def main(argv):
    feed_url = argv[1] if len(argv) > 1 else None
    out_path = argv[2] if len(argv) > 2 else os.path.join(ROOT, "data", "episodes.json")
    if not feed_url:
        with open(os.path.join(ROOT, "feed.json")) as f:
            feed_url = json.load(f)["feed_url"]
    req = urllib.request.Request(feed_url, headers={"User-Agent": "podcast-site-feed-sync/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = parse_feed(resp.read())
    data["feed_url"] = feed_url
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"Wrote {len(data['episodes'])} episodes to {out_path}")


if __name__ == "__main__":
    main(sys.argv)

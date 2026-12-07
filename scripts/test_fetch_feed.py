import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch_feed import html_to_text, parse_feed

FEED = b"""<?xml version="1.0"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
<channel>
  <title>Test Show</title>
  <link>https://example.com</link>
  <description>&lt;p&gt;A show.&lt;/p&gt;</description>
  <itunes:image href="https://example.com/show.jpg"/>
  <item>
    <title>Older</title>
    <pubDate>Mon, 01 Jan 2024 10:00:00 -0500</pubDate>
    <description>Plain</description>
    <enclosure url="https://example.com/old.mp3" type="audio/mpeg"/>
  </item>
  <item>
    <title>2: Newer</title>
    <itunes:title>Newer</itunes:title>
    <link>https://example.com/2</link>
    <pubDate>Fri, 01 Mar 2024 10:00:00 -0500</pubDate>
    <description>&lt;p&gt;Hello &lt;b&gt;world&lt;/b&gt;&lt;/p&gt;</description>
    <itunes:image href="https://example.com/ep2.jpg"/>
    <itunes:duration>01:02:03</itunes:duration>
    <itunes:episode>2</itunes:episode>
    <enclosure url="https://example.com/new.mp3" type="audio/mpeg"/>
  </item>
</channel>
</rss>"""


class ParseFeedTest(unittest.TestCase):
    def setUp(self):
        self.data = parse_feed(FEED)

    def test_newest_episode_first(self):
        self.assertEqual([e["title"] for e in self.data["episodes"]], ["Newer", "Older"])

    def test_episode_fields(self):
        ep = self.data["episodes"][0]
        self.assertEqual(ep["summary"], "Hello world")
        self.assertEqual(ep["image"], "https://example.com/ep2.jpg")
        self.assertEqual(ep["audio"], "https://example.com/new.mp3")
        self.assertEqual(ep["duration"], "01:02:03")
        self.assertTrue(ep["published"].startswith("2024-03-01"))

    def test_episode_without_art_falls_back_to_show_art(self):
        self.assertEqual(self.data["episodes"][1]["image"], "https://example.com/show.jpg")

    def test_show_info(self):
        self.assertEqual(self.data["show"]["title"], "Test Show")
        self.assertEqual(self.data["show"]["summary"], "A show.")

    def test_rejects_non_rss(self):
        with self.assertRaises(ValueError):
            parse_feed(b"<html></html>")

    def test_html_to_text_collapses_whitespace(self):
        self.assertEqual(html_to_text("<p>a\n\n  b</p>"), "a b")


if __name__ == "__main__":
    unittest.main()

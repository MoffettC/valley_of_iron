"""Run once, with internet, to keep the game's two fonts in the project so it looks right offline."""
import re
import urllib.request
from pathlib import Path

FONTS = Path(__file__).resolve().parent / "src" / "fonts"
CSS = "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;600&family=Saira+Stencil+One&display=swap"
# Without a browser's name Google sends the older, larger font format.
BROWSER = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36"}


def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=BROWSER), timeout=30) as reply:
        return reply.read()


def main():
    css = fetch(CSS).decode("utf-8")
    FONTS.mkdir(parents=True, exist_ok=True)
    for n, url in enumerate(sorted(set(re.findall(r"url\((https://fonts\.gstatic\.com/[^)]+\.woff2)\)", css)))):
        name = f"font-{n}.woff2"
        (FONTS / name).write_bytes(fetch(url))
        css = css.replace(url, name)
    if "gstatic" in css or "woff2" not in css:
        raise SystemExit("Google sent an unexpected reply: nothing was changed.")
    (FONTS / "fonts.css").write_text(css, encoding="utf-8")
    print(f"Fonts saved to {FONTS}")


if __name__ == "__main__":
    main()

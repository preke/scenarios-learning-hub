"""Make the repo vehicle lesson a portable, standalone HTML file."""
import argparse
import base64
import html
import re
from pathlib import Path
from urllib.parse import urlsplit

SOURCE = Path(__file__).resolve().with_name("index.html")
DESTINATION = Path("MotorLab-Demo.html")

def attr(tag, name):
    match = re.search(r"""\s""" + name + r"""\s*=\s*(["'])(.*?)\1""", tag, re.I | re.S)
    return html.unescape(match.group(2)) if match else None

def build(source):
    contents = source.read_text()
    scripts = []
    repo = source.parent.parent.resolve()
    def local_asset(url):
        addr = urlsplit(url)
        if addr.scheme or addr.netloc:
            raise ValueError("Standalone dependency must be local: " + url)
        file = (source.parent / addr.path).resolve()
        file.relative_to(repo)
        return file.read_text()
    def styles(match):
        tag = match.group(0)
        if (attr(tag, "rel") or "").lower() != "stylesheet":
            return tag
        body = local_asset(attr(tag, "href"))
        if re.search(r"</style", body, re.I):
            raise ValueError("CSS contains embedded closing style markup")
        return "<style>\n" + body + "\n</style>"
    def javascript(match):
        tag = match.group(0)
        url = attr(tag.split(">", 1)[0], "src")
        if url is None:
            return tag
        body = local_asset(url)
        if url == "assembly-atlas.js":
            # The real-car views are loaded on selection in the source app.
            for car in ("ice", "hev", "bev"):
                photo = "assets/open-vehicles/" + car + ".jpg"
                if body.count(photo) != 1:
                    raise ValueError("Unresolved real-car image: " + photo)
                data = base64.b64encode((source.parent / photo).read_bytes()).decode("ascii")
                body = body.replace(photo, "data:image/jpeg;base64," + data)
            for name in ("wikispeed.html", "yaris.html"):
                if name in body:
                    data = base64.b64encode((source.parent / name).read_bytes()).decode("ascii")
                    body = body.replace(name, "data:text/html;base64," + data)
        body = re.sub(r"</script", lambda m: r"<\/" + m.group(0)[2:], body, flags=re.I)
        scripts.append("<script>\n" + body + "\n</script>")
        return ""
    def home_anchor(match):
        tag = match.group(0)
        if attr(tag.split(">",1)[0], "href") != "../index.html":
            return tag
        return tag.replace("../index.html", "#build", 1).replace("场景目录", "整车搭建")
    contents = re.sub(r"<link\b[^>]*>", styles, contents, flags=re.I)
    contents = re.sub(r"<script\b[^>]*>\s*</script>", javascript, contents, flags=re.I)
    contents = re.sub(r"<a\b[^>]*>.*?</a>", home_anchor, contents, flags=re.I | re.S)
    return contents.replace("</body>", "\n".join(scripts) + "\n</body>", 1)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=SOURCE)
    parser.add_argument("--out", type=Path, default=DESTINATION)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    result = build(args.source)
    if args.check:
        if result != args.out.read_text():
            raise SystemExit("The bundle differs from the sources")
    else:
        args.out.write_text(result)
        print(args.out, len(result.encode("utf-8")), "bytes")

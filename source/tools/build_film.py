"""Rebuild the self-contained animation used by the public sharing page."""

import base64
import json
from pathlib import Path
import subprocess


SOURCE = Path(__file__).resolve().parents[1]
ROOT = SOURCE.parent


def data_url(path, mime):
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{encoded}"


def main():
    fonts = SOURCE / "assets/fonts"
    families = {
        "script": "PinyonScript.ttf",
        "chinese": "NotoSansSC-subset.ttf",
        "code": "JetBrainsMono.ttf",
    }
    project = {
        "config": json.loads((SOURCE / "config.json").read_text(encoding="utf-8")),
        "fonts": {role: data_url(fonts / name, "font/ttf") for role, name in families.items()},
        "audio": data_url(SOURCE / "audio/preview.m4a", "audio/mp4"),
        "source": (SOURCE / "src/tree.js").read_text(encoding="utf-8"),
    }
    bundle = subprocess.check_output(
        ["esbuild", "src/player.js", "--bundle", "--minify", "--format=esm",
         "--target=es2022", "--legal-comments=inline"],
        cwd=SOURCE, encoding="utf-8",
    )
    script = "window.EMBEDDED_PROJECT=" + json.dumps(project, ensure_ascii=False) + ";\n" + bundle
    licenses = [ROOT / "LICENSE", SOURCE / "vendor/LICENSE", *sorted(fonts.glob("*-OFL.txt"))]
    notices = "\n\n".join(path.read_text(encoding="utf-8") for path in licenses)
    inline = '<script type="text/plain" id="licenses">' + notices + '</script>\n'
    inline += '<script type="module">' + script.replace("</script", "<\\/script") + "</script>"
    entry = '<script type="module" src="./src/player.js"></script>'
    template = (SOURCE / "index.html").read_text(encoding="utf-8")
    if template.count(entry) != 1:
        raise ValueError("Cannot find the module entry point in source/index.html")
    (ROOT / "film.html").write_text(template.replace(entry, inline), encoding="utf-8")


if __name__ == "__main__":
    main()

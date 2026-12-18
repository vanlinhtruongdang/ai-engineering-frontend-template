"""Give a generated frontend project its own metadata and an empty history. Run by copier.yml."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path


def _is_owned_unchanged_file(path: Path, source: Path, root: Path) -> bool:
    if path.is_symlink() or not path.is_file() or not source.is_file():
        return False
    for parent in path.parents:
        if parent == Path("."):
            break
        if parent.is_symlink():
            return False
    return path.resolve().is_relative_to(root) and path.read_bytes() == source.read_bytes()


def strip_template_only(text: str) -> str:
    if "template-only:start" not in text:
        return text
    text = re.sub(
        r"^[ \t]*(?:#|<!--)[ \t]*template-only:start[ \t]*(?:-->)?[ \t]*\n"
        r".*?"
        r"^[ \t]*(?:#|<!--)[ \t]*template-only:end[ \t]*(?:-->)?[ \t]*\n?",
        "",
        text,
        flags=re.DOTALL | re.MULTILINE,
    )
    return re.sub(r"\n{3,}", "\n\n", text)


def replace_once(text: str, pattern: str, value: str) -> str:
    """Replace exactly one match so unexpected template drift fails loudly."""
    updated, count = re.subn(pattern, lambda _: value, text, flags=re.MULTILINE)
    if count != 1:
        raise ValueError(f"Expected one match for {pattern!r}, found {count}")
    return updated


def main(
    template: Path,
    name: str,
    slug: str,
    description: str,
    author: str,
    owner: str,
) -> None:
    root = Path.cwd().resolve()
    underscore_slug = slug.replace("-", "_")

    for source in sorted(template.rglob("*")):
        path = source.relative_to(template)
        if not path.parts:
            continue
        if (
            path.parts[0] in {".git", "node_modules", "dist", "reports"}
            or path.name in {"LICENSE", "bun.lock"}
            or not source.is_file()
        ):
            continue
        if not _is_owned_unchanged_file(path, source, root):
            continue
        try:
            original = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue

        text = strip_template_only(original)
        posix_path = path.as_posix()

        match posix_path:
            case "CHANGELOG.md":
                text = ""
            case "README.md":
                section_index = text.index("\n## ")
                text = f"# {name}\n\n{description}\n{text[section_index:]}"
            case "package.json":
                pkg = json.loads(text)
                pkg["name"] = slug
                pkg["version"] = "0.0.0"
                pkg["description"] = description
                pkg["author"] = author
                text = f"{json.dumps(pkg, indent=2, ensure_ascii=False)}\n"
            case ".cz.toml":
                text = replace_once(text, r'^version = ".*"', 'version = "0.0.0"')
            case "src/core/config.ts":
                text = replace_once(
                    text,
                    r'pickValue\(runtime, env, "APP_VERSION", "VITE_APP_VERSION", "\d+\.\d+\.\d+"\)',
                    'pickValue(runtime, env, "APP_VERSION", "VITE_APP_VERSION", "0.0.0")',
                )
            case "tests/unit/config.test.ts":
                text = replace_once(text, r'appVersion: "\d+\.\d+\.\d+"', 'appVersion: "0.0.0"')
            case ".env.example" | ".env.dev" | ".env.staging" | ".env.production":
                text = replace_once(text, r"^VITE_APP_VERSION=.*$", "VITE_APP_VERSION=0.0.0")
            case "nginx/40-env-config.sh":
                text = replace_once(
                    text,
                    r'\$\{APP_VERSION:-\d+\.\d+\.\d+\}',
                    "${APP_VERSION:-0.0.0}",
                )
            case ".github/CODEOWNERS":
                text = replace_once(text, r"^\* @.*", f"* @{owner}")

        if posix_path != "package.json":
            text = (
                text.replace("Frontend Template", name)
                .replace("ai-engineering-frontend-template", slug)
                .replace("frontend_template", underscore_slug)
                .replace("frontend-template", slug)
            )

        if text != original:
            path.write_text(text, encoding="utf-8")


if __name__ == "__main__":
    main(Path(sys.argv[1]), *sys.argv[2:])

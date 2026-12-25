"""Check the embedded game payload without extracting or modifying the APK."""
import argparse
from collections import Counter
from pathlib import Path
from zipfile import ZipFile

GENERATED_PROFILES = {
    "assets/dexopt/baseline.prof",
    "assets/dexopt/baseline.profm",
}


def verify(apk, stage):
    """Require all staged game files, and no unexpected APK assets."""
    if not stage.is_dir() or stage.is_symlink():
        raise ValueError("Staging directory missing or invalid")
    expected = {}
    for path in stage.rglob("*"):
        if path.is_symlink():
            raise ValueError("Staged assets must not contain symbolic links")
        if path.is_file():
            expected["assets/" + path.relative_to(stage).as_posix()] = path
        elif not path.is_dir():
            raise ValueError("Unsupported staged entry")
    if not expected:
        raise ValueError("Empty game payload")
    if expected.keys() & GENERATED_PROFILES:
        raise ValueError("Gradle profile paths cannot be game assets")

    with ZipFile(apk) as package:
        if any(count > 1 for count in Counter(package.namelist()).values()):
            raise ValueError("Duplicate ZIP member")
        actual = {entry.filename for entry in package.infolist()
                  if entry.filename.startswith("assets/") and not entry.is_dir()}
        missing = expected.keys() - actual
        unexpected = actual - expected.keys() - GENERATED_PROFILES
        if missing or unexpected:
            raise ValueError("Missing or unexpected APK assets: "
                             f"{sorted(missing)}, {sorted(unexpected)}")
        for name, source in expected.items():
            if package.getinfo(name).file_size != source.stat().st_size:
                raise ValueError("Asset size mismatch: " + name)
            if package.read(name) != source.read_bytes():
                raise ValueError("Asset bytes mismatch: " + name)
        return len(expected), tuple(sorted(actual & GENERATED_PROFILES))


def check_permissions(report):
    # AndroidX Core may add its own package-private receiver permission.
    # AAPT2 reports requests from the merged manifest, not only source XML.
    app_id = "br.com.juniordev830.cycling"
    private_receiver = app_id + ".DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION"
    lines = [line.strip() for line in report.splitlines() if line.strip()]
    if not lines or lines[0] != "package: " + app_id:
        raise ValueError("Invalid AAPT2 report or unexpected APK package")
    allowed = {
        "permission: " + private_receiver,
        "uses-permission: name='" + private_receiver + "'",
    }
    for line in lines[1:]:
        if line not in allowed:
            raise ValueError("Unexpected APK permission or report line: " + line)
    if len(set(lines)) != len(lines):
        raise ValueError("Duplicate AAPT2 permission report line")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk", type=Path)
    parser.add_argument("stage", type=Path)
    parser.add_argument("--permission-report", type=Path)
    args = parser.parse_args()
    count, profiles = verify(args.apk, args.stage)
    if args.permission_report:
        check_permissions(args.permission_report.read_text(encoding="utf-8"))
    print(f"APK debug: {args.apk.stat().st_size} bytes, {count} assets byte-identical")
    print("Gradle-generated profile entries:", ", ".join(profiles) or "none")


if __name__ == "__main__":
    main()

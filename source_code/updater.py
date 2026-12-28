"""
updater.py - Grinder standalone updater (builds into Update.exe).

Checks GitHub Releases for a newer version, downloads it and replaces the
installation files. Extra files in the folder are never deleted. Finally
offers to start the calculator.
"""

import os
import json
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
import zipfile

GITHUB_REPO = "wurmaper/wurm-grinder"
API_LATEST = f"https://api.github.com/repos/{GITHUB_REPO}/releases/latest"
APP_EXE = "Grinder.exe"
SELF_EXE = "Update.exe"
VERSION_FILE = "version.txt"
PORTS = range(8765, 8775)       # same range as in grinder.py


def app_dir():
    """Folder this updater lives in (= the installation folder)."""
    if getattr(sys, "frozen", False):
        return os.path.dirname(os.path.abspath(sys.executable))
    return os.path.dirname(os.path.abspath(__file__))


def parse_version(text):
    """'v1.2.10' -> (1, 2, 10); non-numeric parts count as 0."""
    parts = []
    for p in str(text).strip().lstrip("vV").split("."):
        try:
            parts.append(int(p))
        except ValueError:
            parts.append(0)
    return tuple(parts)


def local_version(base):
    """Installed version, from the version.txt shipped next to the .exe."""
    try:
        # utf-8-sig: tolerate a BOM left by Notepad or PowerShell edits
        with open(os.path.join(base, VERSION_FILE), encoding="utf-8-sig") as f:
            return f.read().strip() or "0.0.0"
    except OSError:
        return "0.0.0"


def fetch_latest_release():
    """Return (tag, zip_download_url, zip_size) of the latest GitHub release."""
    req = urllib.request.Request(API_LATEST, headers={
        "User-Agent": "WurmGrinder-Updater",
        "Accept": "application/vnd.github+json",
    })
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.load(resp)
    tag = data.get("tag_name", "")
    asset = next(
        (a for a in data.get("assets", []) if a.get("name", "").lower().endswith(".zip")),
        None
    )
    if not tag or not asset:
        raise RuntimeError("Latest release has no .zip download attached.")
    return tag, asset["browser_download_url"], asset.get("size", 0)


def download_zip(url, dest_path, expected_size):
    req = urllib.request.Request(url, headers={
        "User-Agent": "WurmGrinder-Updater",
    })
    with urllib.request.urlopen(req, timeout=60) as resp, open(dest_path, "wb") as out:
        total = int(resp.headers.get("Content-Length") or expected_size or 0)
        done = 0
        while True:
            chunk = resp.read(65536)
            if not chunk:
                break
            out.write(chunk)
            done += len(chunk)
            if total:
                print(f"\r  Downloading... {done * 100 // total}% "
                      f"({done // 1048576} / {total // 1048576} MB)", end="", flush=True)
        print()


def find_payload_root(extract_dir):
    """The zip may hold files at its root or under one top-level folder."""
    if os.path.exists(os.path.join(extract_dir, APP_EXE)):
        return extract_dir
    for entry in os.listdir(extract_dir):
        candidate = os.path.join(extract_dir, entry)
        if os.path.isdir(candidate) and os.path.exists(os.path.join(candidate, APP_EXE)):
            return candidate
    raise RuntimeError(f"{APP_EXE} not found inside the downloaded archive.")


def calculator_running():
    result = subprocess.run(
        ["tasklist", "/FI", f"IMAGENAME eq {APP_EXE}"],
        capture_output=True, text=True
    )
    return APP_EXE.lower() in (result.stdout or "").lower()


def close_calculator():
    """Grinder.exe has no window of its own, so ask it to quit over its local port."""
    for port in PORTS:
        url = f"http://127.0.0.1:{port}/api/"
        try:
            with urllib.request.urlopen(url + "ping", timeout=1) as resp:
                if json.load(resp).get("app") != "wurm-grinder":
                    continue
            req = urllib.request.Request(url + "shutdown", data=b"",
                                         headers={"X-Grinder": "1"})
            urllib.request.urlopen(req, timeout=2).close()
        except (OSError, ValueError, AttributeError):
            continue
    for _ in range(20):
        if not calculator_running():
            return
        time.sleep(0.5)


def replace_self(src, dst):
    """Windows allows renaming a running .exe, but not overwriting it: move the
    running updater aside, then copy the new one into place."""
    old = dst + ".old"
    if os.path.exists(old):
        os.remove(old)
    os.rename(dst, old)
    shutil.copy2(src, dst)


def apply_update(base, new_root):
    """Copy the new files over the installation. Never deletes anything."""
    failed = []
    for dirpath, _dirnames, filenames in os.walk(new_root):
        rel_dir = os.path.relpath(dirpath, new_root)
        for fn in filenames:
            rel = fn if rel_dir == "." else os.path.join(rel_dir, fn)
            src = os.path.join(dirpath, fn)
            dst = os.path.join(base, rel)
            os.makedirs(os.path.dirname(dst) or base, exist_ok=True)
            try:
                if rel == SELF_EXE and os.path.exists(dst):
                    replace_self(src, dst)
                else:
                    shutil.copy2(src, dst)
            except OSError as e:
                failed.append((rel, str(e)))
    return failed


def main():
    print("=" * 52)
    print("  Grinder - Updater")
    print("=" * 52)
    print()

    base = app_dir()

    # Leftover from a previous self-update
    stale = os.path.join(base, SELF_EXE + ".old")
    if os.path.exists(stale):
        try:
            os.remove(stale)
        except OSError:
            pass

    current = local_version(base)
    print(f"  Installed version: v{current}")
    print("  Checking GitHub for updates...")
    tag, zip_url, zip_size = fetch_latest_release()
    print(f"  Latest release:    {tag}")
    print()

    if parse_version(tag) <= parse_version(current):
        print("  The calculator is up to date - nothing to do.")
        return

    print(f"  New version available: {tag}")
    if calculator_running():
        print("  Closing the running calculator...")
        close_calculator()
    while calculator_running():
        print()
        print(f"  [!] {APP_EXE} is still running.")
        print("      End it in Task Manager before updating.")
        answer = input("      Press Enter to re-check, or type Q to quit: ").strip().lower()
        if answer == "q":
            print("  Update cancelled.")
            return

    tmp = tempfile.mkdtemp(prefix="wurmgrinder_update_")
    try:
        zip_path = os.path.join(tmp, "update.zip")
        download_zip(zip_url, zip_path, zip_size)

        print("  Extracting...")
        extract_dir = os.path.join(tmp, "extracted")
        with zipfile.ZipFile(zip_path) as zf:
            zf.extractall(extract_dir)
        new_root = find_payload_root(extract_dir)

        print("  Installing...")
        failed = apply_update(base, new_root)
        if failed:
            print()
            print("  [!] Some files could not be updated:")
            for rel, err in failed:
                print(f"      {rel}: {err}")
            print("      Close any program using these files and run Update.exe again.")
            return

        print()
        print(f"  Update to {tag} complete!")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    exe = os.path.join(base, APP_EXE)
    if os.path.exists(exe):
        input("  Press Enter to start the calculator...")
        os.startfile(exe)


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print()
        print(f"  [ERROR] {e}")
        print("  You can always download the latest version manually:")
        print(f"  https://github.com/{GITHUB_REPO}/releases/latest")
    input("\n  Press Enter to close this window...")

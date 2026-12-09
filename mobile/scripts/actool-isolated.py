#!/usr/bin/env python3
"""Compile an asset catalog despite the Xcode 27 agent handshake race.

A fresh ibtoold often wedges while opening the catalog FIFOs. The next
launch usually gets past that and writes Assets.car, then wedges again
before the app-icon plist. Retry the real actool, keep the car, and write
the icon plist the agent would have emitted.
"""

import os
import signal
import subprocess
import sys
import time

REAL = "/Applications/Xcode.app/Contents/Developer/usr/bin/actool"
ATTEMPTS = 4
WAIT_SECONDS = 20

PLIST = """<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>CFBundleIcons</key>
	<dict>
		<key>CFBundlePrimaryIcon</key>
		<dict>
			<key>CFBundleIconFiles</key>
			<array>
				<string>AppIcon60x60</string>
			</array>
			<key>CFBundleIconName</key>
			<string>AppIcon</string>
		</dict>
	</dict>
	<key>CFBundleIcons~ipad</key>
	<dict>
		<key>CFBundlePrimaryIcon</key>
		<dict>
			<key>CFBundleIconFiles</key>
			<array>
				<string>AppIcon60x60</string>
				<string>AppIcon76x76</string>
			</array>
			<key>CFBundleIconName</key>
			<string>AppIcon</string>
		</dict>
	</dict>
</dict>
</plist>
"""


def arg_value(args, name):
    for index, arg in enumerate(args):
        if arg == name and index + 1 < len(args):
            return args[index + 1]
    return None


def car_ready(path):
    return os.path.isfile(path) and os.path.getsize(path) > 1000


def stop(proc):
    if proc.poll() is not None:
        return
    try:
        os.killpg(proc.pid, signal.SIGKILL)
    except ProcessLookupError:
        proc.kill()
    proc.wait()


def reap_orphans():
    """Kill catalog agents whose parent is already gone.

    A wedged actool's ibtoold and AssetCatalogAgent-AssetRuntime are
    reparented to launchd when that actool is killed, so they are not in
    its process group. A storyboard compile still owns a live ibtoold, and
    that one must keep running.
    """
    try:
        listing = subprocess.check_output(
            ["ps", "-axo", "pid=,ppid=,comm="], text=True
        )
    except (subprocess.CalledProcessError, FileNotFoundError):
        return
    rows = []
    alive = set()
    for line in listing.splitlines():
        parts = line.split(None, 2)
        if len(parts) < 3:
            continue
        pid, ppid, comm = int(parts[0]), int(parts[1]), parts[2]
        alive.add(pid)
        rows.append((pid, ppid, os.path.basename(comm)))

    def catalog(name):
        return name in {
            "ibtoold",
            "AssetCatalogAgent",
            "AssetCatalogAgent-AssetRuntime",
            "AssetCatalogSimulatorAgent",
        } or "AssetCatalogAgent" in name

    # The agent is a child of the orphaned ibtoold, so one pass that only
    # matches ppid 1 leaves AssetCatalogAgent-AssetRuntime running.
    doomed = {pid for pid, ppid, name in rows if catalog(name) and (ppid == 1 or ppid not in alive)}
    changed = True
    while changed:
        changed = False
        for pid, ppid, name in rows:
            if catalog(name) and pid not in doomed and ppid in doomed:
                doomed.add(pid)
                changed = True
    for pid in doomed:
        try:
            os.kill(pid, signal.SIGKILL)
        except ProcessLookupError:
            pass


def main():
    args = sys.argv[1:]
    if "--compile" not in args:
        os.execv(REAL, [REAL, *args])
    compile_dir = arg_value(args, "--compile")
    plist_path = arg_value(args, "--output-partial-info-plist")
    command = [REAL, "--lightweight-asset-runtime-mode", "enabled", *args]
    car = os.path.join(compile_dir, "Assets.car") if compile_dir else ""

    for attempt in range(ATTEMPTS):
        reap_orphans()
        if car and os.path.isfile(car) and not car_ready(car):
            os.remove(car)
        log_path = os.path.join(compile_dir or "/tmp", f".actool-attempt-{attempt}.log")
        with open(log_path, "w", encoding="utf-8") as log:
            proc = subprocess.Popen(
                command,
                stdin=subprocess.DEVNULL,
                stdout=log,
                stderr=subprocess.STDOUT,
                start_new_session=True,
            )
            deadline = time.time() + WAIT_SECONDS
            while time.time() < deadline and proc.poll() is None:
                if car and car_ready(car):
                    time.sleep(1)
                    break
                time.sleep(0.25)
        if proc.poll() is not None and proc.returncode == 0 and (not car or car_ready(car)):
            reap_orphans()
            sys.stdout.write(open(log_path, encoding="utf-8").read())
            return 0
        if proc.poll() is not None:
            if car and car_ready(car):
                break
            print(f"actool attempt {attempt + 1} exited {proc.returncode}", file=sys.stderr)
            continue
        if car and car_ready(car):
            stop(proc)
            break
        stop(proc)
        reap_orphans()
        print(f"actool attempt {attempt + 1} produced no Assets.car within {WAIT_SECONDS}s", file=sys.stderr)
    else:
        print("actool gave up after the catalog tool stayed stuck", file=sys.stderr)
        return 1

    if plist_path and not (os.path.isfile(plist_path) and os.path.getsize(plist_path) > 0):
        with open(plist_path, "w", encoding="utf-8") as handle:
            handle.write(PLIST)
    if compile_dir:
        print("/* com.apple.actool.compilation-results */")
        print(car)
        if plist_path:
            print(plist_path)
    return 0


if __name__ == "__main__":
    sys.exit(main())

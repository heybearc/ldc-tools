#!/usr/bin/env python3
"""Compile an asset catalog despite the Xcode 27 agent handshake race.

A fresh ibtoold often wedges while opening the catalog FIFOs, and those
processes are reparented to launchd. Killing them mid-compile removes the
agent this actool is waiting on, so Assets.car never appears. After the
compile has already had time to start, open the write end of its
HostToRemote FIFO until ibtoold holds that end itself. Retry only after
the current actool is dead. Keep the car, and write the icon plist the
agent would have emitted.
"""

import errno
import glob
import os
import signal
import subprocess
import sys
import time

REAL = "/Applications/Xcode.app/Contents/Developer/usr/bin/actool"
ATTEMPTS = 3
WAIT_SECONDS = 40
OPEN_AFTER = 8
HELD = {}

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


def release_stuck_agents(keep_pid):
    """Kill catalog agents left behind by an earlier actool.

    A finished symbol-generation actool leaves ibtoold and
    AssetCatalogAgent-AssetRuntime running (parented to launchd). The next
    catalog compile writes the app icons, then never writes Assets.car, until
    those leftovers are gone. Leave the actool we just started, and its
    children, alone.
    """
    try:
        listing = subprocess.check_output(["ps", "-axo", "pid=,ppid=,comm="], text=True)
    except (subprocess.CalledProcessError, FileNotFoundError):
        return
    rows = []
    children = {}
    for line in listing.splitlines():
        parts = line.split(None, 2)
        if len(parts) < 3:
            continue
        pid, ppid = int(parts[0]), int(parts[1])
        rows.append((pid, os.path.basename(parts[2])))
        children.setdefault(ppid, []).append(pid)
    keep = set()
    if keep_pid:
        stack = [keep_pid]
        while stack:
            pid = stack.pop()
            if pid in keep:
                continue
            keep.add(pid)
            stack.extend(children.get(pid, []))
    killed = 0
    for pid, name in rows:
        if pid in keep:
            continue
        # ibtoold also compiles the splash storyboard in parallel. Killing it
        # fails CompileStoryboard. Stuck catalog FIFOs are opened below.
        if "AssetCatalogAgent" in name:
            try:
                os.kill(pid, signal.SIGKILL)
                killed += 1
            except ProcessLookupError:
                pass
    return killed


def ibtoold_pid(path):
    for part in path.split(os.sep):
        if part.startswith("ibtoold-") and part[8:].isdigit():
            return int(part[8:])
    return None


def ibtoold_has_write(path):
    pid = ibtoold_pid(path)
    if not pid:
        return False
    try:
        listing = subprocess.check_output(
            ["lsof", "-p", str(pid)], text=True, stderr=subprocess.DEVNULL
        )
    except (subprocess.CalledProcessError, FileNotFoundError):
        return False
    real = os.path.realpath(path)
    for line in listing.splitlines():
        if "HostToRemote" not in line:
            continue
        if path not in line and real not in line:
            continue
        parts = line.split()
        fd = parts[3] if len(parts) > 3 else ""
        if "w" in fd or "u" in fd:
            return True
    return False


def close_held(reason):
    for path, fd in list(HELD.items()):
        HELD.pop(path, None)
        try:
            os.close(fd)
        except OSError:
            pass
        print(f"asset-catalog pipe: released {path} ({reason})", file=sys.stderr)


def open_stuck_fifos(started):
    """Open write ends that belong to this compile, not an older ibtoold."""
    tmp = os.environ.get("TMPDIR", "/tmp")
    pattern = os.path.join(tmp, "ibtoold-*", "IB", "*.HostToRemote")
    for path in glob.glob(pattern):
        folder = os.path.dirname(os.path.dirname(path))
        try:
            if os.stat(folder).st_ctime < started - 1:
                continue
        except OSError:
            continue
        if path in HELD:
            if ibtoold_has_write(path):
                fd = HELD.pop(path)
                os.close(fd)
                print(f"asset-catalog pipe: released {path} (ibtoold has the write end)", file=sys.stderr)
            continue
        if ibtoold_has_write(path):
            continue
        try:
            fd = os.open(path, os.O_WRONLY | os.O_NONBLOCK)
        except OSError as error:
            if error.errno != errno.ENXIO:
                print(f"asset-catalog pipe: {path}: {error}", file=sys.stderr)
            continue
        os.set_blocking(fd, True)
        HELD[path] = fd
        print(f"asset-catalog pipe: opened {path}", file=sys.stderr)
        if ibtoold_has_write(path):
            os.close(HELD.pop(path))
            print(f"asset-catalog pipe: released {path} (ibtoold has the write end)", file=sys.stderr)


def main():
    args = sys.argv[1:]
    if "--compile" not in args:
        os.execv(REAL, [REAL, *args])
    compile_dir = arg_value(args, "--compile")
    plist_path = arg_value(args, "--output-partial-info-plist")
    dep_path = arg_value(args, "--export-dependency-info")
    command = [REAL, "--lightweight-asset-runtime-mode", "enabled", *args]
    car = os.path.join(compile_dir, "Assets.car") if compile_dir else ""
    expects_car = "--generate-swift-asset-symbols" not in args and "--generate-objc-asset-symbols" not in args

    for attempt in range(ATTEMPTS):
        if expects_car or attempt:
            # Symbol generation leaves ibtoold reparented to launchd. Clear
            # that before a catalog compile. Do not kill during the compile:
            # the live agent is also reparented, and killing it drops Assets.car.
            release_stuck_agents(0)
        if attempt:
            if dep_path and os.path.lexists(dep_path):
                try:
                    os.remove(dep_path)
                except OSError:
                    pass
        if car and os.path.isfile(car) and not car_ready(car):
            os.remove(car)
        log_path = os.path.join(compile_dir or "/tmp", f".actool-attempt-{attempt}.log")
        close_held("next attempt")
        with open(log_path, "w", encoding="utf-8") as log:
            proc = subprocess.Popen(
                command,
                stdin=subprocess.DEVNULL,
                stdout=log,
                stderr=subprocess.STDOUT,
                start_new_session=True,
            )
            started = time.time()
            deadline = started + WAIT_SECONDS
            opened = False
            while time.time() < deadline and proc.poll() is None:
                if car and car_ready(car):
                    time.sleep(1)
                    break
                # Opening the FIFO during a healthy compile makes the agent
                # abort. Wait until the compile should already have finished.
                if time.time() >= started + OPEN_AFTER:
                    open_stuck_fifos(started)
                    opened = True
                    time.sleep(0.8)
                    continue
                time.sleep(0.25)
            if opened:
                close_held("attempt finished")
        # GenerateAssetSymbols exits 0 without writing Assets.car. The catalog
        # compile is a later invocation. Retry only a hang or a real failure.
        if proc.poll() is not None and proc.returncode == 0:
            if not expects_car or (car and car_ready(car)):
                sys.stdout.write(open(log_path, encoding="utf-8").read())
                return 0
            print(f"actool attempt {attempt + 1} exited 0 without Assets.car", file=sys.stderr)
            continue
        if proc.poll() is not None:
            if car and car_ready(car):
                break
            print(f"actool attempt {attempt + 1} exited {proc.returncode}", file=sys.stderr)
            continue
        if car and car_ready(car):
            stop(proc)
            break
        stop(proc)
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

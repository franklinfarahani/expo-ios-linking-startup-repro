"""Exercise the startup gap and then open a second link as a positive control."""
import argparse
import json
from pathlib import Path
import subprocess
import time

APP = 'org.example.expo-linking-startup-repro'
GAP = 'linking-race://target?case=gap'
WARM = 'linking-race://target?case=warm'


def check_gap(state, fixed):
    expected = [GAP] if fixed else []
    if (state['snapshot'], state['receipt'], state['receiptCount'], state['subscription'],
        state['route'], state['deliveries']) != (
            'null', GAP, 1, 'installed', '/target' if fixed else '/', expected):
        raise ValueError(f'Unexpected gap result: {state}')
    events = state['events']
    order = ['initial snapshot null', 'subscription held', f'native RN notification {GAP}',
             'subscription installed']
    positions = [events.index(event) for event in order]
    if max(positions[:2]) >= positions[2] or positions[2] >= positions[3]:
        raise ValueError(f'Unexpected event order: {events}')
    if fixed and events.index(f'Router callback {GAP}') < positions[2]:
        raise ValueError(f'Callback preceded the native receipt: {events}')
    print('\n'.join(events), flush=True)


def sim(*args):
    return subprocess.check_output(['xcrun', 'simctl', *args], text=True).strip()


def wait(report, predicate):
    deadline = time.monotonic() + 60
    state = None
    while time.monotonic() < deadline:
        if report.exists():
            state = json.loads(report.read_text())  # The native writer replaces this file atomically.
            if predicate(state):
                return state
        time.sleep(0.1)
    raise RuntimeError(f'Simulator did not reach the expected state. Last report: {state}')


def save_report(state, fixed, phase):
    artifacts = Path('artifacts')
    artifacts.mkdir(exist_ok=True)
    path = artifacts / f'{"fixed" if fixed else "stock"}-{phase}.json'
    path.write_text(json.dumps(state, indent=2) + '\n')
    print(f'Saved {path}', flush=True)


def run(device, fixed, gap_only):
    if device is None:
        groups = json.loads(sim('list', 'devices', 'booted', '-j'))['devices']
        phones = [d['udid'] for runtime, devices in groups.items() if '.iOS-' in runtime for d in devices]
        if len(phones) != 1:
            raise SystemExit('Boot one iOS simulator or pass --device UDID.')
        device = phones[0]
    sim('install', device, 'ios/build/Build/Products/Release-iphonesimulator/LinkingRace.app')
    report = Path(sim('get_app_container', device, APP, 'data')) / 'Documents/linking-race.json'
    subprocess.run(['xcrun', 'simctl', 'terminate', device, APP], stderr=subprocess.DEVNULL)
    report.unlink(missing_ok=True)
    sim('launch', device, APP)
    wait(report, lambda s: s['subscription'] == 'held' and s['snapshot'] == 'null' and s['route'] == '/')
    print(f'Opening {GAP}. Tap Open if iOS asks.', flush=True)
    sim('openurl', device, GAP)
    gap = wait(report, lambda s: s['receipt'] == GAP and s['subscription'] == 'installed'
               and (not fixed or s['route'] == '/target'))
    check_gap(gap, fixed)
    save_report(gap, fixed, 'gap')
    print(f"Startup: {gap['route']}, {len(gap['deliveries'])} callbacks.", flush=True)
    if gap_only:
        return

    print('Opening a later link as a positive control.', flush=True)
    sim('openurl', device, WARM)
    warm = wait(report, lambda s: s['receipt'] == WARM and s['route'] == '/target' and WARM in s['deliveries'])
    if warm['deliveries'] != gap['deliveries'] + [WARM] or warm['receiptCount'] != 2:
        raise ValueError(f'Unexpected warm control: {warm}')
    save_report(warm, fixed, 'warm')
    print('Later link: /target, one new callback.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--device', help='iOS simulator UDID')
    parser.add_argument('--fixed', action='store_true', help='expect the patched result')
    parser.add_argument('--gap-only', action='store_true', help='stop after the startup gap check')
    parser.add_argument('--trace', type=Path, help='check a saved startup trace without a simulator')
    args = parser.parse_args()
    if args.trace:
        check_gap(json.loads(args.trace.read_text()), args.fixed)
    else:
        run(args.device, args.fixed, args.gap_only)

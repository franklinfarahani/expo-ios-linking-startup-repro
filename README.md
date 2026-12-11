# iOS startup deep link opens Home instead of Target

Tested on an iPhone 17 simulator with iOS 27.0 and Xcode 27.2. Uses Expo 58.1.2, Router 58.0.35, Linking 58.0.17 and React Native 0.88.2.

On a Mac with Node 24, pnpm 12.6.0, Xcode, CocoaPods and Python 3, boot an iPhone simulator and run:

```sh
./scripts/repro.sh
```

Tap **Open** if iOS asks. The script builds a Release app, opens a link during the startup gap and checks the result. It saves the event trace in `artifacts/stock-gap.json`, then opens a second link as a positive control. Home stays visible after the first link. Target opens after the second.

| At startup | iOS receipts | Router callbacks | Screen |
| --- | ---: | ---: | --- |
| Stock | 1 | 0 | Home |
| Patched | 1 | 1 | Target |

A timing probe records Router's real initial URL read and holds its live subscription. When a small native observer sees React Native's URL notification, it releases registration. Router must find the link through its normal APIs. The trace records the order, callback count and displayed route.

[Stock trace](evidence/latest-stock-gap.json) · [Fixed trace](evidence/latest-fixed-gap.json) · [Home screenshot](evidence/latest-stock-before.png) · [Target screenshot](evidence/latest-fixed-after.png)

These captures were verified by building the app and performing the device steps separately. The complete shell wrapper has not been run end to end. The command below validates the already saved stock trace without running a simulator.

```sh
python3 scripts/repro-device.py --trace evidence/latest-stock-gap.json
```

## Compare with the proposed fix

The `with-fix` branch backports the proposed upstream Expo Linking and Router changes to SDK 58 and uses the same timing probe.

```sh
git switch with-fix
./scripts/repro.sh --fixed
```

## Inspect the gap manually

Add `--gap-only` to stop at the first link and preserve the screen for inspection. Use `--device UDID` when multiple simulators are booted.

For separate build and device steps, run `./scripts/repro.sh --build-only` and install the generated `ios/build/Build/Products/Release-iphonesimulator/LinkingRace.app` on the simulator. Launch the app normally and wait for Home to show a null snapshot and a held subscription. Then open the gap URL:

```sh
xcrun simctl openurl booted 'linking-race://target?case=gap'
```

Wait for the subscription to show installed. Stock stays on Home; the patched app opens Target. Open `linking-race://target?case=warm` after the listener settles to confirm later links work. The screen's installed marker records the JS registration call; React Native installs its native observer asynchronously.

The repro code is [MIT licensed](LICENSE). The patches contain portions of Expo source covered by [Expo's MIT license](LICENSE-EXPO.txt).

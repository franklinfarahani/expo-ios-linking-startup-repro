# iOS startup deep link opens Home instead of Target

On a Mac with Node 24, pnpm 12.6, Xcode, CocoaPods and Python 3, boot one iPhone simulator and run:

```sh
./scripts/repro.sh
```

Tap **Open** if iOS asks. The script builds a Release app and opens an external link to Target. The first link leaves the app on Home. A second link opens Target, confirming the listener works once attached.

| At startup | iOS receipts | Router callbacks | Screen |
| --- | ---: | ---: | --- |
| Stock | 1 | 0 | Home |
| Patched | 1 | 1 | Target |

The only stock Router patch is a timing probe. It records the real initial URL read and holds registration of the live listener. When a small native observer sees React Native’s URL notification, it releases registration. Router must find the link through its normal APIs. The trace records the order, callback count and displayed route.

[Stock trace](evidence/latest-stock-gap.json) · [Fixed trace](evidence/latest-fixed-gap.json) · [Home screenshot](evidence/latest-stock-before.png) · [Target screenshot](evidence/latest-fixed-after.png)

To check the captured failure without building, run `python3 scripts/repro-device.py --trace evidence/latest-stock-gap.json`. To run the same app with the proposed fix:

```sh
git switch with-fix && ./scripts/repro.sh --fixed
```

Tested on iPhone 17 simulator, iOS 27.0, Xcode 27.2, Expo 58.1.2, Router 58.0.35, Linking 58.0.17 and React Native 0.88.2.

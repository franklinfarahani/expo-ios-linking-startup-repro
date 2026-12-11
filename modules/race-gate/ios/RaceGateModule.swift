import ExpoModulesCore
import Foundation

public class RaceGateModule: Module {
  public func definition() -> ModuleDefinition {
    Name("RaceGate")
    Events("onReceipt")
    Function("writeReport") { (json: String) in
      let directory = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
      try json.write(to: directory.appendingPathComponent("linking-race.json"), atomically: true, encoding: .utf8)
    }
    OnStartObserving("onReceipt") {
      NotificationCenter.default.addObserver(
        self, selector: #selector(self.receive),
        name: Notification.Name("RCTOpenURLNotification"), object: nil
      )
    }
    OnStopObserving("onReceipt") {
      NotificationCenter.default.removeObserver(self, name: Notification.Name("RCTOpenURLNotification"), object: nil)
    }
  }

  @objc private func receive(_ notification: Notification) {
    guard let url = notification.userInfo?["url"] as? String else { return }
    NSLog("[LinkingRace] native RN notification: %@", url)
    sendEvent("onReceipt", ["url": url])
  }
}

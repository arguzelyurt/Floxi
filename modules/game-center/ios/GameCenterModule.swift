import ExpoModulesCore
import GameKit

public class GameCenterModule: Module {
  private var waiting: [Promise] = []
  private var handlerSet = false

  public func definition() -> ModuleDefinition {
    Name("FloxiGameCenter")

    AsyncFunction("authenticate") { (promise: Promise) in
      if GKLocalPlayer.local.isAuthenticated {
        promise.resolve(true)
        return
      }
      if self.handlerSet {
        promise.resolve(false)
        return
      }
      self.handlerSet = true
      self.waiting.append(promise)
      GKLocalPlayer.local.authenticateHandler = { [weak self] viewController, _ in
        guard let self else { return }
        if let viewController {
          self.appContext?.utilities?.currentViewController()?.present(viewController, animated: true)
          return
        }
        let ok = GKLocalPlayer.local.isAuthenticated
        self.waiting.forEach { $0.resolve(ok) }
        self.waiting.removeAll()
      }
    }.runOnQueue(.main)

    AsyncFunction("report") { (progress: [String: Double], promise: Promise) in
      guard GKLocalPlayer.local.isAuthenticated else {
        promise.resolve(nil)
        return
      }
      GKAchievement.loadAchievements { loaded, error in
        // Liste alınamazsa gönderme: eski başarımların bildirimi her açılışta tekrar çıkmasın
        if error != nil {
          promise.resolve(nil)
          return
        }
        var known: [String: Double] = [:]
        loaded?.forEach { known[$0.identifier] = $0.percentComplete }
        let fresh: [GKAchievement] = progress.compactMap { id, percent in
          guard percent > (known[id] ?? 0) else { return nil }
          let achievement = GKAchievement(identifier: id)
          achievement.percentComplete = min(percent, 100)
          achievement.showsCompletionBanner = true
          return achievement
        }
        if fresh.isEmpty {
          promise.resolve(nil)
          return
        }
        GKAchievement.report(fresh) { _ in promise.resolve(nil) }
      }
    }

    AsyncFunction("showAchievements") { () -> Bool in
      guard GKLocalPlayer.local.isAuthenticated else { return false }
      GKAccessPoint.shared.trigger(state: .achievements) {}
      return true
    }.runOnQueue(.main)
  }
}

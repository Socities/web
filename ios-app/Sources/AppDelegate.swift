import UIKit
import UserNotifications

@main
class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    var window: UIWindow?
    weak var mainVC: ViewController?

    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
    ) -> Bool {
        UNUserNotificationCenter.current().delegate = self

        let win = UIWindow(frame: UIScreen.main.bounds)
        let vc = ViewController()
        self.mainVC = vc
        win.rootViewController = vc
        win.makeKeyAndVisible()
        self.window = win
        return true
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        if let comps = URLComponents(url: url, resolvingAgainstBaseURL: false),
           let qr = comps.queryItems?.first(where: { $0.name == "vehQr" })?.value, !qr.isEmpty {
            mainVC?.handleIncomingVehicleQr(qr)
            return true
        }
        return false
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        if userActivity.activityType == NSUserActivityTypeBrowsingWeb, let url = userActivity.webpageURL,
           let comps = URLComponents(url: url, resolvingAgainstBaseURL: false),
           let qr = comps.queryItems?.first(where: { $0.name == "vehQr" })?.value, !qr.isEmpty {
            mainVC?.handleIncomingVehicleQr(qr)
            return true
        }
        return false
    }

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        let tokenStr = deviceToken.map { String(format: "%02.2hhx", $0) }.joined()
        mainVC?.deliverNativeApnsToken(tokenStr)
    }

    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        completionHandler([.banner, .sound, .badge])
    }
}

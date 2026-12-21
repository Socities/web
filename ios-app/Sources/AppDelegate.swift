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
        let center = UNUserNotificationCenter.current()
        center.delegate = self
        registerInteractiveCallCategories(center: center)

        let win = UIWindow(frame: UIScreen.main.bounds)
        let vc = ViewController()
        self.mainVC = vc
        win.rootViewController = vc
        win.makeKeyAndVisible()
        self.window = win
        return true
    }

    private func registerInteractiveCallCategories(center: UNUserNotificationCenter) {
        let answerAction = UNNotificationAction(
            identifier: "ANSWER_CALL",
            title: "✅ Receive / Answer",
            options: [.foreground]
        )
        let declineAction = UNNotificationAction(
            identifier: "DECLINE_CALL",
            title: "📵 Hang Up",
            options: [.destructive]
        )
        let declineMsgAction = UNTextInputNotificationAction(
            identifier: "DECLINE_WITH_MSG",
            title: "💬 Hang Up with Message",
            options: [],
            textInputButtonTitle: "Send & Hang Up",
            textInputPlaceholder: "Can't talk right now..."
        )
        let callCategory = UNNotificationCategory(
            identifier: "SOCITIES_INCOMING_CALL",
            actions: [answerAction, declineAction, declineMsgAction],
            intentIdentifiers: [],
            options: [.customDismissAction]
        )
        center.setNotificationCategories([callCategory])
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
        let userInfo = notification.request.content.userInfo
        let pushType = (userInfo["type"] as? String ?? "").uppercased()
        if pushType == "CALL_ENDED" {
            let callId = userInfo["callId"] as? String ?? ""
            let decMsg = userInfo["declineMessage"] as? String ?? ""
            center.removeAllDeliveredNotifications()
            mainVC?.deliverCallEndedToWeb(callId: callId, declineMessage: decMsg)
            completionHandler(decMsg.isEmpty ? [] : [.banner, .sound])
            return
        }
        if pushType == "INCOMING_VOICE_CALL" || pushType == "INCOMING_VIDEO_CALL" {
            let callId = userInfo["callId"] as? String ?? ""
            let callType = userInfo["callType"] as? String ?? (pushType == "INCOMING_VIDEO_CALL" ? "video" : "voice")
            mainVC?.deliverIncomingCallActionToWeb(callId: callId, callType: callType, action: "RING", replyText: "")
        }
        completionHandler([.banner, .sound, .badge])
    }

    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        didReceive response: UNNotificationResponse,
        withCompletionHandler completionHandler: @escaping () -> Void
    ) {
        let userInfo = response.notification.request.content.userInfo
        let pushType = (userInfo["type"] as? String ?? "").uppercased()
        let callId = userInfo["callId"] as? String ?? ""
        let callType = userInfo["callType"] as? String ?? (pushType == "INCOMING_VIDEO_CALL" ? "video" : "voice")
        let actionId = response.actionIdentifier

        if pushType == "INCOMING_VOICE_CALL" || pushType == "INCOMING_VIDEO_CALL" || !callId.isEmpty {
            if actionId == "DECLINE_CALL" || actionId == UNNotificationDismissActionIdentifier {
                sendBackgroundCallDeclineIos(callId: callId, message: "") {
                    self.mainVC?.deliverIncomingCallActionToWeb(callId: callId, callType: callType, action: "DECLINE", replyText: "")
                    completionHandler()
                }
                return
            } else if actionId == "DECLINE_WITH_MSG", let textResp = response as? UNTextInputNotificationResponse {
                let reply = textResp.userText.trimmingCharacters(in: .whitespacesAndNewlines)
                sendBackgroundCallDeclineIos(callId: callId, message: reply) {
                    self.mainVC?.deliverIncomingCallActionToWeb(callId: callId, callType: callType, action: "DECLINE_MSG", replyText: reply)
                    completionHandler()
                }
                return
            } else {
                // ANSWER_CALL or default tap on lock-screen call banner -> open & answer immediately!
                mainVC?.deliverIncomingCallActionToWeb(callId: callId, callType: callType, action: "ANSWER", replyText: "")
            }
        }
        completionHandler()
    }

    private func sendBackgroundCallDeclineIos(callId: String, message: String, completion: @escaping () -> Void) {
        let ud = UserDefaults.standard
        let apiUrlStr = ud.string(forKey: "gvh_api_url") ?? ""
        let token = ud.string(forKey: "gvh_token") ?? ""
        guard !callId.isEmpty, !apiUrlStr.isEmpty, !token.isEmpty, let url = URL(string: apiUrlStr) else {
            completion()
            return
        }
        var payload: [String: Any] = [
            "action": "endVoiceCall",
            "callId": callId,
            "status": "Rejected",
            "token": token
        ]
        if !message.isEmpty {
            payload["declineMessage"] = message
        }
        guard let bodyData = try? JSONSerialization.data(withJSONObject: payload, options: []) else {
            completion()
            return
        }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("text/plain; charset=utf-8", forHTTPHeaderField: "Content-Type")
        req.httpBody = bodyData
        req.timeoutInterval = 12
        URLSession.shared.dataTask(with: req) { _, _, _ in
            DispatchQueue.main.async {
                completion()
            }
        }.resume()
    }
}

import UIKit
import WebKit
import AVFoundation
import UserNotifications
import LocalAuthentication

class ViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, AVSpeechSynthesizerDelegate {
    private var webView: WKWebView!
    private let portalBaseUrl = "https://socities.github.io/web/"
    private let synthesizer = AVSpeechSynthesizer()
    private var savedApnsToken: String = ""
    private var pendingVehQrToken: String = ""
    private var webPageLoadedOnce: Bool = false
    private var secureField: UITextField?
    private var screenshotAllowed: Bool = false
    private var captureShieldView: UIView?

    override var preferredStatusBarStyle: UIStatusBarStyle {
        return .lightContent
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 30/255, green: 27/255, blue: 75/255, alpha: 1.0)
        synthesizer.delegate = self

        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = WKWebsiteDataStore.default()

        let ucc = WKUserContentController()
        ucc.add(self, name: "GvhIosBridge")

        // Restore persisted 90-day session from iOS UserDefaults before page scripts boot (survives ITP/WebKit eviction)
        let udBoot = UserDefaults.standard
        let savedTok = udBoot.string(forKey: "gvh_token") ?? ""
        let savedUsr = udBoot.string(forKey: "gvh_user_json") ?? ""
        let savedExp = udBoot.double(forKey: "gvh_expires_at")
        let nowMs = Date().timeIntervalSince1970 * 1000.0
        if !savedTok.isEmpty && !savedUsr.isEmpty && (savedExp == 0 || nowMs < savedExp) {
            let escTok = savedTok.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "'", with: "\\'")
            let escUsr = savedUsr.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "'", with: "\\'")
            let expInt = Int64(savedExp)
            let restoreJs = """
            try {
              window.__GVH_IOS_SESSION__ = { token: '\(escTok)', userJson: '\(escUsr)', expiresAt: \(expInt) };
              if (!localStorage.getItem('gvh_token')) {
                localStorage.setItem('gvh_token', '\(escTok)');
                localStorage.setItem('gvh_user', '\(escUsr)');
                if (\(expInt) > 0) localStorage.setItem('gvh_expires_at', String(\(expInt)));
              }
            } catch (e) {}
            """
            ucc.addUserScript(WKUserScript(source: restoreJs, injectionTime: .atDocumentStart, forMainFrameOnly: false))
        } else if savedExp > 0 && nowMs >= savedExp {
            udBoot.removeObject(forKey: "gvh_token")
            udBoot.removeObject(forKey: "gvh_user_json")
            udBoot.removeObject(forKey: "gvh_expires_at")
        }

        let iosShortVer = (Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String) ?? "2.1.9"
        let iosBuildNum = Int((Bundle.main.infoDictionary?["CFBundleVersion"] as? String) ?? "40") ?? 40
        let bridgeScript = """
        window.GvhIos = {
          getAppVersionName: function() {
            return '\(iosShortVer)';
          },
          getAppBuildNumber: function() {
            return \(iosBuildNum);
          },
          downloadAndInstallUpdate: function(updateUrl) {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'downloadAndInstallUpdate', url: String(updateUrl || '') });
          },
          saveSession: function(apiUrl, token, role, flatNo, name) {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'saveSession', apiUrl: apiUrl, token: token, role: role, flatNo: flatNo, name: name });
          },
          saveSessionFull: function(apiUrl, token, userJson, expiresAtMs) {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'saveSessionFull', apiUrl: apiUrl, token: token, userJson: userJson, expiresAtMs: Number(expiresAtMs || 0) });
          },
          clearSession: function() {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'clearSession' });
          },
          isBiometricAvailable: function() {
            return true;
          },
          authenticateBiometric: function(reason, reqId) {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'authenticateBiometric', reason: reason || 'Verify with Face ID / Touch ID', reqId: reqId || '' });
          },
          setKeepScreenOn: function(keepOn) {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'setKeepScreenOn', keepOn: Boolean(keepOn) });
          },
          setAudioSpeakerMode: function(useLoudSpeaker) {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'setAudioSpeakerMode', speaker: Boolean(useLoudSpeaker) });
          },
          resetAudioMode: function() {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'resetAudioMode' });
          },
          speakText: function(text, rate) {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'speakText', text: String(text || ''), rate: Number(rate || 1.0) });
          },
          stopSpeech: function() {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'stopSpeech' });
          },
          saveBase64File: function(fileName, mimeType, base64Data) {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'saveBase64File', fileName: fileName, mimeType: mimeType, base64: base64Data });
          },
          saveChatBackupFile: function(fileName, mimeType, base64Data) {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'saveChatBackupFile', fileName: fileName, mimeType: mimeType, base64: base64Data });
          },
          saveAppBranding: function(appName, appLogoDataUrl) {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'saveAppBranding', appName: String(appName || ''), appLogoDataUrl: String(appLogoDataUrl || '') });
          },
          setScreenshotAllowed: function(allowed) {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'setScreenshotAllowed', allowed: Boolean(allowed) });
          },
          copyText: function(text) {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'copyText', text: String(text || '') });
          },
          readClipboard: function() {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'readClipboard' });
          },
          openDialer: function(phone) {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'openDialer', phone: String(phone || '') });
          },
          requestPushPermission: function() {
            window.webkit.messageHandlers.GvhIosBridge.postMessage({ cmd: 'requestPushPermission' });
          }
        };
        """
        ucc.addUserScript(WKUserScript(source: bridgeScript, injectionTime: .atDocumentStart, forMainFrameOnly: false))
        config.userContentController = ucc

        webView = WKWebView(frame: .zero, configuration: config)
        webView.translatesAutoresizingMaskIntoConstraints = false
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = true
        webView.scrollView.bounces = false

        // Mount WebView inside an attached iOS secure container (UITextField.isSecureTextEntry) so toggling Enable/Disable works live!
        let savedShotAllow = UserDefaults.standard.bool(forKey: "gvh_screenshot_allowed")
        let sf = UITextField()
        sf.isSecureTextEntry = !savedShotAllow
        sf.isUserInteractionEnabled = true
        sf.translatesAutoresizingMaskIntoConstraints = false
        sf.backgroundColor = .clear
        self.secureField = sf
        view.addSubview(sf)
        NSLayoutConstraint.activate([
            sf.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            sf.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            sf.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            sf.trailingAnchor.constraint(equalTo: view.trailingAnchor)
        ])

        if let secureCanvas = sf.subviews.first {
            secureCanvas.isUserInteractionEnabled = true
            secureCanvas.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(secureCanvas)
            NSLayoutConstraint.activate([
                secureCanvas.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
                secureCanvas.bottomAnchor.constraint(equalTo: view.bottomAnchor),
                secureCanvas.leadingAnchor.constraint(equalTo: view.leadingAnchor),
                secureCanvas.trailingAnchor.constraint(equalTo: view.trailingAnchor)
            ])
            secureCanvas.addSubview(webView)
            NSLayoutConstraint.activate([
                webView.topAnchor.constraint(equalTo: secureCanvas.topAnchor),
                webView.bottomAnchor.constraint(equalTo: secureCanvas.bottomAnchor),
                webView.leadingAnchor.constraint(equalTo: secureCanvas.leadingAnchor),
                webView.trailingAnchor.constraint(equalTo: secureCanvas.trailingAnchor)
            ])
        } else {
            view.addSubview(webView)
            NSLayoutConstraint.activate([
                webView.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
                webView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
                webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
                webView.trailingAnchor.constraint(equalTo: view.trailingAnchor)
            ])
        }

        setupIosScreenshotObservers()
        let initialAllow = !(UserDefaults.standard.string(forKey: "gvh_token") ?? "").isEmpty && UserDefaults.standard.bool(forKey: "gvh_screenshot_allowed")
        applyIosScreenshotProtection(allowed: initialAllow)

        requestNativePermissions()
        loadPortalFresh()
    }


    private func setupIosScreenshotObservers() {
        NotificationCenter.default.addObserver(self, selector: #selector(handleScreenCaptureChanged), name: UIScreen.capturedDidChangeNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(handleScreenshotTaken), name: UIApplication.userDidTakeScreenshotNotification, object: nil)
    }

    private func applyIosScreenshotProtection(allowed: Bool) {
        DispatchQueue.main.async {
            self.screenshotAllowed = allowed
            UserDefaults.standard.set(allowed, forKey: "gvh_screenshot_allowed")
            self.secureField?.isSecureTextEntry = !allowed
            self.secureField?.layoutIfNeeded()
            self.view.layoutIfNeeded()
            self.handleScreenCaptureChanged()
        }
    }

    @objc private func handleScreenCaptureChanged() {
        let captured = UIScreen.main.isCaptured
        if captured && !self.screenshotAllowed {
            if captureShieldView == nil {
                let shield = UIView(frame: view.bounds)
                shield.autoresizingMask = [.flexibleWidth, .flexibleHeight]
                shield.backgroundColor = UIColor(red: 15/255, green: 23/255, blue: 42/255, alpha: 1.0)
                let lbl = UILabel()
                lbl.text = "🛡️ Screen Recording & Screenshots Disabled"
                lbl.textColor = .white
                lbl.font = UIFont.boldSystemFont(ofSize: 16)
                lbl.textAlignment = .center
                lbl.numberOfLines = 0
                lbl.translatesAutoresizingMaskIntoConstraints = false
                shield.addSubview(lbl)
                NSLayoutConstraint.activate([
                    lbl.centerXAnchor.constraint(equalTo: shield.centerXAnchor),
                    lbl.centerYAnchor.constraint(equalTo: shield.centerYAnchor),
                    lbl.leadingAnchor.constraint(equalTo: shield.leadingAnchor, constant: 24),
                    lbl.trailingAnchor.constraint(equalTo: shield.trailingAnchor, constant: -24)
                ])
                view.addSubview(shield)
                captureShieldView = shield
            }
            captureShieldView?.isHidden = false
        } else {
            captureShieldView?.isHidden = true
        }
    }

    @objc private func handleScreenshotTaken() {
        if !self.screenshotAllowed {
            let alert = UIAlertController(title: "Screenshot Protected", message: "Screenshots are disabled for this account.", preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "OK", style: .default))
            present(alert, animated: true)
        }
    }

    private func loadPortalFresh() {
        let ts = Int(Date().timeIntervalSince1970 * 1000)
        var urlStr = "\(portalBaseUrl)?appVer=2.1.9&platform=ios&t=\(ts)"
        if !pendingVehQrToken.isEmpty, let enc = pendingVehQrToken.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) {
            urlStr += "&vehQr=\(enc)"
            pendingVehQrToken = ""
        }
        if let url = URL(string: urlStr) {
            var req = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30)
            req.setValue("no-cache", forHTTPHeaderField: "Cache-Control")
            webView.load(req)
        }
    }

    private func requestNativePermissions() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            if granted {
                DispatchQueue.main.async {
                    UIApplication.shared.registerForRemoteNotifications()
                }
            }
        }
    }

    func handleIncomingVehicleQr(_ token: String) {
        let clean = token.trimmingCharacters(in: .whitespacesAndNewlines)
        if clean.isEmpty { return }
        if webView == nil || !webPageLoadedOnce {
            pendingVehQrToken = clean
            return
        }
        let escTok = clean.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "'", with: "\\'")
        DispatchQueue.main.async {
            self.webView?.evaluateJavaScript("window.handleScannedVehicleQr && window.handleScannedVehicleQr('\(escTok)');", completionHandler: nil)
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        webPageLoadedOnce = true
        if !pendingVehQrToken.isEmpty {
            let tok = pendingVehQrToken
            pendingVehQrToken = ""
            handleIncomingVehicleQr(tok)
        }
    }

    func deliverNativeApnsToken(_ token: String) {
        savedApnsToken = token
        DispatchQueue.main.async {
            self.webView?.evaluateJavaScript("window.onGvhNativeFcmToken && window.onGvhNativeFcmToken('\(token)');", completionHandler: nil)
        }
    }

    func deliverCallEndedToWeb(callId: String, declineMessage: String) {
        let obj: [String: String] = ["callId": callId, "declineMessage": declineMessage]
        guard let jsonData = try? JSONSerialization.data(withJSONObject: obj, options: []),
              let jsonStr = String(data: jsonData, encoding: .utf8) else { return }
        let escPayload = jsonStr.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "'", with: "\\'")
        DispatchQueue.main.async {
            self.webView?.evaluateJavaScript("window.onGvhNativePushEvent && window.onGvhNativePushEvent('CALL_ENDED', '\(escPayload)');", completionHandler: nil)
        }
    }

    func deliverIncomingCallActionToWeb(callId: String, callType: String, action: String, replyText: String) {
        let pushType = callType.lowercased() == "video" ? "INCOMING_VIDEO_CALL" : "INCOMING_VOICE_CALL"
        let obj: [String: String] = [
            "callId": callId,
            "callType": callType,
            "callAction": action,
            "declineMessage": replyText
        ]
        guard let jsonData = try? JSONSerialization.data(withJSONObject: obj, options: []),
              let jsonStr = String(data: jsonData, encoding: .utf8) else { return }
        let escPayload = jsonStr.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "'", with: "\\'")
        DispatchQueue.main.async {
            self.webView?.evaluateJavaScript("window.onGvhNativePushEvent && window.onGvhNativePushEvent('\(pushType)', '\(escPayload)');", completionHandler: nil)
        }
    }

    @available(iOS 15.0, *)
    func webView(
        _ webView: WKWebView,
        requestMediaCapturePermissionFor origin: WKSecurityOrigin,
        initiatedByFrame frame: WKFrameInfo,
        type: WKMediaCaptureType,
        decisionHandler: @escaping (WKPermissionDecision) -> Void
    ) {
        if origin.host.lowercased().contains("socities.github.io") {
            decisionHandler(.grant)
        } else {
            decisionHandler(.prompt)
        }
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url {
            if url.absoluteString.hasPrefix("https://socities.github.io") {
                webView.load(navigationAction.request)
            } else {
                UIApplication.shared.open(url, options: [:], completionHandler: nil)
            }
        }
        return nil
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let html = "<html><body style='font-family:-apple-system,sans-serif;text-align:center;padding:48px 20px;background:#0f172a;color:#f8fafc;'><h2>SOCITIES by Dixit</h2><p style='color:#cbd5e1;'>Unable to reach portal right now. Check your internet connection.</p><button onclick='location.href=\"https://socities.github.io/web/\"' style='padding:12px 24px;border-radius:10px;border:none;background:#16a34a;color:#fff;font-size:16px;font-weight:700;'>Retry Connection</button></body></html>"
        webView.loadHTMLString(html, baseURL: nil)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = navigationAction.request.url {
            let s = url.absoluteString
            if s.hasPrefix("tel:") {
                UIApplication.shared.open(url, options: [:], completionHandler: nil)
                decisionHandler(.cancel)
                return
            }
            if !s.hasPrefix("https://socities.github.io") && (s.hasPrefix("http://") || s.hasPrefix("https://")) && navigationAction.navigationType == .linkActivated {
                UIApplication.shared.open(url, options: [:], completionHandler: nil)
                decisionHandler(.cancel)
                return
            }
        }
        decisionHandler(.allow)
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let cmd = body["cmd"] as? String else { return }
        DispatchQueue.main.async {
            switch cmd {
            case "saveSession":
                let ud = UserDefaults.standard
                ud.set(body["token"] as? String ?? "", forKey: "gvh_token")
                ud.set(body["role"] as? String ?? "", forKey: "gvh_role")
                ud.set(body["flatNo"] as? String ?? "", forKey: "gvh_flatNo")
                ud.set(body["name"] as? String ?? "", forKey: "gvh_name")
            case "saveAppBranding":
                let ud = UserDefaults.standard
                let appName = (body["appName"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? "SOCITIES by Dixit"
                let appLogo = (body["appLogoDataUrl"] as? String) ?? ""
                ud.set(appName.isEmpty ? "SOCITIES by Dixit" : appName, forKey: "gvh_app_name")
                ud.set(appLogo, forKey: "gvh_app_logo_url")
                self.title = appName.isEmpty ? "SOCITIES by Dixit" : appName
            case "setScreenshotAllowed":
                let allow = body["allowed"] as? Bool ?? false
                self.applyIosScreenshotProtection(allowed: allow)
            case "saveSessionFull":
                let ud = UserDefaults.standard
                ud.set(body["token"] as? String ?? "", forKey: "gvh_token")
                ud.set(body["userJson"] as? String ?? "", forKey: "gvh_user_json")
                let expMs = body["expiresAtMs"] as? Double ?? (Date().timeIntervalSince1970 * 1000.0 + 90.0 * 86400000.0)
                ud.set(expMs, forKey: "gvh_expires_at")
            case "clearSession":
                self.applyIosScreenshotProtection(allowed: false)
                let ud = UserDefaults.standard
                ud.removeObject(forKey: "gvh_token")
                ud.removeObject(forKey: "gvh_user_json")
                ud.removeObject(forKey: "gvh_expires_at")
            case "authenticateBiometric":
                let reason = body["reason"] as? String ?? "Verify with Face ID / Touch ID to sign in"
                let reqId = body["reqId"] as? String ?? ""
                self.authenticateNativeBiometric(reason: reason, reqId: reqId)
            case "setKeepScreenOn":
                let keep = body["keepOn"] as? Bool ?? false
                UIApplication.shared.isIdleTimerDisabled = keep
            case "setAudioSpeakerMode":
                let loud = body["speaker"] as? Bool ?? false
                self.configureAudioPort(useSpeaker: loud)
            case "resetAudioMode":
                self.resetAudioSession()
            case "speakText":
                let text = body["text"] as? String ?? ""
                let rate = Float(body["rate"] as? Double ?? 1.0)
                self.speakNativeText(text: text, rate: rate)
            case "stopSpeech":
                self.synthesizer.stopSpeaking(at: .immediate)
            case "copyText":
                UIPasteboard.general.string = body["text"] as? String ?? ""
            case "readClipboard":
                let clip = (UIPasteboard.general.string ?? "").replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "'", with: "\\'").replacingOccurrences(of: "\n", with: " ")
                self.webView?.evaluateJavaScript("window.onGvhNativeClipboardText && window.onGvhNativeClipboardText('\(clip)');", completionHandler: nil)
            case "openDialer":
                let p = (body["phone"] as? String ?? "").filter { "0123456789+".contains($0) }
                if !p.isEmpty { UIPasteboard.general.string = p }
                if let u = URL(string: "tel://\(p)") { UIApplication.shared.open(u, options: [:], completionHandler: nil) }
            case "saveBase64File":
                let fn = body["fileName"] as? String ?? "Dixit_Society_File.pdf"
                let b64 = body["base64"] as? String ?? ""
                self.shareBase64File(fileName: fn, base64Str: b64)
            case "saveChatBackupFile":
                let fn = body["fileName"] as? String ?? "SOCIETY_CHAT_BACKUP.txt"
                let b64 = body["base64"] as? String ?? ""
                self.saveFileToIosChatBackupFolder(fileName: fn, base64Str: b64)
            case "requestPushPermission":
                self.requestNativePermissions()
            case "downloadAndInstallUpdate":
                let rawUrl = (body["url"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
                if !rawUrl.isEmpty, let u = URL(string: rawUrl) {
                    UIApplication.shared.open(u, options: [:], completionHandler: nil)
                } else {
                    let types: Set<String> = [WKWebsiteDataTypeDiskCache, WKWebsiteDataTypeMemoryCache, WKWebsiteDataTypeFetchCache, WKWebsiteDataTypeServiceWorkerRegistrations]
                    WKWebsiteDataStore.default().removeData(ofTypes: types, modifiedSince: Date(timeIntervalSince1970: 0)) {
                        DispatchQueue.main.async {
                            self.loadPortalFresh()
                        }
                    }
                }
            default:
                break
            }
        }
    }

    private func configureAudioPort(useSpeaker: Bool) {
        let session = AVAudioSession.sharedInstance()
        do {
            try session.setCategory(.playAndRecord, mode: .voiceChat, options: [.allowBluetooth, .defaultToSpeaker])
            try session.setActive(true)
            try session.overrideOutputAudioPort(useSpeaker ? .speaker : .none)
        } catch {}
    }

    private func resetAudioSession() {
        let session = AVAudioSession.sharedInstance()
        do {
            try session.overrideOutputAudioPort(.none)
            try session.setActive(false, options: .notifyOthersOnDeactivation)
        } catch {}
    }

    private func speakNativeText(text: String, rate: Float) {
        synthesizer.stopSpeaking(at: .immediate)
        let utt = AVSpeechUtterance(string: text)
        utt.voice = AVSpeechSynthesisVoice(language: "en-IN") ?? AVSpeechSynthesisVoice(language: "en-US")
        utt.rate = min(max(AVSpeechUtteranceDefaultSpeechRate * rate, 0.35), 0.62)
        synthesizer.speak(utt)
    }

    private func saveFileToIosChatBackupFolder(fileName: String, base64Str: String) {
        let clean = base64Str.components(separatedBy: ",").last ?? base64Str
        guard let data = Data(base64Encoded: clean, options: .ignoreUnknownCharacters) else { return }
        let safeName = fileName.replacingOccurrences(of: "/", with: "_")
        if let docsUrl = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first {
            let backupDir = docsUrl.appendingPathComponent("Downloads", isDirectory: true).appendingPathComponent("SOCIETY CHAT BACKUP", isDirectory: true)
            do {
                try FileManager.default.createDirectory(at: backupDir, withIntermediateDirectories: true, attributes: nil)
                let destUrl = backupDir.appendingPathComponent(safeName)
                try data.write(to: destUrl, options: .atomic)
            } catch {}
        }
    }

    private func shareBase64File(fileName: String, base64Str: String) {
        let clean = base64Str.components(separatedBy: ",").last ?? base64Str
        guard let data = Data(base64Encoded: clean, options: .ignoreUnknownCharacters) else { return }
        let safeName = fileName.replacingOccurrences(of: "/", with: "_")
        let tmpUrl = FileManager.default.temporaryDirectory.appendingPathComponent(safeName)
        do {
            try data.write(to: tmpUrl)
            let act = UIActivityViewController(activityItems: [tmpUrl], applicationActivities: nil)
            act.popoverPresentationController?.sourceView = self.view
            self.present(act, animated: true, completion: nil)
        } catch {}
    }

    private func authenticateNativeBiometric(reason: String, reqId: String) {
        let context = LAContext()
        var err: NSError?
        let canEval = context.canEvaluatePolicy(.deviceOwnerAuthentication, error: &err)
        guard canEval else {
            let msg = (err?.localizedDescription ?? "Face ID / Touch ID is not enabled on this iPhone.").replacingOccurrences(of: "'", with: "")
            DispatchQueue.main.async {
                self.webView?.evaluateJavaScript("window.onGvhBiometricResult && window.onGvhBiometricResult('\(reqId)', false, '\(msg)');", completionHandler: nil)
            }
            return
        }
        context.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason) { success, authErr in
            DispatchQueue.main.async {
                let msg = (authErr?.localizedDescription ?? "").replacingOccurrences(of: "'", with: "").replacingOccurrences(of: "\n", with: " ")
                self.webView?.evaluateJavaScript("window.onGvhBiometricResult && window.onGvhBiometricResult('\(reqId)', \(success ? "true" : "false"), '\(msg)');", completionHandler: nil)
            }
        }
    }
}

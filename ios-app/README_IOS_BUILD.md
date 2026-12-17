# Dixit Society App — iPhone (iOS) Deployment Guide

## Option 1: Instant Free Download From Web Portal (Works Immediately on Every iPhone — ₹0)
Because Apple does not allow unsigned `.ipa` files to be sideloaded directly like Android `.apk` files without an Apple Developer certificate, this project includes **`Dixit-Society-iOS.mobileconfig`** at the repo root:
1. Upload `Dixit-Society-iOS.mobileconfig` to the root of `github.com/socities/web`.
2. Any resident on an iPhone opens your web portal in **Safari**, taps **🍎 Download iPhone App** (top banner or **📱 Get Mobile App** button), and taps **Allow**.
3. They open iPhone **Settings → General → VPN & Device Management → Dixit Society App → Install**.
4. A full-screen **Dixit Society** app icon appears on their Home Screen with zero Safari address bars, supporting Camera, Mic, Encrypted Voice/Video/Group Calls, and Push Alerts (iOS 16.4+).

## Option 2: Native Swift iOS App (`.ipa` via GitHub Actions macOS Runner or Xcode)
The `ios-app/` folder contains the complete native Swift `WKWebView` iOS project (`AppDelegate.swift`, `ViewController.swift`, `Info.plist`, `project.yml`) with native `GvhIos` bridge support (hardware Ear Speaker ↔ Loud Speaker toggle, Keep-Screen-On, native iOS TTS, native Share/Save Files, and auto-granted WebRTC Camera/Mic):
1. Pushing `ios-app/` and `.github/workflows/build-ios-ipa.yml` automatically builds `Dixit-Society-iOS-Unsigned.ipa` on GitHub's `macos-14` runner.
2. To distribute via Apple **TestFlight** or the **App Store** (or Ad-Hoc/Enterprise OTA `itms-services://`), sign `ios-app/DixitSocietyApp.xcodeproj` in Xcode using an Apple Developer account ($99/year) and paste your App Store / TestFlight link into `IOS_APP_DOWNLOAD_URL` on line 39 of `app.js`.

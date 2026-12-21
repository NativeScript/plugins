# 2.0.0 (2026-12-21)

### 🚀 Features

- ⚠️  **google-maps:** Google Maps SDK iOS 10.15 (SPM) / Android 20.0, maps-utils update ([#669](https://github.com/NativeScript/plugins/pull/669))

### 🩹 Fixes

- **google-maps-utils:** route cluster and data layer managers through the map listener hub ([2e238e3](https://github.com/NativeScript/plugins/commit/2e238e3))

### ⚠️  Breaking Changes

- **google-maps:** @nativescript/google-maps: iOS installs the Google Maps SDK for iOS 10.15.0 via Swift Package Manager (plugin nativescript.config.ts) instead of the GoogleMaps 8.4 CocoaPod; requires NativeScript CLI 8.9.0+ and an iOS deployment target of 16.0 (IPHONEOS_DEPLOYMENT_TARGET = 16.0 in App_Resources/iOS/build.xcconfig). Remove any `pod 'GoogleMaps'` lines from App_Resources/iOS/Podfile. Android uses play-services-maps 20.0.0, which requires minSdkVersion 23. The objc!GoogleMapsBase.d.ts typings were removed (merged into GoogleMaps). On Android the plugin now owns the camera-idle, marker-click, polygon-click and polyline-click listeners; use the addOn*/removeOn* helpers from @nativescript/google-maps/utils instead of setting them on map.native directly.

### ❤️ Thank You

- Dylan Llewellyn @herefishyfish
- Nathan Walker

## 1.0.2 (2025-05-29)

### 🚀 Features

- **google-map-utils:** update ios sdk ([#629](https://github.com/NativeScript/plugins/pull/629))

### ❤️ Thank You

- Dylan Llewellyn @herefishyfish

## 1.0.1 (2025-05-29)

### 🩹 Fixes

- **google-maps-utils:** cluster rendering ([#628](https://github.com/NativeScript/plugins/pull/628))

### ❤️ Thank You

- Dylan Llewellyn @herefishyfish

# 1.0.0 (2025-05-29)

### 🚀 Features

- google-maps-utils package prep ([e91e449](https://github.com/NativeScript/plugins/commit/e91e449))
- **google-map-utils:** google maps utilities ([#298](https://github.com/NativeScript/plugins/pull/298))

### ❤️ Thank You

- Dylan Llewellyn @herefishyfish
- Nathan Walker
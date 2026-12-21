# 2.0.0 (2026-12-21)

### 🚀 Features

- ⚠️  **google-maps:** Google Maps SDK iOS 10.15 (SPM) / Android 20.0, maps-utils update ([#669](https://github.com/NativeScript/plugins/pull/669))

### 🩹 Fixes

- **google-maps-utils:** route cluster and data layer managers through the map listener hub ([2e238e3](https://github.com/NativeScript/plugins/commit/2e238e3))

### ⚠️  Breaking Changes

- **google-maps-utils:** requires @nativescript/google-maps 2.x. iOS installs google-maps-ios-utils 7.1.3 via Swift Package Manager instead of the Google-Maps-iOS-Utils CocoaPod (iOS 16.0, NativeScript CLI 8.9.0+). Android uses android-maps-utils 4.5.2, which requires compileSdkVersion 36, minSdkVersion 23 and @nativescript/android 8.9.2+ (AGP 8.9.1+, Kotlin 2.2+). `experimental/datalayer` and `experimental/iconfactory` import paths were removed (import from the package root, `/datalayer` or `/iconfactory`). `intoNativeHeatmapProvider`, `intoNativeHeatmapGradient` and `intoNativeClusterManager` moved from `/utils` to `/heatmap` and `/clustering` (still exported from the root). `IconFactory.makeIcon()` returns an ImageSource on Android instead of a Bitmap. `addGeoJson()`/`addKml()` return null for unparsable input. iOS heatmaps use the native default radius (20) and gradient instead of radius 80 with a green/red gradient.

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
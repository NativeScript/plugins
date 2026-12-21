# 2.0.0 (2026-12-21)

### 🚀 Features

- ⚠️  **google-maps:** Google Maps SDK iOS 10.15 (SPM) / Android 20.0, maps-utils update ([#669](https://github.com/NativeScript/plugins/pull/669))

### 🩹 Fixes

- **google-maps:** keep info window, marker drag and ground overlay events with utils managers attached ([d141b3b](https://github.com/NativeScript/plugins/commit/d141b3b))

### ⚠️  Breaking Changes

- **google-maps:** @nativescript/google-maps: iOS installs the Google Maps SDK for iOS 10.15.0 via Swift Package Manager (plugin nativescript.config.ts) instead of the GoogleMaps 8.4 CocoaPod; requires NativeScript CLI 8.9.0+ and an iOS deployment target of 16.0 (IPHONEOS_DEPLOYMENT_TARGET = 16.0 in App_Resources/iOS/build.xcconfig). Remove any `pod 'GoogleMaps'` lines from App_Resources/iOS/Podfile. Android uses play-services-maps 20.0.0, which requires minSdkVersion 23. The objc!GoogleMapsBase.d.ts typings were removed (merged into GoogleMaps). On Android the plugin now owns the camera-idle, marker-click, polygon-click and polyline-click listeners; use the addOn*/removeOn* helpers from @nativescript/google-maps/utils instead of setting them on map.native directly.

### ❤️ Thank You

- Dylan Llewellyn @herefishyfish
- Nathan Walker

## 1.8.0 (2025-05-29)

### 🚀 Features

- **google-maps:** toggle marker tap panning and info windows ([#376](https://github.com/NativeScript/plugins/pull/376))
- **google-maps:** expose addPoint, addPoints & a mapLoaded event ([30e5474](https://github.com/NativeScript/plugins/commit/30e5474))
- add tile cache clearing ([#499](https://github.com/NativeScript/plugins/pull/499))
- **google-maps:** Add marker opacity ([#356](https://github.com/NativeScript/plugins/pull/356))
- **google-maps:** marker visible accessors ([#313](https://github.com/NativeScript/plugins/pull/313))
- **google-maps:** support multiple coordinates for CameraUpdate ([d64290b](https://github.com/NativeScript/plugins/commit/d64290b))
- **GoogleMaps:** ios pod to 6.2.1 ([#276](https://github.com/NativeScript/plugins/pull/276))
- userData ([42fa17d](https://github.com/NativeScript/plugins/commit/42fa17d))
- google maps ([#220](https://github.com/NativeScript/plugins/pull/220))

### 🩹 Fixes

- **google-maps:** info window ([c7a066a](https://github.com/NativeScript/plugins/commit/c7a066a))
- **google-maps:** info window ([56be6e0](https://github.com/NativeScript/plugins/commit/56be6e0))
- **google-maps:** myLocationButtonEnabled on iOS ([#599](https://github.com/NativeScript/plugins/pull/599))
- **google-maps:** serialize object value ([0e00528](https://github.com/NativeScript/plugins/commit/0e00528))
- **google-maps:** marker info displaying & myLocationTapEvent ([07f3ca2](https://github.com/NativeScript/plugins/commit/07f3ca2))
- **google-maps:** CameraPositionEvent state > move ([#553](https://github.com/NativeScript/plugins/pull/553))
- **google-maps:** polygon holes ([#526](https://github.com/NativeScript/plugins/pull/526))
- **google-maps:** improve object clean up ([#501](https://github.com/NativeScript/plugins/pull/501))
- export map enums ([#500](https://github.com/NativeScript/plugins/pull/500))
- **google-maps:** update ios for compat with arm64 sim ([#440](https://github.com/NativeScript/plugins/pull/440))
- **google-maps:** fix camera example  [skip ci] ([#377](https://github.com/NativeScript/plugins/pull/377))
- **google-maps:** marker image docs ([#359](https://github.com/NativeScript/plugins/pull/359))
- **google-maps:** ios tap events for polygon, polyline and circle ([#351](https://github.com/NativeScript/plugins/pull/351))
- **google-maps:** export common enums ([#347](https://github.com/NativeScript/plugins/pull/347))
- **google-maps:** Update readme ([#346](https://github.com/NativeScript/plugins/pull/346))
- **google-maps:** missing setters for some uiSettings ([#342](https://github.com/NativeScript/plugins/pull/342))
- **google-maps:** polyline caps ([#330](https://github.com/NativeScript/plugins/pull/330))
- **google-maps:** map type missing ([#309](https://github.com/NativeScript/plugins/pull/309))
- **google-maps:** ground overlay ([#303](https://github.com/NativeScript/plugins/pull/303))
- **google-maps:** ensure userData is handled ([4c8be91](https://github.com/NativeScript/plugins/commit/4c8be91))
- **google-maps:** update bounds instance for each include ([56cf5c6](https://github.com/NativeScript/plugins/commit/56cf5c6))
- **google-maps:** expose GoogleMap native instance ([31241ad](https://github.com/NativeScript/plugins/commit/31241ad))
- **google-maps:** add myLocationButtonEnabled setter ([5bbb92e](https://github.com/NativeScript/plugins/commit/5bbb92e))
- **google-maps:** improve guards ([f5e17c3](https://github.com/NativeScript/plugins/commit/f5e17c3))
- **google-maps:** guard optional values ([5547a44](https://github.com/NativeScript/plugins/commit/5547a44))
- **google-maps:** incorrect mapStyle ([49a885a](https://github.com/NativeScript/plugins/commit/49a885a))
- **google-maps:** rename class ([9cebd08](https://github.com/NativeScript/plugins/commit/9cebd08))
- **google-maps:** TileProvider & UrlTileProvider constructor ([76902fb](https://github.com/NativeScript/plugins/commit/76902fb))
- **google-maps:** add Polyline ([23b902d](https://github.com/NativeScript/plugins/commit/23b902d))
- **google-maps:** set userdata if passed in MarkerOptions ([f07c909](https://github.com/NativeScript/plugins/commit/f07c909))
- **google-maps:** setting default coord or zoom ([2d27620](https://github.com/NativeScript/plugins/commit/2d27620))
- **google-maps:** userData ([2d5f0ef](https://github.com/NativeScript/plugins/commit/2d5f0ef))
- **google-maps:** vue support ([28a4519](https://github.com/NativeScript/plugins/commit/28a4519))
- **google-maps:** instance return ([a2a534b](https://github.com/NativeScript/plugins/commit/a2a534b))
- **google-maps:** ready event not firing on ios ([6329cd9](https://github.com/NativeScript/plugins/commit/6329cd9))

### ❤️ Thank You

- David Cole
- Dylan Llewellyn @herefishyfish
- Felix @Log3n
- James Macmillan @jamescodesthings
- Juan de Dios Martínez Vallejo
- MrSnoozles
- Nathan Walker
- Osei Fortune @triniwiz
- Ruslan Lekhman @lekhmanrus
- tomma_g @tommag21
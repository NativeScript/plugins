# 7.0.0 (2026-12-21)

### 🚀 Features

- ⚠️  **imagepicker:** use PHPickerViewController on iOS, add onProgress ([#681](https://github.com/NativeScript/plugins/pull/681))
- ⚠️  **imagepicker:** migrate to @nativescript-community/perms v3 ([#677](https://github.com/NativeScript/plugins/pull/677))

### 🩹 Fixes

- **imagepicker:** bound Android video thumbnails to the MINI_KIND size ([8c8c1f2](https://github.com/NativeScript/plugins/commit/8c8c1f2))
- **imagepicker:** read video thumbnail and duration from content:// URIs on Android ([7b58588](https://github.com/NativeScript/plugins/commit/7b58588))

### ⚠️  Breaking Changes

- **imagepicker:** iOS 14 is now the minimum; create() throws on earlier versions. QBImagePickerController and the plugin's CocoaPods dependency are removed. The QB-only options minimumNumberOfSelection, showsNumberOfSelectedAssets, prompt, numberOfColumnsInPortrait and numberOfColumnsInLandscape are deprecated and have no effect. With limited or no photo-library access, items outside the app's access are returned as ImageAssets backed by a file path (a copy in the app's temp folder) instead of a PHAsset.
- **imagepicker:** `AuthorizationResult.details` is now `MultiResult | Status` rather than `MultiResult | Result`, and perms v3 is required. Apps pinning perms v2 must upgrade alongside this release.

### ❤️ Thank You

- Nathan Walker
- Steve McNiven-Scott

# 6.0.0 (2026-12-10)

### 🚀 Features

- **imagepicker:** visionOS support with PHPickerViewController ([#692](https://github.com/NativeScript/plugins/pull/692))

### ❤️ Thank You

- Nathan Walker

# 5.0.0 (2025-01-29)

### 🚀 Features

- **imagepicker:** support Android Photo Picker ([#610](https://github.com/NativeScript/plugins/pull/610))
- TypeScript 5.5, {N} 8.8, and @nativescript-community/perms with cleanup ([#594](https://github.com/NativeScript/plugins/pull/594))
- **imagepicker:** consolidate API with improved typings ([#530](https://github.com/NativeScript/plugins/pull/530))
- **imagepicker:** cloud options for ios ([fce2bb1](https://github.com/NativeScript/plugins/commit/fce2bb1))
- **imagepicker:** improved selection data and video picking support ([#481](https://github.com/NativeScript/plugins/pull/481))
- **imagepicker:** add android metadata filtering ([d0473ba](https://github.com/NativeScript/plugins/commit/d0473ba))
- **plugin:** imagepicker ([6a9cff7](https://github.com/NativeScript/plugins/commit/6a9cff7))

### 🩹 Fixes

- **imagepicker:** await picked videos ([379e3f8](https://github.com/NativeScript/plugins/commit/379e3f8))
- **imagepicker:** build options ([029d4c5](https://github.com/NativeScript/plugins/commit/029d4c5))
- **imagepicker:** empty `path` in selected assets  + added `augementAssetsInfo` and `resolveWhenDismissed` options ([#581](https://github.com/NativeScript/plugins/pull/581))
- **imagepicker:** Recognise "limited" as an authorising option in iOS ([#570](https://github.com/NativeScript/plugins/pull/570))
- **imagepicker:** types duration as number ([#548](https://github.com/NativeScript/plugins/pull/548))
- **imagepicker:** add uri permissions ([#495](https://github.com/NativeScript/plugins/pull/495))
- **imagepicker:** ios NSArray handling on result ([10d6fa8](https://github.com/NativeScript/plugins/commit/10d6fa8))
- **imagepicker:** android add support for API 33+ ([b717551](https://github.com/NativeScript/plugins/commit/b717551))
- email and imagepicker release build issues ([#140](https://github.com/NativeScript/plugins/pull/140))
- **imagepicker:** remove need for requestLegacyExternalStorage ([#127](https://github.com/NativeScript/plugins/pull/127))
- **imagepicker:** reject with canceled error ([de46e2e](https://github.com/NativeScript/plugins/commit/de46e2e))

### ❤️ Thank You

- Alexander Ziskind
- Dave Coffin @davecoffin
- farfromrefuge
- Jason Cassidy @jcassidyav
- Matthieu Boutier
- Nathan Walker
- Osei Fortune @triniwiz

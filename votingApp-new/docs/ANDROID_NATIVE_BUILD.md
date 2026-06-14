# Android native build (Windows)

## NDK version

Expo SDK 54 pins **NDK 26.1.10909125** via `expo-build-properties` in `app.json`.

If Gradle picks **NDK 27** (common when only 27 is installed), `react-native-worklets` may fail on Windows with:

- `ld.lld: error: undefined symbol: std::__ndk1::basic_string`
- `undefined symbol: __cxa_demangle`

**Fix:** Install NDK **26.1.10909125** in Android Studio SDK Manager, then run:

```powershell
npm run android:clean
npm run android
```

`scripts/ensure-android-ndk.ps1` writes `android/local.properties` with `ndk.dir` pointing at NDK 26.

## Windows libc++ patch

`scripts/patch-ndk-link.ps1` runs on `postinstall` and before `npm run android`. It appends:

```cmake
target_link_libraries(worklets c++_shared)
target_link_libraries(reanimated c++_shared)
```

This is a **safety net** when NDK 27 is used or prefabs omit libc++ linking. It replaces the old regex that no longer matched single-line `target_link_libraries(...)` blocks.

## Clean rebuild

```powershell
npm run android:clean
npm run android
```

## Stripe / deep links

Unrelated to NDK; intent filters and `votingapprn://` scheme remain in `app.json`. Rebuild dev client after native changes.

# Android build (USB device)

## Error you may see

```
Cannot find a Java installation ... matching languageVersion=17
foojay (Connect timed out)
```

Gradle needs **JDK 17+**. On Windows it is often missing from `PATH` even when Android Studio is installed.

## Fix (already in repo)

`android/gradle.properties` sets:

```properties
org.gradle.java.home=C:/Program Files/Android/Android Studio/jbr
```

If Android Studio is installed elsewhere, update that path to your `jbr` folder.

## Build on a physical phone (USB)

1. Enable **Developer options** and **USB debugging** on the phone.
2. Connect USB; accept the **Allow USB debugging** prompt on the phone.
3. From `votingApp-new`:

```powershell
.\scripts\android-build.ps1
```

Or manually:

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;" + $env:Path
adb devices
npm run android
```

4. After the first native build, start Metro:

```powershell
npm run start:clear
```

## Google Sign-In

This app uses `@react-native-google-signin/google-signin`. It does **not** work in Expo Go. You must install the APK from `npm run android` (dev client build).

## Troubleshooting

| Issue | Action |
|--------|--------|
| `adb` not recognized | Use `scripts\android-build.ps1` or add `%LOCALAPPDATA%\Android\Sdk\platform-tools` to PATH |
| No devices in `adb devices` | Replug USB, set USB mode to **File transfer**, revoke/re-authorize debugging |
| Java not found | Install Android Studio; fix `org.gradle.java.home` in `android/gradle.properties` |
| `Filename longer than 260 characters` (ninja / CMake) | See **Windows path length** below |
| Build succeeds but red screen `RNGoogleSignin` | Reinstall app from latest `npm run android` (not Expo Go) |
| `DEVELOPER_ERROR` on **Continue with Google** | Register Android OAuth client: package `com.anonymous.votingApprn` + SHA-1 from `npm run android:google-sha1`. Keep **Web** client ID in `.env`. See `voter_app_backend-master/docs/GOOGLE_AUTH_TESTING.md` |

### Windows path length (very common)

Native modules (`react-native-screens`, Skia, Reanimated) can fail with:

```text
ninja: error: ... Filename longer than 260 characters
```

**Fix (pick one):**

1. **Use the build script** (sets a short Gradle cache at `E:\gradle-cache`):
   ```powershell
   npm run android
   ```

2. **Move the project** to a shorter folder, e.g. `E:\agora\votingApp-new` (avoid deep paths like `AgoraWeb-master\AgoraWeb-master\...`).

3. **Map a drive letter** (no move required):
   ```powershell
   subst R: "E:\Projects\AgoraWeb-master\AgoraWeb-master\votingApp-new"
   cd R:
   npm install
   npm run android
   ```

4. **Enable Windows long paths** (admin, then reboot):
   - Group Policy: *Enable Win32 long paths*, or registry `LongPathsEnabled=1`

5. Run the build in a **normal PowerShell/CMD window**, not only inside a restricted sandbox, so Gradle does not use an extra-long temp cache path.

**Do not** rely on `expo start` alone after adding Google Sign-In — you must run a **native rebuild** (`npm run android`).

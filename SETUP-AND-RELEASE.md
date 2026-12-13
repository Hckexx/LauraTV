# LauraTV: setup and release guide

## 0. The short version (Windows)

```powershell
# once: finds your Android SDK, sets ANDROID_HOME / JAVA_HOME, accepts licences
powershell -ExecutionPolicy Bypass -File .\scripts\setup-android-sdk.ps1

# every build (open a NEW PowerShell window after the setup above)
powershell -ExecutionPolicy Bypass -File .\scripts\build-apk.ps1
```

The build script copies the project to `C:\lt` with robocopy (a short path, so the 260-character
limit cannot break the native build), installs packages, builds a **release** APK, and puts it in
`dist-apk\`. Release APKs contain the app's JavaScript, so they open on their own.

A **debug** APK (`-Mode debug`) does not contain the JavaScript bundle and waits for Metro. If you install it on a phone without Metro running and reachable, it can remain on the native splash screen; no React screen code can run until the bundle loads. Use a **release APK** for standalone testing/sharing. The update gate also has a startup failsafe so a stalled release-policy check cannot trap a successfully-loaded app on its custom checking screen.
Add `-Clean` to rebuild the `android` folder from scratch if a build ever acts strangely.
Sections 3 and 4 (your signing key) are still needed once for properly signed releases.

## 1. `.env`

A ready-to-use `.env` is in the project root. It points at the live API and Together server.
The two Supabase lines are commented out on purpose: without them the app skips the force-update
and announcement checks. Enable them only when you have your Supabase project URL and the public
anon key.

Values from `.env` are baked into the app when it is built or bundled. After editing it,
restart Metro with `npx expo start -c`, and rebuild before making a release APK.

## 2. Run while developing

```powershell
npm install --legacy-peer-deps
npx expo run:android
```

(`npx expo start` alone will not work for Together calls because they need native modules.)

If Gradle says the SDK is missing, create `android\local.properties`:

```powershell
Set-Content -Path android\local.properties -Value "sdk.dir=C:/Users/Usmaan/AppData/Local/Android/Sdk"
```

## 3. Make your own signing key (once)

Keep this key forever. Apps signed with a different key cannot update over an installed copy,
and if you lose it you cannot ship updates to the same install. Back it up outside the project
(cloud drive, USB stick) and never commit it.

```powershell
mkdir C:\Users\Usmaan\lauratv-keys
& "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" -genkeypair -v `
  -storetype PKCS12 -keystore C:\Users\Usmaan\lauratv-keys\lauratv-release.keystore `
  -alias lauratv -keyalg RSA -keysize 2048 -validity 10000
```

It asks for a password and some name fields (anything sensible is fine). Remember the password.
If that path does not exist, search for `keytool.exe` inside your Android Studio folder (`jbr\bin`).

## 4. Tell Gradle where the key is

Open (or create) `C:\Users\Usmaan\.gradle\gradle.properties` and add:

```properties
LAURATV_STORE_FILE=C:/Users/Usmaan/lauratv-keys/lauratv-release.keystore
LAURATV_STORE_PASSWORD=your-password
LAURATV_KEY_ALIAS=lauratv
LAURATV_KEY_PASSWORD=your-password
```

These live in your user folder, not in the project, so they never get zipped or shared by accident.
Use forward slashes in the path.

## 5. Build the signed APK

The project includes a small plugin (`plugins/with-release-signing.js`) that wires the key above
into the Android build. Apply it once to your existing `android` folder:

```powershell
npx expo prebuild --platform android
```

Check that `android\local.properties` is still there afterwards (re-create it with the command in
step 2 if not). Then:

```powershell
cd android
.\gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

The APK ends up at:

```
android\app\build\outputs\apk\release\app-release.apk
```

`arm64-v8a` covers practically every phone from the last several years and keeps the file smaller.
Drop the flag to build for all CPU types.

Verify it is signed with your key (not the debug key):

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\build-tools\<version>\apksigner.bat" verify --print-certs app\build\outputs\apk\release\app-release.apk
```

(`<version>` is the folder name inside `build-tools`.)

If prebuild prints `Unexpected build.gradle layout`, the plugin could not patch the file. Send me
`android\app\build.gradle` and I will give you the exact manual edit.

## 6. Every new release

1. Bump `version` and `android.versionCode` in `app.json` (versionCode must go up each time) and `version` in `package.json`.
2. Run the two Gradle commands from step 5.
3. Share `app-release.apk`. People who already have the app installed from your key can install it right over the top.

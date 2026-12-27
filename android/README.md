# Motion Android

The Android app packages the web interface in a local WebView. Its HTML, styles,
JavaScript and icon are copied into the APK during the build, so the app does not
need a server or internet connection after installation. GPS permission is
requested by Android when a tracking session starts.

## Build a debug APK

Install Android Studio with Android SDK Platform 35 and Java 17, then run:

```sh
gradle -p android assembleDebug
```

The APK is written to
`android/app/build/outputs/apk/debug/app-debug.apk`.

The GitHub Actions workflow also builds this APK and uploads it as the
`motion-debug-apk` artifact on pushes affecting the app or when manually
triggered from the Actions tab.

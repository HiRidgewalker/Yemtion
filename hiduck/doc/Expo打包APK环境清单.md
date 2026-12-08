# Yemtion：从 Expo 打包 APK 的环境清单

更新日期：2026-12-08。

本文只列把当前 `AppProjects/Yemtion` 工程打成可安装 APK 之前，机器和工程需要准备的东西。版本取自本仓库已安装的依赖，不另选一套框架。

当前工程还没有 `android/` 目录。第一次执行 `npx expo prebuild --platform android` 时，Expo SDK 58 会生成它。生成之后，以该目录里的 `build.gradle`、`gradle/libs.versions.toml` 和 `gradle/wrapper/gradle-wrapper.properties` 为准。下面表格是为这次 prebuild 提前装齐 SDK 用的默认值。

## 1. 工程里已经锁定的版本

| 项目 | 当前值 | 出处 |
| --- | --- | --- |
| 应用显示名 | Yemtion | `app.json` 的 `expo.name` |
| npm 包名 | yemtion | `package.json` |
| Expo SDK | 58.0.26 | `package.json` 的 `expo` |
| React Native | 0.88.1 | `package.json` |
| React | 19.3.0 | `package.json` |
| Node.js | `^22.13.0`、`^24.3.0`、`^26.0.0` 或 `>=27.0.0` | `node_modules/expo/package.json` 的 `engines.node` |
| Java | 17 | React Native 0.88 的 Android 源码按 `JavaVersion.VERSION_17` 编译 |
| minSdk | 24 | `react-native/gradle/libs.versions.toml` |
| targetSdk | 36 | 同上 |
| compileSdk / buildTools | 37 / 37.0.0 | 同上。`expo-modules-core` 在根工程未声明时回退到 compileSdk 36、targetSdk 36 |
| NDK | 27.1.12297006 | `react-native/gradle/libs.versions.toml` |
| Android Gradle Plugin | 9.2.1 | 同上 |
| Kotlin | 2.2.0 | 同上 |

本应用带有 Reanimated、Gesture Handler、Skia、expo-sqlite 和 True Sheet，不能靠 Expo Go 打出正式 APK。必须先 `prebuild` 出原生 Android 工程，或交给 EAS 在云端做同样的事。

## 2. 本机环境

在真正执行 Gradle 的那个终端里检查。若命令在 WSL 里跑，这些变量也要在 WSL 里可见，不能只装在 Windows 侧。

| 检查项 | 要求 | 建议核对命令 |
| --- | --- | --- |
| Node.js | 满足上一节的 `engines.node`，并自带 npm | `node -v`、`npm -v` |
| JDK | 17。`JAVA_HOME` 指向 17，不要让 21 或 25 成为默认值 | `java -version`、`echo "$JAVA_HOME"` |
| Android SDK | 已安装 Platform 36 与 37、Build-Tools 37.0.0、Platform-Tools、NDK 27.1.12297006 | `sdkmanager --list_installed` |
| 环境变量 | `ANDROID_HOME` 指向 SDK 根目录；`platform-tools` 在 `PATH` 中 | `echo "$ANDROID_HOME"`、`adb version` |
| 磁盘 | prebuild、Gradle 缓存和 Skia 原生依赖需要数 GB 空闲空间 | `df -h` |
| 网络 | 首次构建要下载 Gradle、Maven 依赖和 NDK 组件 | 能访问 Google Maven 与 Maven Central |

Android Studio 不是打包命令本身，但适合用来安装上面的 SDK 组件，并用 Logcat 看安装后的崩溃。装完 SDK 后仍以命令行里的 `ANDROID_HOME` 为准。

## 3. 打 APK 前工程里还缺的配置

`app.json` 里还没有 `expo.android.package`。没有应用包名，`prebuild` 无法生成可安装的 Android 工程。打包前补上，例如：

```json
"android": {
  "package": "app.yemtion"
}
```

包名一旦装到手机上就不要再改，否则系统会把它当成另一个应用。

签名分两种：

- 本机试用：`assembleDebug` 使用 Android 调试证书，得到 `app-debug.apk`，不需要自己准备 keystore。
- 可交给别人安装或以后上架：需要一把 release keystore，以及 `android/keystore.properties` 或 EAS 上的凭据。keystore 和密码不要提交到仓库。

## 4. 本地打出 APK

在 `AppProjects/Yemtion` 目录执行。`android/` 已被生成过、只是改了 JS 时，不必每次都 prebuild。

```bash
npm install
npx expo prebuild --platform android
cd android
./gradlew assembleDebug
```

调试 APK 位于 `android/app/build/outputs/apk/debug/app-debug.apk`。

正式签名包把最后一条换成 `./gradlew assembleRelease`。签名未配置时，这条命令会失败，先补第 3 节的 keystore。

装到已连接的设备：

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

## 5. 用 EAS 在云端打 APK

本机没有完整 Android SDK 时，可以用 Expo 的云端构建。这需要 Expo 账号和 `eas-cli`，不需要本地 NDK。

```bash
npm install --save-dev eas-cli
npx eas login
npx eas build:configure
npx eas build --platform android --profile preview
```

`eas.json` 里对应 profile 要指定打 APK 而不是 AAB，例如 `"android": { "buildType": "apk" }`。云端同样要求 `expo.android.package` 已经写好。构建产物从 Expo 的构建页下载。

## 6. 打包完成后核对

- APK 能安装，桌面名称是 Yemtion。
- 打开后能进入今日、回顾、我的，不停留在红屏。
- 记录一条心情后杀掉进程再打开，记录还在。这依赖 APK 里的 expo-sqlite，Expo Go 的结果不算数。
- `adb logcat` 里没有启动即崩溃。Skia、Reanimated 或 NDK 版本不一致时，常见现象是一打开就退出。

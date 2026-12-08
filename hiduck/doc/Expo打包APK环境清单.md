# Yemtion：从 Expo 打包 APK 的环境清单

更新日期：2026-12-08。

本文记录当前 `Yemtion` 工程的 APK 打包环境、正式签名与发布方式。版本取自本仓库锁定的依赖。

`android/` 是 Expo 生成目录，不提交到仓库。执行 `npx expo prebuild --platform android` 会生成它；发布签名插件会自动补齐签名配置。原生版本以生成工程和 `react-native/gradle/libs.versions.toml` 为准。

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
| Gradle | 9.4.1 | `android/gradle/wrapper/gradle-wrapper.properties` |
| Kotlin | 2.2.10（实际构建） | 版本目录声明 2.2.0，Expo 根据已加载的 Kotlin Gradle Plugin 采用 2.2.10 |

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

Android 37 的 SDK 包名包含小版本号，安装时使用 `android-37.0`：

```bash
sdkmanager 'platforms;android-37.0' 'build-tools;37.0.0' 'ndk;27.1.12297006'
```

Java 下载器不会自动使用终端的 `HTTP_PROXY` / `HTTPS_PROXY`。需要代理时，为 `sdkmanager` 设置 `--proxy=http --proxy_host=主机 --proxy_port=端口`，并在本地 Gradle 用户配置中设置 `systemProp.http.proxyHost`、`systemProp.http.proxyPort` 和对应的 `https` 项。

## 3. 应用配置与正式签名

`app.json` 已固定应用包名和首次发布版本：

```json
"android": {
  "package": "app.yemtion",
  "versionCode": 1
}
```

包名一旦装到手机上就不要再改，否则系统会把它当成另一个应用。

签名分两种：

- 本机试用：`assembleDebug` 使用 Android 调试证书，得到 `app-debug.apk`，不需要自己准备 keystore。
- 正式发布：使用独立的 release keystore。`plugins/with-android-release-signing.js` 从 `.credentials/android-release.properties` 读取签名；缺少该文件时，release 构建会报错。

本次发布的证书和属性文件保存在 `.credentials/`，该目录已被 Git 忽略。备份 `android-release.jks` 和 `android-release.properties`，后续版本必须沿用同一证书才能覆盖安装。属性文件格式如下，示例中的密码需要替换为证书的真实密码：

```properties
storeFile=../.credentials/android-release.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=yemtion-release
keyPassword=YOUR_KEY_PASSWORD
```

`storeFile` 相对于生成的 `android/` 目录。只有首次建立新应用签名时才生成证书，已有证书不要覆盖：

```bash
mkdir -p .credentials
keytool -genkeypair -storetype PKCS12 -keystore .credentials/android-release.jks \
  -alias yemtion-release -keyalg RSA -keysize 4096 -validity 10000 \
  -dname 'CN=Yemtion, O=Yemtion, C=CN'
```

证书、密码与 GitHub 登录凭据不放入 Release 附件。

## 4. 本地打出 APK

本机低内存构建、验证和 GitHub Release 上传的完整命令见 [APK 打包与 GitHub Release 全流程记录](./APK打包与GitHubRelease全流程记录.md)。该文档记录了 ARM64 单架构、原生与 JS 并发控制，以及整组构建进程的内存硬上限。

在项目根目录执行正式构建：

```bash
npm ci
npm run android:apk
```

正式 APK 位于 `android/app/build/outputs/apk/release/app-release.apk`，内置 JavaScript 和资源，不依赖 Metro 开发服务器。`--max-workers=2` 只限制 Gradle worker 数量，不是整次构建的内存上限；本机应使用上述全流程文档中的受限构建方式。

本机调试包则使用：

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleDebug
```

调试 APK 位于 `android/app/build/outputs/apk/debug/app-debug.apk`。

装到已连接的设备：

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

## 5. 用 EAS 在云端打 APK

本机没有完整 Android SDK 时，可以用 Expo 的云端构建。这需要 Expo 账号和 `eas-cli`，不需要本地 NDK。

```bash
npm install --save-dev eas-cli
npx eas login
npx eas build:configure
npx eas build --platform android --profile preview
```

`eas.json` 里对应 profile 要指定打 APK 而不是 AAB，例如 `"android": { "buildType": "apk" }`。本仓库当前使用本地签名插件；改用 EAS 时需调整该插件并配置 EAS 签名凭据，不能直接依赖被 Git 忽略的 `.credentials/`。构建产物从 Expo 的构建页下载。

## 6. 打包完成后核对

- APK 能安装，桌面名称是 Yemtion。
- 打开后能进入今日、回顾、我的，不停留在红屏。
- 记录一条心情后杀掉进程再打开，记录还在。这依赖 APK 里的 expo-sqlite，Expo Go 的结果不算数。
- `adb logcat` 里没有启动即崩溃。Skia、Reanimated 或 NDK 版本不一致时，常见现象是一打开就退出。

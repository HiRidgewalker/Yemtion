# Yemtion：ARM64 APK 打包与 GitHub Release 全流程记录

记录日期：2026-12-08。执行环境：WSL 2。项目目录：`/home/ridgewalker/CodeProject/Yemtion`。

本文记录本次已经成功执行的流程，也提供不依赖本地临时脚本的复用步骤。版本依赖详见 [Expo 打包 APK 环境清单](./Expo打包APK环境清单.md)。文中的构建和发布命令只在需要新一次构建或发布时执行。

## 1. 本次结果

| 项目                   | 实际值                                                                   |
| ---------------------- | ------------------------------------------------------------------------ |
| 应用                   | Yemtion                                                                  |
| 包名                   | `app.yemtion`                                                            |
| 应用版本 / versionCode | `1.0.0` / `1`                                                            |
| 目标手机               | MEIZU 21，型号 M461Q                                                     |
| 处理器 / 架构          | 骁龙 8 Gen 3 / `arm64-v8a`                                               |
| 最低 Android 版本      | Android 7.0，API 24                                                      |
| compileSdk / targetSdk | 37 / 36                                                                  |
| Release                | [`v1.0.0`](https://github.com/HiRidgewalker/Yemtion/releases/tag/v1.0.0) |
| APK 文件               | `artifacts/Yemtion-1.0.0-arm64-v8a.apk`                                  |
| APK 大小               | 53,685,394 字节，约 51.2 MiB                                             |
| 构建运行记录耗时       | 2,541.7 秒，约 42 分 22 秒                                               |
| Gradle 自身日志耗时    | `BUILD SUCCESSFUL in 41m 50s`                                            |
| 构建进程组内存峰值     | 4,833,906,688 字节，约 4.50 GiB                                          |
| 构建进程组 swap 峰值   | 512 MiB                                                                  |
| Gradle 任务统计        | 617 项：483 执行，81 来自缓存，53 已是最新                               |
| APK 验证               | 签名校验通过；仅含 ARM64 原生库；内置 JS；16 KiB ZIP 对齐检查通过        |
| GitHub 上传验证        | APK 和校验文件均为 `uploaded`，远端 digest 与本地 SHA-256 一致           |
| 真机验收               | 尚未安装到手机验证启动、页面和数据持久化                                 |

APK SHA-256：

```text
05098f73e78a4653123b31fd1adcbf3e6aa1b63d158af07e61a962af84f96d96
```

- [下载 ARM64 APK](https://github.com/HiRidgewalker/Yemtion/releases/download/v1.0.0/Yemtion-1.0.0-arm64-v8a.apk)
- [下载 SHA-256 文件](https://github.com/HiRidgewalker/Yemtion/releases/download/v1.0.0/Yemtion-1.0.0-arm64-v8a.apk.sha256)

本次 Release 关联提交为 `1af5ace1318c5e9e311d04ecf10642fd4286c621`。构建时还使用了本地 Android 包名、签名插件和发布配置改动；本次上传没有自动提交这些工作区修改，Release 说明中已注明这一点。后续发布建议先将本版本的源码和配置提交、推送，再以对应提交构建，便于从标签复现。

## 2. 流程概览

```mermaid
flowchart TD
    A[确认版本与手机 ABI] --> B[检查依赖 SDK 和签名]
    B --> C[准备持久化缓存与低并发配置]
    C --> D[在 systemd 内存限制下构建 ARM64 Release]
    D --> E[验证签名 架构 内置 JS ZIP 对齐和 SHA-256]
    E --> F[创建 GitHub Release 草稿]
    F --> G[上传 APK 和校验文件]
    G --> H[核对远端大小和 digest 后发布]
    H --> I[手机安装与功能验收 待执行]
```

APK 构建不要求手机保持 USB 连接。ADB 用来读取设备信息、安装和调试；确认 ABI 后，即使 ADB 暂不可用，也能完成打包。

## 3. 为什么采用单架构、低并发和内存硬上限

原生成配置包含 `armeabi-v7a,arm64-v8a,x86,x86_64`。默认没有启用 ABI 拆包时，目标是一个包含多种架构原生库的通用 APK。按 ABI 分别生成多个 APK 可以减小各安装包体积，但若仍编译所有架构，编译工作量并不会消失。

本次只为魅族 21 构建 `arm64-v8a`。机型与处理器依据 [魅族官方参数](https://www.meizu.com/21/spec) 和 [高通处理器规格](https://www.qualcomm.com/smartphones/products/8-series/snapdragon-8-gen-3-mobile-platform) 核对。没有读取手机序列号来判断架构。

此前卡死事件缺少事发时的 OOM 和峰值记录，不能确定具体耗尽内存的进程。执行记录表明，当时曾设置 Java 堆 3 GiB、Gradle worker 2、关闭 Gradle 并行；这些设置仍不是整次构建的总内存上限。

本次采用的限制如下：

| 层次             | 设置                                                             | 作用                                                     |
| ---------------- | ---------------------------------------------------------------- | -------------------------------------------------------- |
| ABI              | `-PreactNativeArchitectures=arm64-v8a`                           | 只构建本次需要的架构                                     |
| Gradle           | `--max-workers=1 --no-parallel --no-daemon`                      | 降低任务并发，构建结束后退出单次使用的 daemon            |
| JVM              | `-Xmx2048m`、元空间 512 MiB、`ActiveProcessorCount=1`、Serial GC | 控制 Gradle JVM 的资源使用                               |
| Kotlin           | `kotlin.compiler.execution.strategy=in-process`                  | 使用 Gradle 进程内编译策略                               |
| Metro            | `--max-workers 1`，Node old-space 上限 1,536 MiB                 | 降低 JS 打包并发和单个 Node 进程的堆上限                 |
| Ninja            | 编译和链接共用 `yemtion_native=1` 任务池                         | 在每次 Ninja 构建中串行执行这些编译和链接规则            |
| systemd / cgroup | `MemoryMax=5G`                                                   | 限制整个构建进程组的 RAM，包括子进程和计入该组的文件缓存 |
| systemd / cgroup | `MemorySwapMax=512M`                                             | 另行限制该进程组使用的 swap                              |
| systemd / cgroup | `MemoryHigh=4608M`                                               | 在达到硬上限前触发回收、节流                             |
| CPU              | `CPUQuota=100%`                                                  | 总 CPU 使用额度约为一个逻辑 CPU，不表示绑定某个核心      |
| 运行时间         | `RuntimeMaxSec=3600`                                             | 超过一小时终止本次服务，保留磁盘缓存供排查后重试         |

`-Xmx` 只限制一个 JVM 的堆；`--max-workers` 只控制 Gradle 的 worker；`--no-daemon` 也不保证完全不创建 JVM 子进程。总内存保护依靠 cgroup。RAM 5 GiB 和 swap 512 MiB 是两个额度，不能理解成二者合计 5 GiB。

本次最初使用 `MemoryHigh=4G`。Skia 编译大文件时触发频繁回收，执行中将软阈值调整为 4.5 GiB；5 GiB 硬上限和 512 MiB swap 上限始终保留。复用命令直接采用调整后的软阈值。

## 4. 构建前检查

以下 Bash 命令均从 WSL 项目根目录执行；这些是操作记录和复用步骤，不会因阅读文档而自动执行。

```bash
cd /home/ridgewalker/CodeProject/Yemtion
export ANDROID_HOME=/home/ridgewalker/Android/Sdk

node --version
java -version
git status --short
git rev-parse HEAD
free -h
df -h .
systemctl --user is-system-running
```

本次使用 Node `v24.18.0`、OpenJDK `17.0.21.1`、Gradle `9.4.1`、NDK `27.1.12297006`、Build-Tools `37.0.0`。SDK 中已安装 `android-37.0` 平台。

只有缺少 npm 依赖或需要按锁文件重装时，才运行 `npm ci`。它会重建 `node_modules`，也可能丢失其中的原生编译产物，因此不应在每次打包前固定执行。

```bash
# 按需执行，不是每次构建的固定步骤。
npm ci
```

如果没有 `android/`，或 Expo 原生配置已改变，使用项目已安装的 Expo 生成原生工程：

```bash
./node_modules/.bin/expo prebuild --platform android --no-install
```

本次已有 `android/`，成功重试阶段直接使用该工程。没有执行 `prebuild --clean` 或 `gradle clean`。

确认这些配置存在：

| 路径                                      | 用途                                                |
| ----------------------------------------- | --------------------------------------------------- |
| `app.json`                                | 应用版本、包名 `app.yemtion`、Android `versionCode` |
| `plugins/with-android-release-signing.js` | 为生成工程加入正式签名配置                          |
| `.credentials/android-release.jks`        | 本地发布证书，后续更新沿用                          |
| `.credentials/android-release.properties` | 本地签名属性，含敏感口令                            |

可以只检查文件是否存在，不输出口令：

```bash
test -f .credentials/android-release.jks
test -f .credentials/android-release.properties
```

证书、口令和 GitHub token 不写进文档、不提交 Git，也不放进 Release 附件。已有发布证书不重新生成。

## 5. 准备可复用的构建配置

本次辅助文件和缓存位于 `artifacts/`，该目录已被 Git 忽略。它们在这台机器上可直接复用，但全新克隆不会带上这些文件。下面的命令可以重新创建核心配置，无需找回 `/tmp` 中的文件。

### 5.1 下载固定版本 Gradle 并校验

```bash
(
  set -euo pipefail
  mkdir -p artifacts/build-cache artifacts/build-support

  curl --fail --location --retry 3 \
    https://downloads.gradle.org/distributions/gradle-9.4.1-bin.zip \
    --output artifacts/build-cache/gradle-9.4.1-bin.zip

  curl --fail --location --retry 3 \
    https://downloads.gradle.org/distributions/gradle-9.4.1-bin.zip.sha256 \
    --output artifacts/build-cache/gradle-9.4.1-bin.zip.sha256

  APK_GRADLE_SHA=$(tr -d '\r\n' < artifacts/build-cache/gradle-9.4.1-bin.zip.sha256)
  printf '%s  %s\n' "$APK_GRADLE_SHA" artifacts/build-cache/gradle-9.4.1-bin.zip \
    | sha256sum --check -

  unzip -n artifacts/build-cache/gradle-9.4.1-bin.zip -d artifacts/build-cache
  chmod +x artifacts/build-cache/gradle-9.4.1/bin/gradle
)
```

仅在校验成功后继续。已缓存且通过校验的文件无需重复下载。本次分发包 SHA-256 为：

```text
2ab2958f2a1e51120c326cad6f385153bb11ee93b3c216c5fccebfdfbb7ec6cb
```

本次实际由 Python 辅助脚本分块下载、计算 SHA-256 后解压；上面的 `curl` 命令是独立复用方式。

### 5.2 创建专用 Gradle 用户配置

使用项目下的专用缓存目录，避免重启后丢失 `/tmp` 缓存，也不会改写默认的用户级 Gradle 配置。下面的代码会覆盖这个专用目录内的 `gradle.properties`：

```bash
python3 - <<'PY'
import os
from pathlib import Path
from urllib.parse import urlparse

folder = Path('artifacts/build-cache/gradle-user-home')
folder.mkdir(parents=True, exist_ok=True)
lines = [
    'org.gradle.jvmargs=-Xmx2048m -XX:MaxMetaspaceSize=512m -XX:ActiveProcessorCount=1 -XX:+UseSerialGC -Dfile.encoding=UTF-8',
    'org.gradle.workers.max=1',
    'org.gradle.parallel=false',
    'org.gradle.caching=true',
    'kotlin.compiler.execution.strategy=in-process',
]
for protocol in ['http', 'https']:
    value = os.environ.get(protocol.upper() + '_PROXY')
    if value:
        proxy = urlparse(value)
        if not proxy.hostname:
            raise SystemExit('Invalid proxy address')
        lines.extend([
            f'systemProp.{protocol}.proxyHost={proxy.hostname}',
            f'systemProp.{protocol}.proxyPort={proxy.port or 80}',
        ])
lines.append('systemProp.http.nonProxyHosts=localhost|127.*|[::1]')
config = folder / 'gradle.properties'
config.write_text('\n'.join(lines) + '\n')
config.chmod(0o600)
print('Dedicated Gradle configuration prepared; proxy values were not printed.')
PY
```

终端中的 `HTTPS_PROXY` 能供 `curl` 使用，Java 下载器还需要相应的 `systemProp.*.proxyHost/proxyPort`。上述代码适用于本次使用的无认证 HTTP 代理；有代理账号、密码或其他协议时，需要另行配置，不能直接套用。

### 5.3 创建原生编译和 Metro 的单并发配置

下面是本次实际使用的 init script：

```bash
cat > artifacts/build-support/low-memory.init.gradle <<'GRADLE'
gradle.beforeProject { project ->
    ["com.android.application", "com.android.library"].each { pluginId ->
        project.plugins.withId(pluginId) {
            def android = project.extensions.getByName("android")
            android.defaultConfig.externalNativeBuild.cmake.arguments.addAll([
                "-DCMAKE_JOB_POOLS=yemtion_native=1",
                "-DCMAKE_JOB_POOL_COMPILE=yemtion_native",
                "-DCMAKE_JOB_POOL_LINK=yemtion_native"
            ])
        }
    }
    project.plugins.withId("com.facebook.react") {
        project.extensions.getByName("react").extraPackagerArgs.addAll(["--max-workers", "1"])
    }
}

gradle.projectsEvaluated {
    if (gradle.startParameter.maxWorkerCount != 1 || gradle.startParameter.parallelProjectExecutionEnabled) {
        throw new GradleException("This phone build requires one worker and parallel execution disabled")
    }
    if (gradle.rootProject.findProperty("reactNativeArchitectures") != "arm64-v8a") {
        throw new GradleException("This phone build must target only arm64-v8a")
    }
    println("Yemtion phone build: arm64-v8a; Gradle/Metro workers=1; CMake compile/link pools=1")
}
GRADLE
```

只设置 `CMAKE_BUILD_PARALLEL_LEVEL=1` 不足以证明 AGP 直接调用的 Ninja 已限流。本次还检查了生成的 `build.ninja`，确认编译和链接规则使用 `pool = yemtion_native`。

## 6. 在内存边界内启动构建

### 6.1 创建独立复用的启动脚本

本脚本先验证自己确实位于 5 GiB RAM / 512 MiB swap 的 cgroup 中；不满足条件时退出，不直接裸跑 Gradle。

```bash
cat > artifacts/build-support/run-gradle-arm64.sh <<'SH'
#!/usr/bin/env bash
set -euo pipefail

APK_PROJECT_ROOT=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)

python3 - <<'PY'
from pathlib import Path

group = next(
    line.split(':', 2)[2]
    for line in Path('/proc/self/cgroup').read_text().splitlines()
    if line.startswith('0::')
)
folder = Path('/sys/fs/cgroup') / group.lstrip('/')
memory = (folder / 'memory.max').read_text().strip()
swap = (folder / 'memory.swap.max').read_text().strip()
if memory != str(5 * 1024**3) or swap != str(512 * 1024**2):
    raise SystemExit('Build refused: expected cgroup memory limits are not active')
print('Verified: RAM limit 5 GiB; swap limit 512 MiB', flush=True)
PY

export GRADLE_USER_HOME="$APK_PROJECT_ROOT/artifacts/build-cache/gradle-user-home"
export CI=1
export EXPO_NO_TELEMETRY=1
export NODE_OPTIONS=--max-old-space-size=1536
export CMAKE_BUILD_PARALLEL_LEVEL=1

cd "$APK_PROJECT_ROOT/android"
exec "$APK_PROJECT_ROOT/artifacts/build-cache/gradle-9.4.1/bin/gradle" \
  :app:assembleRelease \
  --no-daemon --no-parallel --max-workers=1 --console=plain \
  --init-script "$APK_PROJECT_ROOT/artifacts/build-support/low-memory.init.gradle" \
  -PreactNativeArchitectures=arm64-v8a \
  -Pkotlin.compiler.execution.strategy=in-process
SH
```

### 6.2 使用 systemd 启动

先确认 systemd 用户服务可用，并结合当前宿主机余量使用这些额度。以下命令不会修改 Windows 全局的 WSL 内存配置。

```bash
APK_BUILD_UNIT="yemtion-arm64-$(date +%Y%m%d-%H%M%S)"
printf 'Build unit: %s.service\n' "$APK_BUILD_UNIT"
set -o pipefail

systemd-run --user \
  --unit="$APK_BUILD_UNIT" \
  --wait --pipe \
  --property=MemoryAccounting=yes \
  --property=MemoryHigh=4608M \
  --property=MemoryMax=5G \
  --property=MemorySwapMax=512M \
  --property=CPUQuota=100% \
  --property=Nice=10 \
  --property=OOMPolicy=kill \
  --property=KillMode=control-group \
  --property=TimeoutStopSec=15s \
  --property=RuntimeMaxSec=3600 \
  --setenv=PATH --setenv=ANDROID_HOME \
  --setenv=HTTP_PROXY --setenv=HTTPS_PROXY --setenv=NO_PROXY \
  --working-directory="$PWD" \
  /usr/bin/bash "$PWD/artifacts/build-support/run-gradle-arm64.sh" \
  2>&1 | tee artifacts/arm64-build.log
```

本机三个代理变量均已设置。若其他环境没有设置它们，删除对应 `--setenv` 参数。每次使用新单元名，避免与上次已结束或失败的服务重名。`pipefail` 用来保留构建失败退出码，避免 `tee` 成功掩盖 Gradle 失败。

在 Codex 沙箱里，systemd 用户总线和网络可能被禁止访问。本次出现过 `Failed to connect to bus: Operation not permitted` 和网络 socket 的 `Operation not permitted`，因此通过宿主环境执行 `systemd-run`，并在服务内保留上述资源限制。不能把沙箱权限失败当成理由去掉内存边界。

### 6.3 本次实际执行命令与独立复用步骤的区别

本次使用的是 `artifacts/build-support/build-phone.py`，而不是上面的 Bash 复用脚本。Python 脚本还负责下载校验 Gradle、每 3 秒记录资源数据、流式输出日志、验证 APK 和复制最终产物。

本次启动的关键命令如下，其余 service 属性与 6.2 相同：

```bash
# 历史执行记录：该服务已经结束，不需要为阅读文档重新执行。
systemd-run --user \
  --unit=yemtion-meizu21-arm64-0755 \
  --wait --pipe \
  --property=MemoryAccounting=yes \
  --property=MemoryHigh=4G \
  --property=MemoryMax=5G \
  --property=MemorySwapMax=512M \
  --property=CPUQuota=100% \
  --property=Nice=10 \
  --property=OOMPolicy=kill \
  --property=KillMode=control-group \
  --property=TimeoutStopSec=15s \
  --property=RuntimeMaxSec=3600 \
  --setenv=PATH --setenv=ANDROID_HOME \
  --setenv=HTTP_PROXY --setenv=HTTPS_PROXY --setenv=NO_PROXY \
  --working-directory=/home/ridgewalker/CodeProject/Yemtion \
  /usr/bin/python3 \
  /home/ridgewalker/CodeProject/Yemtion/artifacts/build-support/build-phone.py
```

在 Skia 阶段，将运行中服务的软阈值调整为 4.5 GiB：

```bash
# 历史执行记录：仅对当时仍在运行的这个服务生效。
systemctl --user set-property --runtime \
  yemtion-meizu21-arm64-0755.service \
  MemoryHigh=4608M MemoryMax=5G MemorySwapMax=512M
```

复用时选择 6.1–6.2 的独立方式，或者在保留了本次 Python 脚本的机器上用其替换执行入口；不要同时启动两次构建。辅助脚本中的版本、文件名和目标架构固定为本次值，下次发布前需同步调整。

## 7. 查看进度、资源和失败原因

本次每隔约 30 秒汇报阶段、内存、swap 和错误情况。整次构建没有可靠的统一百分比；例如“主应用 47 / 92 个 C++ 目标文件”只表示该原生编译阶段，不代表 APK 整体完成一半。

本次日志与采样文件：

```text
artifacts/meizu21-build.log
artifacts/meizu21-build-resources.json
```

查看历史结果：

```bash
tail -n 30 artifacts/meizu21-build.log
python3 -m json.tool artifacts/meizu21-build-resources.json
```

Python 记录中的 `phase` 是最近一次采样值，成功退出时可能仍显示 `gradle`。判断完成应看 `status: success`、`BUILD SUCCESSFUL` 和产物校验，不能只看 `phase`。

若使用 6.2 的独立方式，在第二个终端将单元名填为第一个终端输出的名称，约每 30 秒读取一次内核指标：

```bash
cd /home/ridgewalker/CodeProject/Yemtion
APK_BUILD_UNIT='填入本次单元名.service'

while systemctl --user is-active --quiet "$APK_BUILD_UNIT"; do
  date '+%F %T'
  APK_CGROUP_PATH=$(systemctl --user show "$APK_BUILD_UNIT" --property=ControlGroup --value)
  if [ -n "$APK_CGROUP_PATH" ]; then
    for apk_metric in memory.current memory.peak memory.swap.current memory.events; do
      printf '%s: ' "$apk_metric"
      cat "/sys/fs/cgroup$APK_CGROUP_PATH/$apk_metric"
    done
  fi
  tail -n 4 artifacts/arm64-build.log
  sleep 30
done
```

`memory.current`、`memory.peak` 和 `memory.swap.current` 的单位是字节。`memory.events` 中 `high` 增长表示软阈值触发回收；`oom`、`oom_kill` 表示内存分配失败或 OOM 杀进程。服务结束后 cgroup 可能被清理，需要在运行中保存想保留的指标。本次内存峰值来自 cgroup 采样文件。

需要人工停止某次构建时，针对其单元名执行：

```bash
systemctl --user stop "$APK_BUILD_UNIT"
```

不要通过关闭全部 WSL、杀掉所有 Java 进程或重启宿主机来代替停止具体构建服务。

## 8. 验证并整理 APK

构建成功后，原始 APK 位于 `android/app/build/outputs/apk/release/app-release.apk`。以下校验命令对应本次已完成的检查；使用独立 Bash 构建方式时也需执行。

### 8.1 签名、包名、版本和 ZIP 对齐

```bash
APK_SOURCE=android/app/build/outputs/apk/release/app-release.apk
APK_BUILD_TOOLS="$ANDROID_HOME/build-tools/37.0.0"

"$APK_BUILD_TOOLS/apksigner" verify --verbose "$APK_SOURCE"
"$APK_BUILD_TOOLS/zipalign" -c -P 16 4 "$APK_SOURCE"
"$APK_BUILD_TOOLS/aapt" dump badging "$APK_SOURCE"
```

本次签名验证结果为 APK Signature Scheme v2 有效，签名者数量为 1。`zipalign` 检查通过只证明 ZIP 对齐，不等同于完整的真机运行测试或所有 ELF 的 16 KiB 页兼容性验证。

### 8.2 检查仅包含 ARM64，并且内置 JS

```bash
python3 - <<'PY'
from pathlib import Path
import zipfile

apk = Path('android/app/build/outputs/apk/release/app-release.apk')
with zipfile.ZipFile(apk) as archive:
    names = archive.namelist()
    abis = sorted({
        name.split('/')[1] for name in names
        if name.startswith('lib/') and name.endswith('.so')
    })
    if abis != ['arm64-v8a']:
        raise SystemExit(f'Unexpected ABIs: {abis}')
    if 'assets/index.android.bundle' not in names:
        raise SystemExit('Embedded JS bundle is missing')
print('Verified: arm64-v8a only; embedded JS bundle present')
PY
```

### 8.3 复制产物并生成校验文件

以下文件名对应 `1.0.0`，新版本需同时更改应用配置和文件名。

```bash
mkdir -p artifacts
cp android/app/build/outputs/apk/release/app-release.apk \
  artifacts/Yemtion-1.0.0-arm64-v8a.apk

(
  cd artifacts
  sha256sum Yemtion-1.0.0-arm64-v8a.apk \
    > Yemtion-1.0.0-arm64-v8a.apk.sha256
  sha256sum --check Yemtion-1.0.0-arm64-v8a.apk.sha256
)
```

校验文件中的 APK 文件名是 basename，因此复查时进入 `artifacts` 再运行 `sha256sum --check`。

## 9. 上传 GitHub Release

### 9.1 本次实际使用的方式：Python 调用 GitHub REST API

仓库为 `HiRidgewalker/Yemtion`，授权账号为 `HiRidgewalker`。检查时仓库没有 Release，因此创建了 `v1.0.0`。

GitHub CLI 可执行文件曾放在 `/tmp`，之后已不存在；授权配置仍保存在 `.credentials/github-cli/`。本次直接用 Python / PyYAML 读取该配置中的 token，在内存中加入请求头，没有输出 token，也没有要求重新登录。

本次实际执行命令：

```bash
python3 artifacts/release-support/upload_release.py inspect
python3 artifacts/release-support/upload_release.py publish
```

该脚本也在被忽略的 `artifacts/` 中。保留该目录的本机可复用它；新克隆可使用 9.2 的 GitHub CLI 方式。原脚本固定了仓库、`v1.0.0`、APK 文件名和本次 SHA-256，用于核验或补传同一产物；它不是自动选择下一版本的发布工具。

实际 REST API 顺序：

| 步骤 | 请求                                                                                        | 用途                                          |
| ---- | ------------------------------------------------------------------------------------------- | --------------------------------------------- |
| 1    | `GET /user`                                                                                 | 核对授权账号                                  |
| 2    | `GET /repos/HiRidgewalker/Yemtion`                                                          | 核对目标仓库和写入权限                        |
| 3    | `GET /repos/HiRidgewalker/Yemtion/releases/tags/v1.0.0`                                     | 查找已有 Release                              |
| 4    | `GET /repos/HiRidgewalker/Yemtion/releases`                                                 | 查找草稿，便于失败后重试                      |
| 5    | `POST /repos/HiRidgewalker/Yemtion/releases`                                                | 创建 `draft: true` 的 Release，目标为指定提交 |
| 6    | `POST https://uploads.github.com/repos/HiRidgewalker/Yemtion/releases/{id}/assets?name=...` | 分别上传 APK 与 SHA-256 文件                  |
| 7    | 检查附件 `state`、`size`、`digest`                                                          | 核对上传结果                                  |
| 8    | `PATCH /repos/HiRidgewalker/Yemtion/releases/{id}`，`draft: false`                          | 附件验证后公开发布                            |
| 9    | 再次 `GET .../releases/tags/v1.0.0`                                                         | 核对公开状态与最终附件                        |

本次使用 API 版本 `2026-03-10`。上传二进制文件时使用流式读取和明确的 `Content-Length`。没有调用 `git push` 上传 APK；Release 附件通过 GitHub API 上传。

原脚本对已存在且 digest 一致的附件直接复用；若同名附件内容不同则退出，不覆盖旧文件。上传失败后先检查服务端已有状态再重试，避免重复创建 Release。

本次发布记录保存在：

```text
artifacts/release-support/inspection.json
artifacts/release-support/release-payload.json
artifacts/release-support/published-release.json
```

### 9.2 后续也可使用 GitHub CLI

这是便于手工复用的等价操作顺序，不是本次实际上传方式。需要先按 [GitHub CLI 官方安装说明](https://cli.github.com/) 安装 `gh`。

本机复用已保存的授权配置：

```bash
export GH_CONFIG_DIR="$PWD/.credentials/github-cli"
gh auth status --hostname github.com
gh api user --jq .login
```

仅在没有可用授权时重新登录：

```bash
gh auth login --hostname github.com --web
```

设定本次要发布的版本、文件和目标提交：

```bash
APK_REPOSITORY=HiRidgewalker/Yemtion
APK_VERSION=1.0.0
APK_TAG="v$APK_VERSION"
APK_FILE="artifacts/Yemtion-$APK_VERSION-arm64-v8a.apk"
APK_SHA_FILE="$APK_FILE.sha256"
APK_RELEASE_COMMIT=$(git rev-parse HEAD)

gh release view "$APK_TAG" --repo "$APK_REPOSITORY"
```

当前 `v1.0.0` 已发布且已有这两个附件，不需要再创建或重复上传。以下创建、上传、发布步骤用于尚未发布的新版本，或在确认状态后续传未完成的草稿；先更新上述变量及实际应用版本。

先编写本版本说明。下面只生成说明文件，不创建 Release：

````bash
python3 - "$APK_VERSION" "$APK_FILE" "$APK_SHA_FILE" <<'PY'
from pathlib import Path
import sys

version, apk, checksum = sys.argv[1:]
digest = Path(checksum).read_text().split()[0]
notes = (
    f'Yemtion {version} Android ARM64 安装包。\n\n'
    '- ABI：`arm64-v8a`。\n'
    '- 最低系统：Android 7.0（API 24）。\n'
    '- 已校验签名、架构、内置 JS 与 ZIP 对齐。\n'
    '- 真机安装和功能验收：填写本版本的实际测试结果。\n\n'
    f'SHA-256：\n\n```text\n{digest}  {Path(apk).name}\n```\n'
)
Path('artifacts/release-notes.md').write_text(notes)
PY
````

检查并完善说明后，为不存在的版本创建草稿：

```bash
gh release create "$APK_TAG" \
  --repo "$APK_REPOSITORY" \
  --target "$APK_RELEASE_COMMIT" \
  --title "Yemtion $APK_TAG" \
  --notes-file artifacts/release-notes.md \
  --draft
```

上传 APK 和校验文件；这里不使用覆盖附件的 `--clobber`：

```bash
gh release upload "$APK_TAG" "$APK_FILE" "$APK_SHA_FILE" \
  --repo "$APK_REPOSITORY"
```

检查服务器返回的附件状态、大小和 SHA-256：

```bash
gh api "repos/$APK_REPOSITORY/releases/tags/$APK_TAG" \
  --jq '.assets[] | {name, state, size, digest, browser_download_url}'
```

将 APK 的远端 `digest` 与本地 `.sha256` 中的值比较，忽略远端的 `sha256:` 前缀；两个附件均正确后发布：

```bash
gh release edit "$APK_TAG" --repo "$APK_REPOSITORY" --draft=false
gh release view "$APK_TAG" --repo "$APK_REPOSITORY"
```

GitHub 可在 Release 发布流程中为不存在的标签创建标签，但 `--target` 指向的提交必须已在远端可用。发布 Release 不会提交本地源码修改。后续更新 APK 应使用新版本和更大的 Android `versionCode`，沿用原签名证书。

## 10. 本次主要耗时与问题处理

| 现象                         | 本次观察与处理                                                                                                                                              |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 首次准备时间长               | `/tmp` 下的旧 Gradle 分发包、依赖缓存已丢失，需要重新下载和解析；改为项目下的持久缓存                                                                       |
| 无任务日志一段时间           | 检查新下载的 POM/JAR/AAR 和进程组资源变化；不根据“没有新日志”直接判定死锁                                                                                   |
| React Native 原生依赖较大    | 本次下载的 `react-android` Release AAR 约 164 MiB                                                                                                           |
| Skia 单个文件编译很慢        | 4 GiB 软阈值触发频繁回收；调至 4.5 GiB 后继续完成，保留 5 GiB 硬上限                                                                                        |
| swap 达到 512 MiB            | 达到的是本构建组配置的 swap 上限，不是整台机器的 swap 总量；继续观察 `memory.events` 和构建状态                                                             |
| JVM 元空间警告               | 512 MiB 接近上限，Gradle 提示本次之后退出 daemon；本次没有因此失败。后续若实际出现 `OutOfMemoryError: Metaspace`，保留缓存、调整 JVM 分配后在原总上限内重试 |
| 依赖出现大量 deprecated 警告 | 本次未阻止构建；不能把警告当成构建失败，也不能据此宣称后续 Gradle 大版本兼容                                                                                |
| 沙箱不能联网或访问 systemd   | 通过宿主环境运行受 cgroup 保护的构建、执行 GitHub API 请求                                                                                                  |
| WSL / ADB 无法连手机         | 本次按官方机型规格确认 ARM64；构建不依赖 ADB。真机测试留待连接恢复后执行                                                                                    |

JS 打包本身耗时 `44,712 ms`，处理 2,855 个模块、47 个资源文件。约 42 分钟的总耗时还包括下载、工程配置、C++、Kotlin/Java、R8 和打包验证，不能把总时间理解为“压缩一个 APK 文件的时间”。

有缓存时，已完成的任务可以显示 `UP-TO-DATE` 或 `FROM-CACHE`，但尚未实测第二次完整构建耗时，因此不承诺固定几分钟完成。改变 CMake 参数、依赖版本或清理 `node_modules`，都可能使原生编译缓存失效。

## 11. 真机验收与下次复用

真机验收尚未执行。ADB 可用后可选择 USB 设备安装：

```bash
adb devices -l
adb -d shell getprop ro.product.cpu.abi
adb -d install -r artifacts/Yemtion-1.0.0-arm64-v8a.apk
```

随后人工确认：启动正常；今日、回顾、我的页面可访问；新增记录后重启应用仍保留数据；没有启动即崩溃。APK 校验通过不等于这些功能已验证。

后续复用顺序：

1. 确认目标 ABI、应用版本、Android `versionCode`、签名证书和源码提交。
2. 保留 `artifacts/build-cache`，按需更新依赖或生成 Android 工程。
3. 使用单架构、低并发和整组内存限制构建，不直接套用未受限的通用命令。
4. 观察日志和资源，等待 `BUILD SUCCESSFUL`，再执行产物校验。
5. 生成对应版本的 APK 文件名及 SHA-256 文件，完成真机验收或如实注明未测。
6. 先建 Release 草稿，上传并核对远端附件，再公开发布。

本文新增过程只整理记录和命令，没有重新触发 APK 构建或 GitHub 发布。

## 12. 参考资料

- [Gradle JVM 内存配置](https://docs.gradle.org/9.4.1/userguide/config_gradle.html)
- [React Native 单 ABI 构建](https://reactnative.dev/docs/build-speed)
- [CMake Ninja 任务池](https://cmake.org/cmake/help/latest/prop_gbl/JOB_POOLS.html)
- [systemd 资源限制](https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html)
- [Android 多 APK 构建](https://developer.android.com/build/configure-apk-splits)
- [GitHub Release REST API](https://docs.github.com/en/rest/releases/releases)
- [GitHub 附件 REST API](https://docs.github.com/en/rest/releases/assets)
- [gh release create](https://cli.github.com/manual/gh_release_create)、[upload](https://cli.github.com/manual/gh_release_upload)、[edit](https://cli.github.com/manual/gh_release_edit)

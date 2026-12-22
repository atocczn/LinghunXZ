# 灵魂序章 Android WebView APK

- 网址： https://linghunxz.com
- 应用名：灵魂序章
- Application ID：com.atocczn.linghunxz
- 最低 Android：6.0（API 23）
- Target SDK：35
- 目标设备：一加 Ace 5 / Android 15
- 显示：沉浸式全屏，滑动系统边缘可临时呼出系统栏
- 支持：JavaScript、DOM Storage、Cookie、网页视频全屏、下载、横竖屏传感器切换

通过仓库根目录的 GitHub Actions 工作流 **Build Android APK** 云端构建。构建产物以 GitHub Actions Artifact 提供，APK 当前为未签名调试/发布构建包；安装前需在手机允许该来源安装应用。若后续需要长期分发或覆盖升级，应配置自己的 Android 签名密钥并保护密钥密码。

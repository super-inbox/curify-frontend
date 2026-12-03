# Business 自助入口与 ASL 摄像头录制

2026-12-03。基于 frontend main a2df63f0，在独立分支 codex/business-asl-camera-20261203 实现。尚未部署。

## 用户可见改动

Business 在作品集之前复用首页同一个六卡组件。卡片主区域仍进入对应工具及固定示例；每张卡另有“批量制作 / 咨询合作”，将任务名称和来源带到现有 contact。首页不增加询盘链接，原 home-task 点击 ID 保留；Business 使用独立 business-task 点击 ID。

ASL 创建弹窗在文件与 YouTube 输入旁增加摄像头入口。只请求视频权限，先取景再开始，最长两分钟；自动停止预留 0.5 秒调度余量，避免刚超两分钟进入三分钟计费档。超时后台标签页录制被拒绝而非静默上传。支持预览、重录、保存本地文件、确认上传、失败保留重试。上传后进入原来的设置/报价步骤，需另点翻译才创建付费任务。关闭弹窗、切换工具/账户或卸载会清理摄像头，迟到的权限结果和上传结果不会重新打开流程。

共享层为 lib/media/video-recording.ts（MIME/实际扩展名、recorder 创建、设备释放）、use-camera-recording.ts（录制生命周期）和 CameraVideoInput（取景/预览/显式确认）。Impromptu 复用基础录制与设备释放方法，仍保留本地录制、不上传、不收费的行为；其准备计时和音量检查保持独立。

Camera 埋点为 asl-video-translator::camera:<stage> / MENU_LINK / CLICK，区分 open/request/ready/start/complete/upload-start/uploaded/upload-error/cancel/error。录制完成不伪装成付费 GENERATE；事件不包含照片、视频、文件名或 URL。

## 七个完整自然日的首页使用

北京时间 2026-11-26 00:00 至 12/3 00:00。最小只读 DB 聚合，排除配置测试账号、已知内部账号、其关联 session、已知 UA 机器人；不使用单事件 session 排除。未导出用户标识、IP 或素材 URL。

- 首页 PAGE VIEW：212 次，212 个有 PAGE VIEW 的 session。
- 首页全部可观察事件：288 次，232 个 session、231 个 user_id/session 合并身份。
- 首页 ASL 卡：13 次点击、11 个 session。
- 首页修图卡：1 次点击、1 个 session。
- 运镜、婚纱、商品图、文旅卡：在该完整聚合中各 0 次已记录点击。

这些是站内埋点，不是 GA4 完整 PV/UV；232 个 session 中有部分缺少 PAGE VIEW，且 session 不等于自然人。没有六卡实际可见曝光分母，不计算卡片曝光 CTR。已记录流量低于 700，不建议据一周小样本进行卡片排名或布局 A/B；保留入口、按周观察。与之前滚动七日 14 次 ASL 点击不同，来自窗口不同，不混用。

证据及可复核查询：[聚合 JSON](evidence/business-asl-camera-2026-12-03/home-seven-day.json)、[只读查询](evidence/business-asl-camera-2026-12-03/query.cjs)。脚本引用本机已有配置路径、不含数据库凭据；默认只写聚合到 /tmp。

## 验证

- `npx vitest run --config scripts/vitest.camera.config.mts`：13 项通过，涵盖 120 秒自动停止、权限拒绝、取消后迟到授权、卸载释放、重录 URL 清理、重复开始保护、MP4 MIME 选择、确认前不上传、上传重试、Business 12 个独立链接、首页点击 ID、ASL 上传后报价 16 积分且不创建项目、迟到上传不重开弹窗、其他工具无新增摄像头。
- `npx tsc --noEmit --incremental false`：通过（临时浏览器验证 harness 添加前的正式实现）。
- 浏览器核对中文 Business 六卡、真实工具链接/询盘参数；保留原 13 个作品与表单。
- 浏览器实际 MediaRecorder 编码验证使用本地 canvas 合成流，没有访问物理摄像头。缩短计时到 3 秒的临时 harness 自动停止，回放 readyState=4、640×360、无媒体错误；显式确认后本地测试端点收到 13,829 字节 WebM/VP9。120 秒边界通过自动化定时器测试。
- 将浏览器录制字节交给 backend origin/main 的 prepare_video_upload，成功生成可解码 H.264/MP4；另测 2 秒 VP9 无音轨文件转换成功。未对生产上传端点或付费模型执行任务，不能称作生产端到端验收。
- 尚需真实设备 Safari/iOS 权限与编码验收；当前 MP4 路径为自动化兼容分支测试，不是 Safari 实机测试。
- 本地 English 无前缀路由遇到已有 locale rewrite 重定向循环；中文预览可用。本次没有顺带修改全站 i18n 路由，英文组件文案与目的地通过定向测试。

临时测试路由已移出产品 app 目录，不进入交付。开发预览使用 http://localhost:3016/zh/business；正式 ASL 入口为 /zh/tools/asl-video-translator。

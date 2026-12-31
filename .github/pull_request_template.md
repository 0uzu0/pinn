<!-- 请用中文简要说明改动内容；提交前请确保本地门禁通过。 -->

**这次改了什么？**


**怎么测试的？**
- [ ] iPhone / iPad（含主屏幕 PWA）
- [ ] Android 手机 / 平板
- [ ] 桌面浏览器（Edge / Chrome / Safari）
- [ ] 弱网或离线模式

**自检清单**
- [ ] 新界面文案使用 i18n 键，并已在 `pb_public/i18n/zh.i18n.js` 中存在
- [ ] 手机软键盘弹出时输入框仍保持可见
- [ ] 未从外部服务器加载脚本或第三方库（OCR/模型/PDF 库均自托管）
- [ ] 已运行 `node src/build.js` 重建产物，且 `node .github/scripts/check-all.js` 通过
- [ ] 已同步更新 `pb_public/i18n/versionlog.zh.js`

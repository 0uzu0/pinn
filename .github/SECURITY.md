# 安全策略（Security policy）

pinn. 保存家庭敏感数据（记账、证件文档、成员位置等），安全报告会优先处理。

## 报告安全漏洞

请不要公开提交 Issue，请通过 GitHub 私密安全通告报告：

**[私密报告安全漏洞](https://github.com/0uzu0/pinn/security/advisories/new)**

请注明 pinn. 版本号、可能造成的影响以及复现步骤。修复发布后，经你同意会在更新说明中致谢。

## 支持版本

只有[最新正式版本](https://github.com/0uzu0/pinn/releases/latest)会接收安全修复。更新只需在 App 内点击更新或使用备份更新容器即可，所有数据都会保留。

## 推荐部署方式

- 将 pinn. 部署在家庭内网中，外网访问仅通过 VPN（如 WireGuard、Tailscale）或受信任的反向代理，**不要直接把端口映射到公网**。
- 首次登录后立即修改主管理员密码，并为每位家庭成员设置独立密码。
- 每日自动备份保存在 `./backups`（备份内包含加密密钥等敏感信息，权限仅限 root 读取，切勿外传）。

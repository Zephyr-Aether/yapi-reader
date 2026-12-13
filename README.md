# YApi 接口阅读器 & 前端直连 Mock 助手

一个免配代理、零侵入的 YApi 联调油猴脚本：在 YApi 接口详情页提供清晰的独立阅读与 Swagger/Markdown 导出，并在前端页面内置类 Chrome DevTools 的 **Mock 拦截控制台**，支持实时查看请求、切换场景以及在线修改接口返回值。

---

## 一键安装

1. 确保浏览器已安装 **Tampermonkey（油猴）** 扩展。
2. 任选以下方式安装脚本：
   - **Greasy Fork 安装**：[点击前往 Greasy Fork](https://greasyfork.org/zh-CN/scripts/607641-yapi-%E6%8E%A5%E5%8F%A3%E9%98%85%E8%AF%BB%E5%99%A8)
   - **GitHub 直装**：[点击安装最新版（yapi-reader.user.js）](https://raw.githubusercontent.com/Zephyr-Aether/yapi-reader/main/yapi-reader.user.js)

---

## 核心功能

- **接口阅读与文档导出**
  - 在 YApi 接口详情页右下角提供悬浮入口，清晰展示请求参数、响应结构与字段说明。
  - 支持将单个接口或「接口清单」批量复制为 **Markdown 文档** 或 **OpenAPI (Swagger) JSON**，方便直接贴给 AI 或导入其他工具。
- **前端零侵入直连 Mock（免装 XSwitch）**
  - 在「Mock 设置」中添加生效前端站点（如 `http://localhost:5173` 或测试环境域名），打开对应页面后自动启用右下角 **Mock 控制台**。
  - 提供类 Chrome DevTools 的 **Network / Mock Rules** 双栏面板，实时查看被拦截请求的 Headers、Payload、Preview、Response、Timing 等信息。
  - 支持总开关、单接口开关、全局场景切换（成功 / 业务失败 / HTTP 失败）以及深浅色主题切换。
- **在线修改返回值（轻量代码编辑器）**
  - 在 `Mock Rules` 或 `Network` 详情中点击「编辑返回 / 修改返回」，即可在顶部独立 Tab 中直接修改 JSON 返回值、HTTP 状态码与响应延迟。
  - 内置行号、JSON 语法高亮、自动缩进与 `Cmd/Ctrl + S` 快捷保存；修改仅保存在本地 `localStorage`，随时可一键「恢复 YApi」。
- **YApi 原生 Mock 调试 & XSwitch 导出**
  - 支持在 YApi 页面内配置多场景高级 Mock 期望、复制 Mock 地址 / cURL，以及一键生成 XSwitch 转发规则 JSON。

---

## 快速上手（3 步）

1. **加入清单**：打开任意 YApi 接口详情页，点击右下角悬浮按钮，将需要联调的接口「加入清单」。
2. **配置生效站点**：在悬浮菜单打开「Mock 设置」，开启「启用前端 Mock 拦截」，添加你的前端调试站点（例如 `http://localhost:5173`）。
3. **开始联调**：刷新前端页面，点击右下角 `Mock` 徽标即可查看拦截日志、切换 Mock 场景或实时修改返回值。

```mermaid
flowchart LR
  FE["前端页面 fetch / XHR"] --> Check{"命中清单规则?"}
  Check -- "否" --> Real["放行到真实后端"]
  Check -- "是" --> Custom{"存在本地自定义返回?"}
  Custom -- "是" --> Local["直接返回本地 JSON + 状态码/延迟"]
  Custom -- "否" --> YApi["GM_xmlhttpRequest 转发至 YApi Mock"]
```

---

## 路径前缀兼容说明

针对团队 YApi 文档录入不统一的情况，工具在底层做了**双路径分离**（发给 YApi Mock 严格保真，前端匹配与 Swagger 导出自动规范为单前缀）：

| YApi 录入情况 | YApi `basepath` | 接口 `path` | YApi Mock 请求路径 | 前端匹配 & Swagger 导出路径 |
| :--- | :--- | :--- | :--- | :--- |
| **标准录入** | `/svc` | `/api/v1/list` | `/svc/api/v1/list` | `/svc/api/v1/list` |
| **重复前缀** | `/svc` | `/svc/api/v1/list` | `/svc/svc/api/v1/list` | `/svc/api/v1/list`（自动折叠） |
| **漏配 `basepath`** | 空 | `/cmsapi/add`（英文项目名 `svc-api`） | `/cmsapi/add` | `/svc-api/cmsapi/add`（自动补项目名） |

---

## 常见问题

- **首次在前端页面拦截时弹出油猴授权提示？**
  这是油猴跨站请求 YApi Mock 时的正常安全提示，点击 **「始终允许」**（或「总是允许域名」）即可。
- **如何临时关闭或恢复 YApi 原始返回？**
  在前端页面 Mock 控制台右上角关闭「总开关」，或取消勾选对应接口即可放行真实后端；在编辑 Tab 中点击「恢复 YApi」即可清除本地自定义返回。
- **数据隐私与安全**
  本脚本不包含任何预设内网地址，也不会向第三方服务器上传数据；所有配置、清单与自定义返回值均仅保存在本地浏览器与油猴存储中。

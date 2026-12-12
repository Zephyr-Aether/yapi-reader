# YApi 接口阅读器 (`yapi-reader`)

一个零依赖、纯原生的 Tampermonkey（油猴）脚本，用于提升 YApi 接口文档阅读与前端 Mock 联调体验。

## 安装

1. 浏览器安装 [Tampermonkey](https://www.tampermonkey.net/) 扩展。
2. 点击安装脚本：[`yapi-reader.user.js`](yapi-reader.user.js)（或将文件内容复制到油猴新建脚本中保存）。
3. 刷新 YApi 页面即可使用。

## 核心功能

- **接口文档抽屉**：点击右下角悬浮圆球打开，一屏查看请求参数与返回数据、字段搜索高亮、文档质量角标提示、浅色/深色主题切换。
- **接口清单与 Swagger 导出**：Hover 悬浮圆球展开环绕菜单，支持加入清单、清单搜索与二次确认删除、批量保存 Mock、导出 Markdown / OpenAPI JSON。
- **零侵入前端 Mock 控制台**：在「Mock 设置 → 前端直连 Mock」中添加前端站点（如 `http://localhost:5173`），无需改动前端工程代码、无需安装 XSwitch，直接在前端页面底部提供 Chrome DevTools 风格的 Network 面板（总开关、单接口开关、场景切换、Preview JSON 树、自定义返回值与模拟延迟）。
- **XSwitch 导出**：保留 XSwitch 规则生成与教程，作为兜底代理方案。

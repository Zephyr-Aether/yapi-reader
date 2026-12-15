// ==UserScript==
// @name         YApi 接口阅读器
// @namespace    local.yapi.reader
// @version      2.19.3
// @homepageURL  https://greasyfork.org/zh-CN/scripts/607641-yapi-%E6%8E%A5%E5%8F%A3%E9%98%85%E8%AF%BB%E5%99%A8
// @supportURL   https://github.com/Zephyr-Aether/yapi-reader/issues
// @updateURL    https://raw.githubusercontent.com/Zephyr-Aether/yapi-reader/main/yapi-reader.user.js
// @downloadURL  https://raw.githubusercontent.com/Zephyr-Aether/yapi-reader/main/yapi-reader.user.js
// @description  以独立面板展示接口信息、请求参数和返回结构，支持复制 Swagger、接口清单、YApi 原生 Mock 调试及前端零侵入 Mock 拦截
// @match        *://*/*
// @run-at       document-start
// @grant        GM_setClipboard
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @grant        unsafeWindow
// @connect      *
// ==/UserScript==

/*
# YApi 接口助手（油猴脚本）

## 公开版本

本版本不包含预设的内网 IP，仅在匹配 YApi 接口详情路径后显示入口。
支持登录后直接站内跳转到接口详情，无需刷新。
所有接口及 Mock 请求根据当前 YApi 站点生成，公开版本不会连接到作者的内网服务。
可在 Tampermonkey 中把匹配范围限制为自己的 YApi 域名，保留该域名的所有路径即可支持站内跳转。

将 `yapi-reader.user.js` 安装或覆盖到 Tampermonkey，刷新 YApi 页面即可使用。无需 Node.js 或独立 Mock 服务。

## 清单 Swagger

「复制当前 Swagger」直接导出当前接口。把多个接口加入清单后，点「复制清单 Swagger」查看批量检查。确认检查结果后可复制 OpenAPI JSON。

## XSwitch 配置

点击「复制 XSwitch 配置」，填入前端页面地址或源站，选择当前接口或清单及 Mock 场景。将复制的 JSON 粘贴到 XSwitch；规则按 URL 匹配，启用后直接转发到 YApi。场景需在 YApi 保存并验证后使用。

## Mock 调试

打开「接口助手 → Mock 调试」。在「请求调试」中先点击「运行场景」查看选中场景的本地响应，运行完成后才能保存到 YApi。点击「诊断」可查看服务器实际响应，未命中固定期望时可能返回随机示例。脚本根据项目公共路径生成原生地址：

```text
YApi 平台地址/mock/项目ID/项目公共路径/接口路径
```

- **默认成功地址**：保存后，不带场景参数也返回固定成功格式。保存前仍由 YApi 原配置决定响应。
- 场景的初始响应使用项目格式：`message`、`resultData`、`returnCode`、`success`、字符串 `timestamp`。初始成功码为 `000000`，成功业务数据按接口文档字段类型生成（支持嵌套对象、数组、字符串、数值、布尔值和 null，数组默认 3 项，最多 10 项）；失败码为可编辑示例值。成功场景可点击「按字段类型生成新的业务示例」刷新示例，此操作替换当前成功响应；已有本机配置不自动覆盖，可点击「恢复默认返回」，检查后重新保存到 YApi。
- **成功 / 业务失败 / HTTP 失败**：使用 `__yapi_reader_scene` Query 参数匹配 YApi 的高级 Mock 期望。
- 编辑场景的状态码、延迟、响应头和 JSON Body，运行后点击「保存到 YApi」。本地运行、保存和回读验证使用同一份配置。保存后会回读服务器配置，并验证当前默认地址、三类显式场景及每条业务规则。浏览器不提供 Set-Cookie 的实际响应值，此响应头只核对服务器配置。按钮会在服务器创建或更新 `[YApi Reader]` 开头的默认期望、三类场景期望及业务规则期望，需要当前账号有编辑权限。
- 选择场景后复制地址或 cURL，可供前端项目、Postman 使用。可在面板编辑 Path、Query、Headers、Body 供 cURL、保存验证及诊断使用。本地运行场景会显示配置的状态码、响应头和响应内容，支持取消。

场景配置是服务器共享配置，会影响使用这些场景地址的其他用户。脚本更新同名且场景参数一致的期望，并创建原生无条件默认期望，不再执行自定义脚本；旧版本由本工具生成的自定义脚本将停用并保留原文。不修改接口文档定义。其他更优先匹配的期望仍可能覆盖默认响应。可在 YApi「高级 Mock」管理生成的期望。移除的业务规则会停用对应的旧期望，不删除其他人的配置。部分 YApi 版本创建无条件默认期望时会将既有第一条期望判为重复，本工具只迁移自己创建的第一条场景期望并随后重建其原场景；存在其他人的配置时会提示冲突并停止。

未保存场景时，仅添加场景参数不能保证成功或失败响应。YApi 高级 Mock 插件不可用时，面板会显示错误，仍可请求 YApi 现有默认 Mock。保存包含默认期望、三类场景期望及业务参数期望，多次接口调用执行，若中途失败会提示已保存数量，修复权限或配置后可重试。

项目严格模式可能要求填写必填请求参数；已有匹配期望可能影响实际响应。判断结果以服务器实际返回为准。可点击「诊断服务器配置」查看原生默认期望、脚本状态、三类期望是否存在、可能覆盖响应的无条件期望及默认/成功地址的真实返回。

## 按业务参数选择固定响应

在「业务参数规则」填写规则数组，例如：

```json
[
  {"when": {"nodeIds": [1]}, "scene": "success"},
  {"when": {"nodeIds": [2]}, "scene": "business-error"}
]
```

规则匹配 YApi 合并后的 Query / Body 参数，由 YApi 原生期望匹配返回固定数据，过滤参数更多的规则优先。支持基础值及基础值数组；数组长度和顺序必须一致，基础值遵循 YApi 原生宽松比较（`"1"` 可匹配 `1`）。同等优先级且可能冲突的不同场景规则会阻止保存。显式 `__yapi_reader_scene` 参数优先，未匹配默认成功。最多 50 条规则，暂不支持嵌套对象条件。保存规则后，生成的业务数据固定，只有手动重新生成并保存时才改变。其他人的 IP 期望或更具体的期望仍可能覆盖业务规则。

## 请求与数据

- 浏览器地址栏固定发送 GET；POST、PUT 等方法请使用 cURL 或 Postman，不能仅在地址栏打开链接。
- 路径参数 `:id`、`{id}` 初始使用参数名称作为示例，可在请求路径中替换实际值。
- Query 和 Headers 填写 JSON 对象；Query 数组转换为重复参数。
- JSON 请求填写原始 JSON，普通表单填写 URL 编码内容。暂不支持文件和 multipart 上传。
- Mock 请求不携带浏览器 Cookie；如需鉴权请显式填写请求头。保存期望使用当前 YApi 登录状态。
- 请求超时 75 秒，配置延迟支持 0–60000ms。实际状态码支持范围由 YApi 服务决定。
- 响应配置仅生成初始示例，复杂 Schema、循环或外部引用及业务错误结构需人工检查。
- 生成配置保存成功后按 YApi 来源、项目和接口保存在本机；请求内容可能包含敏感值，请按需清理浏览器站点存储。

## 参考

- [YApi Mock 地址与项目配置](https://hellosean1025.github.io/yapi/documents/mock.html)
- [YApi 高级 Mock](https://hellosean1025.github.io/yapi/documents/adv_mock.html)

默认响应和场景切换使用原生 Mock 期望，避免 Safeify 的 cgroup 权限依赖；若项目级脚本开启，仍可能触发服务端沙箱问题。当前实现按官方 YApi 高级 Mock 接口编写；私有部署的插件版本、权限和真实响应需要在对应 YApi 页面联调。
*/

(() => {
  'use strict';
  const BRIDGE_KEY = 'yapi-reader:mock-bridge:v1';
  const readBridge = () => {
    try {
      const raw = typeof GM_getValue === 'function' ? GM_getValue(BRIDGE_KEY, null) : null;
      const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (data && typeof data === 'object') {
        return {
          enabled: data.enabled !== false,
          scene: ['success', 'business-error', 'http-error'].includes(data.scene) ? data.scene : 'success',
          sites: Array.isArray(data.sites) ? data.sites : [],
          rules: Array.isArray(data.rules) ? data.rules : []
        };
      }
    } catch {}
    return { enabled: true, scene: 'success', sites: [], rules: [] };
  };
  const writeBridge = next => {
    try {
      if (typeof GM_setValue === 'function') GM_setValue(BRIDGE_KEY, JSON.stringify(next));
    } catch {}
  };
  const upsertBridgeRule = rule => {
    const bridge = readBridge();
    const index = bridge.rules.findIndex(r => r.key === rule.key);
    const prev = index >= 0 ? bridge.rules[index] : null;
    const nextRule = { ...rule, enabled: prev ? prev.enabled !== false : true, customResponse: prev?.customResponse };
    if (index >= 0) bridge.rules[index] = nextRule;
    else bridge.rules.push(nextRule);
    writeBridge(bridge);
  };
  const removeBridgeRule = key => {
    const bridge = readBridge();
    bridge.rules = bridge.rules.filter(r => r.key !== key);
    writeBridge(bridge);
  };
  const clearBridgeRules = () => {
    const bridge = readBridge();
    bridge.rules = [];
    writeBridge(bridge);
  };
  const CUSTOM_RES_KEY = 'yapi-reader:custom-responses:v1';
  const readCustomResponses = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(CUSTOM_RES_KEY) || '{}');
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch { return {}; }
  };
  const writeCustomResponses = map => {
    try { localStorage.setItem(CUSTOM_RES_KEY, JSON.stringify(map)); } catch {}
  };
  const getCustomResponse = key => readCustomResponses()[key] || null;
  const setCustomResponse = (key, val) => {
    const map = readCustomResponses();
    if (val) map[key] = val;
    else delete map[key];
    writeCustomResponses(map);
  };
  const SITE_STATE_KEY = 'yapi-reader:site-mock-state:v1';
  const readSiteState = bridge => {
    try {
      const parsed = JSON.parse(localStorage.getItem(SITE_STATE_KEY) || 'null');
      if (parsed && typeof parsed === 'object') {
        return {
          enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : bridge.enabled,
          scene: ['success', 'business-error', 'http-error'].includes(parsed.scene) ? parsed.scene : bridge.scene,
          ruleEnabled: parsed.ruleEnabled && typeof parsed.ruleEnabled === 'object' ? parsed.ruleEnabled : {}
        };
      }
    } catch {}
    return { enabled: bridge.enabled, scene: bridge.scene, ruleEnabled: {} };
  };
  const writeSiteState = next => {
    try { localStorage.setItem(SITE_STATE_KEY, JSON.stringify(next)); } catch {}
  };
  const isRuleEnabledForSite = (rule, siteState) => (
    Object.hasOwn(siteState.ruleEnabled, rule.key) ? siteState.ruleEnabled[rule.key] !== false : rule.enabled !== false
  );
  const onDomReady = fn => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  };
  function enhanceSelect(selectEl, rootDoc) {
    if (!selectEl || selectEl._csSync) return;
    const wrap = document.createElement('div');
    wrap.className = 'cs-wrap';
    selectEl.parentNode.insertBefore(wrap, selectEl);
    wrap.appendChild(selectEl);
    selectEl.style.display = 'none';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'cs-trigger';
    const menu = document.createElement('div');
    menu.className = 'cs-menu hidden';
    wrap.append(trigger, menu);
    const sync = () => {
      const opt = selectEl.options[selectEl.selectedIndex];
      trigger.textContent = opt ? opt.textContent : '';
    };
    const renderMenu = () => {
      menu.innerHTML = '';
      for (const opt of selectEl.options) {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'cs-item' + (opt.value === selectEl.value ? ' active' : '');
        item.textContent = opt.textContent;
        item.disabled = opt.disabled;
        item.addEventListener('click', e => {
          e.stopPropagation();
          if (opt.disabled) return;
          selectEl.value = opt.value;
          selectEl.dispatchEvent(new Event('change', { bubbles: true }));
          sync();
          menu.classList.add('hidden');
        });
        menu.appendChild(item);
      }
    };
    trigger.addEventListener('click', e => {
      e.stopPropagation();
      const willOpen = menu.classList.contains('hidden');
      rootDoc.querySelectorAll('.cs-menu').forEach(m => m.classList.add('hidden'));
      if (willOpen) { renderMenu(); menu.classList.remove('hidden'); }
    });
    document.addEventListener('pointerdown', e => {
      if (!e.composedPath().includes(wrap)) menu.classList.add('hidden');
    }, { capture: true });
    selectEl._csSync = sync;
    sync();
  }

  // 前端零侵入 Mock 拦截器（仅在用户通过油猴菜单启用的站点生效）
  let bridgePatched = false;
  let bridgeWidgetHost = null;
  let bridgeRenderFn = null;
  const bridgeHits = new Map();
  const bridgeLogs = [];
  let bridgeLogSeq = 0;

  function matchBridgePath(patternPath, actualPath) {
    if (!patternPath) return null;
    const norm = p => '/' + String(p).replace(/^\/+|\/+$/g, '');
    const pSegs = norm(patternPath).split('/');
    const aSegs = norm(actualPath).split('/');
    if (pSegs.length !== aSegs.length) return null;
    const params = {};
    for (let i = 0; i < pSegs.length; i++) {
      const p = pSegs[i], a = aSegs[i];
      if (p.startsWith(':')) params[p.slice(1)] = a;
      else if (p.startsWith('{') && p.endsWith('}')) params[p.slice(1, -1)] = a;
      else if (p !== a) return null;
    }
    return params;
  }

  function matchBridgeRule(method, urlStr) {
    const bridge = readBridge();
    const siteState = readSiteState(bridge);
    if (!siteState.enabled) return null;
    let urlObj;
    try { urlObj = new URL(urlStr, location.href); } catch { return null; }
    const reqMethod = String(method || 'GET').toUpperCase();
    for (const rule of bridge.rules) {
      if (!isRuleEnabledForSite(rule, siteState)) continue;
      if (String(rule.method || 'GET').toUpperCase() !== reqMethod) continue;
      let params = matchBridgePath(rule.fullPath || rule.path, urlObj.pathname);
      if (!params && rule.mockPath && rule.mockPath !== rule.fullPath) {
        params = matchBridgePath(rule.mockPath, urlObj.pathname);
      }
      if (!params) {
        const stripped = urlObj.pathname.match(/^\/[^/]+(\/.*)$/)?.[1];
        if (stripped) params = matchBridgePath(rule.mockPath || rule.path, stripped);
      }
      if (params) return { bridge, siteState, rule, urlObj, params };
    }
    return null;
  }

  function buildBridgeTargetUrl(rule, params, urlObj, scene) {
    const rawPath = String(rule.mockPath || rule.fullPath || rule.path || '');
    const resolvedPath = rawPath.replace(/:([\w]+)|\{([^}]+)\}/g, (_, a, b) => encodeURIComponent(params[a || b] ?? (a || b)));
    const target = new URL(String(rule.mockBaseUrl).replace(/\/+$/, '') + (resolvedPath.startsWith('/') ? resolvedPath : '/' + resolvedPath));
    urlObj.searchParams.forEach((v, k) => target.searchParams.append(k, v));
    target.searchParams.set('__yapi_reader_scene', scene);
    return target.href;
  }

  function forwardViaGM(matched, method, headers, body) {
    const { siteState, rule, urlObj, params } = matched;
    const targetUrl = buildBridgeTargetUrl(rule, params, urlObj, siteState.scene);
    const started = performance.now();
    const initiator = (new Error().stack || '').split('\n').slice(2, 12).map(s => s.trim()).filter(Boolean).join('\n');
    const queryParams = [...urlObj.searchParams.entries()];
    const cookies = typeof document !== 'undefined' ? document.cookie || '' : '';
    const recordLog = (res, sceneLabel, duration) => {
      const reqMethod = String(method || 'GET').toUpperCase();
      console.info(`[YApi Mock] ${reqMethod} ${urlObj.pathname} -> ${res.status} (${sceneLabel})`);
      bridgeHits.set(rule.key, {
        status: res.status,
        time: Date.now(),
        method: reqMethod,
        pathname: urlObj.pathname,
        targetUrl,
        reqBody: body,
        resText: res.responseText || '',
        scene: sceneLabel
      });
      bridgeLogs.unshift({
        id: ++bridgeLogSeq,
        key: rule.key,
        title: rule.title,
        method: reqMethod,
        pathname: urlObj.pathname,
        reqUrl: urlObj.href,
        targetUrl,
        reqHeaders: headers || {},
        reqBody: body,
        queryParams,
        cookies,
        initiator,
        status: res.status,
        duration,
        scene: sceneLabel,
        resText: res.responseText || '',
        resHeaders: res.responseHeaders || '',
        time: new Date().toLocaleTimeString('zh-CN', { hour12: false })
      });
      if (bridgeLogs.length > 100) bridgeLogs.length = 100;
      bridgeRenderFn?.();
    };
    const customRes = getCustomResponse(rule.key);
    if (customRes && typeof customRes.body === 'string') {
      const delay = Math.max(0, Math.min(60000, Number(customRes.delay) || 0));
      const res = {
        status: Number(customRes.status) || 200,
        statusText: 'OK',
        responseHeaders: 'content-type: application/json; charset=utf-8\r\n',
        responseText: customRes.body
      };
      if (delay > 0) {
        return new Promise(resolve => setTimeout(() => { recordLog(res, 'custom', delay); resolve(res); }, delay));
      }
      recordLog(res, 'custom', 0);
      return Promise.resolve(res);
    }
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest !== 'function') {
        reject(new Error('GM_xmlhttpRequest 不可用'));
        return;
      }
      GM_xmlhttpRequest({
        method: String(method || 'GET').toUpperCase(),
        url: targetUrl,
        headers: headers || {},
        data: body,
        onload: res => {
          recordLog(res, siteState.scene, Math.round(performance.now() - started));
          resolve(res);
        },
        onerror: err => reject(err)
      });
    });
  }

  function parseRawHeaders(raw) {
    const out = {};
    for (const line of String(raw || '').split(/\r?\n/)) {
      const idx = line.indexOf(':');
      if (idx > 0) out[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
    return out;
  }

  function installBridgeInterceptor() {
    if (bridgePatched) return;
    bridgePatched = true;
    const pageWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const origFetch = pageWin.fetch?.bind(pageWin);
    if (origFetch) {
      pageWin.fetch = async function (input, init = {}) {
        try {
          const url = typeof input === 'string' ? input : input?.url;
          const method = (init?.method || (typeof input === 'object' && input?.method) || 'GET').toUpperCase();
          const matched = matchBridgeRule(method, url);
          if (matched) {
            const headers = {};
            if (init?.headers) {
              if (init.headers instanceof Headers) init.headers.forEach((v, k) => { headers[k] = v; });
              else if (Array.isArray(init.headers)) init.headers.forEach(([k, v]) => { headers[k] = v; });
              else Object.assign(headers, init.headers);
            }
            const res = await forwardViaGM(matched, method, headers, init?.body);
            const resHeaders = parseRawHeaders(res.responseHeaders);
            return new pageWin.Response(res.responseText, { status: res.status || 200, statusText: res.statusText || 'OK', headers: resHeaders });
          }
        } catch (e) { console.warn('[YApi Mock] fetch 拦截异常，回退原生请求', e); }
        return origFetch(input, init);
      };
    }
    const OrigXHR = pageWin.XMLHttpRequest;
    if (OrigXHR) {
      pageWin.XMLHttpRequest = function YApiMockXHR() {
        const xhr = new OrigXHR();
        let reqMethod = 'GET', reqUrl = '', reqHeaders = {};
        const origOpen = xhr.open.bind(xhr);
        const origSetHeader = xhr.setRequestHeader.bind(xhr);
        const origSend = xhr.send.bind(xhr);
        xhr.open = function (method, url, ...rest) {
          reqMethod = String(method || 'GET').toUpperCase();
          reqUrl = String(url || '');
          return origOpen(method, url, ...rest);
        };
        xhr.setRequestHeader = function (k, v) {
          reqHeaders[k] = v;
          return origSetHeader(k, v);
        };
        xhr.send = function (body) {
          const matched = matchBridgeRule(reqMethod, reqUrl);
          if (!matched) return origSend(body);
          forwardViaGM(matched, reqMethod, reqHeaders, body).then(res => {
            const rawHeaders = res.responseHeaders || '';
            const headerMap = parseRawHeaders(rawHeaders);
            let parsedResponse = res.responseText;
            if (xhr.responseType === 'json') {
              try { parsedResponse = JSON.parse(res.responseText); } catch { parsedResponse = null; }
            }
            Object.defineProperties(xhr, {
              readyState: { value: 4, configurable: true },
              status: { value: res.status || 200, configurable: true },
              statusText: { value: res.statusText || 'OK', configurable: true },
              responseText: { value: res.responseText, configurable: true },
              response: { value: parsedResponse, configurable: true }
            });
            xhr.getAllResponseHeaders = () => rawHeaders;
            xhr.getResponseHeader = name => {
              const key = Object.keys(headerMap).find(k => k.toLowerCase() === String(name).toLowerCase());
              return key ? headerMap[key] : null;
            };
            xhr.dispatchEvent(new Event('readystatechange'));
            xhr.dispatchEvent(new ProgressEvent('load'));
            xhr.dispatchEvent(new ProgressEvent('loadend'));
          }).catch(() => origSend(body));
        };
        return xhr;
      };
      pageWin.XMLHttpRequest.prototype = OrigXHR.prototype;
    }
  }

  function mountBridgeWidget() {
    if (bridgeWidgetHost) { bridgeRenderFn?.(); return; }
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    bridgeWidgetHost = document.createElement('div');
    bridgeWidgetHost.id = 'yapi-mock-bridge';
    const bs = bridgeWidgetHost.attachShadow({ mode: 'open' });
    const st = document.createElement('style');
    st.textContent = `:host{all:initial;font:12px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif;--dt-bg:#fff;--dt-bg2:#f1f3f4;--dt-bg3:#fafbfc;--dt-ink:#202124;--dt-muted:#5f6368;--dt-line:#cacdd1;--dt-line2:#e8e9ed;--dt-hover:#f1f3f4;--dt-sel:#e8f0fe;--dt-accent:#1a73e8;--dt-k:#881391;--dt-s:#c41a16;--dt-n:#1c00cf;--dt-b:#0d22aa;color:var(--dt-ink)}:host([data-theme=dark]){--dt-bg:#202124;--dt-bg2:#292a2d;--dt-bg3:#242528;--dt-ink:#e8eaed;--dt-muted:#9aa0a6;--dt-line:#3c4043;--dt-line2:#2f3134;--dt-hover:#2d2e31;--dt-sel:#1f3352;--dt-accent:#8ab4f8;--dt-k:#5db0d7;--dt-s:#f28b54;--dt-n:#9980ff;--dt-b:#9980ff}*{box-sizing:border-box}.wrap{position:fixed;left:50%;bottom:0;transform:translateX(-50%);z-index:2147483645}.pill{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 12px;border-radius:8px 8px 0 0;border:1px solid var(--dt-line);border-bottom:0;background:color-mix(in srgb,var(--dt-bg) 86%,transparent);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:var(--dt-ink);box-shadow:0 -2px 10px #00000018;cursor:grab;font-size:11px;font-weight:500;opacity:.78;transition:opacity .15s,height .15s,background .15s;touch-action:none;user-select:none}.pill:active{cursor:grabbing}.pill:hover{opacity:1;height:26px;background:var(--dt-bg)}.pill.hidden{display:none}.pill-chev{display:inline-flex;color:var(--dt-muted);margin-left:1px}.dot{width:8px;height:8px;border-radius:50%;background:#188038}.dot[data-off=true]{background:#80868b}.drawer{overscroll-behavior:contain;position:fixed;left:0;right:0;bottom:0;width:100vw;height:340px;min-height:68px;max-height:85vh;background:var(--dt-bg);border-top:1px solid var(--dt-line);box-shadow:0 -4px 20px #0000001a;display:grid;grid-template-rows:auto auto minmax(0,1fr);z-index:2147483646}.drawer.hidden{display:none}.d-resizer{height:5px;cursor:ns-resize;background:transparent}.d-resizer:hover{background:#1a73e833}.d-head{display:flex;align-items:center;justify-content:space-between;gap:8px;height:30px;padding:0 12px;background:var(--dt-bg2);border-bottom:1px solid var(--dt-line);user-select:none}.d-tabs,.d-right{display:flex;align-items:center;gap:6px;height:100%}.d-right{flex-shrink:0}.d-tabs button{height:100%;padding:0 10px;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--dt-muted);cursor:pointer;font:inherit}.d-tabs button:hover{background:var(--dt-hover);color:var(--dt-ink)}.d-tabs button.active{color:var(--dt-accent);border-bottom-color:var(--dt-accent);font-weight:500}.d-tabs .tab-edit{display:inline-flex;align-items:center;gap:6px;max-width:220px}.d-tabs .tab-edit.hidden{display:none}.d-tabs .tab-edit span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tab-close{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:3px;font-size:13px;line-height:1;color:var(--dt-muted)}.tab-close:hover{background:var(--dt-line);color:var(--dt-ink)}.dirty-dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:#fbbc04;margin-left:2px;vertical-align:middle}.dirty-dot.hidden{display:none}.rules-checkall{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--dt-muted);cursor:pointer;user-select:none;flex-shrink:0}.rules-checkall input{width:13px;height:13px;margin:0;cursor:pointer;accent-color:var(--dt-accent)}.row.editing{background:var(--dt-sel);box-shadow:inset 3px 0 0 var(--dt-accent)}#bm-tab-edit{grid-template-rows:auto minmax(0,1fr) auto;background:var(--dt-bg3)}#bm-tab-edit .re-head{padding:8px 12px 6px}#bm-tab-edit .re-body-wrap{padding:0 12px 10px}.d-switch{display:inline-flex;align-items:center;gap:6px;font-size:11px;cursor:pointer;color:var(--dt-ink)}.d-switch input{appearance:none;-webkit-appearance:none;position:relative;width:30px;height:16px;margin:0;padding:0;border:0;outline:none;box-sizing:border-box;border-radius:99px;background:var(--dt-line);cursor:pointer;transition:background .18s;flex-shrink:0}.d-switch input::before{content:"";position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:#fff;box-shadow:0 1px 2px #0003;transition:transform .18s}.d-switch input:checked{background:#188038}.d-switch input:checked::before{transform:translateX(14px)}:host([data-theme=dark]) .d-switch input:checked{background:#34a853}.d-head select{height:22px;padding:0 22px 0 8px;border:1px solid var(--dt-line);border-radius:3px;background:var(--dt-bg);color:var(--dt-ink);font-size:11px;appearance:none;-webkit-appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%236c7380%27 stroke-width=%272.2%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 6px center;background-size:11px}.d-close{border:0;background:transparent;font-size:16px;line-height:1;padding:2px 6px;color:var(--dt-muted);cursor:pointer;border-radius:3px}.d-close:hover,.d-btn:hover{background:var(--dt-hover)}.d-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:4px;background:transparent;color:var(--dt-muted);cursor:pointer}.d-icon-btn:hover{background:var(--dt-hover);color:var(--dt-ink)}.d-head .cs-trigger:disabled{opacity:.45;cursor:not-allowed}.d-subtabs-right .d-btn{border-color:transparent;background:transparent;color:var(--dt-muted);padding:0 6px;border-radius:4px}.d-subtabs-right .d-btn:hover{background:var(--dt-hover);color:var(--dt-ink)}.row a.d-btn{border-color:transparent;background:transparent;color:var(--dt-muted);padding:0 6px}.row a.d-btn:hover{background:var(--dt-hover);color:var(--dt-accent)}.re-more-wrap{position:relative;display:inline-flex}.re-more-menu{position:absolute;top:calc(100% + 4px);right:0;min-width:120px;padding:4px;border:1px solid var(--dt-line);border-radius:6px;background:var(--dt-bg);box-shadow:0 6px 20px #00000038;display:grid;gap:2px;z-index:20}.re-more-menu.hidden{display:none}.re-more-menu button{width:100%;height:26px;padding:0 10px;border:0;border-radius:4px;background:transparent;color:var(--dt-ink);font-size:11px;text-align:left;cursor:pointer;display:flex;align-items:center;gap:6px;white-space:nowrap}.re-more-menu button:hover{background:var(--dt-hover)}.re-more-menu button.danger{color:#f28b82}.re-more-menu button.hidden{display:none}.d-body{min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr);overflow:hidden}#bm-tab-rules{grid-template-rows:auto minmax(0,1fr) auto}.d-body.hidden{display:none}.d-toolbar{display:flex;align-items:center;gap:8px;height:28px;padding:0 8px;background:var(--dt-bg);border-bottom:1px solid var(--dt-line2);font-size:11px}.d-toolbar input[type=search]{width:220px;max-width:45vw;height:20px;padding:0 6px;border:1px solid var(--dt-line);border-radius:3px;background:var(--dt-bg);color:var(--dt-ink);font-size:11px;outline:none}.d-toolbar input[type=search]:focus{border-color:var(--dt-accent)}.d-btn{height:20px;padding:0 8px;border:1px solid var(--dt-line);border-radius:3px;background:var(--dt-bg);color:var(--dt-ink);cursor:pointer;font-size:11px;display:inline-flex;align-items:center;gap:4px}.d-count{margin-left:auto;color:var(--dt-muted)}.d-split{min-height:0;display:grid;grid-template-columns:var(--split-left,240px) 5px minmax(0,1fr);overflow:hidden}.d-split.no-detail{grid-template-columns:1fr}.d-split.no-detail>.d-col-resizer{display:none}.d-col-resizer{cursor:ew-resize;background:linear-gradient(to right,transparent 2px,var(--dt-line) 2px,var(--dt-line) 3px,transparent 3px)}.d-col-resizer:hover{background:#1a73e855}.d-table-wrap{overflow:auto}.d-table{width:100%;border-collapse:collapse;font-size:11px;table-layout:fixed}.d-table th{position:sticky;top:0;background:var(--dt-bg2);color:var(--dt-muted);font-weight:500;text-align:left;padding:3px 8px;border-bottom:1px solid var(--dt-line);border-right:1px solid var(--dt-line2);white-space:nowrap}.d-table td{padding:3px 8px;border-bottom:1px solid var(--dt-line2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}.d-table tbody tr:nth-child(even){background:var(--dt-bg3)}.d-table tbody tr:hover{background:var(--dt-hover)}.d-table tbody tr.active{background:var(--dt-sel)}.d-table tbody tr.err td{color:#f28b82}.d-split:not(.no-detail) .d-table th:not(:first-child),.d-split:not(.no-detail) .d-table td:not(:first-child){display:none}.d-split:not(.no-detail) .d-table th:first-child{width:100%!important}.json-ico{display:inline-block;margin-right:5px;font:700 10px ui-monospace,monospace;color:#b06000}.jt{font:11px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace}.jt details{padding-left:14px}.jt>details{padding-left:0}.jt summary{cursor:pointer;list-style:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jt summary::-webkit-details-marker{display:none}.jt summary::before{content:"▸";display:inline-block;width:12px;color:var(--dt-muted);font-size:10px}.jt details[open]>summary::before{content:"▾"}.jt-row{padding-left:14px;white-space:pre-wrap;overflow-wrap:anywhere}.jt-k{color:var(--dt-k)}.jt-s{color:var(--dt-s)}.jt-n{color:var(--dt-n)}.jt-b{color:var(--dt-b)}.jt-m{color:var(--dt-muted)}.jt-p{color:var(--dt-muted);font-style:italic}.jt-len{color:var(--dt-muted)}.timing-bar{height:8px;border-radius:4px;background:var(--dt-accent);min-width:4px;max-width:100%}.d-detail{min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr);overflow:hidden}.d-detail.hidden{display:none}.d-subtabs{display:flex;align-items:center;justify-content:space-between;height:26px;padding:0 8px;background:var(--dt-bg2);border-bottom:1px solid var(--dt-line);overflow-x:auto}.d-subtabs-left{display:flex;height:100%;gap:2px}.d-subtabs-right{display:flex;align-items:center;gap:4px;flex-shrink:0}.d-subtabs .d-close{display:inline-flex;align-items:center;justify-content:center;width:22px;height:20px;padding:0;font-size:16px;line-height:1;border:0;border-radius:3px}.d-subtabs button{height:100%;padding:0 8px;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--dt-muted);cursor:pointer;font-size:11px}.d-subtabs button.active{color:var(--dt-accent);border-bottom-color:var(--dt-accent);font-weight:500}.d-detail-pane{overflow:auto;padding:8px 12px;font:11px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace}.d-detail-pane pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}.dt-sec{margin-bottom:10px;border-bottom:1px solid var(--dt-line2);padding-bottom:8px}.dt-sec-title{font-weight:700;color:var(--dt-ink);margin-bottom:4px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}.dt-kv{display:grid;grid-template-columns:130px minmax(0,1fr);gap:4px 8px;padding:1px 0}.dt-k{color:var(--dt-muted);font-weight:600}.dt-v{color:var(--dt-ink);overflow-wrap:anywhere}.rules-wrap{overflow:auto;padding:8px}.row{display:flex;align-items:center;gap:8px;padding:5px 8px;border-bottom:1px solid var(--dt-line2)}.row input[type=checkbox]{cursor:pointer}.row:hover{background:var(--dt-hover)}.row-info{flex:1;min-width:0}.row-title{font-weight:600;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.row-path{font:11px ui-monospace,monospace;color:var(--dt-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.badge{font:700 10px ui-monospace,monospace;padding:1px 5px;border-radius:3px;background:var(--dt-sel);color:var(--dt-accent)}.status-pill{font:700 10px ui-monospace,monospace;padding:1px 5px;border-radius:3px;background:#e6f4ea;color:#137333}.status-pill[data-err=true]{background:#fce8e6;color:#c5221f}.custom-pill{font:600 10px -apple-system,sans-serif;height:20px;line-height:18px;display:inline-flex;align-items:center;padding:0 6px;border-radius:4px;background:#fef7e0;color:#b06000;border:1px solid #f6d57f}:host([data-theme=dark]) .custom-pill{background:rgba(251,188,4,.16);color:#fbbc04;border-color:rgba(251,188,4,.3)}:host([data-theme=dark]) .status-pill{background:rgba(129,201,149,.16);color:#81c995;border:1px solid rgba(129,201,149,.3)}:host([data-theme=dark]) .status-pill[data-err=true]{background:rgba(242,139,130,.16);color:#f28b82;border-color:rgba(242,139,130,.3)}.status-pill{height:20px;line-height:18px;display:inline-flex;align-items:center;padding:0 6px;border-radius:4px}.rule-editor{border-top:1px solid var(--dt-line);background:var(--dt-bg3);display:grid;grid-template-rows:auto auto minmax(0,1fr) auto;height:260px;min-height:110px;max-height:65vh}.rule-editor.hidden{display:none}.re-resizer{height:6px;cursor:ns-resize;background:transparent}.re-resizer:hover{background:#1a73e833}.re-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:4px 12px 6px}.re-title{font-weight:600;font-size:12px}.re-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.re-group{display:inline-flex;align-items:center;gap:6px}.re-sep{width:1px;height:14px;background:var(--dt-line);margin:0 2px}.re-actions input{width:58px;height:24px;padding:0 6px;border:1px solid var(--dt-line);border-radius:4px;font-size:11px;background:var(--dt-bg);color:var(--dt-ink);text-align:center}.re-actions .d-btn{height:24px;padding:0 10px;border-radius:4px}.d-btn.primary{background:#1a73e8;border-color:#1a73e8;color:#fff;font-weight:500}.d-btn.primary:hover{opacity:.9}.re-body-wrap{min-height:0;padding:0 12px 10px}.code-editor{display:grid;grid-template-columns:44px minmax(0,1fr);width:100%;height:100%;border:1px solid var(--dt-line);border-radius:6px;background:var(--dt-bg);overflow:hidden;transition:border-color .15s,box-shadow .15s}.ce-gutter{padding:10px 8px 10px 4px;background:var(--dt-bg2);border-right:1px solid var(--dt-line2);color:var(--dt-muted);font:12px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace;text-align:right;white-space:pre;user-select:none;overflow:hidden}.ce-stage{position:relative;min-width:0;height:100%;overflow:hidden}.ce-hl,.ce-stage textarea{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:10px 12px;font:12px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace;tab-size:2;white-space:pre;overflow:auto;box-sizing:border-box;letter-spacing:normal;word-spacing:normal}.ce-hl{pointer-events:none;color:var(--dt-ink);background:transparent}.ce-stage textarea{border:0;outline:none;resize:none;background:transparent;color:transparent;caret-color:var(--dt-ink)}.ce-stage textarea::selection{background:#1a73e840}.ce-k{color:var(--dt-k)}.ce-s{color:var(--dt-s)}.ce-n{color:var(--dt-n)}.ce-b{color:var(--dt-b)}.ce-p{color:var(--dt-muted)}.re-err{color:#f28b82;font-size:11px;padding:0 12px 8px}.foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px;border-top:1px solid var(--dt-line2);background:var(--dt-bg2)}.foot-left{display:flex;align-items:center;gap:10px;min-width:0}.foot-origin{font-size:11px;color:var(--dt-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.d-btn.danger{color:#d93025;border-color:#f5c2c0;background:#fff5f5}.d-btn.danger:hover{background:#fce8e6;border-color:#e57373}:host([data-theme=dark]) .d-btn.danger{color:#f28b82;border-color:rgba(242,139,130,.32);background:rgba(242,139,130,.08)}:host([data-theme=dark]) .d-btn.danger:hover{background:rgba(242,139,130,.18);border-color:rgba(242,139,130,.5)}.d-head .cs-wrap{position:relative;display:inline-block}.d-head .cs-trigger{height:22px;padding:0 22px 0 8px;border:1px solid var(--dt-line);border-radius:3px;background:var(--dt-bg);color:var(--dt-ink);font-size:11px;cursor:pointer;white-space:nowrap;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%236c7380%27 stroke-width=%272.2%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 6px center;background-size:11px}.d-head .cs-menu{position:absolute;top:calc(100% + 4px);left:0;min-width:100%;background:var(--dt-bg);border:1px solid var(--dt-line);border-radius:6px;box-shadow:0 6px 18px #00000028;padding:3px;z-index:2147483647;display:grid;gap:2px}.d-head .cs-menu.hidden{display:none}.d-head .cs-item{padding:4px 8px;border:0;border-radius:4px;background:transparent;color:var(--dt-ink);font-size:11px;text-align:left;cursor:pointer;white-space:nowrap}.d-head .cs-item:hover{background:var(--dt-hover)}.d-head .cs-item.active{background:var(--dt-sel);color:var(--dt-accent);font-weight:600}.empty{color:var(--dt-muted);text-align:center;padding:24px 12px;font-size:12px}`;
    bs.appendChild(st);
    const box = document.createElement('div');
    box.className = 'wrap';
    box.innerHTML = `<div class="drawer hidden"><div class="d-resizer" id="bm-resizer" title="拖拽调整高度"></div><div class="d-head"><div class="d-tabs"><button type="button" data-tab="logs" class="active">Network (<span id="bm-log-count">0</span>)</button><button type="button" data-tab="rules">Mock Rules (<span id="bm-rule-count">0/0</span>)</button><button type="button" data-tab="edit" id="bm-tab-edit-btn" class="tab-edit hidden"><span id="bm-tab-edit-label">编辑返回</span><span class="dirty-dot hidden" id="bm-edit-dirty" title="有未保存的修改"></span><span class="tab-close" id="bm-tab-edit-close" title="关闭">×</span></button></div><div class="d-right"><label class="d-switch"><input type="checkbox" id="bm-master"> <span>总开关</span></label><select id="bm-scene" aria-label="Mock 场景"><option value="success">成功</option><option value="business-error">业务失败</option><option value="http-error">HTTP 失败</option></select><button type="button" class="d-icon-btn" id="bm-theme" title="切换深浅主题"></button><button type="button" class="d-close" id="bm-close" aria-label="关闭">×</button></div></div><div class="d-body" id="bm-tab-logs"><div class="d-toolbar"><button type="button" class="d-btn" id="bm-clear-logs">⊘ 清空</button><input type="search" id="bm-search" placeholder="Filter (路径、方法、状态码)"><span class="d-count" id="bm-req-count">0 requests</span></div><div class="d-split no-detail" id="bm-split"><div class="d-table-wrap"><table class="d-table"><thead><tr><th style="width:44%">Name</th><th style="width:14%">Method</th><th style="width:12%">Status</th><th style="width:16%">Scene</th><th style="width:14%">Time</th></tr></thead><tbody id="bm-log-list"></tbody></table></div><div class="d-col-resizer" id="bm-col-resizer" title="拖拽调整宽度"></div><div class="d-detail hidden" id="bm-detail"><div class="d-subtabs"><div class="d-subtabs-left"><button type="button" data-subtab="headers">Headers</button><button type="button" data-subtab="payload">Payload</button><button type="button" data-subtab="preview" class="active">Preview</button><button type="button" data-subtab="response">Response</button><button type="button" data-subtab="initiator">Initiator</button><button type="button" data-subtab="timing">Timing</button><button type="button" data-subtab="cookies">Cookies</button></div><div class="d-subtabs-right"><button type="button" class="d-btn" id="bm-toggle-expand">展开全部</button><button type="button" class="d-btn" id="bm-edit-from-log">修改返回</button><button type="button" class="d-btn" id="bm-copy-curl">复制 cURL</button><button type="button" class="d-btn" id="bm-copy-res">复制</button><button type="button" class="d-close" id="bm-close-detail" aria-label="关闭详情">×</button></div></div><div class="d-detail-pane" id="bm-detail-pane"></div></div></div></div><div class="d-body hidden" id="bm-tab-rules"><div class="d-toolbar"><label class="rules-checkall"><input type="checkbox" id="bm-rules-all"> <span>全选</span></label><input type="search" id="bm-rule-search" placeholder="Filter (接口名、路径、方法)"><span class="d-count" id="bm-rule-match-count"></span></div><div class="rules-wrap" id="bm-list"></div><div class="foot"><div class="foot-left"><button type="button" class="d-btn" id="bm-refresh">刷新规则</button><span class="foot-origin" title="当前生效站点">${esc(location.origin)}</span></div><button type="button" class="d-btn danger" id="bm-disable">停用本站点</button></div></div><div class="d-body hidden" id="bm-tab-edit"><div class="re-head"><span class="re-title" id="bm-edit-title"></span><div class="re-actions"><span class="re-group"><label style="font-size:11px;color:var(--dt-muted)">HTTP <input type="number" id="bm-edit-status" min="100" max="599" value="200"></label><label style="font-size:11px;color:var(--dt-muted)">延迟 <input type="number" id="bm-edit-delay" min="0" max="60000" value="0"> ms</label></span><span class="re-sep"></span><button type="button" class="d-btn" id="bm-edit-format">格式化</button><div class="re-more-wrap"><button type="button" class="d-btn" id="bm-edit-more" title="更多操作" aria-label="更多操作">⋯</button><div class="re-more-menu hidden" id="bm-edit-more-menu"><button type="button" id="bm-edit-regen" title="按当前 JSON 结构重新生成随机业务数据（不自动保存）">随机填充</button><button type="button" id="bm-edit-copy">复制 JSON</button><button type="button" id="bm-edit-reset" class="danger">恢复 YApi</button></div></div><button type="button" class="d-btn primary" id="bm-edit-save" title="Cmd/Ctrl + S 保存">保存</button></div></div><div class="re-body-wrap"><div class="code-editor"><div class="ce-gutter" id="bm-edit-gutter" aria-hidden="true">1</div><div class="ce-stage"><pre class="ce-hl" id="bm-edit-hl" aria-hidden="true"></pre><textarea id="bm-edit-body" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off"></textarea></div></div></div><div class="re-err hidden" id="bm-edit-err"></div></div></div><button type="button" class="pill"><span class="dot"></span><span id="bm-label">Mock</span><span class="pill-chev" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg></span></button>`;
    bs.appendChild(box);
    document.documentElement.append(bridgeWidgetHost);
    const LAYOUT_KEY = 'yapi-reader:bridge-layout:v1';
    const readLayout = () => { try { return JSON.parse(localStorage.getItem(LAYOUT_KEY) || '{}'); } catch { return {}; } };
    const saveLayout = patch => { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify({ ...readLayout(), ...patch })); } catch {} };
    const drawer = bs.querySelector('.drawer');
    for (const type of ['wheel', 'touchmove']) drawer.addEventListener(type, e => e.stopPropagation(), { passive: true });
    const splitEl = bs.querySelector('#bm-split');
    const savedLayout = readLayout();
    if (savedLayout.height) drawer.style.height = savedLayout.height;
    if (savedLayout.splitLeft) splitEl.style.setProperty('--split-left', savedLayout.splitLeft);

    const bridgeThemeModes = ['light', 'dark', 'system'];
    const bridgeThemeIcons = {
      light: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
      dark: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
      system: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18Z" fill="currentColor" stroke="none"/></svg>',
    };
    const bridgeThemeLabels = { light: '浅色', dark: '深色', system: '跟随系统' };
    const bridgeSysDark = window.matchMedia?.('(prefers-color-scheme: dark)');
    let bridgeThemeMode = 'system';
    const applyBridgeTheme = mode => {
      bridgeThemeMode = bridgeThemeModes.includes(mode) ? mode : 'system';
      const resolved = bridgeThemeMode === 'system' ? (bridgeSysDark?.matches ? 'dark' : 'light') : bridgeThemeMode;
      bridgeWidgetHost.dataset.theme = resolved;
      const tBtn = bs.querySelector('#bm-theme');
      if (tBtn) {
        tBtn.innerHTML = bridgeThemeIcons[bridgeThemeMode];
        tBtn.title = `主题：${bridgeThemeLabels[bridgeThemeMode]}，点击切换`;
      }
    };
    try { applyBridgeTheme(localStorage.getItem('yapi-reader:theme')); } catch { applyBridgeTheme('system'); }
    bridgeSysDark?.addEventListener('change', () => { if (bridgeThemeMode === 'system') applyBridgeTheme('system'); });
    bs.querySelector('#bm-theme').addEventListener('click', () => {
      bridgeThemeMode = bridgeThemeModes[(bridgeThemeModes.indexOf(bridgeThemeMode) + 1) % bridgeThemeModes.length];
      applyBridgeTheme(bridgeThemeMode);
      try { localStorage.setItem('yapi-reader:theme', bridgeThemeMode); } catch {}
    });

    const resizer = bs.querySelector('#bm-resizer');
    resizer.addEventListener('pointerdown', e => {
      e.preventDefault();
      const startY = e.clientY;
      const startH = drawer.getBoundingClientRect().height;
      let lastRawH = startH;
      const onMove = ev => {
        lastRawH = Math.max(36, Math.min(window.innerHeight * 0.85, startH + (startY - ev.clientY)));
        drawer.style.height = `${Math.round(lastRawH)}px`;
      };
      const onUp = () => {
        if (lastRawH < 64) {
          drawer.style.height = `${Math.max(68, Math.round(startH))}px`;
          drawer.classList.add('hidden');
          bs.querySelector('.pill')?.classList.remove('hidden');
          saveLayout({ open: false, height: drawer.style.height });
        } else {
          drawer.style.height = `${Math.max(68, Math.round(lastRawH))}px`;
          saveLayout({ height: drawer.style.height });
        }
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
    bs.querySelector('#bm-col-resizer').addEventListener('pointerdown', e => {
      e.preventDefault();
      const startX = e.clientX;
      const startW = bs.querySelector('.d-table-wrap').getBoundingClientRect().width;
      const totalW = splitEl.getBoundingClientRect().width;
      const onMove = ev => {
        const next = Math.max(140, Math.min(totalW - 240, startW + (ev.clientX - startX)));
        splitEl.style.setProperty('--split-left', `${next}px`);
      };
      const onUp = () => {
        saveLayout({ splitLeft: splitEl.style.getPropertyValue('--split-left') });
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    let activeTab = 'logs';
    let activeSubTab = 'preview';
    let selectedLogId = null;
    let searchTerm = '';
    let ruleSearchTerm = '';
    let editingRuleKey = null;
    let prevTab = 'rules';
    let editInitialSnapshot = '';
    const getEditSnapshot = () => JSON.stringify({
      status: bs.querySelector('#bm-edit-status').value,
      delay: bs.querySelector('#bm-edit-delay').value,
      body: bs.querySelector('#bm-edit-body').value,
    });
    const updateEditDirty = () => {
      const dirtyEl = bs.querySelector('#bm-edit-dirty');
      if (dirtyEl) dirtyEl.classList.toggle('hidden', !editingRuleKey || getEditSnapshot() === editInitialSnapshot);
    };
    const closeRuleEditor = (force = false) => {
      if (!force && editingRuleKey && getEditSnapshot() !== editInitialSnapshot && !window.confirm('当前有未保存的修改，确定放弃并关闭吗？')) return;
      editingRuleKey = null;
      editInitialSnapshot = '';
      bs.querySelector('#bm-edit-dirty')?.classList.add('hidden');
      bs.querySelector('#bm-tab-edit-btn').classList.add('hidden');
      if (activeTab === 'edit') activeTab = prevTab || 'rules';
      render();
    };
    const openRuleEditor = (key, fallbackText) => {
      const b = readBridge();
      const rule = b.rules.find(r => r.key === key);
      if (!rule) return;
      if (activeTab !== 'edit') prevTab = activeTab;
      editingRuleKey = key;
      const customRes = getCustomResponse(key);
      const hit = bridgeHits.get(key);
      const raw = customRes?.body ?? fallbackText ?? hit?.resText ?? '{\n  "success": true,\n  "returnCode": "000000",\n  "message": "请求成功",\n  "resultData": {}\n}';
      bs.querySelector('#bm-tab-edit-label').textContent = `编辑 · ${rule.title}`;
      bs.querySelector('#bm-tab-edit-btn').classList.remove('hidden');
      bs.querySelector('#bm-edit-title').textContent = `编辑返回 · ${rule.title} (${rule.method})`;
      bs.querySelector('#bm-edit-status').value = String(customRes?.status || hit?.status || 200);
      bs.querySelector('#bm-edit-delay').value = String(customRes?.delay || 0);
      bs.querySelector('#bm-edit-body').value = formatJson(raw);
      editInitialSnapshot = getEditSnapshot();
      updateEditDirty();
      bs.querySelector('#bm-edit-reset').classList.toggle('hidden', !customRes);
      bs.querySelector('#bm-edit-err').classList.add('hidden');
      activeTab = 'edit';
      render();
      syncCodeEditor();
      bs.querySelector('#bm-edit-body').focus();
    };
    const highlightJsonCode = text => {
      const src = String(text || '');
      const re = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}\[\],:]/g;
      let out = '';
      let last = 0;
      let m;
      while ((m = re.exec(src)) !== null) {
        if (m.index > last) out += esc(src.slice(last, m.index));
        const tok = m[0];
        if (m[1]) {
          out += m[2] ? `<span class="ce-k">${esc(m[1])}</span><span class="ce-p">${esc(m[2])}</span>` : `<span class="ce-s">${esc(m[1])}</span>`;
        } else if (m[3]) {
          out += `<span class="ce-b">${tok}</span>`;
        } else if (/^[{}\[\],:]$/.test(tok)) {
          out += `<span class="ce-p">${tok}</span>`;
        } else {
          out += `<span class="ce-n">${tok}</span>`;
        }
        last = re.lastIndex;
      }
      if (last < src.length) out += esc(src.slice(last));
      return src.endsWith('\n') ? out + '\n' : out;
    };
    const syncCodeEditor = () => {
      const ta = bs.querySelector('#bm-edit-body');
      const hl = bs.querySelector('#bm-edit-hl');
      const gutter = bs.querySelector('#bm-edit-gutter');
      if (!ta || !hl || !gutter) return;
      const val = ta.value;
      hl.innerHTML = highlightJsonCode(val);
      const count = val ? val.split('\n').length : 1;
      gutter.textContent = Array.from({ length: count }, (_, i) => i + 1).join('\n');
      hl.scrollTop = ta.scrollTop;
      hl.scrollLeft = ta.scrollLeft;
      gutter.scrollTop = ta.scrollTop;
    };
    const formatJson = text => { try { return JSON.stringify(JSON.parse(text), null, 2); } catch { return String(text || ''); } };
    const previewInline = (val, depth = 0) => {
      if (val === null) return '<span class="jt-m">null</span>';
      if (typeof val === 'string') {
        const s = val.length > 28 ? val.slice(0, 28) + '…' : val;
        return `<span class="jt-s">"${esc(s)}"</span>`;
      }
      if (typeof val === 'number') return `<span class="jt-n">${val}</span>`;
      if (typeof val === 'boolean') return `<span class="jt-b">${val}</span>`;
      if (typeof val !== 'object') return esc(String(val));
      if (depth > 0) return Array.isArray(val) ? `Array(${val.length})` : '{…}';
      const isArr = Array.isArray(val);
      const entries = isArr ? val.slice(0, 3) : Object.entries(val).slice(0, 4);
      const more = (isArr ? val.length : Object.keys(val).length) > entries.length ? ', …' : '';
      if (isArr) return `<span class="jt-m">(${val.length})</span> [${entries.map(v => previewInline(v, 1)).join(', ')}${more}]`;
      return `{${entries.map(([k, v]) => `<span class="jt-p">${esc(k)}</span>: ${previewInline(v, 1)}`).join(', ')}${more}}`;
    };
    const renderJsonTree = (val, keyName = null, depth = 0) => {
      const kHtml = keyName !== null ? `<span class="jt-k">${esc(keyName)}</span>: ` : '';
      if (val === null) return `<div class="jt-row">${kHtml}<span class="jt-m">null</span></div>`;
      if (typeof val === 'string') return `<div class="jt-row">${kHtml}<span class="jt-s">"${esc(val)}"</span></div>`;
      if (typeof val === 'number') return `<div class="jt-row">${kHtml}<span class="jt-n">${val}</span></div>`;
      if (typeof val === 'boolean') return `<div class="jt-row">${kHtml}<span class="jt-b">${val}</span></div>`;
      if (typeof val !== 'object') return `<div class="jt-row">${kHtml}${esc(String(val))}</div>`;
      const isArr = Array.isArray(val);
      const entries = isArr ? val.map((v, i) => [String(i), v]) : Object.entries(val);
      const preview = previewInline(val, 0);
      const lenRow = isArr ? `<div class="jt-row"><span class="jt-len">length</span>: <span class="jt-n">${entries.length}</span></div>` : '';
      return `<details ${depth < 1 ? 'open' : ''}><summary>${kHtml}<span class="jt-p">${preview}</span></summary>${entries.map(([k, v]) => renderJsonTree(v, k, depth + 1)).join('')}${lenRow}</details>`;
    };

    const renderLogs = () => {
      bs.querySelector('#bm-log-count').textContent = String(bridgeLogs.length);
      const term = searchTerm.trim().toLowerCase();
      const filtered = term ? bridgeLogs.filter(l => `${l.method} ${l.pathname} ${l.status} ${l.title}`.toLowerCase().includes(term)) : bridgeLogs;
      bs.querySelector('#bm-req-count').textContent = `${filtered.length} requests`;
      const selected = filtered.find(l => l.id === selectedLogId);
      const hasDetail = Boolean(selected);
      const listEl = bs.querySelector('#bm-log-list');
      listEl.innerHTML = filtered.length ? filtered.map(l => {
        const shortName = l.pathname.split('/').filter(Boolean).pop() || l.pathname;
        const nameLabel = hasDetail ? shortName : l.pathname;
        const sceneCell = l.scene === 'custom' ? '<span class="custom-pill">自定义</span>' : esc(l.scene);
        return `<tr class="${l.id === selectedLogId ? 'active' : ''} ${l.status >= 400 ? 'err' : ''}" data-log-id="${l.id}"><td title="${esc(l.pathname)}"><span class="json-ico">{}</span>${esc(nameLabel)}</td><td>${esc(l.method)}</td><td>${l.status}</td><td>${sceneCell}</td><td>${l.duration} ms</td></tr>`;
      }).join('') : '<tr><td colspan="5" class="empty">暂无 Mock 请求记录</td></tr>';
      const split = bs.querySelector('#bm-split');
      const detail = bs.querySelector('#bm-detail');
      const detailPane = bs.querySelector('#bm-detail-pane');
      if (!selected) {
        split.classList.add('no-detail');
        detail.classList.add('hidden');
        return;
      }
      split.classList.remove('no-detail');
      detail.classList.remove('hidden');
      bs.querySelector('#bm-toggle-expand').classList.toggle('hidden', activeSubTab !== 'preview');
      bs.querySelector('#bm-toggle-expand').textContent = '展开全部';
      bs.querySelectorAll('[data-subtab]').forEach(btn => btn.classList.toggle('active', btn.dataset.subtab === activeSubTab));
      if (activeSubTab === 'headers') {
        const reqHdrs = Object.entries(selected.reqHeaders || {});
        const resHdrs = Object.entries(parseRawHeaders(selected.resHeaders));
        detailPane.innerHTML = `<div class="dt-sec"><div class="dt-sec-title">General</div><div class="dt-kv"><span class="dt-k">Request URL:</span><span class="dt-v">${esc(selected.reqUrl)}</span></div><div class="dt-kv"><span class="dt-k">Mock Target:</span><span class="dt-v">${esc(selected.targetUrl)}</span></div><div class="dt-kv"><span class="dt-k">Request Method:</span><span class="dt-v">${esc(selected.method)}</span></div><div class="dt-kv"><span class="dt-k">Status Code:</span><span class="dt-v">${selected.status}</span></div><div class="dt-kv"><span class="dt-k">Mock Scene:</span><span class="dt-v">${esc(selected.scene)} (${selected.duration} ms)</span></div></div><div class="dt-sec"><div class="dt-sec-title">Response Headers</div>${resHdrs.length ? resHdrs.map(([k, v]) => `<div class="dt-kv"><span class="dt-k">${esc(k)}:</span><span class="dt-v">${esc(v)}</span></div>`).join('') : '<div class="dt-v">（无）</div>'}</div><div class="dt-sec"><div class="dt-sec-title">Request Headers</div>${reqHdrs.length ? reqHdrs.map(([k, v]) => `<div class="dt-kv"><span class="dt-k">${esc(k)}:</span><span class="dt-v">${esc(v)}</span></div>`).join('') : '<div class="dt-v">（无）</div>'}</div>`;
      } else if (activeSubTab === 'payload') {
        const qHtml = selected.queryParams?.length ? `<div class="dt-sec"><div class="dt-sec-title">Query String Parameters</div>${selected.queryParams.map(([k, v]) => `<div class="dt-kv"><span class="dt-k">${esc(k)}:</span><span class="dt-v">${esc(v)}</span></div>`).join('')}</div>` : '';
        let bodyHtml = '<div class="dt-v">No payload</div>';
        if (selected.reqBody) {
          const rawBody = typeof selected.reqBody === 'string' ? selected.reqBody : String(selected.reqBody);
          try { bodyHtml = `<div class="jt">${renderJsonTree(JSON.parse(rawBody))}</div>`; } catch { bodyHtml = `<pre>${esc(rawBody)}</pre>`; }
        }
        detailPane.innerHTML = `${qHtml}<div class="dt-sec"><div class="dt-sec-title">Request Payload</div>${bodyHtml}</div>`;
      } else if (activeSubTab === 'preview') {
        try {
          detailPane.innerHTML = `<div class="jt">${renderJsonTree(JSON.parse(selected.resText))}</div>`;
        } catch {
          detailPane.innerHTML = `<pre>${esc(selected.resText || '')}</pre>`;
        }
      } else if (activeSubTab === 'initiator') {
        detailPane.innerHTML = `<div class="dt-sec"><div class="dt-sec-title">Request call stack</div><pre>${esc(selected.initiator || '（无调用栈信息）')}</pre></div>`;
      } else if (activeSubTab === 'timing') {
        const pct = Math.min(100, Math.max(4, Math.round(selected.duration / 10)));
        detailPane.innerHTML = `<div class="dt-sec"><div class="dt-sec-title">Timing</div><div class="dt-kv"><span class="dt-k">Started at:</span><span class="dt-v">${esc(selected.time)}</span></div><div class="dt-kv"><span class="dt-k">GM_xmlhttpRequest:</span><span class="dt-v">${selected.duration} ms</span></div><div style="margin-top:8px"><div class="timing-bar" style="width:${pct}%"></div></div></div>`;
      } else if (activeSubTab === 'cookies') {
        const pairs = (selected.cookies || '').split(';').map(s => s.trim()).filter(Boolean).map(s => { const i = s.indexOf('='); return i > 0 ? [s.slice(0, i), s.slice(i + 1)] : [s, '']; });
        detailPane.innerHTML = `<div class="dt-sec"><div class="dt-sec-title">Document Cookies</div>${pairs.length ? pairs.map(([k, v]) => `<div class="dt-kv"><span class="dt-k">${esc(k)}:</span><span class="dt-v">${esc(v)}</span></div>`).join('') : '<div class="dt-v">（无可读 Cookie）</div>'}</div>`;
      } else {
        detailPane.innerHTML = `<pre>${esc(formatJson(selected.resText))}</pre>`;
      }
    };

    const sceneSelect = bs.querySelector('#bm-scene');
    enhanceSelect(sceneSelect, bs);
    const render = () => {
      const b = readBridge();
      const s = readSiteState(b);
      const activeCount = b.rules.filter(r => isRuleEnabledForSite(r, s)).length;
      const hitApis = new Set(bridgeLogs.map(l => l.key)).size;
      bs.querySelector('.dot').dataset.off = String(!s.enabled || activeCount === 0);
      bs.querySelector('#bm-label').textContent = s.enabled ? `Mock · ${activeCount}/${b.rules.length} · 已请求 ${hitApis}` : 'Mock · 已暂停';
      pillEl.title = s.enabled ? `已启用 ${activeCount}/${b.rules.length} 条规则 · 本页已请求 ${hitApis} 个接口（共拦截 ${bridgeLogs.length} 次）` : 'Mock 已暂停，点击打开控制台';
      bs.querySelector('#bm-rule-count').textContent = `${activeCount}/${b.rules.length}`;
      bs.querySelector('#bm-master').checked = s.enabled;
      sceneSelect.value = s.scene;
      sceneSelect._csSync?.();
      const inEdit = activeTab === 'edit';
      sceneSelect.disabled = inEdit;
      const sceneTrigger = bs.querySelector('.d-head .cs-trigger');
      const sceneMenu = bs.querySelector('.d-head .cs-menu');
      if (sceneTrigger) {
        sceneTrigger.disabled = inEdit;
        sceneTrigger.title = inEdit ? '编辑本地自定义返回时暂不可切换全局场景' : 'Mock 场景';
      }
      if (inEdit && sceneMenu) sceneMenu.classList.add('hidden');
      bs.querySelectorAll('[data-tab]').forEach(btn => btn.classList.toggle('active', btn.dataset.tab === activeTab));
      bs.querySelector('#bm-tab-logs').classList.toggle('hidden', activeTab !== 'logs');
      bs.querySelector('#bm-tab-rules').classList.toggle('hidden', activeTab !== 'rules');
      bs.querySelector('#bm-tab-edit').classList.toggle('hidden', activeTab !== 'edit');
      const rTerm = ruleSearchTerm.trim().toLowerCase();
      const filteredRules = rTerm ? b.rules.filter(r => `${r.title} ${r.fullPath || r.path} ${r.method}`.toLowerCase().includes(rTerm)) : b.rules;
      bs.querySelector('#bm-rule-match-count').textContent = `${filteredRules.length}/${b.rules.length} rules`;
      const checkAllEl = bs.querySelector('#bm-rules-all');
      if (checkAllEl) {
        const checkedCount = filteredRules.filter(r => isRuleEnabledForSite(r, s)).length;
        checkAllEl.disabled = filteredRules.length === 0;
        checkAllEl.checked = filteredRules.length > 0 && checkedCount === filteredRules.length;
        checkAllEl.indeterminate = checkedCount > 0 && checkedCount < filteredRules.length;
      }
      const customMap = readCustomResponses();
      bs.querySelector('#bm-list').innerHTML = b.rules.length ? (filteredRules.length ? filteredRules.map(r => {
        const hit = bridgeHits.get(r.key);
        const hasCustom = Boolean(customMap[r.key]);
        const checked = isRuleEnabledForSite(r, s);
        const matchP = r.fullPath || r.path;
        const targetP = (r.mockBaseUrl || '') + (r.mockPath || matchP || '');
        const [pId, aId] = String(r.key || '').split(':');
        const yapiRoot = String(r.mockBaseUrl || '').replace(/\/mock\/[^/]+$/, '');
        const docUrl = yapiRoot && pId && aId ? `${yapiRoot}/project/${encodeURIComponent(pId)}/interface/api/${encodeURIComponent(aId)}` : '';
        return `<div class="row${r.key === editingRuleKey ? ' editing' : ''}"><input type="checkbox" data-rule-key="${esc(r.key)}" ${checked ? 'checked' : ''}><span class="badge">${esc(r.method)}</span><div class="row-info"><div class="row-title">${esc(r.title)}</div><div class="row-path" title="拦截路径: ${esc(matchP)}&#10;Mock 目标: ${esc(targetP)}">${esc(matchP)}</div></div>${hasCustom ? '<span class="custom-pill">自定义</span>' : ''}${hit ? `<span class="status-pill" data-err="${hit.status >= 400}">${hit.status}</span>` : ''}${docUrl ? `<a class="d-btn" href="${esc(docUrl)}" target="_blank" rel="noopener" title="在 YApi 中查看接口文档" style="text-decoration:none">文档 ↗</a>` : ''}<button type="button" class="d-btn" data-edit-rule="${esc(r.key)}">编辑返回</button></div>`;
      }).join('') : '<div class="empty">没有匹配的接口规则</div>') : '<div class="empty">暂无接口规则，请在 YApi 将接口加入清单或保存 Mock。</div>';
      renderLogs();
    };
    bridgeRenderFn = render;
    const pillEl = bs.querySelector('.pill');
    const syncPillVisibility = () => pillEl.classList.toggle('hidden', !drawer.classList.contains('hidden'));
    const clampPillX = x => Math.max(16, Math.min(window.innerWidth - Math.max(160, pillEl.offsetWidth + 16), x));
    try {
      const savedX = Number(localStorage.getItem('yapi_reader_pill_x'));
      if (Number.isFinite(savedX) && localStorage.getItem('yapi_reader_pill_x') !== null) {
        box.style.left = `${clampPillX(savedX)}px`;
        box.style.transform = 'none';
      }
    } catch {}
    let pillDragged = false;
    pillEl.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const startLeft = box.getBoundingClientRect().left;
      let dragMode = null;
      let lastPullH = 340;
      pillDragged = false;
      const onMove = ev => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!dragMode) {
          if (Math.hypot(dx, dy) < 6) return;
          if (dy < -6 && Math.abs(dy) > Math.abs(dx)) {
            dragMode = 'up';
            drawer.classList.remove('hidden');
            syncPillVisibility();
            render();
          } else {
            dragMode = 'x';
          }
          pillDragged = true;
        }
        if (dragMode === 'up') {
          lastPullH = Math.max(36, Math.min(window.innerHeight * 0.85, window.innerHeight - ev.clientY));
          drawer.style.height = `${Math.round(lastPullH)}px`;
        } else {
          box.style.left = `${clampPillX(startLeft + dx)}px`;
          box.style.transform = 'none';
        }
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        if (dragMode === 'up') {
          if (lastPullH < 64) {
            drawer.classList.add('hidden');
            drawer.style.height = savedLayout.height || '340px';
            syncPillVisibility();
            saveLayout({ open: false });
          } else {
            saveLayout({ open: true, height: drawer.style.height });
          }
        } else if (dragMode === 'x') {
          try { localStorage.setItem('yapi_reader_pill_x', String(Math.round(parseFloat(box.style.left) || 0))); } catch {}
        }
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
    if (savedLayout.open) {
      drawer.classList.remove('hidden');
      syncPillVisibility();
      render();
    }
    pillEl.addEventListener('click', () => {
      if (pillDragged) { pillDragged = false; return; }
      drawer.classList.toggle('hidden');
      const isOpen = !drawer.classList.contains('hidden');
      syncPillVisibility();
      saveLayout({ open: isOpen });
      if (isOpen) render();
    });
    bs.querySelector('#bm-close').addEventListener('click', () => {
      drawer.classList.add('hidden');
      syncPillVisibility();
      saveLayout({ open: false });
    });
    bs.querySelector('#bm-close-detail').addEventListener('click', () => { selectedLogId = null; renderLogs(); });
    bs.querySelector('#bm-master').addEventListener('change', e => { const s = readSiteState(readBridge()); s.enabled = e.target.checked; writeSiteState(s); render(); });
    sceneSelect.addEventListener('change', e => { const s = readSiteState(readBridge()); s.scene = e.target.value; writeSiteState(s); render(); });
    bs.querySelectorAll('[data-tab]').forEach(btn => btn.addEventListener('click', () => { activeTab = btn.dataset.tab; render(); }));
    bs.querySelectorAll('[data-subtab]').forEach(btn => btn.addEventListener('click', () => { activeSubTab = btn.dataset.subtab; renderLogs(); }));
    bs.querySelector('#bm-search').addEventListener('input', e => { searchTerm = e.target.value; renderLogs(); });
    bs.querySelector('#bm-rule-search').addEventListener('input', e => { ruleSearchTerm = e.target.value; render(); });
    bs.querySelector('#bm-clear-logs').addEventListener('click', () => { bridgeLogs.length = 0; selectedLogId = null; renderLogs(); });
    bs.querySelector('#bm-log-list').addEventListener('click', e => {
      const item = e.target.closest('[data-log-id]');
      if (!item) return;
      selectedLogId = Number(item.dataset.logId);
      renderLogs();
    });
    bs.querySelector('#bm-toggle-expand').addEventListener('click', () => {
      const btn = bs.querySelector('#bm-toggle-expand');
      const expand = btn.textContent === '展开全部';
      bs.querySelectorAll('#bm-detail-pane details').forEach(d => { d.open = expand; });
      btn.textContent = expand ? '折叠全部' : '展开全部';
    });
    bs.querySelector('#bm-copy-res').addEventListener('click', () => {
      const selected = bridgeLogs.find(l => l.id === selectedLogId);
      if (!selected) return;
      const text = activeSubTab === 'payload' ? (selected.reqBody ? formatJson(String(selected.reqBody)) : '') : formatJson(selected.resText);
      if (typeof GM_setClipboard === 'function') GM_setClipboard(text, 'text');
      else navigator.clipboard?.writeText(text);
      const btn = bs.querySelector('#bm-copy-res');
      btn.textContent = '已复制';
      setTimeout(() => { btn.textContent = '复制'; }, 1200);
    });
    bs.querySelector('#bm-edit-from-log').addEventListener('click', () => {
      const selected = bridgeLogs.find(l => l.id === selectedLogId);
      if (!selected) return;
      activeTab = 'rules';
      render();
      openRuleEditor(selected.key, selected.resText);
    });
    bs.querySelector('#bm-list').addEventListener('click', e => {
      const editBtn = e.target.closest('[data-edit-rule]');
      if (!editBtn) return;
      e.preventDefault();
      e.stopPropagation();
      openRuleEditor(editBtn.dataset.editRule);
    });
    bs.querySelector('#bm-tab-edit-close').addEventListener('click', e => {
      e.stopPropagation();
      closeRuleEditor();
    });
    const copyText = text => {
      try { if (typeof GM_setClipboard === 'function') GM_setClipboard(text, 'text'); else navigator.clipboard?.writeText(text); } catch {}
    };
    bs.querySelector('#bm-copy-curl').addEventListener('click', e => {
      const selected = bridgeLogs.find(l => l.id === selectedLogId);
      if (!selected) return;
      const parts = [`curl -X ${selected.method || 'GET'} '${String(selected.url || '').replace(/'/g, "'\\''")}'`];
      for (const [k, v] of Object.entries(selected.reqHeaders || {})) {
        parts.push(`-H '${String(k).replace(/'/g, "'\\''")}: ${String(v).replace(/'/g, "'\\''")}'`);
      }
      if (selected.reqBody) {
        const body = typeof selected.reqBody === 'string' ? selected.reqBody : String(selected.reqBody);
        parts.push(`--data-raw '${body.replace(/'/g, "'\\''")}'`);
      }
      copyText(parts.join(' \\\n  '));
      const btn = e.currentTarget;
      btn.textContent = '已复制';
      setTimeout(() => { btn.textContent = '复制 cURL'; }, 1200);
    });
    bs.querySelector('#bm-rules-all').addEventListener('change', e => {
      const b = readBridge();
      const s = readSiteState(b);
      const rTerm = ruleSearchTerm.trim().toLowerCase();
      const filteredRules = rTerm ? b.rules.filter(r => `${r.title} ${r.fullPath || r.path} ${r.method}`.toLowerCase().includes(rTerm)) : b.rules;
      for (const r of filteredRules) s.ruleEnabled[r.key] = e.target.checked;
      writeSiteState(s);
      render();
    });
    const editBodyEl = bs.querySelector('#bm-edit-body');
    editBodyEl.addEventListener('input', () => { syncCodeEditor(); updateEditDirty(); });
    bs.querySelector('#bm-edit-status').addEventListener('input', updateEditDirty);
    bs.querySelector('#bm-edit-delay').addEventListener('input', updateEditDirty);
    editBodyEl.addEventListener('scroll', () => {
      const hl = bs.querySelector('#bm-edit-hl');
      const gutter = bs.querySelector('#bm-edit-gutter');
      if (hl) { hl.scrollTop = editBodyEl.scrollTop; hl.scrollLeft = editBodyEl.scrollLeft; }
      if (gutter) gutter.scrollTop = editBodyEl.scrollTop;
    });
    editBodyEl.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        bs.querySelector('#bm-edit-save').click();
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const ta = e.target;
        const start = ta.selectionStart;
        ta.value = ta.value.slice(0, start) + '  ' + ta.value.slice(ta.selectionEnd);
        ta.selectionStart = ta.selectionEnd = start + 2;
        syncCodeEditor();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const ta = e.target;
        const start = ta.selectionStart;
        const before = ta.value.slice(0, start);
        const lineStart = before.lastIndexOf('\n') + 1;
        const indent = (before.slice(lineStart).match(/^\s*/) || [''])[0];
        const extra = /[{[]\s*$/.test(before) ? '  ' : '';
        const ins = '\n' + indent + extra;
        ta.value = before + ins + ta.value.slice(ta.selectionEnd);
        ta.selectionStart = ta.selectionEnd = start + ins.length;
        syncCodeEditor();
      }
    });
    bs.querySelector('#bm-edit-format').addEventListener('click', () => {
      const ta = bs.querySelector('#bm-edit-body');
      const errEl = bs.querySelector('#bm-edit-err');
      try {
        ta.value = JSON.stringify(JSON.parse(ta.value), null, 2);
        syncCodeEditor();
        updateEditDirty();
        errEl.classList.add('hidden');
      } catch (err) {
        errEl.textContent = 'JSON 格式错误：' + err.message;
        errEl.classList.remove('hidden');
      }
    });
    const regenJsonDraft = (val, keyName = '', itemIndex = 0) => {
      if (val === null || val === undefined) return val;
      if (Array.isArray(val)) return val.map((item, i) => regenJsonDraft(item, keyName, i));
      if (typeof val === 'object') {
        const out = {};
        for (const [k, v] of Object.entries(val)) {
          if (k === 'returnCode' || k === 'success' || k === 'message') out[k] = v;
          else if (k === 'timestamp') out[k] = typeof v === 'number' ? Date.now() : String(Date.now());
          else out[k] = regenJsonDraft(v, k, itemIndex);
        }
        return out;
      }
      const key = String(keyName || '');
      if (typeof val === 'boolean') return itemIndex % 2 === 0;
      if (typeof val === 'number') {
        const isDecimalKey = /(amount|price|money|fee|cost|rate|ratio|percent|score|weight|lat|lng|longitude|latitude)$/i.test(key);
        const isInt = Number.isInteger(val) && !isDecimalKey || (!isDecimalKey && /(id|count|num|total|size|page|current|status|state|type|code|sort|order|index|level|age|rank|qty|quantity|seconds?|minutes?|hours?|days?)$/i.test(key));
        if (/^(pageNo|pageNum|current|pageIndex)$/i.test(key)) return 1;
        if (/^(pageSize|size|limit)$/i.test(key)) return 10;
        if (/^(total|totalCount|totalElements)$/i.test(key)) return 12 + Math.floor(Math.random() * 75);
        if (/(status|state)$/i.test(key)) return 1;
        if (/(^id$|Id$)/.test(key)) return 100001 + itemIndex + Math.floor(Math.random() * 50);
        if (/(amount|price|money|fee|cost)$/i.test(key)) return Number((18 + Math.random() * 562).toFixed(2));
        if (/(rate|ratio|percent)$/i.test(key)) return val <= 1 ? Number((0.15 + Math.random() * 0.83).toFixed(2)) : Number((15 + Math.random() * 83).toFixed(2));
        return isInt ? 5 + Math.floor(Math.random() * 116) : Number((5 + Math.random() * 95).toFixed(2));
      }
      if (typeof val === 'string') {
        const now = new Date(Date.now() - (itemIndex * 47 + Math.floor(Math.random() * 20)) * 60 * 1000);
        const pad = n => String(n).padStart(2, '0');
        const localDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        const localDateTime = `${localDate} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
        if (/(time|at)$/i.test(key)) return localDateTime;
        if (/date$/i.test(key)) return localDate;
        if (/email/i.test(key)) return ['zhangwei@example.com', 'lina@example.com', 'wangfang@example.com'][itemIndex % 3];
        if (/(url|uri|link|img|image|avatar|icon|logo|pic|photo)$/i.test(key)) return `https://example.com/assets/demo-${itemIndex + 1}.png`;
        if (/(phone|mobile|tel)$/i.test(key)) return ['13812345601', '13923456702', '13634567803', '15845678904'][itemIndex % 4];
        if (/ip$/i.test(key)) return `192.168.1.${101 + itemIndex}`;
        if (/(^id$|Id$)/.test(key)) return String(100001 + itemIndex + Math.floor(Math.random() * 50));
        if (/(code|no|sn)$/i.test(key)) return `NO${now.getFullYear()}${String(1001 + itemIndex + Math.floor(Math.random() * 90))}`;
        if (/province/i.test(key)) return ['江苏省', '浙江省', '广东省'][itemIndex % 3];
        if (/city/i.test(key)) return ['南京市', '杭州市', '深圳市'][itemIndex % 3];
        if (/(district|area|county)/i.test(key)) return ['建邺区', '西湖区', '南山区'][itemIndex % 3];
        if (/(address|addr)/i.test(key)) return ['江苏省南京市建邺区江东中路100号', '浙江省杭州市西湖区文三路88号', '广东省深圳市南山区科技园南区66号'][itemIndex % 3];
        if (/(store|shop|bar|netbar).*name$/i.test(key)) return ['星辰电竞馆', '极光云网吧', '领航电竞中心', '未来空间网咖'][(itemIndex + Math.floor(Math.random() * 4)) % 4];
        if (/(company|enterprise|corp|supplier|merchant|customer|tenant).*name$/i.test(key)) return ['星辰科技有限公司', '云帆信息技术有限公司', '智联数字科技有限公司', '领航网络科技有限公司'][(itemIndex + Math.floor(Math.random() * 4)) % 4];
        if (/(user|nick|real|creator|operator|owner|contact|author).*name$|^(creator|operator|author|owner|contact)$/i.test(key)) return ['张伟', '李娜', '王芳', '刘洋', '陈静'][(itemIndex + Math.floor(Math.random() * 5)) % 5];
        if (/(remark|desc|description|note|memo)$/i.test(key)) return ['正常运营中', '系统自动生成测试备注', '已核验无异常'][itemIndex % 3];
        return `测试数据${1 + Math.floor(Math.random() * 99)}`;
      }
      return val;
    };
    bs.querySelector('#bm-edit-regen').addEventListener('click', () => {
      const ta = bs.querySelector('#bm-edit-body');
      const errEl = bs.querySelector('#bm-edit-err');
      try {
        const parsed = JSON.parse(ta.value);
        ta.value = JSON.stringify(regenJsonDraft(parsed), null, 2);
        syncCodeEditor();
        updateEditDirty();
        errEl.classList.add('hidden');
      } catch (err) {
        errEl.textContent = 'JSON 格式错误：' + err.message;
        errEl.classList.remove('hidden');
      }
    });
    bs.querySelector('#bm-edit-copy').addEventListener('click', e => {
      copyText(bs.querySelector('#bm-edit-body').value);
      const btn = e.currentTarget;
      btn.textContent = '已复制';
      setTimeout(() => { btn.textContent = '复制'; }, 1200);
    });
    const moreMenu = bs.querySelector('#bm-edit-more-menu');
    bs.querySelector('#bm-edit-more').addEventListener('click', e => {
      e.stopPropagation();
      moreMenu.classList.toggle('hidden');
    });
    moreMenu.addEventListener('click', () => moreMenu.classList.add('hidden'));
    bs.addEventListener('click', e => {
      if (!e.target.closest?.('.re-more-wrap')) moreMenu.classList.add('hidden');
    });
    bs.querySelector('#bm-edit-reset').addEventListener('click', () => {
      if (!editingRuleKey) return;
      setCustomResponse(editingRuleKey, null);
      closeRuleEditor(true);
    });
    bs.querySelector('#bm-edit-save').addEventListener('click', () => {
      if (!editingRuleKey) return;
      const errEl = bs.querySelector('#bm-edit-err');
      const bodyStr = bs.querySelector('#bm-edit-body').value.trim();
      const status = Number(bs.querySelector('#bm-edit-status').value) || 200;
      const delay = Math.max(0, Math.min(60000, Number(bs.querySelector('#bm-edit-delay').value) || 0));
      try { JSON.parse(bodyStr); } catch (err) {
        errEl.textContent = 'JSON 格式错误：' + err.message;
        errEl.classList.remove('hidden');
        return;
      }
      setCustomResponse(editingRuleKey, { status, delay, body: bodyStr });
      closeRuleEditor(true);
    });
    bs.querySelector('#bm-list').addEventListener('change', e => {
      const key = e.target.dataset?.ruleKey;
      if (!key) return;
      const s = readSiteState(readBridge());
      s.ruleEnabled[key] = e.target.checked;
      writeSiteState(s);
      render();
    });
    bs.querySelector('#bm-refresh').addEventListener('click', render);
    bs.querySelector('#bm-disable').addEventListener('click', () => {
      const b = readBridge();
      b.sites = b.sites.filter(s => s !== location.origin);
      writeBridge(b);
      bridgeWidgetHost?.remove();
      bridgeWidgetHost = null;
    });
    render();
  }

  const initBridgeSite = () => {
    const bridge = readBridge();
    const isEnabledSite = bridge.sites.includes(location.origin);
    if (isEnabledSite) {
      installBridgeInterceptor();
      onDomReady(mountBridgeWidget);
    }
    if (typeof GM_registerMenuCommand === 'function') {
      GM_registerMenuCommand(isEnabledSite ? '停用当前站点的 YApi Mock' : '为当前站点启用 YApi Mock', () => {
        const b = readBridge();
        if (b.sites.includes(location.origin)) {
          b.sites = b.sites.filter(s => s !== location.origin);
          writeBridge(b);
          bridgeWidgetHost?.remove();
          bridgeWidgetHost = null;
        } else {
          b.sites.push(location.origin);
          writeBridge(b);
          installBridgeInterceptor();
          onDomReady(mountBridgeWidget);
        }
        location.reload();
      });
    }
  };
  initBridgeSite();

  onDomReady(function mountYApiReader() {
  const host = document.createElement('div');
  host.id = 'yapi-reader';
  const shadow = host.attachShadow({ mode: 'open' });
  document.documentElement.append(host);
  let currentId = '', data = null, controller = null, rows = [], activeTab = 'doc', query = '';
  let displayedInterfacePath='';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const string = value => typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value ?? '');
  const required = value => value === true || value === 1 || value === '1' || value === 'true';
  const button = (action, text) => `<button data-action="${action}">${text}</button>`;
  const style = document.createElement('style');
  style.textContent = "/* System: 12/13/15/24px type; 8px rhythm; flat white / gray workspace; inline section headings. */\n:host{all:initial;font:13px/1.6 -apple-system,BlinkMacSystemFont,\"Segoe UI\",\"Microsoft YaHei\",sans-serif;color:#242a35}*{box-sizing:border-box}button,input,select{font:inherit}button,summary,select{cursor:pointer}button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:34px;padding:6px 12px;background:var(--surface,#fff);border:1px solid var(--line,#e3e5e9);border-radius:6px;color:inherit;white-space:nowrap}button:hover{background:var(--hover,#f2f3f5)}button:focus-visible,input:focus-visible,summary:focus-visible,select:focus-visible{outline:2px solid #5273dd;outline-offset:3px}button:disabled{opacity:.5;cursor:wait}.hidden{display:none!important}.launcher{position:fixed;right:24px;bottom:24px;display:flex;gap:4px;z-index:2147483646;padding:5px;border:1px solid #dfe3ea;border-radius:9px;background:white;box-shadow:0 4px 20px #18203315;color:#242a35}.backdrop{position:fixed;inset:0;z-index:2147483647;background:#11182766;padding:4vh 5vw}.panel,.reader-dialog,.launcher{--surface:#fff;--bg:#fff;--ink:#242a35;--muted:#818793;--line:#e8e9ed;--hover:#f5f6f8;--code:#f7f8fa;--accent:#3359d4;--accent-bg:#edf2ff}.panel{position:relative;display:flex;flex-direction:column;width:100%;max-width:1180px;height:92vh;margin:auto;background:var(--bg);color:var(--ink);border-radius:12px;box-shadow:0 24px 80px #10182830;overflow:hidden}.panel[data-theme=dark],.reader-dialog[data-theme=dark],.launcher[data-theme=dark]{--surface:#202329;--bg:#191c21;--ink:#e2e5eb;--muted:#999fac;--line:#30353e;--hover:#282d35;--code:#20242b;--accent:#92acff;--accent-bg:#293655}.top{flex-shrink:0;height:64px;padding:0 28px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);background:var(--surface);gap:16px}.brand{display:flex;align-items:center;gap:10px;font-weight:650;white-space:nowrap}.brand small{font:11px ui-monospace,monospace;color:var(--muted);letter-spacing:1px;border-right:1px solid var(--line);padding-right:10px}.actions{display:flex;gap:8px;align-items:center}.actions [data-action=copy-current-openapi]{background:#3359d4;color:#fff;border-color:#3359d4}.settings{position:relative}.settings>summary{list-style:none;padding:6px 10px;min-height:34px;color:var(--muted);border:1px solid transparent;border-radius:6px}.settings>summary:hover{background:var(--hover)}.settings>summary::-webkit-details-marker{display:none}.settings-popover{position:absolute;top:42px;right:0;width:310px;padding:18px;background:var(--surface);border:1px solid var(--line);border-radius:8px;box-shadow:0 8px 30px #10182820;z-index:6}.settings-popover label{display:block;font-size:12px;color:var(--muted);margin-bottom:7px}.settings-popover input{width:100%;margin-bottom:16px}.settings-popover select{width:100%;padding:7px;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:5px;margin-bottom:16px}.export-actions{display:flex;gap:8px;border-top:1px solid var(--line);padding-top:14px}.content{overflow:auto;flex:1;padding:28px 32px 40px;scrollbar-gutter:stable}.hero{padding:0 0 22px;border-bottom:1px solid var(--line);margin-bottom:0}.eyebrow{font-size:11px;color:var(--muted);letter-spacing:1px}h1{font-size:24px;line-height:1.4;letter-spacing:-.5px;margin:7px 0 16px;font-weight:650}h2{font-size:13px;line-height:1.5;font-weight:650;margin:0 0 12px}.path{display:flex;gap:12px;align-items:center;background:var(--code);border:1px solid var(--line);border-radius:6px;padding:10px 12px;overflow-wrap:anywhere}.path code{flex:1;min-width:0;font:12px/1.7 ui-monospace,SFMono-Regular,Consolas,monospace}.method{font:700 11px ui-monospace,monospace;color:var(--accent);background:var(--accent-bg);padding:4px 7px;border-radius:4px}.path button{min-height:26px;font-size:11px;padding:3px 8px;background:transparent}.meta{display:flex;gap:20px;flex-wrap:wrap;font-size:11px;color:var(--muted);margin-top:12px}.quality{display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin-top:16px;font-size:12px;color:var(--muted)}.quality .stat{display:flex;align-items:baseline;gap:5px}.quality strong{font:600 15px ui-monospace,monospace;color:var(--ink)}.quality details{position:relative;margin-left:auto;max-width:100%}.quality summary{display:inline-flex;align-items:center;gap:6px;list-style:none;padding:3px 9px;border:1px solid var(--line);border-radius:99px;background:var(--surface);color:var(--ink);font-size:12px}.quality summary::-webkit-details-marker{display:none}.quality summary:hover{background:var(--hover)}.quality-badge{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:99px;background:#e5484d;color:#fff;font:600 11px/1 ui-monospace,monospace}.quality ul{overscroll-behavior:contain;position:absolute;right:0;top:calc(100% + 6px);width:min(360px,82vw);max-height:280px;overflow:auto;z-index:5;margin:0;padding:12px 14px 12px 26px;background:var(--surface);border:1px solid var(--line);border-radius:8px;box-shadow:0 8px 28px #10182824;color:var(--ink)}.toolbar{display:flex;justify-content:space-between;gap:18px;align-items:center;padding:14px 0;margin:0 0 10px;position:sticky;top:-1px;background:var(--bg);z-index:2;border-bottom:1px solid var(--line)}.tabs{display:flex;gap:3px}.tabs button{border:0;background:transparent;color:var(--muted);font-size:12px;min-height:32px;padding:6px 12px}.tabs .selected{background:var(--accent-bg);color:var(--accent);font-weight:600}input{border:1px solid var(--line);border-radius:5px;padding:7px 10px;color:var(--ink);background:var(--surface);outline:none}.toolbar input{width:230px;font-size:12px}.card{margin:0;padding:16px 0 8px;border:0;background:transparent}.card h2 .muted{font-weight:400;font-size:11px}.table-wrap{width:100%;overflow-x:auto;overflow-y:visible;border:1px solid var(--line);border-radius:6px}table{border-collapse:collapse;width:100%;font-size:12px;text-align:left;table-layout:fixed}th,td{padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:top;overflow-wrap:anywhere;white-space:pre-wrap}th{font-size:11px;font-weight:500;background:var(--code);color:var(--muted)}th:nth-child(1){width:25%}th:nth-child(2){width:12%}th:nth-child(3){width:9%}th:nth-child(4){width:21%}th:nth-child(5){width:33%}tr:last-child td{border-bottom:0}tbody tr:hover{background:var(--hover)}td:first-child{font:12px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--ink)}.type{font:11px ui-monospace,monospace;color:var(--accent)}.required{color:#c06d50;font-size:11px}.muted{color:var(--muted)}pre{font:12px/1.8 ui-monospace,monospace;padding:16px;background:var(--code);border:1px solid var(--line);border-radius:6px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:60vh;overflow:auto;margin:0}.description{white-space:pre-wrap;max-height:200px;overflow:auto;color:var(--muted)}.empty{padding:36px 16px;text-align:center;color:var(--muted)}.error{padding:30px;color:#b45345;white-space:pre-wrap}.notice{position:fixed;bottom:28px;left:50%;transform:translateX(-50%);max-width:90vw;z-index:2147483647;background:#242a35;color:#fff;border-radius:7px;padding:11px 18px;box-shadow:0 4px 20px #0002;white-space:pre-wrap;font-size:12px}@media(max-width:700px){.backdrop{padding:0}.panel{height:100dvh;border-radius:0}.top{padding:0 16px;height:58px;gap:8px}.brand small{display:none}.brand{font-size:12px}.actions{gap:4px}.actions button{padding:6px 9px;font-size:12px}.content{padding:22px 16px}.toolbar{gap:8px;flex-wrap:wrap}.toolbar input{width:100%}h1{font-size:21px}.path{gap:8px}.path code{font-size:11px}.meta{gap:10px}.quality{gap:12px}.quality details{margin-left:0}.settings-popover{right:-55px;width:min(310px,90vw)}table{min-width:650px}.launcher{right:16px;bottom:16px}}\n";
  style.textContent += ".actions>select{max-width:108px;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:6px 8px;min-height:34px;font:inherit}.collection-bar{flex-shrink:0;border-top:1px solid var(--line);padding:10px 28px;display:flex;align-items:center;gap:10px;font-size:12px;background:var(--surface)}.collection-hint,#scope-hint{color:var(--muted)}#scope-hint{margin-left:auto;font-size:11px}.collection{position:relative}.collection>summary{cursor:pointer;list-style:none;padding:7px 10px;color:var(--ink)}#collection-count{padding:1px 5px;border-radius:4px;background:var(--code);font:11px ui-monospace,monospace}.collection-popover{position:absolute;bottom:42px;left:0;width:390px;max-width:86vw;background:var(--surface);border:1px solid var(--line);border-radius:8px;box-shadow:0 8px 40px #10182825;padding:16px;z-index:7}.collection-heading{font-weight:600;margin-bottom:12px}#collection-list{max-height:260px;overflow:auto}.collection-row{display:flex;gap:9px;align-items:center;border-bottom:1px solid var(--line);padding:9px 0}.collection-row .item-text{min-width:0}.collection-row small{display:block;font:10px/1.5 ui-monospace,monospace;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:255px}.collection-row button{border:0;min-height:28px;padding:3px 6px;color:var(--muted)}.collection-controls{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.collection-note{color:var(--muted);font-size:11px;margin:10px 0 0}@media(max-width:700px){.actions>select{max-width:86px;font-size:11px}.actions [data-action=refresh]{display:none}.collection-bar{padding:8px 16px}.collection-hint,#scope-hint{display:none}.collection-popover{left:-100px}.brand{font-size:11px}.brand small{display:none}.top{gap:4px}}\n";
  style.textContent += ".actions [data-action=stash]{background:var(--accent-bg);border-color:var(--accent);color:var(--accent);font-weight:600}.collection-bar{background:var(--code);padding:12px 28px}.collection>summary{border:1px solid var(--line);border-radius:6px;background:var(--surface);min-height:36px}.collection-popover{width:480px;left:0}.collection-heading .muted{font-weight:400;font-size:11px}.collection-row small{max-width:330px}.collection-row .item-text{overflow:hidden}#collection-summary{font-size:11px;color:var(--muted)}.top{height:auto;min-height:64px;padding-top:10px;padding-bottom:10px}.actions{flex-wrap:wrap;justify-content:flex-end}.settings-popover{max-width:90vw}@media(max-width:700px){.brand{display:none}.actions{width:100%;justify-content:flex-start}.collection-bar{padding:10px 16px;flex-wrap:wrap}#collection-summary{display:none}.collection-popover{left:0;width:min(480px,88vw)}.collection-row small{max-width:220px}}\n";
  style.textContent += ".collection>summary{display:flex;align-items:center;gap:7px}.collection>summary::-webkit-details-marker{display:none}#collection-count{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:99px;background:#e5484d;color:#fff;font:600 11px/1 ui-monospace,monospace;flex-shrink:0}#collection-summary{white-space:nowrap}.collection-chevron{display:inline-block;width:7px;height:7px;border-top:1.5px solid currentColor;border-right:1.5px solid currentColor;transform:translateY(2px) rotate(-45deg);margin:0 3px 0 5px;color:var(--muted);transition:transform .15s ease}.collection[open]>summary .collection-chevron{transform:translateY(-2px) rotate(135deg)}@media(prefers-reduced-motion:reduce){.collection-chevron{transition:none}}\n";
  style.textContent += "@media(max-width:700px){.launcher{right:16px;bottom:20px}}";
  style.textContent += "mark.search-hit{background:#ffdf79;color:#422c00;border-radius:2px;padding:0 1px;box-decoration-break:clone;-webkit-box-decoration-break:clone}.panel[data-theme=dark] mark.search-hit{background:#785f1f;color:#fff2bf}";
  style.textContent += ".collection-heading{display:flex;align-items:center;justify-content:space-between;gap:10px}.collection-heading [data-action=close-collection]{border:0;background:transparent;padding:0;min-height:28px;min-width:28px;font-size:19px;color:var(--muted)}.content{min-height:0;padding-top:0;overscroll-behavior:contain}.hero{padding-top:28px}.toolbar{top:0;z-index:3;background:var(--bg);isolation:isolate;box-shadow:0 1px 0 var(--line)}.backdrop{overscroll-behavior:none;touch-action:pan-y}.panel{overscroll-behavior:contain}#collection-list,pre,.description{overscroll-behavior:contain}@media(max-width:700px){.content{padding-top:0}.hero{padding-top:22px}}\n";
  style.textContent += ".settings-help{font-size:11px;line-height:1.7;color:var(--muted);margin:-8px 0 16px}";
  style.textContent += ".backdrop{padding:0;display:flex;justify-content:flex-end;align-items:stretch}.panel{width:min(840px,88vw);max-width:none;height:100vh;height:100dvh;margin:0;border-radius:0;box-shadow:-12px 0 48px #10182830;animation:reader-drawer-in .2s ease-out}.actions{gap:8px}.settings-popover{right:0}@keyframes reader-drawer-in{from{transform:translateX(100%)}to{transform:translateX(0)}}@media(max-width:700px){.panel{width:100%;height:100dvh}.top{padding-left:16px;padding-right:16px}.actions{justify-content:flex-end}.brand{display:flex}}@media(prefers-reduced-motion:reduce){.panel{animation:none}}\n";
  style.textContent += '.panel{display:grid;grid-template-rows:auto minmax(0,1fr) auto;overflow:hidden}.panel>.content{overflow:auto;min-height:0}';
  style.textContent += '.actions>#reader-theme{max-width:115px}.panel>.top{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;padding-right:10px}.reader-header-main{min-width:0;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 16px}.top .reader-close{display:grid;place-items:center;width:34px;height:34px;min-width:34px;padding:0;border-color:transparent;background:transparent;color:var(--muted)}.top .reader-close:hover{background:var(--hover);color:var(--ink)}';
  style.textContent += ".actions .icon-action,.theme-control{min-width:34px;width:34px;height:34px;padding:0}.theme-control{position:relative;display:inline-grid;place-items:center;border:1px solid var(--line);border-radius:6px;background:var(--surface)}.theme-control:hover{background:var(--hover)}.theme-control:focus-within{outline:2px solid var(--accent);outline-offset:2px}.theme-control select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}@media(max-width:700px){.actions .icon-action[data-action=refresh]{display:inline-flex;padding:0}}";
  style.textContent += "/* Mock workspace: existing 12/13px type, gray surfaces, blue primary actions, 8px spacing. */\n.mock-editor{display:grid;gap:16px;padding:16px 0 8px;min-width:0}.mock-editor p,.mock-editor h2{margin:0}.mock-editor button{font-size:12px}.mock-address{border:1px solid var(--line);border-radius:8px;background:var(--code);padding:14px;display:grid;gap:12px}.mock-address-line{display:flex;align-items:flex-start;gap:10px;min-width:0}.mock-address-line .method{margin-top:2px;flex-shrink:0}.mock-address-line code{font:12px/1.8 ui-monospace,monospace;overflow-wrap:anywhere;min-width:0;flex:1}.mock-address-tools{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.mock-address-tools .muted{font-size:11px}.mock-button-group{display:flex;gap:6px;flex-wrap:wrap}.mock-scenes{display:flex;gap:6px;flex-wrap:wrap}.mock-scenes button{background:var(--surface);border-color:var(--line);min-height:32px}.mock-scenes button[aria-pressed=true]{background:var(--accent-bg);border-color:var(--accent);color:var(--accent);font-weight:600}.mock-dot{width:6px;height:6px;border-radius:50%;background:var(--muted)}.mock-dot[data-kind=success]{background:#24845d}.mock-dot[data-kind=business-error]{background:#b87925}.mock-dot[data-kind=http-error]{background:#c65353}.mock-workspace{border:1px solid var(--line);border-radius:8px;overflow:hidden;min-width:0}.mock-nav{display:flex;gap:20px;border-bottom:1px solid var(--line);padding:0 16px;background:var(--surface);overflow:auto}.mock-nav button{border:0;border-bottom:2px solid transparent;border-radius:0;padding:12px 0;min-height:44px;background:transparent;color:var(--muted)}.mock-nav button.selected{color:var(--accent);border-bottom-color:var(--accent);font-weight:600}.mock-pane{padding:16px;display:grid;gap:14px;min-width:0}.mock-section-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.mock-section-head h2{font-size:13px}.mock-kicker{font:10px ui-monospace,monospace;color:var(--muted);letter-spacing:.7px}.mock-request-tabs{display:flex;gap:4px;flex-wrap:wrap}.mock-request-tabs button{border:0;background:transparent;color:var(--muted);min-height:30px;padding:4px 10px}.mock-request-tabs .selected{background:var(--code);color:var(--ink);font-weight:600}.mock-field{display:grid;gap:7px;font-size:12px;color:var(--muted);min-width:0}.mock-field-label{display:flex;align-items:center;justify-content:space-between;gap:8px}.mock-field textarea{width:100%;min-height:160px;resize:vertical;padding:12px 14px;border:1px solid var(--line);border-radius:6px;background:var(--code);color:var(--ink);font:12px/1.8 ui-monospace,monospace;tab-size:2}.mock-field textarea[data-mock=responseBody]{min-height:260px}.mock-field textarea[data-mock=rules]{min-height:220px}.mock-field textarea[data-mock=responseHeaders]{min-height:110px}.mock-field input{width:100%;min-width:0}.mock-field textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.mock-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.mock-tip{font-size:11px;line-height:1.8;color:var(--muted)}.mock-editor .mock-primary{background:#3359d4;color:#fff;border-color:#3359d4;font-weight:600}.mock-editor .mock-primary:hover{background:#2548bb}.mock-editor .mock-secondary{background:var(--accent-bg);border-color:var(--accent);color:var(--accent);font-weight:600}.mock-editor .mock-link{border:0;background:transparent;color:var(--accent);min-height:28px;padding:2px 4px}.mock-details{border-top:1px solid var(--line);padding-top:12px}.mock-details summary{font-size:12px;color:var(--muted)}.mock-details[open]>summary{margin-bottom:12px}.mock-details p{font-size:11px;color:var(--muted);line-height:1.9}.mock-savebar{display:flex;align-items:center;justify-content:space-between;gap:16px;background:var(--code);border:1px solid var(--line);border-radius:7px;padding:12px 14px}.mock-savebar p{font-size:11px;color:var(--muted);min-width:0;overflow-wrap:anywhere}.mock-savebar button{flex-shrink:0}.mock-save-status{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:600;margin-bottom:3px}.mock-save-status[data-state=dirty]{color:#a67425}.mock-save-status[data-state=saved]{color:#24845d}.mock-save-status[data-state=error]{color:#c65353}.mock-result{border:1px solid var(--line);border-radius:8px;overflow:hidden;min-width:0}.mock-result-head{padding:12px 16px;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.mock-result-meta{display:flex;align-items:center;gap:12px;color:var(--muted);font:11px ui-monospace,monospace}.mock-http{padding:3px 7px;border-radius:4px;background:var(--accent-bg);color:var(--accent);font-weight:600}.mock-http[data-error=true]{color:#c65353;background:var(--code)}.mock-editor .mock-result pre{border:0;border-radius:0;margin:0;max-height:420px;padding:16px;background:var(--code)}.mock-result .mock-details{margin:0;padding:10px 16px;border-top:1px solid var(--line)}.mock-result .mock-details pre{padding:10px 0;background:transparent}.mock-result-empty{display:grid;justify-items:center;gap:6px;padding:32px 16px;color:var(--muted);font-size:12px}.mock-result-empty strong{font-weight:500;color:var(--ink)}.mock-editor .mock-inline-code{font:11px/1.7 ui-monospace,monospace;padding:12px;border:1px solid var(--line);border-radius:6px;max-height:200px;margin:0}.mock-empty-text{font-size:12px;color:var(--muted);padding:20px 0;text-align:center}@media(max-width:700px){.mock-nav{gap:18px;padding:0 12px}.mock-pane{padding:12px}.mock-grid{grid-template-columns:1fr}.mock-savebar{align-items:stretch;flex-direction:column;gap:10px}.mock-savebar button{min-height:44px}.mock-address-tools{align-items:flex-start}.mock-scenes button{min-height:40px}.mock-field textarea{font-size:12px}.mock-address-line{gap:8px}}@media(prefers-reduced-motion:reduce){.mock-editor *{scroll-behavior:auto}}\n";
  style.textContent += '.collection-bar{padding:8px 16px}.mock-editor{gap:10px;padding:10px 0 4px}.mock-address,.mock-pane{padding:10px 12px;gap:10px}.mock-address{grid-template-columns:minmax(0,1fr) auto;align-items:center}.mock-address-tools{justify-content:flex-end}.mock-scenes{align-items:center}.mock-scene-label{margin-right:4px;font-size:12px;color:var(--muted)}@media(max-width:520px){.mock-address{grid-template-columns:1fr}.mock-address-tools{justify-content:flex-start}}.mock-nav{gap:16px;padding-inline:12px}.mock-nav button{min-height:36px;padding-block:7px}.mock-field textarea{min-height:104px;resize:vertical;padding:8px 10px}.mock-field textarea[data-mock=responseBody],.mock-field textarea[data-mock=rules]{min-height:150px}.mock-field textarea[data-mock=responseHeaders]{min-height:84px}.mock-result-head,.mock-savebar{padding:8px 12px}.mock-result-empty{padding:12px}.mock-save-status[data-state=unverified]{color:#a67425}';
  style.textContent += '.quality-fields,.quality-fields>div{display:grid;gap:4px}.quality-fields{margin-top:6px}.quality-fields>div>div{display:flex;flex-wrap:wrap;gap:4px}.quality-fields code{max-width:100%;overflow-wrap:anywhere;padding:1px 5px;border-radius:4px;background:var(--surface);color:var(--ink)}';
  style.textContent += '.cs-wrap{position:relative;display:inline-block;width:100%}.cs-trigger{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 28px 6px 10px;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--ink);font:inherit;text-align:left;cursor:pointer;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%236c7380%27 stroke-width=%272.2%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center;background-size:12px}.cs-menu{position:absolute;top:calc(100% + 4px);left:0;min-width:100%;background:var(--surface);border:1px solid var(--line);border-radius:8px;box-shadow:0 8px 24px #10182824;padding:4px;z-index:20;display:grid;gap:2px}.cs-menu.hidden{display:none}.cs-item{width:100%;padding:6px 10px;border:0;border-radius:5px;background:transparent;color:var(--ink);font:inherit;text-align:left;cursor:pointer;white-space:nowrap;justify-content:flex-start}.cs-item:hover:not(:disabled){background:var(--hover)}.cs-item.active{background:var(--accent-bg);color:var(--accent);font-weight:600}.cs-item:disabled{opacity:.45;cursor:not-allowed}.reader-dialog{overflow:visible;overscroll-behavior:contain;width:min(560px,calc(100% - 24px));max-height:85dvh;padding:16px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);font:inherit}.reader-dialog::backdrop{background:#10182866}.reader-dialog header,.reader-dialog footer{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.reader-dialog header button{border:0;background:transparent;padding:0;min-height:28px;min-width:28px;font-size:19px;color:var(--muted)}.reader-dialog header button:hover{background:var(--hover);color:var(--ink)}.bm-list{display:grid;gap:6px;margin-top:8px}.bm-item{padding:7px 10px;border:1px solid var(--line);border-radius:6px;background:var(--code);display:grid;gap:4px}.bm-row{display:flex;align-items:center;gap:8px}.bm-ico{font-weight:700;color:#24845d;flex-shrink:0}.bm-ico.err{color:#e5484d}.bm-main{flex:1;min-width:0}.bm-title{font-weight:600;font-size:12px}.bm-path{font:11px ui-monospace,monospace;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bm-tag{font-size:11px;color:var(--muted);flex-shrink:0}.bm-err{font-size:11px;color:#e5484d;padding-left:20px}.bm-tag.warn{color:#b06000}.bm-tag.err{color:#e5484d}#swagger-review-results details.bm-item summary{list-style:none;cursor:pointer}#swagger-review-results details.bm-item summary::-webkit-details-marker{display:none}#swagger-review-results details.bm-item ul{margin:6px 0 0;padding-left:20px;font-size:11px;color:var(--muted)}#batch-mock-dialog [data-action=run-batch-mock]{background:#3359d4;border-color:#3359d4;color:#fff;font-weight:600}#batch-mock-dialog [data-action=run-batch-mock]:hover{background:#2548bb}#batch-mock-dialog [data-action=batch-mock-xswitch]{background:var(--accent-bg);border-color:var(--accent);color:var(--accent);font-weight:600}.reader-dialog h2{font-size:15px;margin:0}.reader-dialog footer{justify-content:flex-end;margin-top:10px}#swagger-review-results,#batch-mock-results{margin:10px 0;max-height:46dvh;overflow-y:auto;overflow-x:hidden;padding-right:6px;overflow-wrap:anywhere;scrollbar-width:thin;scrollbar-color:#c6ccd6 transparent}#swagger-review-results::-webkit-scrollbar,#batch-mock-results::-webkit-scrollbar{width:6px;height:0}#swagger-review-results::-webkit-scrollbar-track,#batch-mock-results::-webkit-scrollbar-track{background:transparent}#swagger-review-results::-webkit-scrollbar-thumb,#batch-mock-results::-webkit-scrollbar-thumb{background:#c6ccd6;border-radius:99px}#swagger-review-results::-webkit-scrollbar-thumb:hover,#batch-mock-results::-webkit-scrollbar-thumb:hover{background:#9aa3b2}.bm-list,.bm-item{grid-template-columns:minmax(0,1fr);width:100%;min-width:0;max-width:100%;box-sizing:border-box}.bm-row{width:100%;min-width:0;max-width:100%;box-sizing:border-box}.bm-tag{white-space:nowrap;flex-shrink:0}#swagger-review-results p{margin:4px 0}#swagger-review-results details{margin-top:6px}#swagger-review-results ul{margin:4px 0;padding-left:20px}#swagger-review [data-action=copy-reviewed-swagger]{background:var(--accent);color:white;border-color:var(--accent)}';
  style.textContent += '#xswitch-form{display:grid;gap:10px;margin-top:12px}#xswitch-form label{display:grid;gap:4px;min-width:0}#xswitch-form input,#xswitch-form select{width:100%;min-width:0;padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--ink)}#xswitch-form select{appearance:none;-webkit-appearance:none;padding-right:28px;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%236c7380%27 stroke-width=%272.2%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center;background-size:12px}.xswitch-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.xswitch-note,#xswitch-status{margin:0;color:var(--muted)}#xswitch-status:empty{display:none}#xswitch-form footer{margin:0}#xswitch-form [type=submit]{background:var(--accent);color:#fff;border-color:var(--accent)}.settings-tabs{display:flex;gap:14px;border-bottom:1px solid var(--line);margin:10px 0 12px}.settings-tabs button{border:0;border-bottom:2px solid transparent;border-radius:0;padding:6px 2px;min-height:30px;background:transparent;color:var(--muted);font-weight:500}.settings-tabs button.active{color:var(--accent);border-bottom-color:var(--accent);font-weight:600}.bridge-cfg{display:grid;gap:12px}.bridge-cfg-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.bridge-cfg-row .cs-wrap{width:120px}.bridge-cfg-switch{display:inline-flex;align-items:center;gap:8px;font-weight:600;cursor:pointer}.bridge-cfg-switch input{appearance:none;-webkit-appearance:none;position:relative;width:36px;height:20px;min-height:0;margin:0;padding:0;border:0;outline:none;border-radius:99px;background:var(--line);cursor:pointer;transition:background .18s;flex-shrink:0;box-sizing:border-box}.bridge-cfg-switch input::before{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0003;transition:transform .18s}.bridge-cfg-switch input:checked{background:var(--accent)}.bridge-cfg-switch input:checked::before{transform:translateX(16px)}.info-tip{position:relative;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;border:1px solid var(--muted);color:var(--muted);font:600 11px/1 sans-serif;cursor:help;flex-shrink:0}.info-tip:hover{border-color:var(--accent);color:var(--accent)}.info-tip-pop{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);width:270px;padding:8px 10px;border-radius:6px;background:#242a35;color:#fff;font-size:11px;line-height:1.6;font-weight:400;white-space:normal;box-shadow:0 6px 20px #10182830;pointer-events:none;opacity:0;transition:opacity .15s ease;z-index:30}.info-tip:hover .info-tip-pop,.info-tip:focus-visible .info-tip-pop{opacity:1}.bridge-site-add{display:flex;gap:8px}.bridge-site-add input{flex:1;min-width:0}.bridge-site-add button{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:600}.bridge-site-list{display:flex;flex-wrap:wrap;gap:6px;max-height:140px;overflow:auto}.site-chip{display:inline-flex;align-items:center;gap:6px;padding:4px 8px;border:1px solid var(--line);border-radius:6px;background:var(--code);font:11px ui-monospace,monospace}.site-chip button{border:0;background:transparent;padding:0;min-height:18px;min-width:18px;color:#e5484d;font-size:14px;line-height:1}.xswitch-guide{border:1px solid var(--line);border-radius:6px;background:var(--code);padding:8px 10px;font-size:12px}.xswitch-guide summary{cursor:pointer;font-weight:600;color:var(--accent);list-style:none;display:flex;align-items:center;justify-content:space-between}.xswitch-guide summary::-webkit-details-marker{display:none}.xswitch-guide summary::after{content:"展开";font-size:11px;font-weight:400;color:var(--muted)}.xswitch-guide[open] summary::after{content:"收起"}.xswitch-guide ol{margin:8px 0 0;padding-left:18px;display:grid;gap:6px;color:var(--muted);line-height:1.6}.xswitch-guide strong{color:var(--ink)}.xswitch-guide code{font:11px ui-monospace,monospace;padding:1px 4px;border-radius:3px;background:var(--surface);color:var(--ink)}';
  style.textContent += '.launcher{padding:0;border:0;border-radius:50%;background:transparent;box-shadow:none}.launcher-shortcuts{position:relative}.launcher-shortcuts:not([open])>.launcher-menu{display:none}.launcher-shortcuts>summary{position:relative;z-index:2;display:grid;place-items:center;width:44px;height:44px;list-style:none;border-radius:50%;background:#3359d4;color:#fff;box-shadow:0 4px 14px #18203338}.launcher-shortcuts>summary::-webkit-details-marker{display:none}.launcher-shortcuts>summary:hover,.launcher-shortcuts[open]>summary{background:#2849bc}.launcher-shortcuts>summary:focus-visible{outline:2px solid var(--accent);outline-offset:3px}.launcher-menu{position:absolute;right:0;bottom:0;z-index:1;width:142px;height:142px;border-radius:100% 0 0 0;pointer-events:auto}.launcher-menu>button{position:absolute;right:3px;bottom:3px;width:38px;height:38px;min-height:0;padding:0;border-radius:50%;display:grid;place-items:center;border:1px solid var(--line);background:var(--surface);color:var(--ink);box-shadow:0 4px 14px #10182824;pointer-events:auto;transform:translate(var(--tx),var(--ty));transition:transform 150ms ease,background-color 150ms ease,border-color 150ms ease,color 150ms ease,box-shadow 150ms ease}.launcher-menu>button:is(:hover,:focus-visible){background:var(--accent-bg);border-color:var(--accent);color:var(--accent);transform:translate(var(--tx),var(--ty)) scale(1.1);box-shadow:0 6px 18px #10182834;outline:none;z-index:3}.launcher-menu>button>.orbit-tip{position:absolute;right:calc(100% + 8px);top:50%;transform:translateY(-50%) translateX(4px);padding:3px 8px;border-radius:5px;background:#242a35;color:#fff;font-size:11px;line-height:1.4;font-weight:500;white-space:nowrap;pointer-events:none;opacity:0;box-shadow:0 4px 12px #10182828;transition:opacity 140ms ease,transform 140ms ease}.launcher[data-theme=dark] .launcher-menu>button>.orbit-tip{background:#e2e5eb;color:#191c21}.launcher-menu>button:is(:hover,:focus-visible)>.orbit-tip{opacity:1;transform:translateY(-50%) translateX(0)}@media(prefers-reduced-motion:reduce){.launcher-menu>button,.launcher-menu>button>.orbit-tip{transition:none}}.launcher-menu>button:nth-child(1){--tx:0px;--ty:-94px}.launcher-menu>button:nth-child(2){--tx:-47px;--ty:-81px}.launcher-menu>button:nth-child(3){--tx:-81px;--ty:-47px}.launcher-menu>button:nth-child(4){--tx:-94px;--ty:0px}.orbit-badge{position:absolute;top:-4px;right:-4px;min-width:16px;height:16px;padding:0 4px;border-radius:99px;background:#e5484d;color:#fff;font:600 10px/16px ui-monospace,monospace;text-align:center}.launcher-collection-pop{overscroll-behavior:contain;position:fixed;right:24px;bottom:78px;width:min(440px,calc(100vw - 32px));background:var(--surface);border:1px solid var(--line);border-radius:10px;box-shadow:0 12px 36px #10182828;padding:14px 16px;z-index:2147483646;color:var(--ink)}#launcher-collection-list{overscroll-behavior:contain;max-height:260px;overflow-y:auto;overflow-x:hidden;padding-right:10px;scrollbar-width:thin;scrollbar-color:#c6ccd6 transparent}#launcher-collection-list::-webkit-scrollbar{width:6px;height:0}#launcher-collection-list::-webkit-scrollbar-track{background:transparent}#launcher-collection-list::-webkit-scrollbar-thumb{background:#c6ccd6;border-radius:99px}#launcher-collection-list::-webkit-scrollbar-thumb:hover{background:#9aa3b2}.collection-search{width:100%;margin-bottom:8px;font-size:12px}.collection-row .item-text{flex:1;min-width:0}.collection-row [data-remove-key]{flex-shrink:0;width:28px;height:28px;min-height:0;padding:0;color:#e5484d;border:0;background:transparent;border-radius:6px}.collection-row [data-remove-key]:hover{background:#fde8e8}.collection-row [data-remove-key].confirming{width:auto;padding:0 8px;background:#e5484d;color:#fff;font-size:11px;font-weight:600}[data-action="clear-collection"].confirming{background:#e5484d;border-color:#e5484d;color:#fff}.collection-primary-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.collection-primary-actions [data-action=batch-mock-collection]{background:#3359d4;border-color:#3359d4;color:#fff;font-weight:600}.collection-primary-actions [data-action=batch-mock-collection]:hover{background:#2548bb}.collection-primary-actions [data-action=copy-openapi]{background:var(--accent-bg);border-color:var(--accent);color:var(--accent);font-weight:600}.collection-secondary-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding-top:8px;border-top:1px solid var(--line)}.collection-secondary-group{display:flex;gap:4px}.collection-secondary-actions button{border:0;background:transparent;min-height:26px;padding:3px 8px;font-size:12px;color:var(--muted)}.collection-secondary-actions [data-action=clear-collection]{color:#e5484d}.collection-secondary-actions [data-action=clear-collection].confirming{background:#e5484d;color:#fff}';
  style.textContent += '.mock-result-toggle{display:inline-flex;align-items:center;gap:8px;min-height:28px;padding:0 4px;border:0;background:transparent;color:inherit;font:inherit}.mock-result-toggle::before{content:"";width:6px;height:6px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(-45deg);color:var(--muted)}.mock-result-toggle[aria-expanded=true]::before{transform:rotate(45deg)}.mock-result-toggle:hover{background:var(--hover)}@keyframes reader-spin{to{transform:rotate(360deg)}}[data-action=refresh].spinning svg{animation:reader-spin .7s linear infinite}.reader-loading{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:64px 16px;color:var(--muted);font-size:12px}.reader-spinner{width:22px;height:22px;border:2px solid var(--line);border-top-color:var(--accent);border-radius:50%;animation:reader-spin .7s linear infinite}';
  shadow.appendChild(style);
  const container = document.createElement('div');
  container.innerHTML = `<div class="launcher hidden"><details class="launcher-shortcuts"><summary aria-label="接口助手快捷菜单" title="接口助手"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-12-2 14"/></svg></summary><div class="launcher-menu"><button type="button" data-action="stash" aria-label="将当前接口加入清单"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h7M3 6h.01M3 12h.01M3 18h.01M18 15v6M15 18h6"/></svg><span class="orbit-tip">加入清单</span></button><button type="button" data-action="toggle-launcher-collection" aria-label="接口清单"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h6"/></svg><span class="orbit-badge hidden" id="launcher-collection-count">0</span><span class="orbit-tip">接口清单</span></button><button type="button" data-action="copy-openapi" aria-label="复制清单 Swagger"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span class="orbit-tip">复制清单 Swagger</span></button><button type="button" data-action="open-settings" aria-label="Mock 设置"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg><span class="orbit-tip">Mock 设置</span></button></div></details><div class="launcher-collection-pop hidden" id="launcher-collection-pop"><div class="collection-heading"><span>接口清单 <span class="muted">· 本机保存</span></span><button data-action="close-launcher-collection" aria-label="关闭接口清单" title="关闭">×</button></div><input type="search" class="collection-search" id="launcher-collection-search" placeholder="搜索接口名称、路径、方法…"><div id="launcher-collection-list"></div><div class="collection-primary-actions">${button('batch-mock-collection','批量保存 Mock')}${button('copy-openapi','复制清单 Swagger')}</div><div class="collection-secondary-actions"><span></span>${button('clear-collection','清空清单')}</div><input type="file" id="collection-file" accept=".json,application/json" class="hidden"></div></div><div class="backdrop hidden"><section class="panel" role="dialog" aria-modal="true" aria-label="YApi 接口阅读器"><header class="top"><div class="reader-header-main"><div class="brand"><small>YAPI / READER</small>接口阅读器</div><div class="actions">${button('stash','＋ 加入清单')}${button('copy-current-openapi','复制当前 Swagger')}<button type="button" id="reader-theme" class="icon-action"></button><button data-action="refresh" class="icon-action" title="刷新接口" aria-label="刷新接口"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg></button></div></div><button class="icon-action reader-close" data-action="close" title="关闭接口助手" aria-label="关闭接口助手"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><main class="content"></main></section></div><dialog class="reader-dialog" id="swagger-review" aria-labelledby="swagger-review-title"><header><h2 id="swagger-review-title">清单 Swagger</h2><button data-action="close-swagger-review" aria-label="关闭" title="关闭">×</button></header><div id="swagger-review-results" aria-live="polite"></div><footer>${button('copy-reviewed-json','复制 JSON')}${button('copy-reviewed-swagger','复制 Markdown')}</footer></dialog><dialog class="reader-dialog" id="xswitch-dialog" aria-labelledby="xswitch-title"><header><h2 id="xswitch-title">Mock 设置</h2><button data-action="close-xswitch" aria-label="关闭" title="关闭">×</button></header><div class="settings-tabs"><button type="button" data-settings-tab="bridge" class="active">前端直连 Mock</button><button type="button" data-settings-tab="xswitch">XSwitch 导出</button></div><div id="settings-tab-bridge" class="bridge-cfg"><div class="bridge-cfg-row"><div style="display:flex;align-items:center;gap:6px"><label class="bridge-cfg-switch"><input type="checkbox" id="bridge-cfg-enabled"> <span>启用前端 Mock 拦截</span></label><span class="info-tip" tabindex="0" aria-label="说明">?<span class="info-tip-pop">开启后，打开下方配置的「生效前端站点」时，会自动拦截清单内接口的 fetch / XHR 请求并转发到 YApi Mock；首次跨站请求时油猴会弹窗授权，点「始终允许」即可。各站点的开关状态彼此独立。</span></span></div><label style="display:flex;align-items:center;gap:8px;white-space:nowrap;flex-shrink:0"><span>默认场景</span><select id="bridge-cfg-scene"><option value="success">成功</option><option value="business-error">业务失败</option><option value="http-error">HTTP 失败</option></select></label></div><div><label style="display:block;font-size:12px;color:var(--muted);margin-bottom:6px">生效前端站点（协议 + 域名 + 端口）</label><div class="bridge-site-add"><input id="bridge-site-input" type="url" placeholder="https://test.example.com 或 http://localhost:5173"><button type="button" id="bridge-site-add">添加</button></div></div><div class="bridge-site-list" id="bridge-site-list"></div><p class="xswitch-note">添加后打开对应前端页面即自动启用 Mock 控制台，无需安装 XSwitch。</p></div><form id="xswitch-form" class="hidden"><label>拦截目标源站（协议 + 域名 + 端口）<input id="xswitch-origin" type="url" required placeholder="https://test.example.com" autocomplete="url"></label><div class="xswitch-options"><label>接口范围<select id="xswitch-scope"><option value="current">当前接口</option><option value="collection">清单全部接口</option></select></label><label>Mock 场景<select id="xswitch-scene"><option value="success">成功</option><option value="business-error">业务失败</option><option value="http-error">HTTP 失败</option></select></label></div><p class="xswitch-note">规则按 URL 匹配。固定响应需先在 YApi 保存对应场景。</p><details class="xswitch-guide"><summary>XSwitch 安装与使用教程</summary><ol><li><strong>安装插件</strong>：在 Chrome 应用商店搜索安装 <code>XSwitch</code>，或从 GitHub（<code>yize/xswitch</code>）下载离线包后拖入 <code>chrome://extensions</code>。</li><li><strong>导入配置</strong>：上方填入目标源站并点「复制配置」，打开 XSwitch 插件粘贴覆盖 JSON，打开插件总开关即可生效。</li><li><strong>注意事项</strong>：若前端为 <code>https://</code> 而 YApi 为 <code>http://</code>，浏览器可能会拦截混合内容请求；建议优先使用「前端直连 Mock」免装插件且自动绕过限制。</li></ol></details><p id="xswitch-status" role="status"></p><footer><button type="submit">复制配置</button></footer></form></dialog><dialog class="reader-dialog" id="batch-mock-dialog" aria-labelledby="batch-mock-title"><header><h2 id="batch-mock-title">批量保存清单 Mock</h2><button data-action="close-batch-mock" aria-label="关闭" title="关闭">×</button></header><div id="batch-mock-results" aria-live="polite"></div><footer>${button('batch-mock-xswitch','复制清单 XSwitch')}${button('run-batch-mock-regen','重生成示例并保存')}${button('run-batch-mock','重新保存')}</footer></dialog><div class="notice hidden" role="status"></div>`;
  shadow.appendChild(container);
  const $ = selector => shadow.querySelector(selector);
  const systemTheme = window.matchMedia?.('(prefers-color-scheme: dark)');
  const themeModes = ['light', 'dark', 'system'];
  const themeAppearance = {
    light: { label: '浅色', icon: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>' },
    dark: { label: '深色', icon: '<path d="M20.9 13.3A9 9 0 0 1 10.7 3.1 9 9 0 1 0 20.9 13.3Z"/>' },
    system: { label: '跟随系统', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor" stroke="none"/>' }
  };
  let themeMode = 'system';
  function setTheme(theme) {
    themeMode = themeModes.includes(theme) ? theme : 'system';
    const resolved = themeMode === 'system' ? (systemTheme?.matches ? 'dark' : 'light') : themeMode;
    $('.panel').dataset.theme = resolved;
    $('.launcher').dataset.theme = resolved;
    for(const dialog of shadow.querySelectorAll('.reader-dialog'))dialog.dataset.theme=resolved;
    const btn = $('#reader-theme');
    if (btn) {
      const { label, icon } = themeAppearance[themeMode];
      const desc = `主题：${label}，点击切换`;
      btn.title = desc;
      btn.setAttribute('aria-label', desc);
      btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>`;
    }
  }
  try { setTheme(localStorage.getItem('yapi-reader:theme')); } catch { setTheme('system'); }
  systemTheme?.addEventListener('change', () => {
    if (themeMode === 'system') setTheme('system');
  });
  $('#reader-theme').addEventListener('click', () => {
    themeMode = themeModes[(themeModes.indexOf(themeMode) + 1) % themeModes.length];
    setTheme(themeMode);
    try { localStorage.setItem('yapi-reader:theme', themeMode); } catch { /* 外观仍可临时使用 */ }
  });
  let previousFocus;
  let scrollLock = null;
  function lockPageScroll() {
    if(scrollLock)return;
    scrollLock=[document.documentElement,document.body].filter(Boolean).map(element=>({element,value:element.style.getPropertyValue('overflow'),priority:element.style.getPropertyPriority('overflow')}));
    for(const {element} of scrollLock)element.style.setProperty('overflow','hidden','important');
  }
  function unlockPageScroll() {
    if(!scrollLock)return;
    for(const {element,value,priority} of scrollLock){if(value)element.style.setProperty('overflow',value,priority);else element.style.removeProperty('overflow');}
    scrollLock=null;
  }
  function close() {
    $('.backdrop').classList.add('hidden');
    unlockPageScroll();
    previousFocus?.focus();
  }
  function notify(message) { $('.notice').textContent = message; $('.notice').classList.remove('hidden'); clearTimeout(notify.timer); notify.timer = setTimeout(() => $('.notice').classList.add('hidden'), 2400); }
  function parse(value) { if (typeof value !== 'string') return { value }; if (!value.trim()) return { value: null }; try { return { value: JSON.parse(value) }; } catch { return { raw: value }; } }
  function flattenSchema(schema) {
    const result = [];
    function walk(node, path, isRequired, depth) {
      if (!node || typeof node !== 'object' || depth > 40) return;
      const type = Array.isArray(node.type) ? node.type.join(' | ') : node.type || (node.properties ? 'object' : node.items ? 'array' : node.$ref ? '$ref' : 'unknown');
      if (path) result.push({ name: path, type, required: isRequired, example: string(node.default ?? node.example ?? node.examples?.[0]), meaning: node.description ?? '', description: [node.description, node.enum ? `枚举：${string(node.enum)}` : '', node.$ref ? `引用：${node.$ref}` : ''].filter(Boolean).join('\n') });
      for (const [key, child] of Object.entries(node.properties || {})) walk(child, path ? `${path}.${key}` : key, Array.isArray(node.required) && node.required.includes(key), depth + 1);
      if (node.items) (Array.isArray(node.items) ? node.items : [node.items]).forEach((item, i) => walk(item, `${path || '$'}[${Array.isArray(node.items) ? i : ''}]`, false, depth + 1));
      for (const keyword of ['allOf','oneOf','anyOf']) (node[keyword] || []).forEach((child, i) => walk(child, `${path || '$'} (${keyword} ${i + 1})`, false, depth + 1));
      if (node.additionalProperties && typeof node.additionalProperties === 'object') walk(node.additionalProperties, `${path || '$'}.*`, false, depth + 1);
    }
    walk(schema, '', false, 0);
    if (!result.length && schema && typeof schema === 'object') walk(schema, '$', false, 0);
    return result;
  }
  function infer(value) { if (value === null) return {type:'null'}; if (Array.isArray(value)) return {type:'array',items:value.length ? infer(value[0]) : {type:'unknown'}}; if (typeof value === 'object') return {type:'object',properties:Object.fromEntries(Object.entries(value).map(([k,v])=>[k,infer(v)]))}; return {type:typeof value,example:value}; }
  function looksLikeSchema(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    return typeof value.$schema === 'string' || typeof value.$ref === 'string'
      || (value.properties && typeof value.properties === 'object' && !Array.isArray(value.properties))
      || ['allOf','oneOf','anyOf'].some(key => Array.isArray(value[key]))
      || (['object','array','string','number','integer','boolean','null'].includes(value.type)
        && Object.keys(value).every(key => ['type','title','description','default','example','examples','enum','items','required','additionalProperties','format','minimum','maximum','minLength','maxLength','pattern','nullable'].includes(key)));
  }
  function bodySection(title, raw, isSchema) {
    let parsed = parse(raw);
    // 某些部署会将 Schema 再序列化一次，最多解包两层。
    for (let i = 0; i < 2 && typeof parsed.value === 'string'; i++) {
      const nested = parse(parsed.value);
      if (nested.raw !== undefined) break;
      parsed = nested;
    }
    if (parsed.raw !== undefined) return {title, raw:parsed.raw, warning:isSchema ? 'Schema 解析失败，显示原文' : ''};
    if (parsed.value == null) return {title,rows:[]};
    const isDefinition = isSchema || looksLikeSchema(parsed.value);
    const rows = flattenSchema(isDefinition ? parsed.value : infer(parsed.value));
    if (!isDefinition) rows.forEach(row => { row.required = null; });
    return {title,rows,inferred:!isDefinition,raw:JSON.stringify(parsed.value,null,2)};
  }
  function requestBodySection(data, allowPageFallback = false) {
    const type = String(data.req_body_type || '').toLowerCase();
    if (['form','form-data','urlencoded'].includes(type) || (!data.req_body_other && data.req_body_form?.length)) return parameters('Form 表单',data.req_body_form);
    const section = bodySection(`Body · ${type || '无'}`,data.req_body_other ?? data.req_body,required(data.req_body_is_json_schema));
    if (section.rows?.length || !allowPageFallback) return section;
    // 仅在 API 没有可解析结构时，读取当前详情页 Body 标签之后的字段表。
    if (!location.pathname.match(new RegExp('/interface/api/' + currentId + '(?:/|$)'))) return section;
    const elements = [...document.querySelectorAll('h1,h2,h3,h4,h5,p,div,span,table')];
    let inBody = false;
    for (const element of elements) {
      if (element.tagName !== 'TABLE' && element.children.length === 0) {
        const text = element.textContent.trim();
        if (/^Body\s*[:：]?$/i.test(text)) inBody = true;
        if (/^返回数据$/.test(text)) inBody = false;
      }
      if (!inBody || element.tagName !== 'TABLE') continue;
      const header = [...element.querySelectorAll('thead th')].map(cell => cell.textContent.trim());
      const nameIndex = header.findIndex(text => /^(名称|参数名称|字段名称)$/.test(text));
      const typeIndex = header.findIndex(text => text === '类型');
      if (nameIndex < 0 || typeIndex < 0) continue;
      const requiredIndex = header.findIndex(text => /必[须填]/.test(text));
      const exampleIndex = header.findIndex(text => /默认值|示例/.test(text));
      const descIndex = header.findIndex(text => /备注|说明/.test(text));
      const rows = [...element.querySelectorAll('tbody tr')].map(tr => {
        const cells = [...tr.querySelectorAll('td')].map(cell => cell.textContent.trim());
        return {name:cells[nameIndex],type:cells[typeIndex] || 'unknown',required:/^(必须|必填|是|true|1)$/.test(cells[requiredIndex] || ''),example:cells[exampleIndex] || '',description:cells[descIndex] || ''};
      }).filter(row => row.name && row.name !== '暂无数据' && row.name !== 'No data');
      if (rows.length) return {...section,rows,warning:'以下字段来自原页面 Body 表格（接口未提供可解析结构）'};
    }
    return section;
  }
  function parameters(title, list) { return {title,rows:(Array.isArray(list) ? list : []).map(item=>({name:item.name,type:item.type || 'string',required:required(item.required),example:string(item.value ?? item.example ?? item.default),description:item.desc || item.description || ''}))}; }
  function sections(tab = activeTab, dataSource = data) { const source=dataSource; return tab === 'doc' ? [parameters('Headers',source.req_headers),parameters('路径参数',source.req_params),parameters('Query 参数',source.req_query),requestBodySection(source,source===data),bodySection('返回数据',source.res_body,required(source.res_body_is_json_schema))] : tab === 'response' ? [bodySection('返回数据',source.res_body,required(source.res_body_is_json_schema))] : tab === 'raw' ? [] : [parameters('Headers',source.req_headers),parameters('路径参数',source.req_params),parameters('Query 参数',source.req_query),requestBodySection(source,source===data)]; }
  // 先按原文匹配，再逐段转义，避免搜索词或文档中的 HTML 被执行。
  function highlight(value, keyword = query) {
    const text=String(value ?? ''), term=String(keyword ?? '').trim();
    if(!term)return escape(text);
    const pattern=new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi');
    let result='', cursor=0;
    for(const match of text.matchAll(pattern)){
      result+=escape(text.slice(cursor,match.index))+'<mark class="search-hit">'+escape(match[0])+'</mark>';
      cursor=match.index+match[0].length;
    }
    return result+escape(text.slice(cursor));
  }
  function table(items) { return `<div class="table-wrap"><table><thead><tr><th>字段名称</th><th>类型</th><th>必填</th><th>默认值 / 示例</th><th>说明</th></tr></thead><tbody>${items.map(row=>`<tr><td>${highlight(row.name)}</td><td><span class="type">${highlight(row.type)}</span></td><td>${row.required == null ? '<span class="muted">未定义</span>' : row.required ? '<span class="required">必填</span>' : '<span class="muted">可选</span>'}</td><td>${highlight(row.example)}</td><td>${highlight(row.description)}</td></tr>`).join('')}</tbody></table></div>`; }
  function renderSections() {
    if (activeTab === 'mock') { renderMock(); return; }
    const target = $('#sections');
    if (activeTab === 'raw') { target.innerHTML = `<article class="card"><h2>接口原始数据</h2><pre>${highlight(JSON.stringify(data,null,2))}</pre></article>`; return; }
    rows = sections().filter(section => section.rows?.length || section.raw || section.warning);
    if (!rows.length) { target.innerHTML='<div class="empty">文档未定义该部分参数</div>'; return; }
    target.innerHTML = rows.map(section=>{const visible=(section.rows || []).filter(row=>Object.values(row).join(' ').toLowerCase().includes(query.trim().toLowerCase())); return `<article class="card"><h2>${escape(section.title)} <span class="muted">${section.rows ? `· ${section.rows.length}` : ''}</span></h2>${section.warning ? `<p class="required">${escape(section.warning)}</p>` : ''}${visible.length ? table(visible) : section.rows?.length ? '<div class="empty">没有匹配的字段</div>' : section.raw ? `<pre>${highlight(section.raw)}</pre>` : '<div class="empty">暂无参数</div>'}</article>`;}).join('');
  }
  function render() {
    const date = data.up_time ? new Date(Number(data.up_time)*1000).toLocaleString('zh-CN',{hour12:false}) : '—';
    $('.content').innerHTML = `<article class="hero"><div class="eyebrow">接口文档 / #${escape(currentId)}</div><h1>${escape(data.title || '未命名接口')}</h1><div class="path"><span class="method">${escape(data.method || 'GET')}</span><code id="reader-interface-path">${escape(displayedInterfacePath || data.path || '')}</code>${button('path','复制')}</div><div class="meta"><span>状态：${escape(data.status === 'done' ? '已完成' : data.status === 'undone' ? '未完成' : data.status || '—')}</span><span>更新时间：${escape(date)}</span><span>项目 ID：${escape(data.project_id)}</span></div>${qualityHtml()}</article>${data.desc ? `<article class="card"><h2>接口说明</h2><div class="description"></div></article>` : ''}<div class="toolbar"><div class="tabs">${[['doc','接口文档'],['mock','高级 Mock'],['raw','原始 JSON']].map(([key,label])=>`<button data-tab="${key}" class="${activeTab===key?'selected':''}">${label}</button>`).join('')}</div><input aria-label="搜索字段" placeholder="搜索字段名称、类型、说明…" value="${escape(query)}"></div><div id="sections"></div>`;
    // HTML 说明只提取文字，避免执行接口文档中的脚本或事件。
    if (data.desc) { const doc = new DOMParser().parseFromString(data.desc, 'text/html'); doc.querySelectorAll('script,style').forEach(el=>el.remove()); $('.description').textContent=doc.body.textContent; }
    renderSections();
    $('.toolbar input').classList.toggle('hidden',activeTab==='mock');
    $('.toolbar input').addEventListener('input', event=>{query=event.target.value;renderSections();});
  }
  function readDisplayedInterfacePath(details) {
    const raw=details.path || '';
    if(!raw)return '';
    const method=String(details.method || '').toUpperCase();
    const candidates=document.querySelectorAll('label,dt,th,span,div,p');
    for(const label of candidates) {
      if(label.children.length||!/^接口路径\s*[:：]?$/.test(label.textContent.trim())||!label.getClientRects().length)continue;
      let row=label.parentElement;
      for(let depth=0;row&&depth<4;depth++,row=row.parentElement) {
        const text=(row.innerText || row.textContent).replace(/\s+/g,' ');
        const tokens=text.replace(method+'/',method+' /').split(' ');
        const path=tokens.find(token=>token.startsWith('/')&&!token.startsWith('//')&&
          (token===raw||token.endsWith('/'+raw.replace(/^\//,''))));
        if(path)return path;
      }
    }
    return '';
  }

  function syncDisplayedInterfacePath() {
    if(!data||displayedInterfacePath||$('.backdrop').classList.contains('hidden'))return;
    displayedInterfacePath=readDisplayedInterfacePath(data);
    const code=$('#reader-interface-path');
    if(code&&displayedInterfacePath)code.textContent=displayedInterfacePath;
  }

  async function fetchInterface(id, prefix, signal) {
    const response=await fetch(`${prefix}/api/interface/get?id=${encodeURIComponent(id)}`,{credentials:'same-origin',signal,headers:{Accept:'application/json'}});
    if(!response.ok)throw Error(`HTTP ${response.status}，请确认已登录且有接口访问权限。`);
    const result=await response.json();
    if(result.errcode&&Number(result.errcode)!==0)throw Error(result.errmsg || `接口错误 ${result.errcode}`);
    if(!result.data||typeof result.data!=='object'||Array.isArray(result.data))throw Error('响应缺少有效的接口数据');
    return result.data;
  }

  async function load(resetScene = false) {
    controller?.abort(); controller=new AbortController(); const requestController=controller;
    data=null; displayedInterfacePath=''; $('[data-action="refresh"]')?.classList.add('spinning'); $('.content').innerHTML='<div class="reader-loading"><span class="reader-spinner"></span><span>正在获取接口文档…</span></div>';
    const timeout=setTimeout(()=>requestController.abort(),20000);
    try {
      const result=await fetchInterface(currentId,location.pathname.split('/project/')[0],requestController.signal);
      if(controller!==requestController) return;
      data=result;
      if(resetScene)selectMockScene(mockState(),'success');
      syncDisplayedInterfacePath();
      render();renderCollection();
    } catch(error) { if(controller!==requestController) return; $('.content').innerHTML=`<div class="error">加载失败：${escape(error.name==='AbortError'?'请求超时，请重试。':error.message)}<br>请先确认原页面已登录，再点击右上角“刷新”。</div>`; }
    finally { clearTimeout(timeout); if(controller===requestController)$('[data-action="refresh"]')?.classList.remove('spinning'); }
    return controller===requestController && !!data;
  }
  function plainDescription(html) {
    const doc = new DOMParser().parseFromString(html || '', 'text/html');
    doc.querySelectorAll('script,style').forEach(node => node.remove());
    return doc.body.textContent.trim();
  }
  function qualityReport(scope = 'all', source = data) {
    const request = scope==='response' ? [] : sections('request',source), response = scope==='request' ? [] : sections('response',source);
    const all = [...request,...response];
    const requestCount = request.reduce((sum,section)=>sum+(section.rows?.length || 0),0);
    const responseCount = response.reduce((sum,section)=>sum+(section.rows?.length || 0),0);
    const fields = all.flatMap(section=>section.rows || []);
    const missingGroups = [['请求',request],['返回',response]].flatMap(([side,sections])=>
      sections.map(section=>({
        label:side==='返回'?side:`${side} · ${section.title}`,
        names:(section.rows || []).filter(row=>{
          const meaning=String(row.meaning ?? row.description ?? '').trim();
          return !meaning || (/<[a-z][^>]*>|&nbsp;/i.test(meaning) && !plainDescription(meaning));
        }).map(row=>row.name)
      })).filter(group=>group.names.length)
    );
    const missing=missingGroups.reduce((count,group)=>count+group.names.length,0);
    const warnings = [];
    if (scope!=='response' && source.req_body_type==='json' && !source.req_body_other && !source.req_body && !request.some(section=>section.title.startsWith('Body')&&section.rows?.length)) warnings.push('请求类型为 JSON，但文档未提供 Body 结构');
    if (!source.path || !source.method) warnings.push('请求方法或路径缺失');
    if (scope!=='request' && !source.res_body?.toString().trim()) warnings.push('文档未提供返回结构');
    for (const section of all) {
      if (section.warning) warnings.push(`${section.title}：${section.warning}`);
      if (section.inferred) warnings.push(`${section.title}：结构由示例推断，必填性未知，数组仅参考首项`);
      if (section.raw && !section.rows?.length) warnings.push(`${section.title}：未解析为字段，复制时保留原文`);
    }
    if (fields.some(row=>row.type==='$ref'||row.description?.includes('引用：'))) warnings.push('存在未展开的 Schema 引用，复制时附带原始定义');
    return {requestCount,responseCount,missing,missingGroups,warnings:[...new Set(warnings)]};
  }
  function qualityHtml() {
    const report=qualityReport();
    const count=report.warnings.length+Number(report.missing>0);
    const warnings=report.warnings.map(text=>`<li>${escape(text)}</li>`).join('');
    const missing=report.missing?`<li><strong>${report.missing} 个字段缺少说明</strong><div class="quality-fields">${report.missingGroups.map(group=>
      `<div><span>${escape(group.label)}</span><div>${group.names.map(name=>`<code>${escape(name)}</code>`).join('')}</div></div>`
    ).join('')}</div></li>`:'';
    return `<div class="quality"><span class="stat"><strong>${report.requestCount}</strong> 请求字段</span><span class="stat"><strong>${report.responseCount}</strong> 返回字段</span>${count?`<details><summary>文档提示 <span class="quality-badge">${count}</span></summary><ul>${warnings}${missing}</ul></details>`:'<span>已完成解析检查</span>'}</div>`;
  }
  const collection = new Map();
  const collectionStorageKey='yapi-reader:collection:v1';
  function saveCollection() {
    try {localStorage.setItem(collectionStorageKey,JSON.stringify([...collection]));}
    catch {notify('本机保存失败（存储不可用或已满），请导出清单备份。');}
  }
  function validateCollection(items) {
    if(!Array.isArray(items)||items.length>200)throw new Error('清单格式错误或超过 200 个接口');
    return items.map(entry=>{
      if(!Array.isArray(entry)||entry.length!==2)throw new Error('清单条目格式错误');
      const [key,item]=entry;
      if(typeof key!=='string'||!item||typeof item!=='object'||typeof item.title!=='string'||typeof item.project!=='string'||typeof item.path!=='string'||typeof item.method!=='string')throw new Error('清单缺少必要字段');
      return [key,{title:item.title,project:item.project,method:item.method,path:item.path,swagger:validSwaggerSnapshot(item.swagger),swaggerIssues:Array.isArray(item.swaggerIssues)&&item.swaggerIssues.every(issue=>typeof issue==='string')?item.swaggerIssues:undefined}];
    });
  }
  function importCollection(text) {
    if(text.length>10000000)throw new Error('清单超过 10MB，请分批导入');
    const file=JSON.parse(text);
    if(file.format!=='yapi-reader-collection'||![1,2].includes(file.version))throw new Error('请选择本工具导出的清单 JSON');
    const entries=validateCollection(file.items);
    // 同 ID 冲突保留本机内容，避免导入覆盖同事的新版本。
    const additions=entries.filter(([key])=>!collection.has(key));
    if(new Set([...collection.keys(),...additions.map(([key])=>key)]).size>200)throw new Error('合并后超过 200 个接口');
    for(const [key,item] of additions)collection.set(key,item);
    saveCollection();renderCollection();
    return additions.length;
  }
  function collectionFile() {
    return JSON.stringify({format:'yapi-reader-collection',version:2,exportedAt:new Date().toISOString(),items:[...collection]},null,2);
  }
  try {
    const text=localStorage.getItem(collectionStorageKey);
    if(text)for(const [key,item] of validateCollection(JSON.parse(text)))collection.set(key,item);
  } catch {notify('本机清单读取失败，可使用已导出的文件恢复');}
  $('#collection-file').addEventListener('change',async event=>{
    const file=event.target.files?.[0];
    if(!file)return;
    try {if(file.size>10000000)throw new Error('文件超过 10MB');const added=importCollection(await file.text());notify(`已导入 ${added} 个接口，同 ID 条目保留本机内容`);}
    catch(error){notify(error.message || '导入失败');}
    finally {event.target.value='';}
  });
  for(const action of ['quick-copy','copy-openapi']) {
    const el=$(`[data-action="${action}"]`);if(el)el.title='复制清单内全部接口的 Swagger';
  }
  for(const action of ['quick-copy-current','copy-current-openapi']) {
    const el=$(`[data-action="${action}"]`);if(el)el.title='复制当前接口的 Swagger';
  }
  let collectionQuery='';
  let pendingRemoveKey=null, pendingRemoveTimer=null;
  let pendingClear=false, pendingClearTimer=null;
  shadow.addEventListener('input',event=>{
    if(event.target.id==='launcher-collection-search'||event.target.id==='collection-search'){
      collectionQuery=event.target.value;
      shadow.querySelectorAll('.collection-search').forEach(el=>{if(el!==event.target)el.value=collectionQuery;});
      renderCollection();
    }
  });
  function renderCollection() {
    $('#launcher-collection-count').textContent=String(collection.size);
    $('#launcher-collection-count').classList.toggle('hidden',collection.size===0);
    const key=String(data?.project_id ?? location.pathname.match(/\/project\/(\d+)/)?.[1] ?? 'unknown')+':'+currentId;
    $('.actions [data-action="stash"]').textContent=collection.has(key)?'✓ 已加入 · 更新':'＋ 加入清单';
    const orbitStashTip=$('.launcher-menu [data-action="stash"] .orbit-tip');
    if(orbitStashTip)orbitStashTip.textContent=collection.has(key)?'已在清单 · 更新':'加入清单';
    const term=collectionQuery.trim().toLowerCase();
    const entries=term?[...collection].filter(([,item])=>`${item.title} ${item.method} ${item.path} ${item.project}`.toLowerCase().includes(term)):[...collection];
    const trashIcon='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m5 5v6m4-6v6"/></svg>';
    const listHtml=collection.size ? (entries.length ? entries.map(([key,item])=>{const confirming=pendingRemoveKey===key;return `<div class="collection-row"><span class="item-text" title="${escape(item.title)}&#10;${escape(item.project)} · ${escape(item.method)} ${escape(item.path)}">${escape(item.title)}<small>${escape(item.project)} · ${escape(item.method)} ${escape(item.path)}</small></span><button type="button" data-remove-key="${escape(key)}" class="${confirming?'confirming':''}" aria-label="移除 ${escape(item.title)}" title="${confirming?'再次点击确认删除':'移除'}">${confirming?'确认删除':trashIcon}</button></div>`;}).join(''):'<div class="empty">没有匹配的接口</div>'):'<div class="empty">暂无接口。点击「加入清单」，再切换接口继续添加。</div>';
    $('#launcher-collection-list').innerHTML=listHtml;
    shadow.querySelectorAll('[data-action="clear-collection"]').forEach(btn=>{btn.disabled=!collection.size;btn.classList.toggle('confirming',pendingClear);btn.textContent=pendingClear?'确认清空':'清空清单';});
    shadow.querySelectorAll('[data-action="batch-mock-collection"],[data-action="copy-openapi"]').forEach(btn=>{btn.disabled=!collection.size;});
  }
  function stashCurrent() {
    const project=String(data.project_id ?? location.pathname.match(/\/project\/(\d+)/)?.[1] ?? 'unknown');
    const key=project+':'+currentId;
    const existed=collection.get(key);
    if(!existed&&collection.size>=200){notify('清单最多保存 200 个接口，请先导出并清理');return;}
    let swagger;
    try {swagger=openapiDocument(data,currentId,()=>requestBodySection(data,true));} catch { /* 保留条目，导出时展示具体的转换错误。 */ }
    collection.set(key,{title:data.title || currentId,project,method:data.method,path:data.path,swagger,swaggerIssues:swaggerIssues(data)});
    const ms=mockStates.get(mockKey());
    const basepath=ms?.basepath || '';
    const projectName=ms?.projectName || '';
    const prefix=location.pathname.split('/project/')[0];
    const mockPath=rawYApiMockPath(data.path,basepath);
      const fullPath=projectInterfacePath(data.path,basepath);
    upsertBridgeRule({key,title:data.title || currentId,method:data.method,path:data.path,mockPath,fullPath:resolveFrontendMatchPath(fullPath,basepath,projectName),mockBaseUrl:`${location.origin}${prefix}/mock/${encodeURIComponent(project)}`});
    if(!ms||(ms.basepath===undefined&&!ms.projectName)){
      readProjectMeta(project,prefix).then(meta=>{
        const mPath=rawYApiMockPath(data.path,meta.basepath);
        const fPath=projectInterfacePath(data.path,meta.basepath);
        upsertBridgeRule({key,title:data.title || currentId,method:data.method,path:data.path,mockPath:mPath,fullPath:resolveFrontendMatchPath(fPath,meta.basepath,meta.name),mockBaseUrl:`${location.origin}${prefix}/mock/${encodeURIComponent(project)}`});
      }).catch(()=>{});
    }
    saveCollection();renderCollection();notify(existed?`「${data.title || currentId}」已在清单中，已更新最新快照`:`已将「${data.title || currentId}」加入接口清单`);
  }
  renderCollection();
  let copying=false;
  async function handleSwaggerAction(mode) {
    if(copying)return;
    syncRoute();
    copying=true;
    const buttons=[...shadow.querySelectorAll('[data-action="quick-copy"],[data-action="copy-openapi"],[data-action="quick-copy-current"],[data-action="copy-current-openapi"]')];
    buttons.forEach(button=>{button.disabled=true;});
    try {
      if(mode==='swagger'){await reviewCollectionSwagger();return;}
      if(!data && !await load()) { notify('接口加载失败，请打开预览查看原因');return; }
      if(mode==='stash'){stashCurrent();return;}
      await copyCurrentSwagger();
    } catch(error) {notify(error.message || '复制失败');}
    finally {copying=false;buttons.forEach(button=>{button.disabled=false;});}
  }
  function download(content, extension, mime, name = data?.title || currentId || '接口') {
    const url = URL.createObjectURL(new Blob([content],{type:mime}));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${String(name).replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_')}.${extension}`;
    document.body.append(link);link.click();link.remove();
    setTimeout(() => URL.revokeObjectURL(url),30000);
    notify(`已导出 ${extension.toUpperCase()}`);
  }
  function documentedResponseStatus(data) {
    const status=String(data.res_status_code ?? data.res_status ?? '');
    return /^[2-5]\d{2}$/.test(status)?status:'default';
  }

  function openapiDocument(data, interfaceId, fallbackRequestBody) {
    const components = {schemas:{}};
    const allowed = new Set(['title','type','format','description','default','example','enum','multipleOf','maximum','exclusiveMaximum','minimum','exclusiveMinimum','maxLength','minLength','pattern','maxItems','minItems','uniqueItems','maxProperties','minProperties','required','nullable','readOnly','writeOnly','deprecated','discriminator','xml','externalDocs']);
    function schema(node, root, prefix, depth = 0) {
      if (depth > 60) throw new Error('Schema 嵌套过深，无法导出');
      if (typeof node === 'boolean') return node ? {} : {not:{}};
      if (!node || typeof node !== 'object') return {};
      if (node.$ref) {
        const match = node.$ref.match(/^#\/(definitions|\$defs)\/([^/]+)$/);
        if (match) {
          const name = match[2].replace(/~1/g,'/').replace(/~0/g,'~');
          const target = root[match[1]]?.[name];
          if (!target) throw new Error(`Schema 引用不存在：${node.$ref}`);
          const key = prefix + '_' + Array.from(name).map(c => /[a-zA-Z0-9.-]/.test(c) ? c : '_' + c.codePointAt(0).toString(16) + '_').join('');
          if (!Object.hasOwn(components.schemas,key)) {components.schemas[key]={};components.schemas[key]=schema(target,root,prefix,depth+1);}
          const ref = {$ref:'#/components/schemas/' + key};
          return node.description ? {allOf:[ref],description:node.description} : ref;
        }
        // 不输出无法在独立文档中解析的引用。
        throw new Error(`暂不支持独立导出该引用：${node.$ref}`);
      }
      const out = {};
      for (const [key,value] of Object.entries(node)) if (allowed.has(key) || key.startsWith('x-')) out[key]=value;
      if (node.examples?.length && out.example === undefined) out.example=node.examples[0];
      if (Array.isArray(node.type)) {
        const types=node.type.filter(type=>type!=='null');
        if (node.type.includes('null')) out.nullable=true;
        if(types.length===1)out.type=types[0];
        else {delete out.type;out.anyOf=types.map(type=>({type}));}
      }
      if (out.type === 'null') {delete out.type;out.nullable=true;out.enum=[null];}
      if (node.properties) out.properties=Object.fromEntries(Object.entries(node.properties).map(([key,value])=>[key,schema(value,root,prefix,depth+1)]));
      if (!out.type && node.properties)out.type='object';
      if (node.items) {out.type='array';out.items=Array.isArray(node.items) ? {oneOf:node.items.map(item=>schema(item,root,prefix,depth+1))} : schema(node.items,root,prefix,depth+1);}
      if (out.type==='array'&&!out.items)out.items={};
      for(const key of ['allOf','oneOf','anyOf'])if(Array.isArray(node[key]))out[key]=node[key].map(child=>schema(child,root,prefix,depth+1));
      if(node.not)out.not=schema(node.not,root,prefix,depth+1);
      if(node.additionalProperties!==undefined)out.additionalProperties=typeof node.additionalProperties==='boolean' ? node.additionalProperties : schema(node.additionalProperties,root,prefix,depth+1);
      for(const key of ['exclusiveMinimum','exclusiveMaximum'])if(typeof node[key]==='number'){out[key]=true;out[key==='exclusiveMinimum'?'minimum':'maximum']=node[key];}
      if (!Array.isArray(out.required))delete out.required;
      return out;
    }
    function body(raw, flag, prefix) {
      let parsed=parse(raw);
      for(let i=0;i<2 && typeof parsed.value==='string';i++){const next=parse(parsed.value);if(next.raw!==undefined)break;parsed=next;}
      if(parsed.raw!==undefined)return {type:'string',example:parsed.raw};
      if(parsed.value==null)return null;
      const value=parsed.value;
      const definition=required(flag)||looksLikeSchema(value);
      const result=schema(definition?value:infer(value),value,prefix);
      if(!definition)result.example=value;
      return result;
    }
    function field(item) {
      const types=['string','integer','number','boolean','array','object'];
      const result={type:types.includes(item.type)?item.type:'string'};
      if(item.type==='file'){result.type='string';result.format='binary';}
      for(const key of ['format','enum','minimum','maximum','multipleOf','minLength','maxLength','pattern','minItems','maxItems','uniqueItems']) {
        if(item[key]!==undefined)result[key]=item[key];
      }
      if(result.type==='array')result.items=item.items?schema(item.items,item,'Parameter'):{};
      const description=item.desc || item.description;
      if(description)result.description=description;
      const raw=item.example ?? item.value ?? item.default;
      if(raw!==undefined && raw!=='') {const parsed=parse(raw);result.example=result.type==='string'?string(raw):parsed.raw===undefined?parsed.value:raw;}
      return result;
    }
    if(!data.path||!data.method)throw Error('接口缺少请求方法或路径');
    let path=String(data.path).replace(/:([a-zA-Z_][\w]*)/g,'{$1}');
    if(!path.startsWith('/'))path='/'+path;
    const method=String(data.method||'GET').toLowerCase();
    if(!['get','put','post','delete','options','head','patch','trace'].includes(method))throw new Error('OpenAPI 不支持该请求方法：'+method);
    const operation={summary:data.title || '未命名接口',operationId:'yapi_'+interfaceId,parameters:[],responses:{}};
    if(data.desc){const doc=new DOMParser().parseFromString(data.desc,'text/html');doc.querySelectorAll('script,style').forEach(el=>el.remove());operation.description=doc.body.textContent;}
    for(const [location,list] of [['path',data.req_params],['query',data.req_query],['header',data.req_headers]]){
      for(const item of Array.isArray(list)?list:[]){
        if(!item.name || (location==='header' && /^(content-type|accept|authorization)$/i.test(item.name)))continue;
        if(location==='path' && !path.includes('{'+item.name+'}'))continue;
        if(operation.parameters.some(param=>param.in===location && param.name.toLowerCase()===item.name.toLowerCase()))continue;
        operation.parameters.push({name:item.name,in:location,required:location==='path'||required(item.required),...(item.desc || item.description ? {description:item.desc || item.description}:{}),schema:field(item)});
      }
    }
    for(const match of path.matchAll(/\{([^}]+)\}/g))if(!operation.parameters.some(param=>param.in==='path'&&param.name===match[1]))operation.parameters.push({name:match[1],in:'path',required:true,schema:{type:'string'}});
    const authorization=(data.req_headers || []).find(item=>item.name?.toLowerCase()==='authorization');
    if(authorization){
      const description=authorization.desc || authorization.description || 'Authorization 请求头';
      components.securitySchemes={AuthorizationHeader:{type:'apiKey',in:'header',name:'Authorization',description}};
      operation.security=required(authorization.required)?[{AuthorizationHeader:[]}]:[{}, {AuthorizationHeader:[]}];
    }
    const contentType=(data.req_headers || []).find(item=>item.name?.toLowerCase()==='content-type')?.value;
    const type=String(data.req_body_type||'').toLowerCase();
    let requestSchema,mediaType=String(contentType || (type==='json' ? 'application/json' : 'text/plain')).split(';')[0].trim();
    if(['form','form-data','urlencoded'].includes(type)||(!data.req_body_other && data.req_body_form?.length)){
      const fields=data.req_body_form || [];
      requestSchema={type:'object',properties:Object.fromEntries(fields.filter(item=>item.name).map(item=>[item.name,field(item)]))};
      const names=fields.filter(item=>item.name&&required(item.required)).map(item=>item.name);
      if(names.length)requestSchema.required=names;
      mediaType=fields.some(item=>item.type==='file')||type==='form-data' ? 'multipart/form-data' : contentType ? mediaType : 'application/x-www-form-urlencoded';
    }else{
      requestSchema=body(data.req_body_other ?? data.req_body,data.req_body_is_json_schema,'Request');
      if(requestSchema&&!contentType&&requestSchema.type!=='string')mediaType='application/json';
      if(!requestSchema){const section=fallbackRequestBody?.();if(section?.rows?.length){requestSchema={type:'object',properties:Object.fromEntries(section.rows.map(row=>[row.name,field({...row,desc:row.description})]))};const names=section.rows.filter(row=>row.required).map(row=>row.name);if(names.length)requestSchema.required=names;mediaType='application/json';}}
    }
    if(requestSchema)operation.requestBody={
      ...(data.req_body_required!==undefined?{required:required(data.req_body_required)}:{}),
      content:{[mediaType]:{schema:requestSchema}}
    };
    const responseSchema=body(data.res_body,data.res_body_is_json_schema,'Response');
    // YApi 通常未提供 HTTP 状态码，使用 default 而不虚构 200。
    operation.responses[documentedResponseStatus(data)]={description:'接口返回数据',...(responseSchema ? {content:{[data.res_body_type==='json'||responseSchema.type!=='string'?'application/json':'text/plain']:{schema:responseSchema}}}: {})};
    const result={openapi:'3.0.3',info:{title:data.title || 'YApi 接口',version:'1.0.0'},paths:{[path]:{[method]:operation}}};
    if(Object.keys(components.schemas).length || components.securitySchemes)result.components=components;
    return result;
  }
  function validSwaggerSnapshot(document) {
    if(document?.openapi!=='3.0.3'||!document.paths||typeof document.paths!=='object')return;
    const paths=Object.entries(document.paths);
    if(paths.length!==1||!paths[0][0].startsWith('/')||!paths[0][1]||typeof paths[0][1]!=='object')return;
    const operations=Object.entries(paths[0][1]);
    if(operations.length!==1)return;
    const [method,operation]=operations[0];
    if(!/^(get|put|post|delete|options|head|patch|trace)$/.test(method)||!operation?.responses)return;
    return document;
  }

  function mergeCollectionSwagger(documents) {
    const paths=new Map();
    const schemas={};
    const securitySchemes={};
    for(const [index,{document,title}] of documents.entries()) {
      const namespace=`api_${index+1}_`;
      const rewritten=JSON.parse(JSON.stringify(document),(key,value)=>{
        if(key==='$ref'&&typeof value==='string'&&value.startsWith('#/components/schemas/')){
          return '#/components/schemas/'+namespace+value.slice('#/components/schemas/'.length);
        }
        return value;
      });
      const [[path,methods]]=Object.entries(rewritten.paths);
      const [[method,operation]]=Object.entries(methods);
      if(!paths.has(path))paths.set(path,{});
      const existing=paths.get(path);
      if(Object.hasOwn(existing,method))throw Error(`Swagger 路径冲突：${method.toUpperCase()} ${path}（${title}）。请移除重复接口后再复制。`);
      operation.operationId=namespace+(operation.operationId || method);
      if(Array.isArray(operation.security))operation.security=operation.security.map(requirement=>
        Object.fromEntries(Object.entries(requirement).map(([name,scopes])=>[namespace+name,scopes])));
      existing[method]=operation;
      for(const [name,schema] of Object.entries(rewritten.components?.schemas || {}))schemas[namespace+name]=schema;
      for(const [name,scheme] of Object.entries(rewritten.components?.securitySchemes || {}))securitySchemes[namespace+name]=scheme;
    }
    const result={openapi:'3.0.3',info:{title:'YApi 接口清单',version:'1.0.0'},paths:Object.fromEntries(paths)};
    if(Object.keys(schemas).length||Object.keys(securitySchemes).length)result.components={schemas,securitySchemes};
    return result;
  }

  function swaggerIssues(details) {
    const report=qualityReport('all',details);
    const issues=[...report.warnings];
    for(const group of report.missingGroups)issues.push(`${group.label}缺少说明：${group.names.join('、')}`);
    if(documentedResponseStatus(details)==='default')issues.push('接口数据未提供明确的 HTTP 状态码，Swagger 使用 default');
    return issues;
  }

  function withProjectPath(document, basepath, projectName = '') {
    const [[path,methods]]=Object.entries(document.paths);
    const resolved=resolveFrontendMatchPath(projectInterfacePath(path,basepath),basepath,projectName);
    return {...document,paths:{[resolved]:methods}};
  }

  function rawYApiMockPath(path,basepath) {
  const prefix=(basepath||'').replace(/^\/+|\/+$/g,'');
  const normalized=path.startsWith('/')?path:'/'+path;
  return prefix?`/${prefix}${normalized}`:normalized;
}

function projectInterfacePath(path,basepath) {
    const prefix=basepath.replace(/^\/+|\/+$/g,'');
    const normalized=path.startsWith('/')?path:'/'+path;
    return prefix&&normalized!==`/${prefix}`&&!normalized.startsWith(`/${prefix}/`)?`/${prefix}${normalized}`:normalized;
  }

  function resolveFrontendMatchPath(mockPath, basepath, projectName) {
    const prefix = String(basepath || '').replace(/^\/+|\/+$/g, '');
    const proj = String(projectName || '').trim();
    const normalized = mockPath.startsWith('/') ? mockPath : '/' + mockPath;
    if (!prefix && /^[a-zA-Z0-9_-]+$/.test(proj) && normalized !== `/${proj}` && !normalized.startsWith(`/${proj}/`)) {
      return `/${proj}${normalized}`;
    }
    return normalized;
  }

  async function readProjectMeta(project, prefix) {
    const projectInfo=await mockApi(`project/get?id=${encodeURIComponent(project)}`,undefined,false,prefix);
    if(!projectInfo||typeof projectInfo!=='object')throw Error('读取项目公共路径失败');
    const basepath=projectInfo.basepath ?? '';
    if(typeof basepath!=='string'||/[?#]/.test(basepath)||/^[a-z][a-z0-9+.-]*:/i.test(basepath))throw Error('项目公共路径格式无效');
    return { basepath, name: String(projectInfo.name || '') };
  }

  async function readProjectBasepath(project, prefix) {
    return (await readProjectMeta(project, prefix)).basepath;
  }

  function swaggerMarkdown(entries) {
    const cell=v=>{
      if(v==null||v==='')return '-';
      const t=string(v).trim();
      return t?t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\|/g,'\\|').replace(/[\r\n]+/g,' / '):'-';
    };
    const mdTable=(cols,rows)=>[cols.join(' | '),cols.map(()=>':---').join(' | '),...rows.map(r=>r.join(' | '))].map(r=>'| '+r+' |').join('\n');
    return entries.map(entry=>{
      const [path,ops]=Object.entries(entry.document.paths)[0];
      const op=Object.values(ops)[0];
      const schemas=entry.document.components?.schemas || {};
      const typeOf=s=>s.type==='array'?`${typeOf(s.items || {})}[]`:(s.type||(s.properties?'object':'未定义'));
      function walk(s,name,req,depth=0,refs=new Set()) {
        if(!s)return [];
        const ref=(s.$ref || s.allOf?.[0]?.$ref)?.split('/').at(-1);
        if(ref&&schemas[ref]&&!refs.has(ref))return walk({...schemas[ref],description:s.description||schemas[ref].description},name,req,depth,new Set([...refs,ref]));
        const child=s.items || s;
        const fields=Object.entries(child.properties || {});
        const rows=[];
        if(name!==null){
          const prefix=depth?'&nbsp;&nbsp;'.repeat(depth)+'└─ ':'';
          const info=[];
          if(s.example!==undefined)info.push(`示例: ${typeof s.example==='string'?s.example:JSON.stringify(s.example)}`);
          if(Array.isArray(s.enum))info.push(`枚举: ${s.enum.map(v=>JSON.stringify(v)).join('、')}`);
          rows.push([prefix+(fields.length?`**${cell(name)}**`:cell(name)),cell(typeOf(s)),req?'是':'否',cell(s.default),cell(s.description||s.title),cell(info.join('，'))]);
        }
        if(s.items&&!fields.length)rows.push(...walk(child,'数组项',false,name===null?depth:depth+1,refs));
        for(const [k,def] of fields)rows.push(...walk(def,k,child.required?.includes(k),name===null?depth:depth+1,refs));
        return rows;
      }
      const cols=['名称','类型','必须','默认值','说明','其他'];
      const out=[`## ${cell(entry.title)}`,[
        '### 基本信息',
        `- **接口路径**：\`${entry.endpoint}\``,
        `- **Mock 地址**：${entry.mockUrl?`\`${entry.mockUrl}\``:'-'}`,
        `- **备注**：${cell(op.description)}`
      ].join('\n'),'---','### 请求参数'];
      const headers=(op.parameters || []).filter(p=>p.in==='header');
      if(headers.length)out.push('#### Headers',mdTable(['名称','示例','必须','说明'],headers.map(h=>[cell(h.name),cell(h.schema?.example),h.required?'是':'否',cell(h.description)])));
      for(const [loc,label] of [['path','路径参数'],['query','Query 参数']]){
        const rows=(op.parameters || []).filter(p=>p.in===loc).flatMap(p=>walk({...p.schema,description:p.description||p.schema?.description},p.name,p.required));
        if(rows.length)out.push('#### '+label,mdTable(cols,rows));
      }
      for(const [mime,content] of Object.entries(op.requestBody?.content || {})){
        const s=content.schema;
        const rows=walk(s,s?.properties?null:'Body',op.requestBody.required);
        out.push(`#### Body (${mime})`,rows.length?mdTable(cols,rows):'未定义字段');
      }
      if(out.at(-1)==='### 请求参数')out.push('无请求参数');
      out.push('---','### 返回数据');
      let hasRes=false;
      for(const [,res] of Object.entries(op.responses || {})){
        for(const [,content] of Object.entries(res.content || {})){
          const s=content.schema;
          const rows=walk(s,s?.properties?null:'返回值',false);
          if(rows.length){out.push(mdTable(cols,rows));hasRes=true;}
        }
      }
      if(!hasRes)out.push('未定义返回结构');
      return out.join('\n\n');
    }).join('\n\n---\n\n');
  }

  async function copyCurrentSwagger() {
    const details=data;
    const id=currentId;
    const pathname=location.pathname;
    const project=details.project_id ?? pathname.match(/\/project\/(\d+)/)?.[1];
    if(!project)throw Error('当前接口缺少项目 ID');
    const document=openapiDocument(details,id,()=>requestBodySection(details,true));
    const meta=await readProjectMeta(project,pathname.split('/project/')[0]);
    if(location.pathname!==pathname||currentId!==id)throw Error('接口已切换，请重新复制');
    const resolved=withProjectPath(document,meta.basepath,meta.name);
    const fullPath=Object.keys(resolved.paths)[0];
    const title=details.title || id;
    const entry={title,endpoint:`${details.method} ${fullPath}`,document:resolved,mockUrl:`${location.origin}${pathname.split('/project/')[0]}/mock/${encodeURIComponent(project)}${rawYApiMockPath(details.path,meta.basepath)}`};
    await copy(swaggerMarkdown([entry]),`已复制「${title}」的 Markdown 文档`);
  }

  async function loadCollectionSwagger(entries, prefix) {
    const projects=new Map();
    const checked=[];
    for(let index=0;index<entries.length;index+=4) {
      const batch=await Promise.all(entries.slice(index,index+4).map(async ([key,item])=>{
        const title=item.title;
        try {
          const match=/^(\d+):(\d+)$/.exec(key);
          if(!match)throw Error('缺少有效的项目或接口 ID');
          const [,project,id]=match;
          if(!projects.has(project))projects.set(project,readProjectMeta(project,prefix));
          const meta=await projects.get(project);
          let document=item.swagger;
          let issues=item.swaggerIssues;
          if(!document||!issues) {
            const details=await fetchInterface(id,prefix,AbortSignal.timeout(20000));
            if(String(details.project_id)!==project||details.path!==item.path||details.method!==item.method) {
              throw Error('接口文档与清单快照不一致，请从接口详情更新清单');
            }
            document=openapiDocument(details,id);
            issues=swaggerIssues(details);
          }
          document=withProjectPath(document,meta.basepath,meta.name);
          const fullPath=Object.keys(document.paths)[0];
          const mockUrl=`${location.origin}${prefix}/mock/${encodeURIComponent(project)}${rawYApiMockPath(item.path,meta.basepath)}`;
          return {title,endpoint:`${item.method} ${fullPath}`,issues,document,mockUrl};
        }catch(error){return {title,endpoint:`${item.method} ${item.path}`,issues:[],error:error.message};}
      }));
      checked.push(...batch);
    }
    return checked;
  }

  let reviewedSwagger=null;
  async function reviewCollectionSwagger() {
    const entries=[...collection];
    if(!entries.length){notify('接口清单为空，请先加入接口');return;}
    reviewedSwagger=null;
    const dialog=$('#swagger-review');
    const results=$('#swagger-review-results');
    const copyButtons=dialog.querySelectorAll('footer button');
    for(const button of copyButtons)button.disabled=true;
    results.textContent='正在检查清单…';
    if(!dialog.open){lockPageScroll();dialog.showModal();}
    const checked=await loadCollectionSwagger(entries,location.pathname.split('/project/')[0]);
    const blocked=checked.filter(item=>item.error).length;
    const flagged=checked.filter(item=>item.error||item.issues.length);
    let mergeError='';
    if(!blocked) {
      try{reviewedSwagger={document:mergeCollectionSwagger(checked),checked};}
      catch(error){mergeError=error.message;}
    }
    results.innerHTML=`<p>共 ${checked.length} 个接口${blocked?` · ${blocked} 个无法导出`:''}${flagged.length?` · ${flagged.length} 个有文档提示`:' · 未发现文档缺失'}</p>${mergeError?`<p class="bm-err">${escape(mergeError)}</p>`:''}${flagged.length?`<div class="bm-list">${flagged.map(item=>
      `<details class="bm-item" ${item.error?'open':''}><summary><div class="bm-row"><span class="bm-ico ${item.error?'err':''}">${item.error?'✗':'!'}</span><div class="bm-main"><div class="bm-title">${escape(item.title)}</div><div class="bm-path">${escape(item.endpoint)}</div></div><span class="bm-tag ${item.error?'err':'warn'}">${item.error?'无法导出':`${item.issues.length} 项提示`}</span></div></summary><ul>${[item.error,...item.issues].filter(Boolean).map(issue=>`<li>${escape(issue)}</li>`).join('')}</ul></details>`
    ).join('')}</div>`:''}`;
    for(const button of copyButtons)button.disabled=!reviewedSwagger;
  }

  function xswitchOrigin(value) {
    const url=new URL(value.trim());
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error('请输入 HTTP 或 HTTPS 前端地址');
    return url.origin;
  }

  function buildXSwitchConfig(origin,mockRoot,entries,scene) {
    const rules=new Map();
    const regex=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    for(const {project,path,basepath,projectName} of entries) {
      if(!path||/[?#]/.test(path))throw Error(`接口路径无效：${path || '（空）'}`);
      const mockPath=rawYApiMockPath(path,basepath);
      const fullPath=projectInterfacePath(path,basepath);
      const matchPath=resolveFrontendMatchPath(fullPath,basepath,projectName);
      const splitParts=p=>p.split(/(:[a-zA-Z_][\w]*|\{[^/{}]+\})/g);
      const mParts=splitParts(matchPath);
      const tParts=splitParts(mockPath);
      let captures=0;
      const source='^'+regex(origin)+mParts.map((part,index)=>index%2?'([^/?#]+)':regex(part)).join('');
      const targetPath=tParts.map((part,index)=>index%2?`$${++captures}`:part.replace(/\$/g,()=> '$$')).join('');
      // XSwitch uses positional URL captures for path parameters and the original query.
      if(captures>8)throw Error(`接口路径参数过多：${matchPath}`);
      const target=`${mockRoot}/mock/${project}${targetPath}?${mockSceneParameter}=${encodeURIComponent(scene)}`;
      const existing=rules.get(source);
      if(existing&&existing.target!==target)throw Error(`XSwitch 路径冲突：${matchPath} 对应多个 Mock 项目`);
      rules.set(source,{target,captures});
    }
    const proxy=[...rules].sort((a,b)=>a[1].captures-b[1].captures).map(([source,{target,captures}])=>[
      source+'(?:\\?([^#]*))?$',
      target+'&$'+(captures+1)
    ]);
    return {proxy};
  }

  let settingsTab = 'bridge';
  function renderBridgeSettings() {
    const b = readBridge();
    $('#bridge-cfg-enabled').checked = b.enabled;
    const cfgScene = $('#bridge-cfg-scene');
    enhanceSelect(cfgScene, shadow);
    cfgScene.value = b.scene;
    cfgScene._csSync?.();
    $('#bridge-site-list').innerHTML = b.sites.length ? b.sites.map(site => `<span class="site-chip">${escape(site)}<button type="button" data-remove-site="${escape(site)}" aria-label="移除 ${escape(site)}">×</button></span>`).join('') : '<span class="muted" style="font-size:12px">暂未配置生效站点，添加后打开前端页即可使用</span>';
  }
  function switchSettingsTab(tab) {
    settingsTab = tab === 'xswitch' ? 'xswitch' : 'bridge';
    shadow.querySelectorAll('[data-settings-tab]').forEach(btn => btn.classList.toggle('active', btn.dataset.settingsTab === settingsTab));
    $('#settings-tab-bridge').classList.toggle('hidden', settingsTab !== 'bridge');
    $('#xswitch-form').classList.toggle('hidden', settingsTab !== 'xswitch');
    if (settingsTab === 'bridge') renderBridgeSettings();
  }
  function openXSwitchDialog(defaultScope='current', tab='xswitch') {
    const dialog=$('#xswitch-dialog');
    const option=$('#xswitch-scope').querySelector('[value="collection"]');
    option.disabled=!collection.size;
    option.textContent=`清单全部接口（${collection.size}）`;
    const scopeEl=$('#xswitch-scope'), sceneEl=$('#xswitch-scene');
    enhanceSelect(scopeEl,shadow);
    enhanceSelect(sceneEl,shadow);
    scopeEl.value=defaultScope==='collection'&&collection.size?'collection':'current';
    $('#xswitch-status').textContent='';
    if(data)sceneEl.value=mockStates.get(mockKey())?.scene || 'success';
    else sceneEl.value='success';
    scopeEl._csSync?.();
    sceneEl._csSync?.();
    try{$('#xswitch-origin').value=localStorage.getItem('yapi-reader:xswitch-origin') || '';}catch{}
    switchSettingsTab(tab);
    if(!dialog.open){lockPageScroll();dialog.showModal();}
  }
  $('#bridge-cfg-enabled').addEventListener('change', e => { const b = readBridge(); b.enabled = e.target.checked; writeBridge(b); });
  $('#bridge-cfg-scene').addEventListener('change', e => { const b = readBridge(); b.scene = e.target.value; writeBridge(b); });
  $('#bridge-site-add').addEventListener('click', () => {
    const input = $('#bridge-site-input');
    try {
      const origin = xswitchOrigin(input.value);
      const b = readBridge();
      if (!b.sites.includes(origin)) { b.sites.push(origin); writeBridge(b); }
      input.value = '';
      renderBridgeSettings();
    } catch (err) { notify(err.message); }
  });
  $('#bridge-site-list').addEventListener('click', e => {
    const site = e.target.closest('[data-remove-site]')?.dataset.removeSite;
    if (!site) return;
    const b = readBridge();
    b.sites = b.sites.filter(s => s !== site);
    writeBridge(b);
    renderBridgeSettings();
  });
  shadow.querySelectorAll('[data-settings-tab]').forEach(btn => btn.addEventListener('click', () => switchSettingsTab(btn.dataset.settingsTab)));

  async function xswitchEntries(scope,prefix) {
    let entries;
    if(scope==='collection') {
      entries=[...collection].map(([key,item])=>({project:item.project,path:item.path,title:item.title,key}));
    }else{
      const id=currentId;
      if(!id)throw Error('请打开一个接口详情页');
      const details=data || await fetchInterface(id,prefix,AbortSignal.timeout(20000));
      const project=String(details.project_id ?? location.pathname.match(/\/project\/(\d+)/)?.[1] ?? '');
      entries=[{project,path:details.path,title:details.title,key:`${project}:${id}`}];
    }
    if(!entries.length)throw Error('接口清单为空，请先加入接口');
    const projects=new Map();
    for(const entry of entries) {
      try {
        if(!/^\d+$/.test(entry.project)||!entry.key.startsWith(entry.project+':'))throw Error('缺少有效的项目 ID');
        if(!projects.has(entry.project))projects.set(entry.project,await readProjectMeta(entry.project,prefix));
        const meta=projects.get(entry.project);
        entry.basepath=meta.basepath;
        entry.projectName=meta.name;
      }catch(error){throw Error(`「${entry.title || entry.path}」：${error.message}`);}
    }
    return entries;
  }

  $('#xswitch-form').addEventListener('submit',async event=>{
    event.preventDefault();
    const submit=event.submitter || $('#xswitch-form').querySelector('[type="submit"]');
    if(submit.disabled)return;
    const status=$('#xswitch-status');
    const scope=$('#xswitch-scope').value;
    const scene=$('#xswitch-scene').value;
    const pathname=location.pathname;
    const prefix=pathname.split('/project/')[0];
    submit.disabled=true;
    status.textContent='正在生成配置…';
    try {
      const origin=xswitchOrigin($('#xswitch-origin').value);
      const entries=await xswitchEntries(scope,prefix);
      if(scope==='current'&&location.pathname!==pathname)throw Error('接口已切换，请重新生成');
      const config=buildXSwitchConfig(origin,location.origin+prefix,entries,scene);
      if(!$('#xswitch-dialog').open)return;
      if(await copy(JSON.stringify(config,null,2),`已复制 XSwitch 配置 · ${entries.length} 个接口`)){
        try{localStorage.setItem('yapi-reader:xswitch-origin',origin);}catch{}
        $('#xswitch-dialog').close();
      }else status.textContent='复制失败，请检查剪贴板权限。';
    }catch(error){status.textContent=error.message;}
    finally{submit.disabled=false;}
  });

  // Mock 配置按接口隔离，输入即时保存在内存中，保存到 YApi 后同步到本机。
  const mockStates = new Map();
  let mockRequest = null;
  const mockKey = () => `yapi-native-mock:${location.origin}:${data.project_id}:${currentId}`;
  function mockExample(raw, flag, generate = false) {
    let parsed=parse(raw);
    for(let i=0;i<2&&typeof parsed.value==='string';i++){const next=parse(parsed.value);if(next.raw!==undefined)break;parsed=next;}
    if(parsed.raw!==undefined)return parsed.raw;
    const root=parsed.value;
    let generatedNodes=0;
    function sample(node, seen=new Set(), depth=0, keyName='', itemIndex=0) {
      if(depth>15 || ++generatedNodes>3000)return null;
      if(!node || typeof node!=='object')return null;
      if(node.const!==undefined)return node.const;
      if(node.enum?.length)return node.enum[itemIndex % node.enum.length];
      if(!generate && node.example!==undefined)return node.example;
      if(!generate && node.default!==undefined)return node.default;
      if(node.$ref){if(seen.has(node.$ref))return null;const next=new Set(seen);next.add(node.$ref);const target=node.$ref.startsWith('#/')?node.$ref.slice(2).split('/').reduce((v,k)=>v?.[k.replace(/~1/g,'/').replace(/~0/g,'~')],root):null;return sample(target,next,depth+1,keyName,itemIndex);}
      if(node.oneOf || node.anyOf)return sample((node.oneOf || node.anyOf)[0],seen,depth+1,keyName,itemIndex);
      if(node.allOf)return Object.assign({},...node.allOf.map(s=>sample(s,seen,depth+1,keyName,itemIndex)));
      const type=Array.isArray(node.type)?node.type.find(t=>t!=='null'):node.type;
      if(type==='object'||node.properties)return Object.fromEntries(Object.entries(node.properties || {}).map(([k,v])=>[k,sample(v,seen,depth+1,k,itemIndex)]));
      if(type==='array') {
        const length=generate?Math.max(0,Math.min(10,node.maxItems ?? 3,Math.max(3,node.minItems ?? 0))):1;
        return Array.from({length},(_,i)=>sample(Array.isArray(node.items)?node.items[i] ?? node.items[0]:node.items,seen,depth+1,keyName,i));
      }
      const key=String(keyName || '');
      const desc=String(node.description || '');
      if(type==='integer'||type==='number') {
        if(!generate)return node.minimum ?? 1;
        const isDecimalKey=/(amount|price|money|fee|cost|rate|ratio|percent|score|weight|lat|lng|longitude|latitude)$/i.test(key);
        const isInt=type==='integer' || (!isDecimalKey && /(id|count|num|total|size|page|current|status|state|type|code|sort|order|index|level|age|rank|qty|quantity|seconds?|minutes?|hours?|days?)$/i.test(key));
        let min=Number.isFinite(node.minimum)?node.minimum:0;
        let max=Number.isFinite(node.maximum)?node.maximum:Math.max(100,min+100);
        if(typeof node.exclusiveMinimum==='number')min=node.exclusiveMinimum+1;
        else if(node.exclusiveMinimum===true)min+=1;
        if(typeof node.exclusiveMaximum==='number')max=node.exclusiveMaximum-1;
        else if(node.exclusiveMaximum===true)max-=1;
        if(isInt){min=Math.ceil(min);max=Math.floor(max);}
        if(max<min)return min;
        const clampNum=(v,intMode)=>{
          const clamped=Math.min(max,Math.max(min,v));
          return intMode?Math.round(clamped):Number(clamped.toFixed(2));
        };
        if(/^(pageNo|pageNum|current|pageIndex)$/i.test(key))return clampNum(1,true);
        if(/^(pageSize|size|limit)$/i.test(key))return clampNum(10,true);
        if(/^(total|totalCount|totalElements)$/i.test(key))return clampNum(12+Math.floor(Math.random()*75),true);
        if(/(status|state)$/i.test(key)){
          const dm=desc.match(/(?:^|[,，\s;；(（])(\d+)\s*[-:：=]/);
          return clampNum(dm?Number(dm[1]):1,true);
        }
        if(/(^id$|Id$)/.test(key))return clampNum(100001+itemIndex,true);
        if(/(amount|price|money|fee|cost)$/i.test(key))return clampNum(18+Math.random()*562,false);
        if(/(rate|ratio|percent)$/i.test(key))return max<=1?clampNum(0.15+Math.random()*0.83,false):clampNum(15+Math.random()*83,false);
        if(isInt){
          const lo=Math.max(min,5),hi=Math.max(lo,Math.min(max,120));
          return clampNum(lo+Math.floor(Math.random()*(hi-lo+1)),true);
        }
        const value=min+Math.random()*(max-min);
        return clampNum(value,false);
      }
      if(type==='boolean')return itemIndex%2===0;
      if(type==='null')return null;
      const now=new Date(Date.now()-itemIndex*47*60*1000);
      const pad=n=>String(n).padStart(2,'0');
      const localDate=`${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
      const localDateTime=`${localDate} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      let text='';
      if(node.format==='date-time'||/(time|at)$/i.test(key))text=localDateTime;
      else if(node.format==='date'||/date$/i.test(key))text=localDate;
      else if(node.format==='email'||/email/i.test(key))text=['zhangwei@example.com','lina@example.com','wangfang@example.com'][itemIndex%3];
      else if(node.format==='uri'||node.format==='url'||/(url|uri|link|img|image|avatar|icon|logo|pic|photo)$/i.test(key))text=`https://example.com/assets/demo-${itemIndex+1}.png`;
      else if(node.format==='uuid')text='123e4567-e89b-42d3-a456-426614174000';
      else if(/(phone|mobile|tel)$/i.test(key))text=['13812345601','13923456702','13634567803','15845678904'][itemIndex%4];
      else if(/ip$/i.test(key))text=`192.168.1.${101+itemIndex}`;
      else if(/(^id$|Id$)/.test(key))text=String(100001+itemIndex);
      else if(/(code|no|sn)$/i.test(key))text=`NO${now.getFullYear()}${String(1001+itemIndex)}`;
      else if(/province/i.test(key))text=['江苏省','浙江省','广东省'][itemIndex%3];
      else if(/city/i.test(key))text=['南京市','杭州市','深圳市'][itemIndex%3];
      else if(/(district|area|county)/i.test(key))text=['建邺区','西湖区','南山区'][itemIndex%3];
      else if(/(address|addr)/i.test(key))text=['江苏省南京市建邺区江东中路100号','浙江省杭州市西湖区文三路88号','广东省深圳市南山区科技园南区66号'][itemIndex%3];
      else if(/(store|shop|bar|netbar).*name$/i.test(key))text=['星辰电竞馆','极光云网吧','领航电竞中心','未来空间网咖'][itemIndex%4];
      else if(/(company|enterprise|corp|supplier|merchant|customer|tenant).*name$/i.test(key))text=['星辰科技有限公司','云帆信息技术有限公司','智联数字科技有限公司','领航网络科技有限公司'][itemIndex%4];
      else if(/(user|nick|real|creator|operator|owner|contact|author).*name$|^(creator|operator|author|owner|contact)$/i.test(key))text=['张伟','李娜','王芳','刘洋','陈静'][itemIndex%5];
      else if(/(remark|desc|description|note|memo)$/i.test(key))text=['正常运营中','系统自动生成测试备注','已核验无异常'][itemIndex%3];
      else {
        const cleanDesc=desc.replace(/[（(].*$/,'').replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g,'').slice(0,8);
        text=generate?(cleanDesc?`${cleanDesc}${itemIndex+1}`:`测试数据${itemIndex+1}`):'示例';
      }
      if(!node.format){const max=Math.max(0,node.maxLength ?? 100),min=Math.min(max,node.minLength ?? 0,1000);text=text.padEnd(min,'例').slice(0,max);}
      return text;
    }
    return JSON.stringify(required(flag)||looksLikeSchema(root)?sample(root):generate?sample(infer(root)):root ?? {},null,2);
  }
  function mockResponseBody(raw, scene) {
    let value;try{value=JSON.parse(raw);}catch{value=raw;}
    const object=value && typeof value==='object' && !Array.isArray(value);
    const envelope=object && ('resultData' in value || 'success' in value || 'returnCode' in value);
    const success=scene==='success';
    return JSON.stringify({
      ...(envelope?value:{}),
      message:success?'请求成功':scene==='business-error'?'模拟业务失败':'模拟服务器错误',
      resultData:success?(envelope?value.resultData ?? {}:value ?? {}):{},
      returnCode:success?'000000':scene==='business-error'?'100001':'500000',
      success,
      timestamp:String(envelope ? value.timestamp ?? Date.now() : Date.now())
    },null,2);
  }
  function buildMockStateFor(details,key) {
    const fields=list=>Object.fromEntries((list || []).filter(x=>x.name).map(x=>[x.name,x.value ?? x.example ?? x.default ?? '']));
    const type=String(details.req_body_type || '').toLowerCase();
    const state={basepath:'',projectLoaded:false,projectLoading:false,scene:'success',rules:'[]',scenes:{
      success:{status:200,delay:0,headers:{'Content-Type':'application/json; charset=utf-8'},body:mockResponseBody(mockExample(details.res_body,details.res_body_is_json_schema,true),'success')},
      'business-error':{status:200,delay:0,headers:{'Content-Type':'application/json; charset=utf-8'},body:mockResponseBody('{}','business-error')},
      'http-error':{status:500,delay:0,headers:{'Content-Type':'application/json; charset=utf-8'},body:mockResponseBody('{}','http-error')}},
      docPath:details.path,path:details.path,query:JSON.stringify(fields(details.req_query),null,2),headers:JSON.stringify(fields(details.req_headers),null,2),
      body:['form','form-data','urlencoded'].includes(type)?new URLSearchParams(fields(details.req_body_form)).toString():mockExample(details.req_body_other ?? details.req_body,details.req_body_is_json_schema),form:['form','urlencoded'].includes(type),output:'',busy:false};
    try{JSON.parse(state.scenes.success.body);}catch{state.scenes.success.body=JSON.stringify(state.scenes.success.body);}
    try{
      const saved=JSON.parse(localStorage.getItem(key)||'null');
      if(saved?.scenes) {
        const {scenes,rules,docPath,path,query,headers,body,form,verified}=saved;
        Object.assign(state,{scenes,rules,docPath:details.path,path:docPath===details.path&&typeof path==='string'?path:details.path,query,headers,body,form});
        state.published=mockConfigSnapshot(state);
        state.saveState=verified===false?'unverified':'saved';
        state.saveMessage=verified===false?'上次保存后，实际响应验证未通过。':'已恢复上次保存的本机配置。';
      }
    }catch{}
    if(!Object.hasOwn(state.scenes,state.scene))state.scene='success';
    return state;
  }
  function mockState() {
    const key=mockKey();
    if(!mockStates.has(key))mockStates.set(key,buildMockStateFor(data,key));
    const state=mockStates.get(key);
    if(state.docPath!==data.path){
      if(state.path===state.docPath)state.path=data.path;
      state.docPath=data.path;
    }
    return state;
  }
  function selectMockScene(state,scene) {
    if(state.scene===scene)return false;
    if(state.busy)mockRequest?.abort();
    state.scene=scene;
    if(state.outputKind==='response'){
      state.lastResult=null;
      state.output='';
    }
    return true;
  }

  function mockBase() {
    const prefix=location.pathname.split('/project/')[0];
    return `${location.origin}${prefix}/mock/${encodeURIComponent(data.project_id)}`;
  }
  const mockSceneParameter = '__yapi_reader_scene';
  const mockSceneLabels={success:'成功','business-error':'业务失败','http-error':'HTTP 失败'};

  function mockUrl(state) {
    if(!state.projectLoaded)throw Error('正在读取项目公共路径，请稍后重试');
    if(state.projectError)throw Error(state.projectError);
    const path=state.path.replace(/:([\w]+)|\{([^}]+)\}/g,(_,a,b)=>encodeURIComponent(a||b));
    if(!path.startsWith('/')||/[?#]/.test(path)||path.split('/').some(p=>p==='.'||p==='..'))throw Error('请填写有效接口路径，Query 在下方单独填写');
    const url=new URL(mockBase()+rawYApiMockPath(path,state.basepath||''));
    const query=JSON.parse(state.query);
    if(!query||typeof query!=='object'||Array.isArray(query))throw Error('Query 须为 JSON 对象');
    if(Object.hasOwn(query,mockSceneParameter))throw Error('请通过 Mock 场景按钮选择场景，Query 中不能填写场景保留参数');
    for(const [k,v]of Object.entries(query)){if(Array.isArray(v))v.forEach(x=>url.searchParams.append(k,String(x)));else url.searchParams.set(k,String(v));}
    if(state.scene!=='default')url.searchParams.set(mockSceneParameter,state.scene);
    return url.href;
  }
  async function mockApi(path, body, allowMissing = false, prefix = location.pathname.split('/project/')[0]) {
    // 高级 Mock 属于插件路由，项目等核心接口仍位于 /api 下。
    const apiPath=path.startsWith('advmock/')?`plugin/${path}`:path;
    const endpoint=`${prefix}/api/${apiPath}`;
    const response=await fetch(endpoint,{method:body?'POST':'GET',credentials:'same-origin',headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error(`YApi HTTP ${response.status}（${endpoint}），请检查登录、权限及高级 Mock 插件`);
    let result;try{result=await response.json();}catch{throw Error('YApi 返回非 JSON，请检查登录状态及高级 Mock 插件');}
    if(allowMissing && Number(result.errcode)===408 && result.errmsg==='mock脚本不存在')return null;
    if(Number(result.errcode)!==0)throw Error(result.errmsg || 'YApi 操作失败');
    return result.data;
  }
  function mockTransport(url,options={}) {
    const control=new AbortController();
    const timer=setTimeout(()=>control.abort('timeout'),options.timeout || 20000);
    const promise=fetch(url,{method:options.method || 'GET',headers:options.headers || {},body:options.body,credentials:'omit',signal:control.signal,redirect:'error'}).then(async r=>({status:r.status,text:await r.text(),headers:[...r.headers].map(([k,v])=>`${k}: ${v}`).join('\n')})).catch(e=>{if(control.signal.aborted)throw Error(control.signal.reason==='timeout'?'请求超时':'请求已取消');throw e;}).finally(()=>clearTimeout(timer));
    return {promise,abort:()=>control.abort('cancel')};
  }
  async function loadMockProject(s,key) {
    try{const project=await mockApi(`project/get?id=${encodeURIComponent(data.project_id)}`);s.basepath=project.basepath || '';s.projectName=project.name || '';s.projectError='';}
    catch(e){s.projectError='项目公共路径读取失败：'+e.message;}
    finally{s.projectLoaded=true;if(data&&mockKey()===key&&activeTab==='mock')renderMock();}
  }
  function mockConfigSnapshot(s) {
    const json=value=>{
      const parsed=parse(value);
      return parsed.raw===undefined?['json',parsed.value]:['raw',parsed.raw];
    };
    const stable=value=>JSON.stringify(value,(_key,item)=>
      item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.entries(item).sort(([a],[b])=>a.localeCompare(b))):item
    );
    return {
      scenes:Object.fromEntries(Object.entries(s.scenes).map(([name,scene])=>[
        name,stable([scene.status,scene.delay,s.headerDrafts?.[name] ?? scene.headers,json(scene.body)])
      ])),
      rules:stable(json(s.rules))
    };
  }

  function mockSaveStatus(s) {
    if(s.saving)return {state:'saving',label:'保存中',message:s.saveMessage,disabled:true};
    if(s.published) {
      const snapshot=mockConfigSnapshot(s);
      const changes=Object.keys(mockSceneLabels).filter(name=>snapshot.scenes[name]!==s.published.scenes[name]).map(name=>mockSceneLabels[name]+'响应');
      if(snapshot.rules!==s.published.rules)changes.push('参数规则');
      if(changes.length&&s.saveState!=='error')return {
        state:'dirty',label:'有未保存的更改',message:`${changes.join('、')}已修改，保存后才会更新 YApi。`
      };
    }
    if(s.saveState==='saved')return {state:'saved',label:'已保存',message:s.saveMessage,disabled:false};
    if(s.saveState==='unverified')return {state:'unverified',label:'已保存，验证未通过',message:s.saveMessage};
    if(s.saveState==='error')return {state:'error',label:'保存未完成',message:s.saveMessage};
    return {state:'new',label:'本地草稿',message:'保存后会在 YApi 发布三个场景和参数规则。'};
  }

  function mockRunFingerprint(s) {
    return JSON.stringify([s.scene,mockConfigSnapshot(s)]);
  }

  function mockSaveControls(s) {
    const status=mockSaveStatus(s);
    if(status.disabled)return status;
    if(s.busy)return {...status,disabled:true,message:'场景运行完成后可保存到 YApi。'};
    if(s.diagnosing)return {...status,disabled:true};
    return status;
  }

  function mockConfigChanged(s,before) {
    if(mockParamsKey(before)===mockParamsKey(mockConfigSnapshot(s)))return;
    if(s.saveState==='error'){s.saveState=s.published?'unverified':'new';s.saveMessage='配置已修改，请重新保存。';}
    if(s.outputKind==='verification'||(s.outputKind==='response'&&!s.busy)) {
      s.lastResult=null;
      s.outputKind=null;
      s.output='';
      $('#mock-result')?.remove();
    }
    const status=mockSaveControls(s);
    $('#mock-save-label').textContent=status.label;
    $('#mock-save-message').textContent=status.message;
    $('.mock-save-status').dataset.state=status.state;
    const saveBtn=$('[data-action="mock-save"]');
    saveBtn.disabled=!!status.disabled;
    saveBtn.classList.toggle('mock-primary',status.state!=='saved');
    saveBtn.classList.toggle('mock-secondary',status.state==='saved');
    saveBtn.textContent=status.state==='saved'?'重新保存':'保存到 YApi';
  }

  function renderMock() {
    const previous=shadow.activeElement;
    const focusKey=['mock','mockView','mockPart','mockScene','action'].find(key=>previous?.dataset[key]&&$('#sections').contains(previous));
    const selection=focusKey==='mock'&&previous.selectionStart!=null?[previous.selectionStart,previous.selectionEnd]:null;
    const s=mockState(), sceneKey=s.scene, scene=s.scenes[sceneKey];
    s.view ||= 'response';s.requestPart ||= ['GET','HEAD'].includes(String(data.method).toUpperCase())?'query':'body';
    if(!s.projectLoading){s.projectLoading=true;loadMockProject(s,mockKey());}
    const method=String(data.method || 'GET').toUpperCase();
    const field=(label,key,value,multi=false)=>`<label class="mock-field"><span class="mock-field-label">${label}${multi?'<span class="mock-kicker">'+(key==='body'&&s.form?'FORM':'JSON')+'</span>':''}</span>${multi?`<textarea data-mock="${key}" aria-label="${label}" spellcheck="false">${escape(value)}</textarea>`:`<input data-mock="${key}" aria-label="${label}" ${key==='status'?`type="number" min="200" max="599"`:key==='delay'?'type="number" min="0" max="60000"':''} value="${escape(value)}">`}</label>`;
    let url='正在读取项目配置…';try{url=mockUrl(s);}catch(e){url=e.message;}
    const {state:saveState,label:saveLabel,message,disabled:saveDisabled}=mockSaveControls(s);
    const saveButton=`<button data-action="mock-save" class="${saveState==='saved'&&!s.saving?'mock-secondary':'mock-primary'}" aria-describedby="mock-save-message" ${saveDisabled?'disabled':''}>${s.saving?'正在保存…':saveState==='saved'?'重新保存':'保存到 YApi'}</button>`;
    const runButton=s.busy?button('mock-cancel','取消'):`<button data-action="mock-run" class="mock-secondary" ${s.saving||s.diagnosing?'disabled':''}>发送请求</button>`;
    const sceneLabel=mockSceneLabels[s.scene];
    const requestField={path:['请求路径','path',s.path,false],query:['Query 参数','query',s.query,true],headers:['请求头','headers',s.headers,true],body:['请求 Body','body',s.body,true]}[s.requestPart];
    const result=s.outputKind==='response'?s.lastResult:null;
    const resultKey=s.outputKind || 'response';
    const resultCollapsed=s.collapsedResults?.has(resultKey);
    const resultTitle={diagnostic:'配置诊断',verification:'保存验证',response:'响应结果'}[resultKey];
    const resultHtml=`<section id="mock-result" class="mock-result" aria-label="请求结果"><div class="mock-result-head"><h2><button type="button" class="mock-result-toggle" data-action="mock-toggle-result" aria-expanded="${!resultCollapsed}" aria-controls="mock-result-body">${resultTitle}</button></h2><div class="mock-result-meta">${s.busy?'<span role="status">请求中…</span>':result?`<span>本地 · ${escape(sceneLabel)}</span><span class="mock-http" data-error="${result.status>=400}">HTTP ${escape(result.status)}</span><span>${escape(result.duration)} ms</span>`:''}${s.output&&!s.busy?button('mock-copy-result','复制结果'):''}</div></div><div id="mock-result-body" ${resultCollapsed?'hidden':''}>${s.busy?'<div class="mock-result-empty" role="status"><strong>正在运行本地场景</strong><span>可点击「取消」停止等待</span></div>':s.output?`<pre id="mock-output">${escape(result?result.text:s.output)}</pre>${result?`<details class="mock-details"><summary>响应头</summary><pre>${escape(result.headers)}</pre></details>`:''}`:'<div class="mock-result-empty"><span>运行场景后显示响应</span></div>'}</div></section>`;
    let pane;
    if(s.view==='request')pane=`<div class="mock-pane"><div class="mock-section-head"><h2>请求参数</h2>${runButton}</div><div class="mock-request-tabs" role="group" aria-label="请求参数类型">${[['body','Body'],['query','Query'],['headers','Headers'],['path','路径']].map(([key,label])=>`<button data-mock-part="${key}" aria-pressed="${s.requestPart===key}" class="${s.requestPart===key?'selected':''}">${label}</button>`).join('')}</div>${field(...requestField)}${s.requestPart==='path'&&s.path!==data.path?'<div class="mock-button-group">'+button('mock-reset-path','恢复文档路径')+'</div>':''}${s.requestPart==='body'&&['GET','HEAD'].includes(method)?'<p class="mock-tip">当前方法不发送 Body，请通过 Query 传参。</p>':''}<div class="mock-section-head"><p class="mock-tip">${s.form?'表单使用 URL 编码内容。':'Query 和 Headers 使用 JSON 对象。'} 用于复制 cURL 和服务器诊断。</p></div></div>`;
    else if(s.view==='response')pane=`<div class="mock-pane"><div class="mock-section-head"><h2>${sceneKey==='success'?'成功':sceneLabel}响应</h2><span class="mock-kicker">${sceneKey==='success'?'同时用于规则未命中时的默认响应':'场景固定响应'}</span></div><div class="mock-grid">${field('HTTP 状态码','status',scene.status)}${field('响应延迟 / ms','delay',scene.delay)}</div>${field('响应内容','responseBody',scene.body,true)}<div class="mock-button-group"><button data-action="mock-format">恢复默认返回</button>${sceneKey==='success'?button('mock-generate','生成新的业务示例'):''}</div><details class="mock-details"><summary>自定义响应头</summary>${field('响应头','responseHeaders',s.headerDrafts?.[sceneKey] ?? JSON.stringify(scene.headers,null,2),true)}</details></div>`;
    else pane=`<div class="mock-pane"><div class="mock-section-head"><h2>按参数选择响应</h2><span class="mock-kicker">QUERY / BODY</span></div><p class="mock-tip">匹配请求参数后返回指定场景。规则可指向任一场景。带场景参数时优先使用指定场景。</p>${field('匹配规则','rules',s.rules || '[]',true)}<details class="mock-details"><summary>规则示例与匹配说明</summary><pre class="mock-inline-code">${escape(JSON.stringify([{when:{nodeIds:[1]},scene:'success'},{when:{nodeIds:[2]},scene:'business-error'}],null,2))}</pre><p>when 填写参数条件，scene 可选 success、business-error、http-error。支持基础值及其数组，优先匹配条件更多的规则；数组顺序与长度须一致。保存后生效。</p></details></div>`;
    $('#sections').innerHTML=`<article class="mock-editor"><div class="mock-scenes" role="group" aria-label="Mock 场景"><span class="mock-scene-label">场景</span>${Object.entries(mockSceneLabels).map(([value,label])=>`<button data-mock-scene="${value}" ${s.busy?'disabled':''} aria-pressed="${s.scene===value}"><span class="mock-dot" data-kind="${value}"></span>${label}</button>`).join('')}</div><section class="mock-address" aria-label="Mock 地址"><div class="mock-address-line"><span class="method">${escape(method)}</span><code id="mock-url">${escape(url)}</code></div><div class="mock-address-tools"><div class="mock-button-group">${s.projectError?button('mock-retry','重试连接'):''}<button data-action="mock-copy" aria-label="复制 Mock 地址">复制地址</button><button data-action="mock-curl" aria-label="复制 cURL">复制 cURL</button></div></div></section><section class="mock-workspace"><nav class="mock-nav" aria-label="Mock 调试功能">${[['response','响应配置'],['rules','参数规则'],['request','请求调试']].map(([key,label])=>`<button data-mock-view="${key}" aria-pressed="${s.view===key}" class="${s.view===key?'selected':''}">${label}</button>`).join('')}</nav>${pane}</section><div class="mock-savebar"><div><div class="mock-save-status" data-state="${saveState}"><span class="mock-dot"></span><span id="mock-save-label">${saveLabel}</span></div><p id="mock-save-message" role="status">${escape(message)}</p></div><div class="mock-button-group"><button data-action="mock-diagnose" class="mock-link" title="查看 YApi 实际响应。未命中固定期望时可能返回随机示例。" ${s.diagnosing?'disabled':''}>${s.diagnosing?'诊断中…':'诊断'}</button>${saveButton}</div></div>${s.view==='request'||s.outputKind?resultHtml:''}</article>`;
    if(s.saving)for(const field of $('#sections').querySelectorAll('[data-mock], [data-action="mock-format"], [data-action="mock-generate"], [data-action="mock-reset-path"], [data-action="mock-diagnose"]'))field.disabled=true;
    if(focusKey) {
      const next=[...$('#sections').querySelectorAll('button,input,textarea')].find(element=>element.dataset[focusKey]===previous.dataset[focusKey]);
      if(next&&!next.disabled) {
        next.focus({preventScroll:true});
        if(selection)next.setSelectionRange(...selection);
      }
    }
  }
  shadow.addEventListener('input',event=>{
    const key=event.target.dataset?.mock;if(!key||!data)return;
    const s=mockState(), value=event.target.value, sceneKey=s.scene;
    const before=['status','delay','responseBody','responseHeaders','rules'].includes(key)?mockConfigSnapshot(s):null;
    if(key==='status'||key==='delay')s.scenes[sceneKey][key]=Number(value);
    else if(key==='responseBody')s.scenes[sceneKey].body=value;
    else if(key==='responseHeaders'){s.headerDrafts ??={};s.headerDrafts[sceneKey]=value;try{s.scenes[sceneKey].headers=JSON.parse(value);delete s.headerDrafts[sceneKey];}catch{}}
    else s[key]=value;
    if(before)mockConfigChanged(s,before);
    if(['scene','path','query'].includes(key)){try{$('#mock-url').textContent=mockUrl(s);}catch(e){$('#mock-url').textContent=e.message;}}
  });
  shadow.addEventListener('change',event=>{if(event.target.dataset?.mock==='scene')renderMock();});
  function mockVerificationRequest(s) {
    const method=String(data.method || 'GET').toUpperCase();
    const headers=JSON.parse(s.headers);
    if(!headers||typeof headers!=='object'||Array.isArray(headers)||Object.values(headers).some(v=>typeof v!=='string'))throw Error('请求头须为字符串值的 JSON 对象');
    if(!Object.keys(headers).some(k=>k.toLowerCase()==='content-type'))headers['Content-Type']=s.form?'application/x-www-form-urlencoded':'application/json';
    const options={method,headers,body:['GET','HEAD'].includes(method)?undefined:s.body,timeout:75000};
    if(Object.hasOwn(mockBodyParams(options) ?? {},mockSceneParameter))throw Error('请通过 Mock 场景按钮选择场景，Body 中不能填写场景保留参数');
    return options;
  }
  async function mockCheckConfiguration(interfaceId) {
    const list=await mockApi(`advmock/case/list?interface_id=${encodeURIComponent(interfaceId)}`);
    if(!Array.isArray(list))throw Error('高级 Mock 期望列表不兼容');
    const config=await mockApi(`advmock/get?interface_id=${encodeURIComponent(interfaceId)}`,undefined,true);
    const names=['success','business-error','http-error'];
    const matched=names.map(name=>({name,item:list.find(item=>item.name===`[YApi Reader] ${name}`&&item.params?.__yapi_reader_scene===name)}));
    const defaultCase=list.find(item=>item.name==='[YApi Reader] default'&&item.case_enable!==false&&!Object.keys(item.params || {}).length);
    const broad=list.filter(item=>item!==defaultCase&&item.case_enable!==false&&!item.ip_enable&&Object.keys(item.params || {}).length===0);
    const lines=[`原生默认成功期望：${defaultCase?'已启用':'不存在或未启用'}`,`接口自定义脚本：${config?.enable?'已启用（Safeify 权限异常时需检查）':'已停用或不存在'}`,
      ...matched.map(({name,item})=>`${name} 期望：${item?item.case_enable===false?'已禁用':'已保存':'不存在'}`),
      ...(broad.length?[`其他无条件期望：${broad.map(item=>item.name || item._id).join('、')}`]:[])];
    return {list,config,matched,broad,lines};
  }
  function mockRuleMatch(actual, expected, depth = 0) {
    if(depth>30)return false;
    if(expected===null||typeof expected!=='object')return actual===expected;
    if(actual===null||typeof actual!=='object')return false;
    if(Array.isArray(expected)) {
      if(!Array.isArray(actual)||actual.length!==expected.length)return false;
    } else if(Array.isArray(actual))return false;
    return Object.keys(expected).every(key=>Object.hasOwn(actual,key)&&mockRuleMatch(actual[key],expected[key],depth+1));
  }
  function mockFormParams(entries) {
    return Object.fromEntries([...new Set(entries.keys())].map(key=>{
      const values=entries.getAll(key);
      return [key,values.length===1 ? values[0] : values];
    }));
  }

  function mockBodyParams(options) {
    const type=(Object.entries(options.headers).find(([name])=>name.toLowerCase()==='content-type')?.[1] || '').toLowerCase();
    if(type.includes('application/x-www-form-urlencoded'))return mockFormParams(new URLSearchParams(options.body));
    if(type.includes('json') && options.body) {
      try {return JSON.parse(options.body);} catch {return null;}
    }
    return null;
  }

  function mockExpectedScene(url, options, rules) {
    const query=mockFormParams(new URL(url).searchParams);
    const requested=query[mockSceneParameter];
    if(['success','business-error','http-error'].includes(requested))return requested;
    const params={...query,...mockBodyParams(options)};
    return [...rules].sort((a,b)=>Object.keys(b.when).length-Object.keys(a.when).length).find(rule=>Object.keys(rule.when).every(key=>Object.hasOwn(params,key)&&mockNativeEqual(params[key],rule.when[key])))?.scene || 'success';
  }

  function mockRuleProbes(url, options, rules) {
    const keys=new Set(rules.flatMap(rule=>Object.keys(rule.when)));
    const base=new URL(url);
    for(const key of keys)base.searchParams.delete(key);
    const body=mockBodyParams(options);
    const json=body && typeof body==='object' && !Array.isArray(body) &&
      Object.entries(options.headers).some(([name,value])=>name.toLowerCase()==='content-type'&&value.toLowerCase().includes('json'));
    const otherBody=Object.fromEntries(Object.entries(body || {}).filter(([key])=>!keys.has(key)));
    return rules.map((rule,index)=>{
      const target=new URL(base);
      let request=options;
      if(json)request={...options,body:JSON.stringify({...otherBody,...rule.when})};
      else{
        const form=body ? new URLSearchParams(options.body) : null;
        if(form)for(const key of keys)form.delete(key);
        for(const [key,value] of Object.entries(rule.when)){
          for(const item of Array.isArray(value)?value:[value])(form || target.searchParams).append(key,String(item));
        }
        if(form)request={...options,body:form.toString()};
      }
      const label=`业务规则 ${index+1}`;
      const scene=rule.scene;
      if(mockExpectedScene(target,request,rules)!==scene)throw Error(`${label}无法用当前请求格式验证，请检查数组、空值和规则条件`);
      return {label,url:target.href,options:request,scene};
    });
  }

  function mockResponseHeaders(entries) {
    return Object.fromEntries(entries.map(([name,value])=>[name.toLowerCase(),String(value).trim()]));
  }

  function mockRouteError(value) {
    if(Number(value?.errcode)===404&&/不存在的\s*api/i.test(value?.errmsg || ''))return value.errmsg;
    return '';
  }

  async function mockVerifyResponse(url,options,scene,expected) {
    const started=performance.now();
    const result=await mockTransport(url,options).promise;
    const duration=performance.now()-started;
    let value;try{value=JSON.parse(result.text);}catch{throw Error(`${scene} 返回非 JSON（HTTP ${result.status}）`);}
    const errors=[];
    const routeError=mockRouteError(value);
    if(routeError)return {result,errors:[`YApi 未匹配接口（HTTP ${result.status}，errcode 404）。${routeError}`]};
    if(result.status!==expected.status)errors.push(`HTTP 状态应为 ${expected.status}，实际 ${result.status}`);
    const fixed=JSON.parse(expected.body);
    if(!mockRuleMatch(value,fixed)||!mockRuleMatch(fixed,value))errors.push('实际响应与当前场景保存的固定数据不一致');
    const actual=mockResponseHeaders(result.headers.split('\n').filter(Boolean).map(line=>{
      const colon=line.indexOf(':');
      return [line.slice(0,colon),line.slice(colon+1)];
    }));
    for(const [name,value] of Object.entries(mockResponseHeaders(Object.entries(expected.headers)))) {
      if(name==='set-cookie')continue; // Fetch 不向脚本暴露 Set-Cookie。
      if(actual[name]!==value)errors.push(`响应头 ${name} 与配置不一致`);
    }
    if(duration+50<expected.delay)errors.push(`实际耗时 ${Math.round(duration)}ms 低于配置延迟 ${expected.delay}ms`);
    return {result,errors};
  }
  async function mockDiagnose(s,key,interfaceId) {
    if(s.diagnosing||s.saving||s.busy)return;s.diagnosing=true;s.outputKind='diagnostic';s.output='';renderMock();
    const lines=[];
    let requests, requestError;
    try {
      const options=mockVerificationRequest(s);
      requests=['default',s.scene].map(scene=>({scene,url:mockUrl({...s,scene}),options}));
    }catch(error){requestError=error;}
    try {
      const state=await mockCheckConfiguration(interfaceId);
      lines.push(...state.lines,'未命中固定期望时，YApi 可能返回随机示例。');
      if(requestError)throw requestError;
      for(const {scene,url,options} of requests) {
        const result=await mockTransport(url,options).promise;
        const parsed=parse(result.text);
        lines.push(`\n${scene==='default'?'无场景参数':mockSceneLabels[scene]} · HTTP ${result.status}\n${options.method} ${url}\n${mockRouteError(parsed.value)?'YApi 未匹配接口（errcode 404）\n':''}${parsed.raw ?? JSON.stringify(parsed.value,null,2)}`);
      }
    }catch(e){lines.push('诊断失败：'+e.message);}
    finally{s.output=lines.join('\n');s.diagnosing=false;if(data&&mockKey()===key&&activeTab==='mock')renderMock();}
  }

  function mockRules(raw) {
    const rules=JSON.parse(raw || '[]');
    if(!Array.isArray(rules)||rules.length>50)throw Error('业务参数规则须为数组，最多 50 条');
    for(const rule of rules) {
      if(!rule||!['success','business-error','http-error'].includes(rule.scene))throw Error('规则 scene 须为 success、business-error 或 http-error');
      if(!rule.when||typeof rule.when!=='object'||Array.isArray(rule.when)||!Object.keys(rule.when).length)throw Error('规则 when 须为非空参数对象');
      if(Object.hasOwn(rule.when,'__yapi_reader_scene'))throw Error('业务规则中不能使用保留场景参数 __yapi_reader_scene');
      const simple=value=>value===null||['string','number','boolean'].includes(typeof value)||Array.isArray(value)&&value.every(item=>item===null||['string','number','boolean'].includes(typeof item));
      if(!Object.values(rule.when).every(simple))throw Error('原生期望规则仅支持基础值及基础值数组，暂不支持嵌套对象');
    }
    for(let i=0;i<rules.length;i++)for(let j=i+1;j<rules.length;j++){const a=rules[i],b=rules[j];if(a.scene!==b.scene&&Object.keys(a.when).length===Object.keys(b.when).length&&!Object.keys(a.when).some(key=>Object.hasOwn(b.when,key)&&!mockNativeEqual(a.when[key],b.when[key])))throw Error('存在同等优先级且可能同时匹配的不同场景规则，请增加区分参数');}
    return rules;
  }

  function mockNativeEqual(actual, expected) {
    if(Array.isArray(expected))return Array.isArray(actual)&&actual.length===expected.length&&expected.every((value,index)=>mockNativeEqual(actual[index],value));
    // YApi 原生期望对基础值采用宽松比较，Query 的字符串可匹配 JSON 数值。
    return actual == expected;
  }
  function mockExpectationPlan(s) {
    const rules=mockRules(s.rules);
    const names=['success','business-error','http-error'];
    const plan=[{name:'[YApi Reader] default',params:{},scene:'success'},...names.map(scene=>({name:`[YApi Reader] ${scene}`,params:{__yapi_reader_scene:scene},scene}))];
    const unique=new Map(plan.map(item=>[mockParamsKey(item.params),item]));
    for(const rule of [...rules].sort((a,b)=>Object.keys(b.when).length-Object.keys(a.when).length)) {
      const key=mockParamsKey(rule.when);
      if(!unique.has(key))unique.set(key,{name:`[YApi Reader] rule:${unique.size}`,params:rule.when,scene:rule.scene});
      for(const scene of names) {
        const params={...rule.when,__yapi_reader_scene:scene}, overrideKey=mockParamsKey(params);
        if(!unique.has(overrideKey))unique.set(overrideKey,{name:`[YApi Reader] override:${unique.size}`,params,scene});
      }
    }
    return [...unique.values()].sort((a,b)=>Object.keys(a.params).length-Object.keys(b.params).length);
  }
  function mockParamsKey(params) {
    return JSON.stringify(Object.fromEntries(Object.keys(params || {}).sort().map(key=>[key,params[key]])));
  }
  function mockExpectationMatches(actual,payload) {
    if(!actual||actual.name!==payload.name||actual.case_enable===false||actual.ip_enable)return false;
    const headers=list=>mockParamsKey(mockResponseHeaders((Array.isArray(list)?list:[]).map(({name,value})=>[name,value])));
    const actualBody=parse(actual.res_body),expectedBody=parse(payload.res_body);
    return mockParamsKey(actual.params)===mockParamsKey(payload.params)&&Number(actual.code)===payload.code&&
      Number(actual.delay ?? 0)===payload.delay&&headers(actual.headers)===headers(payload.headers)&&
      actualBody.raw===expectedBody.raw&&mockRuleMatch(actualBody.value,expectedBody.value)&&mockRuleMatch(expectedBody.value,actualBody.value);
  }

  function storeMockConfiguration(s,key,verified) {
    try {localStorage.setItem(key,JSON.stringify({scenes:s.scenes,rules:s.rules,docPath:s.docPath ?? data.path,path:s.path,query:s.query,headers:s.headers,body:s.body,form:s.form,verified}));}
    catch {s.saveMessage+=' 本机配置保存失败。';}
  }

  async function saveMockScenes(s,key,interfaceId,projectId) {
    if(mockSaveStatus(s).disabled)return;
    const controls=mockSaveControls(s);
    if(controls.disabled){notify(controls.message);return;}
    s.saving=true;s.outputKind='verification';s.output='';s.saveMessage='正在写入服务器期望…';renderMock();
    let savedCount=0, configurationWritten=false, configurationConfirmed=false;
    try {
      const rules=mockRules(s.rules), plan=mockExpectationPlan(s);
      const verifyOptions=mockVerificationRequest(s);
      const verifyUrls=['default','success','business-error','http-error'].map(scene=>{
        const url=mockUrl({...s,scene});
        return {label:scene==='default'?'无场景参数':mockSceneLabels[scene],url,options:verifyOptions,scene:scene==='default'?mockExpectedScene(url,verifyOptions,rules):scene};
      });
      if(rules.length)verifyUrls.push(...mockRuleProbes(verifyUrls[0].url,verifyOptions,rules));
      for(const [name,scene]of Object.entries(s.scenes)) {
        if(s.headerDrafts?.[name]!==undefined)throw Error(`${name} 响应头 JSON 格式错误`);
        if(!Number.isInteger(scene.status)||scene.status<200||scene.status>599)throw Error('HTTP 状态码须为 200–599');
        if(!Number.isInteger(scene.delay)||scene.delay<0||scene.delay>60000)throw Error('延迟须为 0–60000 毫秒');
        JSON.parse(scene.body);
        if(!scene.headers||typeof scene.headers!=='object'||Array.isArray(scene.headers))throw Error('响应头须为 JSON 对象');
        for(const [header,value]of Object.entries(scene.headers))if(typeof value!=='string'||/[\r\n]/.test(header+value))throw Error('响应头格式错误');
      }
      let list=await mockApi(`advmock/case/list?interface_id=${encodeURIComponent(interfaceId)}`);
      if(!Array.isArray(list))throw Error('高级 Mock 期望列表格式不兼容');
      const previous=await mockApi(`advmock/get?interface_id=${encodeURIComponent(interfaceId)}`,undefined,true);
      const owned=item=>String(item.name || '').startsWith('[YApi Reader] ');
      const expectedDefault=list.find(item=>item.name==='[YApi Reader] default'&&!Object.keys(item.params || {}).length);
      // 部分 YApi 版本保存空过滤条件时会把第一条期望判为重复。
      // 仅迁移本工具自己的第一条期望为默认项，随后重建其原场景；不覆盖其他人的期望。
      const defaultTarget=expectedDefault || (list[0]&&owned(list[0])?list[0]:null);
      if(!expectedDefault&&list.length&&!defaultTarget)throw Error('当前 YApi 的默认期望创建可能与已有期望冲突，请在高级 Mock 中确认现有期望；本工具不会覆盖其他人的配置。带场景参数的地址仍可直接使用');
      for(const item of plan) {
        const conflict=list.find(entry=>!owned(entry)&&mockParamsKey(entry.params)===mockParamsKey(item.params));
        if(conflict)throw Error(`过滤条件与其他期望「${conflict.name || conflict._id}」相同，请先在高级 Mock 中检查`);
      }
      const wantedIds=new Set();
      for(const item of plan) {
        const isDefault=Object.keys(item.params).length===0;
        const existing=isDefault?defaultTarget:list.find(entry=>owned(entry)&&mockParamsKey(entry.params)===mockParamsKey(item.params));
        const scene=s.scenes[item.scene];
        const payload={...(existing?{id:existing._id}:{}),interface_id:Number(interfaceId),project_id:Number(projectId),name:item.name,params:item.params,ip_enable:false,code:scene.status,delay:scene.delay,headers:Object.entries(scene.headers).map(([name,value])=>({name,value})),res_body:scene.body};
        if(existing?._id&&mockExpectationMatches(existing,payload)){
          wantedIds.add(String(existing._id));
          continue;
        }
        const saved=await mockApi('advmock/case/save',payload);
        savedCount++;
        let id=existing?._id || saved?._id;
        if(!id){const refreshed=await mockApi(`advmock/case/list?interface_id=${encodeURIComponent(interfaceId)}`);id=refreshed.find(entry=>entry.name===item.name&&mockParamsKey(entry.params)===mockParamsKey(item.params))?._id;}
        if(!id)throw Error(`无法确认期望「${item.name}」的保存结果`);
        if(existing?.case_enable===false)await mockApi('advmock/case/hide',{id,enable:true});
        wantedIds.add(String(id));
        list=list.filter(entry=>String(entry._id)!==String(id));
        list.push({...payload,_id:id,case_enable:true});
        s.saveMessage=`已写入 ${savedCount}/${plan.length} 条原生期望`;
      }
      for(const item of list)if(owned(item)&&!wantedIds.has(String(item._id))&&item.case_enable!==false)await mockApi('advmock/case/hide',{id:item._id,enable:false});
      // 不再执行 Safeify。旧脚本原文保留，仅停用本工具曾生成的脚本。
      if(previous?.enable&&String(previous.mock_script || '').includes('// YAPI_READER_DEFAULT_SUCCESS_BEGIN'))await mockApi('advmock/save',{interface_id:Number(interfaceId),project_id:Number(projectId),enable:false,mock_script:previous.mock_script});
      configurationWritten=true;
      s.saveMessage='已写入服务器，正在验证实际响应…';
      if(data&&mockKey()===key&&activeTab==='mock')renderMock();
      const checked=await mockCheckConfiguration(interfaceId);s.output=checked.lines.join('\n');
      for(const item of plan) {
        const actual=checked.list.find(entry=>mockParamsKey(entry.params)===mockParamsKey(item.params)&&entry.name===item.name);
        const scene=s.scenes[item.scene];
        if(!mockExpectationMatches(actual,{...item,code:scene.status,delay:scene.delay,headers:Object.entries(scene.headers).map(([name,value])=>({name,value})),res_body:scene.body})){
          throw Error(`${item.name} 的服务器回读与保存内容不一致`);
        }
      }
      s.published=mockConfigSnapshot(s);
      configurationConfirmed=true;
      for(let index=0;index<verifyUrls.length;index+=4) {
        const results=await Promise.allSettled(verifyUrls.slice(index,index+4).map(async ({label,url,options,scene})=>{
          const check=await mockVerifyResponse(url,options,scene,s.scenes[scene]);
          if(check.errors.length)throw Error(`${label} 实际响应未通过验证：${check.errors.join('；')}`);
          return `${label}：HTTP ${check.result.status}`;
        }));
        for(const result of results)s.output+=`\n${result.status==='fulfilled'?result.value:result.reason.message}`;
        const failure=results.find(result=>result.status==='rejected');
        if(failure)throw failure.reason;
      }
      s.saveState='saved';
      s.saveMessage='服务器配置及实际响应验证通过';
      storeMockConfiguration(s,key,true);
      const prefix=location.pathname.split('/project/')[0];
      const mockPath=rawYApiMockPath(s.path,s.basepath||'');
      const fullPath=projectInterfacePath(s.path,s.basepath||'');
      upsertBridgeRule({key:`${projectId}:${interfaceId}`,title:data.title || interfaceId,method:data.method,path:s.path,mockPath,fullPath:resolveFrontendMatchPath(fullPath,s.basepath || '',s.projectName || ''),mockBaseUrl:`${location.origin}${prefix}/mock/${encodeURIComponent(projectId)}`});
      notify(s.saveMessage);
    }catch(e){
      s.saveState=configurationConfirmed?'unverified':'error';
      s.saveMessage=configurationWritten?e.message:`${savedCount?`已写入 ${savedCount} 条期望。 `:''}${e.message}`;
      if(configurationConfirmed)storeMockConfiguration(s,key,false);
      notify(s.saveMessage);
    }
    finally{s.saving=false;if(data&&mockKey()===key&&activeTab==='mock')renderMock();}
  }

  async function publishMockForInterface(s,interfaceId,projectId,prefix) {
    const plan=mockExpectationPlan(s);
    for(const [name,scene]of Object.entries(s.scenes)) {
      if(s.headerDrafts?.[name]!==undefined)throw Error(`${name} 响应头 JSON 格式错误`);
      if(!Number.isInteger(scene.status)||scene.status<200||scene.status>599)throw Error('HTTP 状态码须为 200–599');
      if(!Number.isInteger(scene.delay)||scene.delay<0||scene.delay>60000)throw Error('延迟须为 0–60000 毫秒');
      JSON.parse(scene.body);
      if(!scene.headers||typeof scene.headers!=='object'||Array.isArray(scene.headers))throw Error('响应头须为 JSON 对象');
      for(const [header,value]of Object.entries(scene.headers))if(typeof value!=='string'||/[\r\n]/.test(header+value))throw Error('响应头格式错误');
    }
    let list=await mockApi(`advmock/case/list?interface_id=${encodeURIComponent(interfaceId)}`,undefined,false,prefix);
    if(!Array.isArray(list))throw Error('高级 Mock 期望列表格式不兼容');
    const previous=await mockApi(`advmock/get?interface_id=${encodeURIComponent(interfaceId)}`,undefined,true,prefix);
    const owned=item=>String(item.name || '').startsWith('[YApi Reader] ');
    const expectedDefault=list.find(item=>item.name==='[YApi Reader] default'&&!Object.keys(item.params || {}).length);
    const defaultTarget=expectedDefault || (list[0]&&owned(list[0])?list[0]:null);
    if(!expectedDefault&&list.length&&!defaultTarget)throw Error('当前 YApi 的默认期望创建可能与已有期望冲突，请在高级 Mock 中确认现有期望');
    for(const item of plan) {
      const conflict=list.find(entry=>!owned(entry)&&mockParamsKey(entry.params)===mockParamsKey(item.params));
      if(conflict)throw Error(`过滤条件与其他期望「${conflict.name || conflict._id}」相同`);
    }
    const wantedIds=new Set();
    let savedCount=0;
    for(const item of plan) {
      const isDefault=Object.keys(item.params).length===0;
      const existing=isDefault?defaultTarget:list.find(entry=>owned(entry)&&mockParamsKey(entry.params)===mockParamsKey(item.params));
      const scene=s.scenes[item.scene];
      const payload={...(existing?{id:existing._id}:{}),interface_id:Number(interfaceId),project_id:Number(projectId),name:item.name,params:item.params,ip_enable:false,code:scene.status,delay:scene.delay,headers:Object.entries(scene.headers).map(([name,value])=>({name,value})),res_body:scene.body};
      if(existing?._id&&mockExpectationMatches(existing,payload)){
        wantedIds.add(String(existing._id));
        continue;
      }
      const saved=await mockApi('advmock/case/save',payload,false,prefix);
      savedCount++;
      let id=existing?._id || saved?._id;
      if(!id){const refreshed=await mockApi(`advmock/case/list?interface_id=${encodeURIComponent(interfaceId)}`,undefined,false,prefix);id=refreshed.find(entry=>entry.name===item.name&&mockParamsKey(entry.params)===mockParamsKey(item.params))?._id;}
      if(!id)throw Error(`无法确认期望「${item.name}」的保存结果`);
      if(existing?.case_enable===false)await mockApi('advmock/case/hide',{id,enable:true},false,prefix);
      wantedIds.add(String(id));
      list=list.filter(entry=>String(entry._id)!==String(id));
      list.push({...payload,_id:id,case_enable:true});
    }
    for(const item of list)if(owned(item)&&!wantedIds.has(String(item._id))&&item.case_enable!==false)await mockApi('advmock/case/hide',{id:item._id,enable:false},false,prefix);
    if(previous?.enable&&String(previous.mock_script || '').includes('// YAPI_READER_DEFAULT_SUCCESS_BEGIN'))await mockApi('advmock/save',{interface_id:Number(interfaceId),project_id:Number(projectId),enable:false,mock_script:previous.mock_script},false,prefix);
    return {savedCount,total:plan.length};
  }

  let batchMockRunning=false;
  async function runBatchCollectionMock(regenerate = false) {
    if(batchMockRunning)return;
    if(!collection.size){notify('清单为空，请先添加接口');return;}
    batchMockRunning=true;
    const dialog=$('#batch-mock-dialog');
    const results=$('#batch-mock-results');
    const retryButton=$('[data-action="run-batch-mock"]');
    const regenButton=$('[data-action="run-batch-mock-regen"]');
    const xswitchButton=$('[data-action="batch-mock-xswitch"]');
    retryButton.disabled=true;
    if(regenButton)regenButton.disabled=true;
    xswitchButton.disabled=true;
    results.innerHTML=`<p>正在为 ${collection.size} 个接口保存默认 Mock…</p>`;
    if(!dialog.open){lockPageScroll();dialog.showModal();}
    const prefix=location.pathname.split('/project/')[0];
    const entries=[...collection];
    const items=[];
    const renderBatchRows=list=>`<div class="bm-list">${list.map(r=>`<div class="bm-item"><div class="bm-row"><span class="bm-ico ${r.ok?'':'err'}">${r.ok?'✓':'✗'}</span><div class="bm-main"><div class="bm-title">${escape(r.title)}</div><div class="bm-path">${escape(r.endpoint)}</div></div><span class="bm-tag">${escape(r.ok?r.message:'失败')}</span></div>${r.ok?'':`<div class="bm-err">${escape(r.message)}</div>`}</div>`).join('')}</div>`;
    try {
      for(let index=0;index<entries.length;index++) {
        const [key,item]=entries[index];
        results.innerHTML=`<p>正在保存 ${index+1}/${entries.length}：${escape(item.title || item.path)}</p>${items.length?renderBatchRows(items):''}`;
        try {
          const [projectId,interfaceId]=key.split(':');
          if(!/^\d+$/.test(projectId)||!/^\d+$/.test(interfaceId))throw Error('缺少有效的项目或接口 ID');
          const details=await fetchInterface(interfaceId,prefix,AbortSignal.timeout(20000));
          const storageKey=`yapi-native-mock:${location.origin}:${projectId}:${interfaceId}`;
          const state=mockStates.get(storageKey) || buildMockStateFor(details,storageKey);
          if(state.docPath!==details.path){
            if(state.path===state.docPath)state.path=details.path;
            state.docPath=details.path;
          }
          if(regenerate){
            state.scenes.success.body=mockResponseBody(mockExample(details.res_body,details.res_body_is_json_schema,true),'success');
          }
          const {savedCount}=await publishMockForInterface(state,interfaceId,projectId,prefix);
          state.published=mockConfigSnapshot(state);
          state.saveState='saved';
          state.saveMessage='已通过清单批量保存到 YApi';
          try{localStorage.setItem(storageKey,JSON.stringify({scenes:state.scenes,rules:state.rules,docPath:state.docPath ?? details.path,path:state.path,query:state.query,headers:state.headers,body:state.body,form:state.form,verified:true}));}catch{}
          const meta=await readProjectMeta(projectId,prefix).catch(()=>({basepath:state.basepath || '',name:state.projectName || ''}));
          const mockPath=rawYApiMockPath(details.path||item.path,meta.basepath);
        const fullPath=projectInterfacePath(details.path||item.path,meta.basepath);
          upsertBridgeRule({key,title:details.title || item.title,method:details.method || item.method,path:details.path || item.path,mockPath,fullPath:resolveFrontendMatchPath(fullPath,meta.basepath,meta.name),mockBaseUrl:`${location.origin}${prefix}/mock/${encodeURIComponent(projectId)}`});
          items.push({ok:true,title:details.title || item.title,endpoint:`${details.method || item.method} ${details.path || item.path}`,message:savedCount>0?`已写入 ${savedCount} 条`:'已是最新'});
        }catch(error){
          items.push({ok:false,title:item.title,endpoint:`${item.method} ${item.path}`,message:error.message || '保存失败'});
        }
      }
      const successCount=items.filter(r=>r.ok).length;
      const failCount=items.length-successCount;
      results.innerHTML=`<p>共 ${items.length} 个接口 · 成功 ${successCount}${failCount?` · 失败 ${failCount}`:''}</p>${renderBatchRows(items)}`;
      if(data&&activeTab==='mock')renderMock();
    }finally{
      retryButton.disabled=false;
      if(regenButton)regenButton.disabled=false;
      xswitchButton.disabled=!collection.size;
      batchMockRunning=false;
    }
  }

  function mockLocalTransport(s) {
    const scene=s.scenes[s.scene];
    if(s.headerDrafts?.[s.scene]!==undefined)throw Error('响应头 JSON 格式错误');
    if(!Number.isInteger(scene.status)||scene.status<200||scene.status>599)throw Error('HTTP 状态码须为 200–599');
    if(!Number.isInteger(scene.delay)||scene.delay<0||scene.delay>60000)throw Error('延迟须为 0–60000 毫秒');
    if(!scene.headers||typeof scene.headers!=='object'||Array.isArray(scene.headers))throw Error('响应头须为 JSON 对象');
    const headers=Object.entries(scene.headers).map(([name,value])=>{
      if(typeof value!=='string'||/[\r\n]/.test(name+value))throw Error('响应头格式错误');
      return `${name}: ${value}`;
    }).join('\n');
    const text=JSON.stringify(JSON.parse(scene.body),null,2);
    let cancel;
    const promise=new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>resolve({status:scene.status,headers,text}),scene.delay);
      cancel=()=>{clearTimeout(timer);reject(Error('场景运行已取消'));};
    });
    return {promise,abort:cancel};
  }

  async function runMockScene(s,key) {
    if(s.busy||s.saving||s.diagnosing)return;
    if(mockRequest)throw Error('请等待上一次场景运行结束');
    const scene=s.scene;
    const fingerprint=mockRunFingerprint(s);
    const transport=mockLocalTransport(s);
    s.lastRun=null;
    mockRequest=transport;
    s.busy=true;
    s.outputKind='response';
    s.lastResult=null;
    s.output='';
    const started=performance.now();
    renderMock();
    try {
      const {status,headers,text}=await transport.promise;
      if(s.scene!==scene)return;
      const duration=Math.round(performance.now()-started);
      s.lastRun=fingerprint;
      s.lastResult={status,duration,headers,text};
      s.output=`本地 · ${mockSceneLabels[s.scene]}\nHTTP ${status} · ${duration} ms\n${headers}\n${text}`;
    }catch(error){if(s.scene===scene)s.output=error.message;}
    finally{
      s.busy=false;
      if(mockRequest===transport)mockRequest=null;
      if(data&&mockKey()===key&&activeTab==='mock')renderMock();
    }
  }

  async function mockAction(action) {
    const s=mockState(), key=mockKey();
    try {
      if(action==='mock-toggle-result'){
        const kind=s.outputKind || 'response';
        s.collapsedResults ??=new Set();
        const collapse=!s.collapsedResults.has(kind);
        if(collapse)s.collapsedResults.add(kind);
        else s.collapsedResults.delete(kind);
        $('[data-action="mock-toggle-result"]').setAttribute('aria-expanded',String(!collapse));
        $('#mock-result-body').hidden=collapse;
        return;
      }
      if(action==='mock-copy-result'){copy(s.output || '', '已复制请求结果');return;}
      if(action==='mock-diagnose'){await mockDiagnose(s,key,currentId);return;}
      if(action==='mock-generate'){const before=mockConfigSnapshot(s);s.scenes.success.body=mockResponseBody(mockExample(data.res_body,data.res_body_is_json_schema,true),'success');mockConfigChanged(s,before);renderMock();notify('已按文档字段类型生成业务数据，请检查后保存到 YApi');return;}
      if(action==='mock-format'){const before=mockConfigSnapshot(s);const target=s.scene;s.scenes[target].body=mockResponseBody(s.scenes[target].body,target);mockConfigChanged(s,before);renderMock();notify('已恢复默认返回，可直接保存到 YApi');return;}
      if(action==='mock-reset-path'){s.path=data.path;renderMock();return;}
      if(action==='mock-retry'){s.projectLoaded=false;s.projectLoading=false;s.projectError='';renderMock();return;}
      if(action==='mock-cancel'){mockRequest?.abort();return;}
      if(action==='mock-save'){await saveMockScenes(s,key,currentId,data.project_id);return;}
      if(action==='mock-run'){await runMockScene(s,key);return;}
      const url=mockUrl(s);
      if(action==='mock-copy'){const method=String(data.method || 'GET').toUpperCase();copy(url,`已复制 Mock 地址 · ${method}${method!=='GET'?' · 请用面板或 cURL 请求，地址栏只发送 GET':''}`);return;}
      const {method,headers,body}=mockVerificationRequest(s);
      if(action==='mock-curl'){const q=v=>"'"+String(v).replace(/'/g,"'\\''")+"'";copy(`curl -X ${method} ${q(url)} ${Object.entries(headers).map(([k,v])=>'-H '+q(k+': '+v)).join(' ')}${body!==undefined?' --data-raw '+q(body):''}`);return;}

    }catch(e){notify(e.message || 'Mock 操作失败');}
  }

  async function copy(text, message = '已复制') {
    try {
      if(typeof GM_setClipboard==='function')GM_setClipboard(text,'text');
      else await navigator.clipboard.writeText(text);
      notify(message);
      return true;
    }catch{
      notify('复制失败，请检查剪贴板权限');
      return false;
    }
  }
  const launcherShortcuts=$('.launcher-shortcuts');
  let launcherLeaveTimer;
  launcherShortcuts.addEventListener('pointerenter',event=>{
    if(event.pointerType==='mouse'){
      clearTimeout(launcherLeaveTimer);
      if(!launcherShortcuts.open){
        launcherShortcuts.open=true;
        if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
          launcherShortcuts.querySelectorAll('.launcher-menu>button').forEach((btn,i)=>{
            btn.getAnimations().forEach(a=>a.cancel());
            const cs=getComputedStyle(btn);
            btn.animate([{transform:'translate(0,0) scale(.2)',opacity:0},{transform:`translate(${cs.getPropertyValue('--tx')},${cs.getPropertyValue('--ty')}) scale(1)`,opacity:1}],{duration:280,delay:i*80,easing:'cubic-bezier(.34,1.56,.64,1)',fill:'backwards'});
          });
        }
      }
    }
  });
  launcherShortcuts.addEventListener('pointerleave',event=>{
    if(event.pointerType==='mouse'&&!$('.launcher-menu').contains(shadow.activeElement)){
      clearTimeout(launcherLeaveTimer);
      launcherLeaveTimer=setTimeout(()=>{launcherShortcuts.open=false;},180);
    }
  });
  launcherShortcuts.addEventListener('focusout',event=>{
    if(!launcherShortcuts.contains(event.relatedTarget)&&!launcherShortcuts.matches(':hover'))launcherShortcuts.open=false;
  });
  // composedPath 可跨 Shadow DOM 判断点击位置，不干扰弹层内部操作。
  document.addEventListener('pointerdown',event=>{
    const path=event.composedPath();
    if(!path.includes($('#launcher-collection-pop'))&&!path.includes($('[data-action="toggle-launcher-collection"]')))$('#launcher-collection-pop').classList.add('hidden');
    for(const selector of ['.launcher-shortcuts','.quality details']){
      const popup=$(selector);
      if(popup&&popup.open && !path.includes(popup))popup.open=false;
    }
  },{capture:true});
  shadow.addEventListener('click',event=>{
    const removeKey=event.target.closest('[data-remove-key]')?.dataset.removeKey;
    if(removeKey){
      if(pendingRemoveKey!==removeKey){
        pendingRemoveKey=removeKey;
        clearTimeout(pendingRemoveTimer);
        pendingRemoveTimer=setTimeout(()=>{pendingRemoveKey=null;renderCollection();},3000);
        renderCollection();
        return;
      }
      clearTimeout(pendingRemoveTimer);
      pendingRemoveKey=null;
      collection.delete(removeKey);removeBridgeRule(removeKey);saveCollection();renderCollection();
      return;
    }
    const mockControl=event.target.closest('[data-mock-view],[data-mock-part],[data-mock-scene]');
    if(mockControl&&data) {
      const state=mockState();
      if(mockControl.dataset.mockView)state.view=mockControl.dataset.mockView;
      if(mockControl.dataset.mockPart)state.requestPart=mockControl.dataset.mockPart;
      if(mockControl.dataset.mockScene&&!state.busy)selectMockScene(state,mockControl.dataset.mockScene);
      renderMock();
      return;
    }
    const tab=event.target.closest('[data-tab]');if(tab&&data){activeTab=tab.dataset.tab;render();return;}
    const action=event.target.closest('[data-action]')?.dataset.action;
    if(action&&event.target.closest('.launcher-menu')){
      $('.launcher-shortcuts').open=false;
      $('.launcher-shortcuts > summary').focus();
    }
    if(action?.startsWith('mock-')&&data){mockAction(action);return;}
    if(action==='open-settings'){syncRoute();openXSwitchDialog('current','bridge');return;}
    if(action==='open-xswitch'){syncRoute();openXSwitchDialog('current','xswitch');return;}
    if(action==='close-xswitch'){$('#xswitch-dialog').close();return;}
    if(action==='batch-mock-collection'||action==='run-batch-mock'){syncRoute();runBatchCollectionMock(false);return;}
    if(action==='run-batch-mock-regen'){syncRoute();runBatchCollectionMock(true);return;}
    if(action==='batch-mock-xswitch'){$('#batch-mock-dialog').close();syncRoute();openXSwitchDialog('collection');return;}
    if(action==='close-batch-mock'){$('#batch-mock-dialog').close();return;}
    if(action==='close-swagger-review'){$('#swagger-review').close();return;}
    if(action==='copy-reviewed-swagger'||action==='copy-reviewed-json') {
      if(!reviewedSwagger)return;
      const {document,checked}=reviewedSwagger;
      const asJson=action==='copy-reviewed-json';
      copy(asJson?JSON.stringify(document,null,2):swaggerMarkdown(checked),`已复制清单 ${asJson?'OpenAPI JSON':'Markdown 文档'} · ${checked.length} 个接口`).then(success=>{
        if(success)$('#swagger-review').close();
        else $('#swagger-review-results').insertAdjacentHTML('afterbegin','<p>复制失败，请检查剪贴板权限。</p>');
      });
      return;
    }
    if(action==='close'){close();return;}
    if(event.target.closest('.launcher-shortcuts > summary')){
      event.preventDefault();
      $('.launcher-shortcuts').open=false;
      previousFocus=shadow.activeElement || document.activeElement;
      const resetTab=activeTab!=='doc';
      syncRoute();
      activeTab='doc';
      $('.backdrop').classList.remove('hidden');
      lockPageScroll();
      $('[data-action="close"]').focus();
      if(!data)load(true);
      else {
        syncDisplayedInterfacePath();
        if(resetTab)render();
      }
      return;
    }
    if(action==='toggle-launcher-collection'){$('#launcher-collection-pop').classList.toggle('hidden');return;}
    if(action==='close-launcher-collection'){$('#launcher-collection-pop').classList.add('hidden');return;}
    if(action==='open') {
      previousFocus=shadow.activeElement || document.activeElement;
      const resetTab=activeTab!=='doc';
      syncRoute();
      activeTab='doc';
      $('.backdrop').classList.remove('hidden');
      lockPageScroll();
      $('[data-action="close"]').focus();
      if(!data)load(true);
      else {
        syncDisplayedInterfacePath();
        if(resetTab)render();
      }
      return;
    }
    if(action==='refresh'){syncRoute();load();return;}
    if(action==='import-collection'){$('#collection-file').click();return;}
    if(action==='export-collection'){if(!collection.size){notify('清单为空，请先添加接口');return;}download(collectionFile(),'collection.json','application/json;charset=utf-8','接口清单');return;}
    if(action==='stash'){handleSwaggerAction('stash');return;}
    if(action==='clear-collection'){
      if(!pendingClear){
        pendingClear=true;
        clearTimeout(pendingClearTimer);
        pendingClearTimer=setTimeout(()=>{pendingClear=false;renderCollection();},3000);
        renderCollection();
        return;
      }
      clearTimeout(pendingClearTimer);
      pendingClear=false;
      collection.clear();clearBridgeRules();saveCollection();renderCollection();notify('已清空接口清单');
      return;
    }
    if(action==='quick-copy'||action==='copy-openapi'){handleSwaggerAction('swagger');return;}
    if(action==='quick-copy-current'||action==='copy-current-openapi'){handleSwaggerAction('current-swagger');return;}
    if(!data)return;
    if(action==='path'){syncDisplayedInterfacePath();copy(displayedInterfacePath || data.path || '');}
  });
  shadow.addEventListener('keydown',event=>{if($('#swagger-review').open||$('#xswitch-dialog').open||$('#batch-mock-dialog').open)return;if(event.key==='Escape'){event.stopPropagation();if(!$('#launcher-collection-pop').classList.contains('hidden')){$('#launcher-collection-pop').classList.add('hidden');return;}if($('.launcher-shortcuts').open){$('.launcher-shortcuts').open=false;$('.launcher-shortcuts > summary').focus();return;}close();}if(event.key==='Tab'&&!$('.backdrop').classList.contains('hidden')){const elements=[...$('.panel').querySelectorAll('button,input,select,summary,textarea')];const visible=elements.filter(element=>!element.disabled&&element.getClientRects().length);const first=visible[0],last=visible.at(-1);if(event.shiftKey&&shadow.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&shadow.activeElement===last){event.preventDefault();first.focus();}}});
  // 阻止页面的滚轮处理器收到弹窗事件；不 preventDefault，保留内部正常滚动。
  for(const type of ['wheel','touchmove']){$('.backdrop').addEventListener(type,event=>event.stopPropagation(),{passive:true});$('#launcher-collection-pop').addEventListener(type,event=>event.stopPropagation(),{passive:true});}
  for(const dlg of shadow.querySelectorAll('.reader-dialog')){
    for(const type of ['wheel','touchmove'])dlg.addEventListener(type,event=>event.stopPropagation(),{passive:true});
    dlg.addEventListener('close',()=>{if($('.backdrop').classList.contains('hidden')&&!shadow.querySelector('.reader-dialog[open]'))unlockPageScroll();});
  }
  window.addEventListener('pagehide',unlockPageScroll);
  $('.backdrop').addEventListener('click',event=>{if(event.target===$('.backdrop'))close();});
  // 轮询 URL，兼容 YApi 的 SPA 路由跳转，无需改写页面 history。
  let currentRoute='';
  function syncRoute() {
    const match=location.pathname.match(/^(.*?)\/project\/\d+\/interface\/api\/(\d+)(?:\/|$)/);
    const route=match?.[0].replace(/\/$/,'') || '';
    if(route===currentRoute){syncDisplayedInterfacePath();return;}
    currentRoute=route;
    activeTab='doc';
    currentId=match?.[2] || '';
    controller?.abort();
    controller=null;
    mockRequest?.abort();
    data=null;
    displayedInterfacePath='';
    query='';
    renderCollection();
    $('.launcher').classList.toggle('hidden',!currentId);
    if(!currentId){$('.launcher-shortcuts').open=false;close();}
    else if(!$('.backdrop').classList.contains('hidden'))load(true);
  }
  syncRoute();setInterval(syncRoute,700);
  });
})();

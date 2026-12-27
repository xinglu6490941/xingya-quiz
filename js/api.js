/* 星芽闯关 · 后端接口封装（与 server/server.js 通信） */
(function () {
  'use strict';
  const XY = window.XY;
  const API = (XY.api = { base: '' });

  API.request = function (method, path, body) {
    const opt = { method: method, credentials: 'same-origin', headers: {} };
    if (body !== undefined) {
      opt.headers['Content-Type'] = 'application/json';
      opt.body = JSON.stringify(body);
    }
    return fetch(API.base + path, opt).then(function (r) {
      return r.text().then(function (txt) {
        let data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
        if (!r.ok) {
          const msg = (data && data.error && data.error.message) || ('请求失败（HTTP ' + r.status + '）');
          const err = new Error(msg);
          err.status = r.status;
          err.code = data && data.error ? data.error.code : 'HTTP_' + r.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  };
  API.get = function (p) { return API.request('GET', p); };
  API.post = function (p, b) { return API.request('POST', p, b); };
  API.put = function (p, b) { return API.request('PUT', p, b); };
})();

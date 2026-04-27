import type { Request, Response } from 'express';

/**
 * Lightweight standalone page for testing push notifications.
 * Served as raw HTML — no React SPA bundle, no client JS framework.
 */
export function servePushTestPage(req: Request, res: Response): void {
  const token = req.cookies?.auth_token as string | undefined;
  if (!token) {
    res.status(401).send('Unauthorized — please log in first.');
    return;
  }

  res.setHeader('Content-Type', 'text/html');
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Push Notification Test</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #111; color: #eee; padding: 24px; max-width: 480px; margin: 0 auto; }
  h1 { font-size: 1.2em; margin-bottom: 16px; }
  .card { background: #1a1a1a; border: 1px solid #333; border-radius: 8px; padding: 16px; margin-bottom: 12px; }
  .card h2 { font-size: 0.95em; margin-bottom: 8px; color: #aaa; }
  .status { font-size: 0.85em; opacity: 0.7; margin-bottom: 8px; }
  button { background: #2563eb; color: #fff; border: none; border-radius: 6px; padding: 8px 16px; font-size: 0.9em; cursor: pointer; margin-right: 6px; margin-bottom: 6px; }
  button:disabled { opacity: 0.4; cursor: not-allowed; }
  button:hover:not(:disabled) { background: #1d4ed8; }
  input { background: #222; border: 1px solid #444; color: #eee; border-radius: 6px; padding: 8px 10px; font-size: 0.9em; width: 100%; margin-bottom: 8px; }
  #log { margin-top: 12px; font-size: 0.8em; font-family: monospace; max-height: 200px; overflow-y: auto; }
  .log-ok { color: #4ade80; }
  .log-err { color: #f87171; }
  .log-info { color: #94a3b8; }
  a { color: #60a5fa; }
</style>
</head>
<body>
<h1><a href="/test">&larr;</a> Push Notification Test</h1>

<div class="card">
  <h2>1. Check Registration</h2>
  <div class="status" id="status">Status: unknown</div>
  <button id="btn-check" onclick="handleInit()">Check Status</button>
  <button id="btn-register" onclick="handleRegister()" style="display:none">Register for Push</button>
</div>

<div class="card">
  <h2>2. Send Test Push</h2>
  <input id="target" placeholder="Target User ID" />
  <input id="title" value="Test Notification" placeholder="Title" />
  <input id="body" value="Hello from push test!" placeholder="Body" />
  <button id="btn-send" onclick="handleSend()">Send Push</button>
</div>

<div id="log"></div>

<script>
const PUSH_FRAME_URL = 'https://ugly.bot/push-frame';
const PUSH_FRAME_ORIGIN = 'https://ugly.bot';
const AUTH_TOKEN = ${JSON.stringify(token)};

let iframe = null;
let iframeReady = false;
let pendingResolvers = [];
let loading = false;

function setLoading(v) {
  loading = v;
  document.querySelectorAll('button').forEach(b => b.disabled = v);
}

function addLog(msg, kind) {
  const el = document.getElementById('log');
  const div = document.createElement('div');
  div.className = 'log-' + (kind || 'info');
  div.textContent = (kind === 'err' ? '\\u2717 ' : kind === 'ok' ? '\\u2713 ' : '\\u00b7 ') + msg;
  el.appendChild(div);
  el.scrollTop = el.scrollHeight;
}

function ensureIframe() {
  if (iframe && iframeReady) return Promise.resolve();
  return new Promise(function(resolve) {
    if (iframe) {
      var prev = iframe.onload;
      iframe.onload = function(e) { if (prev) prev.call(iframe, e); iframeReady = true; resolve(); };
      return;
    }
    iframe = document.createElement('iframe');
    iframe.src = PUSH_FRAME_URL;
    iframe.style.display = 'none';
    iframe.onload = function() { iframeReady = true; resolve(); };
    document.body.appendChild(iframe);

    window.addEventListener('message', function(event) {
      if (event.origin !== PUSH_FRAME_ORIGIN) return;
      var data = event.data;
      var func = data.func;
      var idx = pendingResolvers.findIndex(function(r) { return r.func === func; });
      if (idx >= 0) {
        pendingResolvers[idx].resolve(data);
        pendingResolvers.splice(idx, 1);
      }
    });
  });
}

function postAndWait(msg, expectFunc, timeoutMs) {
  timeoutMs = timeoutMs || 10000;
  return new Promise(function(resolve, reject) {
    var timer = setTimeout(function() {
      var idx = pendingResolvers.findIndex(function(r) { return r.func === expectFunc; });
      if (idx >= 0) pendingResolvers.splice(idx, 1);
      reject(new Error('Timeout waiting for ' + expectFunc));
    }, timeoutMs);

    pendingResolvers.push({
      func: expectFunc,
      resolve: function(data) { clearTimeout(timer); resolve(data); }
    });
    iframe.contentWindow.postMessage(msg, PUSH_FRAME_ORIGIN);
  });
}

async function handleInit() {
  setLoading(true);
  var started = Date.now();
  try {
    addLog('Checking push registration...', 'info');
    await ensureIframe();
    var result = await postAndWait({ func: 'pushInit', projectToken: AUTH_TOKEN }, 'pushStatus');
    var ms = Date.now() - started;
    var t = ms < 1000 ? ms + 'ms' : (ms/1000).toFixed(1) + 's';
    document.getElementById('status').textContent = 'Status: ' + (result.registered ? 'registered' : 'not registered');
    document.getElementById('btn-register').style.display = result.registered ? 'none' : 'inline-block';
    addLog(result.registered ? 'Device is registered (' + t + ')' : 'Device is NOT registered (' + t + ')', result.registered ? 'ok' : 'info');
  } catch (e) {
    addLog('Init failed: ' + e.message, 'err');
  } finally {
    setLoading(false);
  }
}

async function handleRegister() {
  setLoading(true);
  var started = Date.now();
  try {
    addLog('Requesting push permission...', 'info');
    await ensureIframe();

    var successP = new Promise(function(resolve) {
      pendingResolvers.push({ func: 'pushRegistered', resolve: function() { resolve({ success: true }); } });
    });
    var errorP = new Promise(function(resolve) {
      pendingResolvers.push({ func: 'pushError', resolve: function(d) { resolve({ success: false, error: d.error }); } });
    });
    var timeoutP = new Promise(function(resolve) {
      setTimeout(function() { resolve({ success: false, error: 'timeout' }); }, 15000);
    });

    iframe.contentWindow.postMessage({ func: 'pushRequestPermission', projectToken: AUTH_TOKEN }, PUSH_FRAME_ORIGIN);
    var result = await Promise.race([successP, errorP, timeoutP]);
    pendingResolvers = pendingResolvers.filter(function(r) { return r.func !== 'pushRegistered' && r.func !== 'pushError'; });

    var ms = Date.now() - started;
    var t = ms < 1000 ? ms + 'ms' : (ms/1000).toFixed(1) + 's';
    if (result.success) {
      document.getElementById('status').textContent = 'Status: registered';
      document.getElementById('btn-register').style.display = 'none';
      addLog('Push registered (' + t + ')', 'ok');
    } else {
      addLog('Registration failed (' + t + '): ' + (result.error || 'unknown'), 'err');
    }
  } catch (e) {
    addLog('Register failed: ' + e.message, 'err');
  } finally {
    setLoading(false);
  }
}

async function handleSend() {
  var targetUserId = document.getElementById('target').value.trim();
  var title = document.getElementById('title').value.trim();
  var body = document.getElementById('body').value.trim();
  if (!targetUserId || !title) return;

  setLoading(true);
  var started = Date.now();
  try {
    addLog('Sending push to ' + targetUserId + '...', 'info');
    var resp = await fetch('/api/sendPush', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: { targetUserId: targetUserId, title: title, body: body, path: '' } })
    });
    var data = await resp.json();
    var ms = Date.now() - started;
    var t = ms < 1000 ? ms + 'ms' : (ms/1000).toFixed(1) + 's';
    if (data.result && data.result.sent) {
      addLog('Push sent (' + t + ')', 'ok');
    } else {
      addLog('Push not delivered (' + t + ') — no devices?', 'err');
    }
  } catch (e) {
    addLog('Send failed: ' + e.message, 'err');
  } finally {
    setLoading(false);
  }
}
</script>
</body>
</html>`);
}

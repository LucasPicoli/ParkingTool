// ── Templates ────────────────────────────────────────────────

var BOOKMARKLET_TEMPLATE = `(function(){
var P='__PLATE__',E='__EMAIL__',H=__HOURS__,M=__MINUTES__,U='__PAGE_URL__';
if(location.href.indexOf('pay.hangtag.io')===-1){location.href=U;return;}
var s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
function f(e){e.dispatchEvent(new Event('input',{bubbles:1}));e.dispatchEvent(new Event('change',{bubbles:1}));}
function w(ms,cb){setTimeout(cb,ms);}
function find(sel,test){return Array.from(document.querySelectorAll(sel)).find(test);}
function go(){
var hb=find('[role="button"]',function(b){return /^\\d+ Hours?$/.test(b.textContent.trim());});
if(hb)hb.click();
w(500,function(){
var ho=find('[role="option"]',function(o){var t=o.textContent.trim();return t===H+' Hour'||t===H+' Hours';});
if(ho)ho.click();
w(500,function(){
var mb=find('[role="button"]',function(b){return /^\\d+ Minutes?$/.test(b.textContent.trim());});
if(mb&&parseInt(mb.textContent)!==M){
mb.click();
w(500,function(){
var mo=find('[role="option"]',function(o){var t=o.textContent.trim();return t===M+' Minutes'||t===M+' Minute';});
if(mo)mo.click();
w(500,fill);
});
}else{w(300,fill);}
});
});
}
function fill(){
var pi=document.querySelector('input[placeholder*="e.g."]');
if(pi){s.call(pi,P);f(pi);}
var ei=document.querySelector('input[type="email"]');
if(ei){s.call(ei,E);f(ei);}
w(500,quote);
}
function quote(){
var qb=find('button',function(b){return b.textContent.trim()==='Get Quote';});
if(!qb){alert('ParkingTool: Get Quote button not found');return;}
qb.click();
var n=0;
var t=setInterval(function(){
n++;
var sb=find('button',function(b){return b.textContent.indexOf('Start Session')!==-1&&!b.disabled;});
if(sb){clearInterval(t);confirm_start(sb);}
else if(n>30){clearInterval(t);alert('ParkingTool: Timed out waiting for quote');}
},500);
}
function confirm_start(btn){
if(btn.textContent.indexOf('FREE')!==-1){
btn.click();
setTimeout(function(){alert('Parking session started!');},1000);
}else{
alert('ParkingTool: NOT free ('+btn.textContent.trim()+'). Aborting.');
}
}
var tries=0;
var init=setInterval(function(){
tries++;
if(document.querySelector('input[placeholder*="e.g."]')){clearInterval(init);go();}
else if(tries>30){clearInterval(init);alert('ParkingTool: Page did not load in time');}
},500);
})();`;

var USERSCRIPT_TEMPLATE = `// ==UserScript==
// @name         ParkingTool
// @namespace    parkingtool
// @version      2.0
// @description  One-tap free parking via Hangtag API (no DOM manipulation)
// @match        https://pay.hangtag.io/en/park/REPLACE_EZ
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function() {
  'use strict';

  // ── Configuration ─────────────────────────────────────────
  var PLATE = 'REPLACE_ME';
  var EMAIL = 'REPLACE_ME@example.com';
  var HOURS = 1;
  var MINUTES = 0;
  var EZ_CODE = 'REPLACE_EZ';
  // ──────────────────────────────────────────────────────────

  var CHANNEL = 'hangtag.io';
  var API_BASE = null;

  // Intercept fetch to discover the API origin from the page's own requests
  var _origFetch = window.fetch;
  window.fetch = function() {
    var url = typeof arguments[0] === 'string' ? arguments[0] : (arguments[0] && arguments[0].url);
    if (url && url.includes('/api/') && !API_BASE) {
      try { API_BASE = new URL(url).origin; } catch(e) {}
    }
    return _origFetch.apply(this, arguments);
  };

  function gql(path, query, variables, headers) {
    var body = { query: query };
    if (variables) body.variables = variables;
    var h = { 'Content-Type': 'application/json' };
    if (headers) { for (var k in headers) h[k] = headers[k]; }
    return _origFetch(API_BASE + path, {
      method: 'POST', headers: h, body: JSON.stringify(body)
    }).then(function(r) { return r.json(); });
  }

  var _overlayEl = null;
  function showOverlay(msg) {
    if (!_overlayEl) {
      var style = document.createElement('style');
      style.textContent = '@keyframes pt-spin{to{transform:rotate(360deg)}}';
      document.documentElement.appendChild(style);
      _overlayEl = document.createElement('div');
      _overlayEl.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;'
        + 'background:rgba(0,0,0,0.85);display:flex;flex-direction:column;'
        + 'align-items:center;justify-content:center;z-index:2147483647;';
      var spinner = document.createElement('div');
      spinner.style.cssText = 'width:48px;height:48px;border:4px solid rgba(255,255,255,0.2);'
        + 'border-top-color:#fff;border-radius:50%;animation:pt-spin .8s linear infinite;';
      var text = document.createElement('div');
      text.id = 'pt-overlay-msg';
      text.style.cssText = 'color:#fff;font:16px/1.4 -apple-system,sans-serif;margin-top:16px;';
      text.textContent = msg;
      _overlayEl.appendChild(spinner);
      _overlayEl.appendChild(text);
      document.documentElement.appendChild(_overlayEl);
    } else {
      document.getElementById('pt-overlay-msg').textContent = msg;
    }
  }
  function hideOverlay() {
    if (_overlayEl) { _overlayEl.remove(); _overlayEl = null; }
  }

  function waitForReady() {
    return new Promise(function(resolve, reject) {
      var n = 0;
      var timer = setInterval(function() {
        var recaptchaReady = window.grecaptcha && grecaptcha.execute;
        if (recaptchaReady && API_BASE) {
          clearInterval(timer);
          resolve();
        } else if (++n > 60) {
          clearInterval(timer);
          var missing = [];
          if (!recaptchaReady) missing.push('reCAPTCHA');
          if (!API_BASE) missing.push('API base URL');
          reject(new Error('Timed out waiting for: ' + missing.join(', ')));
        }
      }, 500);
    });
  }

  async function run() {
    try {
      showOverlay('Waiting for page to load\\u2026');
      await waitForReady();

      showOverlay('Verifying reCAPTCHA\\u2026');
      var rcScript = document.querySelector('script[src*="recaptcha/api.js"]');
      var RECAPTCHA_KEY = rcScript && new URL(rcScript.src).searchParams.get('render');
      if (!RECAPTCHA_KEY) throw new Error('Could not find reCAPTCHA site key');

      var token = await grecaptcha.execute(RECAPTCHA_KEY, { action: 'submit' });

      showOverlay('Authenticating\\u2026');
      var authData = await gql('/api/ia/open',
        '{ getGuestUserAccess { authenticationResponse { accessToken idToken } } }');
      var auth = authData.data.getGuestUserAccess.authenticationResponse;
      var headers = { identity: auth.idToken, authorization: auth.accessToken };

      showOverlay('Getting quote\\u2026');
      var duration = 'P0Y0M0DT' + HOURS + 'H' + MINUTES + 'M0S';
      var quoteData = await gql('/api/posw',
        'mutation q($r: QuoteRequest) { createQuote(request: $r) { quoteId total currency } }',
        { r: { ezCode: EZ_CODE, duration: duration, reCaptchaToken: token } },
        headers);

      if (quoteData.errors) {
        hideOverlay();
        alert('ParkingTool: ' + quoteData.errors[0].message);
        return;
      }

      var quote = quoteData.data.createQuote;
      if (parseFloat(quote.total) !== 0) {
        hideOverlay();
        alert('ParkingTool: NOT free (' + quote.total + ' ' + quote.currency + '). Aborting.');
        return;
      }

      showOverlay('Starting session\\u2026');
      var orderData = await gql('/api/posw',
        'mutation o($r: OrderRequest) { createPendingOrder(request: $r) { orderId } }',
        { r: { quoteId: quote.quoteId, vehicleId: PLATE, notificationEmailAddress: EMAIL, channel: CHANNEL } },
        headers);

      if (orderData.errors) {
        hideOverlay();
        alert('ParkingTool: ' + orderData.errors[0].message);
        return;
      }

      hideOverlay();
      alert('Parking session started!');
    } catch (e) {
      hideOverlay();
      alert('ParkingTool error: ' + e.message);
    }
  }

  run();
})();`;

// ── Sanitization ─────────────────────────────────────────────

function sanitizePlate(v) {
  return v.trim().toUpperCase().replace(/[^A-Z0-9 -]/g, '');
}

function sanitizeEzCode(v) {
  return v.trim().replace(/[^a-zA-Z0-9]/g, '');
}

function sanitizeEmail(v) {
  return v.trim().replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

// ── Generation ───────────────────────────────────────────────

function generateBookmarklet(plate, email, ezCode, hours, minutes) {
  var pageUrl = 'https://pay.hangtag.io/en/park/' + ezCode;
  var js = BOOKMARKLET_TEMPLATE
    .replace(/__PLATE__/g, plate)
    .replace(/__EMAIL__/g, email)
    .replace(/__HOURS__/g, hours)
    .replace(/__MINUTES__/g, minutes)
    .replace(/__PAGE_URL__/g, pageUrl);
  return 'javascript:' + encodeURIComponent(js);
}

function generateUserscript(plate, email, ezCode, hours, minutes) {
  return USERSCRIPT_TEMPLATE
    .replace(/\/\/ @name\s+.*/, '// @name         ParkingTool \u2014 ' + plate + ' @ ' + ezCode)
    .replace(/var PLATE = '.*?'/, "var PLATE = '" + plate + "'")
    .replace(/var EMAIL = '.*?'/, "var EMAIL = '" + email + "'")
    .replace(/var HOURS = \d+/, 'var HOURS = ' + hours)
    .replace(/var MINUTES = \d+/, 'var MINUTES = ' + minutes)
    .replace(/REPLACE_EZ/g, ezCode);
}

function downloadFile(filename, content) {
  var blob = new Blob([content], { type: 'text/javascript' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
}

// ── localStorage ─────────────────────────────────────────────

var STORAGE_KEY = 'parkingtool_config';

function loadConfig() {
  try {
    var data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!data) return;
    if (data.plate) document.getElementById('plate').value = data.plate;
    if (data.email) document.getElementById('email').value = data.email;
    if (data.ezCode) document.getElementById('ezCode').value = data.ezCode;
    if (data.hours != null) document.getElementById('hours').value = data.hours;
    if (data.minutes != null) document.getElementById('minutes').value = data.minutes;
  } catch (e) { /* ignore */ }
}

function saveConfig(plate, email, ezCode, hours, minutes) {
  if (document.getElementById('remember').checked) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ plate: plate, email: email, ezCode: ezCode, hours: hours, minutes: minutes }));
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
}

// ── UI ───────────────────────────────────────────────────────

var currentUserscript = '';

document.getElementById('configForm').addEventListener('submit', function(e) {
  e.preventDefault();

  var plate = sanitizePlate(document.getElementById('plate').value);
  var email = sanitizeEmail(document.getElementById('email').value);
  var ezCode = sanitizeEzCode(document.getElementById('ezCode').value);
  var hours = parseInt(document.getElementById('hours').value) || 0;
  var minutes = parseInt(document.getElementById('minutes').value) || 0;

  var errorEl = document.getElementById('formError');
  if (!plate || !email || !ezCode) {
    errorEl.textContent = 'Please fill in all required fields.';
    errorEl.classList.add('visible');
    return;
  }
  if (hours === 0 && minutes === 0) {
    errorEl.textContent = 'Duration must be at least 1 minute.';
    errorEl.classList.add('visible');
    return;
  }
  errorEl.classList.remove('visible');

  saveConfig(plate, email, ezCode, hours, minutes);

  var bookmarkletUrl = generateBookmarklet(plate, email, ezCode, hours, minutes);
  currentUserscript = generateUserscript(plate, email, ezCode, hours, minutes);

  var parkingUrl = 'https://pay.hangtag.io/en/park/' + ezCode;
  document.getElementById('bookmarkletLink').href = bookmarkletUrl;
  document.getElementById('urlAndroid').textContent = parkingUrl;
  document.getElementById('urlIOS').textContent = parkingUrl;
  document.getElementById('urlBookmarklet').textContent = parkingUrl;

  var output = document.getElementById('output');
  output.classList.add('visible');
  output.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.getElementById('btnDownload').addEventListener('click', function() {
  if (currentUserscript) downloadFile('parkingtool.user.js', currentUserscript);
});

document.getElementById('btnCopy').addEventListener('click', function() {
  var url = document.getElementById('bookmarkletLink').href;
  var btn = this;
  navigator.clipboard.writeText(url).then(function() {
    btn.textContent = 'Copied!';
    btn.classList.add('copied');
    setTimeout(function() { btn.textContent = 'Copy URL'; btn.classList.remove('copied'); }, 2000);
  });
});

document.getElementById('bookmarkletLink').addEventListener('click', function(e) {
  e.preventDefault();
});

loadConfig();

// ==UserScript==
// @name         ParkingTool
// @namespace    parkingtool
// @version      2.0
// @description  One-tap free parking via Hangtag API (no DOM manipulation)
// @match        https://pay.hangtag.io/en/park/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function() {
  'use strict';

  // ── Configuration ─────────────────────────────────────────
  var PLATE = 'REPLACE_ME';
  var EMAIL = 'REPLACE_ME@example.com';
  var HOURS = 1;
  var MINUTES = 0;
  // ──────────────────────────────────────────────────────────

  var RECAPTCHA_KEY = '6LdQ01MpAAAAAPmcZhtrKQNwOPT3Guh7l5XBvshp';
  var API_BASE = 'https://middleware-prod2.co.reefplatform.com';
  var EZ_CODE = window.location.pathname.split('/').pop();
  var CHANNEL = 'hangtag.io';

  function gql(path, query, variables, headers) {
    var body = { query: query };
    if (variables) body.variables = variables;
    var h = { 'Content-Type': 'application/json' };
    if (headers) { for (var k in headers) h[k] = headers[k]; }
    return fetch(API_BASE + path, {
      method: 'POST', headers: h, body: JSON.stringify(body)
    }).then(function(r) { return r.json(); });
  }

  function waitForRecaptcha() {
    return new Promise(function(resolve, reject) {
      var n = 0;
      var timer = setInterval(function() {
        if (window.grecaptcha && grecaptcha.execute) {
          clearInterval(timer);
          resolve();
        } else if (++n > 60) {
          clearInterval(timer);
          reject(new Error('reCAPTCHA not loaded'));
        }
      }, 500);
    });
  }

  async function run() {
    try {
      await waitForRecaptcha();

      var token = await grecaptcha.execute(RECAPTCHA_KEY, { action: 'submit' });

      var authData = await gql('/api/ia/open',
        '{ getGuestUserAccess { authenticationResponse { accessToken idToken } } }');
      var auth = authData.data.getGuestUserAccess.authenticationResponse;
      var headers = { identity: auth.idToken, authorization: auth.accessToken };

      var duration = 'P0Y0M0DT' + HOURS + 'H' + MINUTES + 'M0S';
      var quoteData = await gql('/api/posw',
        'mutation q($r: QuoteRequest) { createQuote(request: $r) { quoteId total currency } }',
        { r: { ezCode: EZ_CODE, duration: duration, reCaptchaToken: token } },
        headers);

      if (quoteData.errors) {
        alert('ParkingTool: ' + quoteData.errors[0].message);
        return;
      }

      var quote = quoteData.data.createQuote;
      if (parseFloat(quote.total) !== 0) {
        alert('ParkingTool: NOT free (' + quote.total + ' ' + quote.currency + '). Aborting.');
        return;
      }

      var orderData = await gql('/api/posw',
        'mutation o($r: OrderRequest) { createPendingOrder(request: $r) { orderId } }',
        { r: { quoteId: quote.quoteId, vehicleId: PLATE, notificationEmailAddress: EMAIL, channel: CHANNEL } },
        headers);

      if (orderData.errors) {
        alert('ParkingTool: ' + orderData.errors[0].message);
        return;
      }

      alert('Parking session started!');
    } catch (e) {
      alert('ParkingTool error: ' + e.message);
    }
  }

  run();
})();

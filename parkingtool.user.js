// ==UserScript==
// @name         ParkingTool
// @namespace    parkingtool
// @version      1.0
// @description  Auto-fill and start free parking session on hangtag.io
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

  var setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  function fire(el) {
    el.dispatchEvent(new Event('input', {bubbles: true}));
    el.dispatchEvent(new Event('change', {bubbles: true}));
  }
  function wait(ms) { return new Promise(function(r) { setTimeout(r, ms); }); }
  function find(sel, test) { return Array.from(document.querySelectorAll(sel)).find(test); }

  function waitForElement(testFn, timeout) {
    timeout = timeout || 15000;
    return new Promise(function(resolve, reject) {
      var elapsed = 0;
      var timer = setInterval(function() {
        var el = testFn();
        elapsed += 300;
        if (el) { clearInterval(timer); resolve(el); }
        else if (elapsed >= timeout) { clearInterval(timer); reject('Timed out'); }
      }, 300);
    });
  }

  async function run() {
    // Wait for form to load
    await waitForElement(function() {
      return document.querySelector('input[placeholder*="e.g."]');
    });

    // Set hours
    var hourBtn = find('[role="button"]', function(b) {
      return /^\d+ Hours?$/.test(b.textContent.trim());
    });
    if (hourBtn) {
      hourBtn.click();
      await wait(500);
      var hourOpt = find('[role="option"]', function(o) {
        var t = o.textContent.trim();
        return t === HOURS + ' Hour' || t === HOURS + ' Hours';
      });
      if (hourOpt) hourOpt.click();
      await wait(500);
    }

    // Set minutes
    var minBtn = find('[role="button"]', function(b) {
      return /^\d+ Minutes?$/.test(b.textContent.trim());
    });
    if (minBtn && parseInt(minBtn.textContent) !== MINUTES) {
      minBtn.click();
      await wait(500);
      var minOpt = find('[role="option"]', function(o) {
        var t = o.textContent.trim();
        return t === MINUTES + ' Minutes' || t === MINUTES + ' Minute';
      });
      if (minOpt) minOpt.click();
      await wait(500);
    }

    // Fill license plate
    var plateInput = document.querySelector('input[placeholder*="e.g."]');
    if (plateInput) { setter.call(plateInput, PLATE); fire(plateInput); }

    // Fill email
    var emailInput = document.querySelector('input[type="email"]');
    if (emailInput) { setter.call(emailInput, EMAIL); fire(emailInput); }

    await wait(500);

    // Click Get Quote
    var quoteBtn = find('button', function(b) {
      return b.textContent.trim() === 'Get Quote';
    });
    if (!quoteBtn) { alert('ParkingTool: Get Quote not found'); return; }
    quoteBtn.click();

    // Wait for Start Session button
    var startBtn = await waitForElement(function() {
      return find('button', function(b) {
        return b.textContent.indexOf('Start Session') !== -1 && !b.disabled;
      });
    });

    // Verify free and click
    if (startBtn.textContent.indexOf('FREE') !== -1) {
      startBtn.click();
      await wait(1000);
      alert('Parking session started!');
    } else {
      alert('ParkingTool: NOT free (' + startBtn.textContent.trim() + '). Aborting.');
    }
  }

  run();
})();

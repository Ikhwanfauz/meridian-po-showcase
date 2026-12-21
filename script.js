// =====================================================================
// Meridian PO Intake — Portfolio Showcase Script
// Dependency-free, lightweight interactions only.
// =====================================================================

(function () {
  'use strict';

  // ------------------------------------------------------------------
  // Fixed local mock data (synthetic only — no live sources)
  // ------------------------------------------------------------------
  var MOCK_POS = {
    valid: {
      id: 'valid',
      label: 'PO-SYNTH-APPROVAL',
      poNumber: 'SYNTH-PO-GMAIL-20261221-002',
      customer: 'SYNTH-M7042C-20261220A-CUSTOMER',
      currency: 'MYR',
      header: {
        poNumber: { value: 'SYNTH-PO-GMAIL-20261221-002', page: 1, excerpt: 'PO number: SYNTH-PO-GMAIL-20261221-002' },
        customerRef: { value: 'SYNTH-M7042C-20261220A-CUSTOMER', page: 1, excerpt: 'Customer reference: SYNTH-M7042C-20261220A-CUSTOMER' },
        currency: { value: 'MYR', page: 1, excerpt: 'Currency: MYR' }
      },
      lines: [
        { sku: 'BRG-6204', qty: 2, unit: 'EA', price: '100.00', page: 1, excerpt: 'BRG-6204 | Deep groove bearing | 2 | EA | RM100.00' },
        { sku: 'BELT-A42', qty: 3, unit: 'EA', price: '45.50', page: 1, excerpt: 'BELT-A42 | Industrial V-belt | 3 | EA | RM45.50' }
      ],
      agreedPrices: { 'BRG-6204': '100.00', 'BELT-A42': '45.50' },
      soNumber: 'SO-000001',
      valid: true
    },
    mismatch: {
      id: 'mismatch',
      label: 'PO-104 V1',
      poNumber: 'SYNTH-PO-GMAIL-20261221-001',
      customer: 'SYNTH-M7042C-20261220A-CUSTOMER',
      currency: 'MYR',
      header: {
        poNumber: { value: 'SYNTH-PO-GMAIL-20261221-001', page: 1, excerpt: 'PO number: SYNTH-PO-GMAIL-20261221-001' },
        customerRef: { value: 'SYNTH-M7042C-20261220A-CUSTOMER', page: 1, excerpt: 'Customer reference: SYNTH-M7042C-20261220A-CUSTOMER' },
        currency: { value: 'MYR', page: 1, excerpt: 'Currency: MYR' }
      },
      lines: [
        { sku: 'BRG-6204', qty: 2, unit: 'EA', price: '90.00', page: 1, excerpt: 'BRG-6204 | Deep groove bearing | 2 | EA | RM90.00' }
      ],
      agreedPrices: { 'BRG-6204': '100.00' },
      soNumber: null,
      valid: false
    }
  };

  // ------------------------------------------------------------------
  // Deterministic validation (mirrors backend rules, client-side only)
  // ------------------------------------------------------------------
  function validatePo(po) {
    var issues = [];
    var allOk = true;

    // Header fields must be present
    ['poNumber', 'customerRef', 'currency'].forEach(function (key) {
      var field = po.header[key];
      if (!field || !field.value) {
        issues.push(key + ': missing value on page ' + (field && field.page ? field.page : '?'));
        allOk = false;
      }
    });

    // Line validations
    po.lines.forEach(function (line, idx) {
      var lineNo = idx + 1;
      if (!line.sku) {
        issues.push('Line ' + lineNo + ': missing SKU');
        allOk = false;
      }
      if (!line.qty || line.qty <= 0) {
        issues.push('Line ' + lineNo + ': quantity must be positive');
        allOk = false;
      }
      var agreed = po.agreedPrices[line.sku];
      if (!agreed) {
        issues.push('Line ' + lineNo + ' (' + line.sku + '): no agreed price for this customer');
        allOk = false;
      } else if (String(line.price) !== String(agreed)) {
        issues.push('Line ' + lineNo + ' (' + line.sku + '): extracted RM' + line.price + ' != agreed RM' + agreed);
        allOk = false;
      }
    });

    return { ok: allOk, issues: issues };
  }

  // ------------------------------------------------------------------
  // Rendering helpers
  // ------------------------------------------------------------------
  var el = function (id) { return document.getElementById(id); };

  function badgeHtml(status) {
    if (status === 'ok') {
      return '<span class="badge badge-ok">verified</span>';
    }
    return '<span class="badge badge-block">blocked</span>';
  }

  function renderExtract(po) {
    var container = el('extract-fields');
    var html = '';

    // Header fields
    ['poNumber', 'customerRef', 'currency'].forEach(function (key) {
      var f = po.header[key];
      var status = (f && f.value) ? 'ok' : 'fail';
      var labelMap = { poNumber: 'PO number', customerRef: 'Customer reference', currency: 'Currency' };
      html +=
        '<div class="field-row">' +
        '<span class="field-name">' + labelMap[key] + '</span>' +
        '<span class="field-value">' + (f ? f.value : '—') + '</span>' +
        '<span class="field-evidence">page ' + (f ? f.page : '—') + ' · ' + (f ? f.excerpt : '—') + '</span>' +
        '<span class="field-badge">' + badgeHtml(status) + '</span>' +
        '</div>';
    });

    // Line items
    html += '<div style="margin-top:10px;"><strong style="font-size:12px;color:var(--text-muted);">Line items</strong></div>';
    po.lines.forEach(function (line, idx) {
      var agreed = po.agreedPrices[line.sku] || '—';
      var priceOk = String(line.price) === String(agreed);
      html +=
        '<div class="field-row">' +
        '<span class="field-name">Line ' + (idx + 1) + ' · ' + line.sku + '</span>' +
        '<span class="field-value">' + line.qty + ' × ' + line.unit + ' @ RM' + line.price + '</span>' +
        '<span class="field-evidence">page ' + line.page + ' · agreed RM' + agreed + '</span>' +
        '<span class="field-badge">' + (priceOk ? 'verified' : 'blocked') + '</span>' +
        '</div>';
    });

    container.innerHTML = html;
  }

  function renderValidation(po) {
    var container = el('validation-results');
    var result = validatePo(po);
    var html = '';

    if (result.ok) {
      html += '<div class="validate-item"><span>All checks passed</span><span class="check-ok">valid</span></div>';
    } else {
      result.issues.forEach(function (issue) {
        html += '<div class="validate-item"><span>' + issue + '</span><span class="check-fail">failed</span></div>';
      });
    }

    container.innerHTML = html;
    return result;
  }

  function renderSoResult(po) {
    var container = el('so-result');
    var rowsEl = el('so-rows');
    var emailEl = el('email-text');
    var html = '';

    po.lines.forEach(function (line, idx) {
      html +=
        '<tr>' +
        '<td>' + (idx + 1) + '</td>' +
        '<td><span class="mono">' + line.sku + '</span></td>' +
        '<td>' + line.qty + '</td>' +
        '<td>' + line.unit + '</td>' +
        '<td>RM ' + line.price + '</td>' +
        '</tr>';
    });
    rowsEl.innerHTML = html;

    emailEl.textContent =
      'Your purchase order ' + po.poNumber + ' has been confirmed. Sales order ' +
      po.soNumber + ' (' + po.currency + ') is now ordered for ' +
      po.customer + '. Lines: ' +
      po.lines.map(function (l) { return l.sku + ' ×' + l.qty; }).join(', ') + '.';

    container.style.display = 'block';
  }

  function setApproval(btn, msgEl, po, result) {
    if (result.ok) {
      btn.disabled = false;
      btn.textContent = 'Simulate approval';
      msgEl.textContent = '';
      msgEl.className = 'demo-msg';
    } else {
      btn.disabled = true;
      btn.textContent = 'Approval blocked';
      msgEl.textContent = 'Cannot approve: ' + result.issues.join('; ') + '.';
      msgEl.className = 'demo-msg error';
    }
    el('so-result').style.display = 'none';
  }

  // ------------------------------------------------------------------
  // Interactive demo wiring
  // ------------------------------------------------------------------
  var selectEl = el('po-select');
  var approveBtn = el('approve-btn');
  var approveMsg = el('approve-msg');

  function loadPo(poKey) {
    var po = MOCK_POS[poKey];
    renderExtract(po);
    var result = renderValidation(po);
    setApproval(approveBtn, approveMsg, po, result);
    el('so-result').style.display = 'none';
    approveBtn.dataset.poKey = poKey;
  }

  if (selectEl) {
    selectEl.addEventListener('change', function () {
      loadPo(selectEl.value);
    });
    loadPo(selectEl.value);
  }

  if (approveBtn) {
    approveBtn.addEventListener('click', function () {
      var poKey = approveBtn.dataset.poKey;
      var po = MOCK_POS[poKey];
      var result = validatePo(po);
      if (!result.ok) {
        setApproval(approveBtn, approveMsg, po, result);
        return;
      }
      // Simulate approval: write SO result + email confirmation
      approveBtn.disabled = true;
      approveBtn.textContent = 'Approved';
      approveMsg.textContent = 'Sales order ' + po.soNumber + ' created. One confirmation intent dispatched.';
      approveMsg.className = 'demo-msg ok';
      renderSoResult(po);
    });
  }

  // ------------------------------------------------------------------
  // Mobile navigation toggle
  // ------------------------------------------------------------------
  var navToggle = document.querySelector('.nav-toggle');
  var navMenu = document.getElementById('nav-menu');
  var navLinks = document.querySelectorAll('.nav-menu a');

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', function () {
      var isOpen = navMenu.classList.contains('open');
      navMenu.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
    });

    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        navMenu.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ------------------------------------------------------------------
  // Highlight active nav link based on scroll position
  // ------------------------------------------------------------------
  var sections = document.querySelectorAll('section[id]');
  var headerLinks = document.querySelectorAll('.nav-list a, .nav-menu a');

  function onScroll() {
    var scrollPos = window.pageYOffset || document.documentElement.scrollTop;
    var headerHeight = document.querySelector('.site-header') ? document.querySelector('.site-header').offsetHeight : 0;

    sections.forEach(function (section) {
      var top = section.offsetTop - headerHeight - 10;
      var bottom = top + section.offsetHeight;
      var id = section.getAttribute('id');

      if (scrollPos >= top && scrollPos < bottom) {
        headerLinks.forEach(function (link) {
          link.classList.remove('active');
          if (link.getAttribute('href') === '#' + id) {
            link.classList.add('active');
          }
        });
      }
    });
  }

  window.addEventListener('scroll', onScroll);
  onScroll();

})();

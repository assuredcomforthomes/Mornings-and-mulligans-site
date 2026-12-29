/* Shared site behavior: paid-ad offer flag, lead form, booking intent, sticky CTA. */
(function () {
  var FLAG = 'mm_mulligan10_ad';
  var ATTR_KEY = 'mm_attribution';
  var CAMPAIGN = 'mulligan10golf';
  var PAID_MEDIA = { cpc: true, paid_social: true };
  var ATTR_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'];
  var checkoutLockUntil = 0;
  var leadFired = false;

  function readParams() {
    try {
      return new URLSearchParams(window.location.search);
    } catch (err) {
      return new URLSearchParams();
    }
  }

  function readStoredAttribution() {
    try {
      var raw = sessionStorage.getItem(ATTR_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (err) {
      return {};
    }
  }

  function writeStoredAttribution(values) {
    try {
      sessionStorage.setItem(ATTR_KEY, JSON.stringify(values));
    } catch (err) {}
  }

  function captureAttribution() {
    var params = readParams();
    var stored = readStoredAttribution();
    ATTR_FIELDS.forEach(function (key) {
      var value = params.get(key);
      if (value) stored[key] = value;
    });
    writeStoredAttribution(stored);
    return stored;
  }

  function isPaidVisit(attribution) {
    var campaign = String(attribution.utm_campaign || '').toLowerCase();
    var medium = String(attribution.utm_medium || '').toLowerCase();
    return campaign === CAMPAIGN || !!PAID_MEDIA[medium];
  }

  function hasAdFlag() {
    try {
      return sessionStorage.getItem(FLAG) === '1';
    } catch (err) {
      return false;
    }
  }

  function setAdFlag() {
    try {
      sessionStorage.setItem(FLAG, '1');
    } catch (err) {}
  }

  function applyAdCallouts() {
    var attribution = captureAttribution();
    if (isPaidVisit(attribution)) setAdFlag();
    if (!hasAdFlag()) return;
    document.documentElement.classList.add('mm-mulligan10-ad');
    document.querySelectorAll('.mulligan10-callout').forEach(function (el) {
      el.hidden = false;
    });
  }

  function fillHiddenAttribution(form) {
    if (!form) return;
    var attribution = captureAttribution();
    ATTR_FIELDS.forEach(function (key) {
      var input = form.elements[key];
      if (input) input.value = attribution[key] || '';
    });
    var adField = form.elements.ad_visitor;
    if (adField) adField.value = hasAdFlag() ? '1' : '0';
    var pageField = form.elements.page_url;
    if (pageField) pageField.value = window.location.href;
  }

  function pushDataLayer(payload) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
  }

  function trackLead(form) {
    if (leadFired) return;
    leadFired = true;
    var attribution = captureAttribution();
    var payload = {
      event: 'lead',
      content_name: 'Spring 2027 Golf Dates',
      form_name: 'spring_2027_dates',
      ad_visitor: hasAdFlag() ? '1' : '0',
      utm_source: attribution.utm_source || '',
      utm_medium: attribution.utm_medium || '',
      utm_campaign: attribution.utm_campaign || '',
      utm_content: attribution.utm_content || '',
      utm_term: attribution.utm_term || ''
    };
    pushDataLayer(payload);
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'Lead', {
        content_name: 'Spring 2027 Golf Dates',
        content_category: 'spring_2027_dates'
      });
    }
  }

  function trackInitiateCheckout(source) {
    var now = Date.now();
    if (now < checkoutLockUntil) return;
    checkoutLockUntil = now + 1500;
    var attribution = captureAttribution();
    pushDataLayer({
      event: 'initiate_checkout',
      content_name: 'Mornings and Mulligans booking',
      checkout_source: source || 'booking_cta',
      utm_source: attribution.utm_source || '',
      utm_medium: attribution.utm_medium || '',
      utm_campaign: attribution.utm_campaign || ''
    });
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'InitiateCheckout', {
        content_name: 'Mornings and Mulligans booking'
      });
    }
  }

  function textLooksLikeBookingCta(text) {
    var value = String(text || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (!value) return false;
    return (
      value.indexOf('check availability') !== -1 ||
      value.indexOf('check dates') !== -1 ||
      value === 'book' ||
      value.indexOf('book ') === 0 ||
      value.indexOf('reserve') !== -1 ||
      value.indexOf('book direct') !== -1
    );
  }

  function setupBookingIntent() {
    document.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || !target.closest) return;
      var clickable = target.closest('a, button');
      if (!clickable) return;
      var href = clickable.getAttribute('href') || '';
      var label = clickable.textContent || clickable.getAttribute('aria-label') || '';
      if (
        href === '#book' ||
        href === '#booking-widget' ||
        href === '/#book' ||
        clickable.classList.contains('sticky-book') ||
        textLooksLikeBookingCta(label)
      ) {
        trackInitiateCheckout(label || href || 'booking_cta');
      }
    }, true);

    window.addEventListener('blur', function () {
      window.setTimeout(function () {
        var active = document.activeElement;
        if (!active) return;
        if (active.id === 'booking-iframe' || (active.tagName === 'IFRAME' && /hospitable|hsptb/i.test(active.src || active.title || ''))) {
          trackInitiateCheckout('hospitable_widget');
        }
      }, 0);
    });
  }

  function setupCopyCode() {
    var button = document.getElementById('copy-mulligan10');
    if (!button) return;
    button.addEventListener('click', function () {
      var code = 'MULLIGAN10';
      function done() {
        button.textContent = 'Copied MULLIGAN10';
        window.setTimeout(function () {
          button.textContent = 'Copy MULLIGAN10';
        }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(done).catch(function () {
          window.prompt('Copy this code', code);
        });
      } else {
        window.prompt('Copy this code', code);
        done();
      }
    });
  }

  function setupLeadForm() {
    var form = document.getElementById('spring-lead-form');
    if (!form) return;
    var status = document.getElementById('spring-lead-status');
    var thanks = document.getElementById('spring-lead-thanks');
    var button = form.querySelector('button[type=submit]');
    var tsField = form.elements.form_ts;
    if (tsField) tsField.value = String(Date.now());
    fillHiddenAttribution(form);

    function showStatus(text, isError) {
      if (!status) return;
      status.hidden = false;
      status.textContent = text;
      status.classList.toggle('is-error', !!isError);
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      fillHiddenAttribution(form);
      var name = (form.elements.name.value || '').trim();
      var email = (form.elements.email.value || '').trim();
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!name || !emailOk || !form.elements.preferred_month.value || !form.elements.golfers.value || !form.elements.guests.value) {
        showStatus('Please enter your name, a valid email, preferred month, golfers, and guests.', true);
        return;
      }
      if (button) {
        button.disabled = true;
        button.textContent = 'Sending...';
      }
      fetch('/api/spring-lead', {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
        credentials: 'same-origin'
      })
        .then(function (response) {
          return response.json().catch(function () { return { ok: false }; }).then(function (data) {
            return { ok: response.ok && data && data.ok, error: data && data.error };
          });
        })
        .then(function (result) {
          if (result.ok) {
            trackLead(form);
            form.hidden = true;
            if (status) status.hidden = true;
            if (thanks) {
              thanks.hidden = false;
              thanks.querySelectorAll('[data-thanks]').forEach(function (el) {
                var kind = el.getAttribute('data-thanks');
                el.hidden = hasAdFlag() ? kind !== 'ad' : kind !== 'general';
              });
            }
          } else {
            showStatus(result.error || 'The form could not be sent. Please try again, or check availability above.', true);
            if (button) {
              button.disabled = false;
              button.textContent = 'Send Me Open Spring 2027 Dates';
            }
          }
        })
        .catch(function () {
          showStatus('The form could not be sent. Please try again, or check availability above.', true);
          if (button) {
            button.disabled = false;
            button.textContent = 'Send Me Open Spring 2027 Dates';
          }
        });
    });
  }

  function setupStickyBook() {
    var btn = document.querySelector('.sticky-book');
    if (!btn) return;

    var widget = document.getElementById('booking-widget') || document.getElementById('book');
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    btn.addEventListener('click', function (event) {
      var href = btn.getAttribute('href') || '';
      if (href.charAt(0) !== '#') return;
      var target = document.querySelector(href);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });

    if (!widget) return;

    function widgetIsVisible() {
      var rect = widget.getBoundingClientRect();
      var viewHeight = window.innerHeight || document.documentElement.clientHeight;
      return rect.top < viewHeight - 24 && rect.bottom > 80;
    }

    function syncSticky() {
      btn.classList.toggle('is-away', widgetIsVisible());
    }

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function () {
        syncSticky();
      }, { threshold: [0, 0.01, 0.1, 0.25] });
      observer.observe(widget);
    }

    window.addEventListener('scroll', syncSticky, { passive: true });
    window.addEventListener('resize', syncSticky);
    syncSticky();
  }

  applyAdCallouts();
  setupBookingIntent();

  function onReady() {
    setupStickyBook();
    setupCopyCode();
    setupLeadForm();
    applyAdCallouts();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onReady);
  } else {
    onReady();
  }
})();

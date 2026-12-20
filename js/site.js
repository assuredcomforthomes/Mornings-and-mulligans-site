/* Shared site behavior: ad-clicker discount flag, sticky booking CTA. */
(function () {
  var FLAG = 'mm_mulligan10_ad';
  var CAMPAIGN = 'mulligan10golf';

  function readCampaign() {
    try {
      var params = new URLSearchParams(window.location.search);
      return (params.get('utm_campaign') || '').toLowerCase();
    } catch (err) {
      return '';
    }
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
    if (readCampaign() === CAMPAIGN) setAdFlag();
    if (!hasAdFlag()) return;
    document.documentElement.classList.add('mm-mulligan10-ad');
    document.querySelectorAll('.mulligan10-callout').forEach(function (el) {
      el.hidden = false;
    });
  }

  applyAdCallouts();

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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupStickyBook);
  } else {
    setupStickyBook();
  }
})();

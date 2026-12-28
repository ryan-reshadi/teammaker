/** Consent-only, anonymous root pageview. No event data from the application. */
export function safeLanding(location, navigator, referrer, hostname, dnt = '') {
  return location.protocol === 'https:' && location.host === hostname &&
    location.pathname === '/' && !location.search && !location.hash && referrer === '' &&
    !navigator.globalPrivacyControl &&
    ![navigator.doNotTrack, dnt, navigator.msDoNotTrack].some(x => ['1','yes'].includes(String(x ?? '').toLowerCase()));
}
const initialPath = typeof window === 'undefined' ? null : window.location.href;
let attempted = false;
let privateActivity = false;
export function mountVisitAnalytics(hostname, box, eligible = () => true) {
  if (!box) return () => {};
  let active = true, consent = false, disabled = false, sent = false;
  const allow = box.querySelector('[data-visit-allow]');
  const off = box.querySelector('[data-visit-off]');
  const status = box.querySelector('[data-visit-status]');
  const storageKey = 'public-visit-analytics-disabled-v1';
  const noAttribution = () => { try { return localStorage.getItem('__va_attribution') === null && localStorage.getItem(storageKey) !== '1'; } catch { return false; } };
  const safe = () => active && !disabled && !privateActivity && noAttribution() &&
    initialPath === 'https://' + hostname + '/' &&
    safeLanding(window.location, window.navigator, document.referrer, hostname, window.doNotTrack) && eligible();
  const hide = () => { consent = false; disabled = true; box.hidden = true; };
  const markPrivate = e => { if (!box.contains(e.target)) { privateActivity = true; hide(); } };
  if (!safe() || attempted || window.va || window.vaq) { box.hidden = true; return () => {}; }
  box.hidden = false;
  for (const event of ['click','input','change','submit','drop']) document.addEventListener(event, markPrivate, true);
  const navigation = () => { privateActivity = true; hide(); };
  for (const event of ['popstate','hashchange']) window.addEventListener(event, navigation);
  const stop = () => { consent = false; disabled = true; allow.disabled = true; off.disabled = true; try { localStorage.setItem(storageKey, '1'); } catch {} status.textContent = 'Visits will not be counted in this browser.'; };
  const start = () => {
    if (attempted || !safe() || window.va || window.vaq) return;
    attempted = true; consent = true; allow.disabled = true;
    const queue = function () { (window.vaq = window.vaq || []).push(arguments); };
    window.va = queue;
    window.va('beforeSend', event => {
      if (sent || !consent || !safe() || event?.type !== 'pageview') return null;
      let url; try { url = new URL(event.url); } catch { return null; }
      if (url.origin !== window.location.origin || url.pathname !== '/' || url.search || url.hash) return null;
      sent = true;
      status.textContent = 'One anonymous visit allowed. Nothing you do in the app is counted.';
      return {type: 'pageview', url: window.location.origin + '/'};
    });
    const script = document.createElement('script');
    script.src = '/_vercel/insights/script.js';
    script.referrerPolicy = 'no-referrer';
    script.dataset.disableAutoTrack = '1';
    script.dataset.viewEndpoint = '/_vercel/insights/view';
    script.defer = true;
    script.onload = () => { if (consent && safe() && !sent && window.va !== queue) window.va('pageview', {path: '/'}); };
    script.onerror = () => { consent = false; status.textContent = 'Visit counting is unavailable. The app still works.'; };
    document.head.append(script);
  };
  allow.addEventListener('click', start);
  off.addEventListener('click', stop);
  return () => {
    active = false; consent = false; box.hidden = true;
    allow.removeEventListener('click', start); off.removeEventListener('click', stop);
    for (const event of ['click','input','change','submit','drop']) document.removeEventListener(event, markPrivate, true);
    for (const event of ['popstate','hashchange']) window.removeEventListener(event, navigation);
  };
}

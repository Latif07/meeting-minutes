/* Meeting minutes — start-up: first draw, Android back button, notification taps, offline cache. */
'use strict';
render();
(() => {
  const appPlugin = window.capPlugin('App');
  if (appPlugin && appPlugin.addListener) Promise.resolve(appPlugin.addListener('backButton', () => { if (screenStack.length > 1) goBack(); else appPlugin.exitApp(); })).catch(() => { });
  const ln = window.capPlugin('LocalNotifications');
  if (ln && ln.addListener) Promise.resolve(ln.addListener('localNotificationActionPerformed', e => { const target = e && e.notification && e.notification.extra && e.notification.extra.go; if (target) go(target); })).catch(() => { });
})();
window.__MEETING_APP = true;
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && location.hostname !== 'localhost') navigator.serviceWorker.register('sw.js').catch(() => { });

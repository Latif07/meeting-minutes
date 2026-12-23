/* Meeting minutes — app shell: helpers, screen stack and click navigation. Loaded before meeting.js. */
'use strict';
const $ = (selector, el = document) => el.querySelector(selector);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// All UI text is Turkish; {0}, {1} placeholders are filled from the extra arguments
const t = (text, ...args) => text.replace(/\{(\d+)\}/g, (_, i) => args[+i]);
function toast(message) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = message; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
const localDateKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayDiff = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);

// Capacitor plugin by name; null in a normal browser. Each plugin is registered once.
const PLUGINS = {};
window.capPlugin = function (name) {
  const C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return null;
  if (PLUGINS[name]) return PLUGINS[name];
  try { PLUGINS[name] = typeof C.registerPlugin === 'function' ? C.registerPlugin(name) : (C.Plugins && C.Plugins[name]) || null; } catch (e) { PLUGINS[name] = null; }
  return PLUGINS[name];
};

// Screens: SCREENS[name](...args) draws into #app. The stack holds [name, args] pairs; the first entry is the home screen.
const SCREENS = {};
let screenStack = [['meetings', []]];
function render() { const [name, args] = screenStack[screenStack.length - 1]; (SCREENS[name] || SCREENS.meetings)(...args); }
function go(name, ...args) { screenStack.push([name, args]); render(); window.scrollTo(0, 0); }
function goBack() { if (screenStack.length > 1) screenStack.pop(); render(); window.scrollTo(0, 0); }
const header = (title, backVar = true) => `<header class="top">${backVar ? `<button class="back" data-go="back" aria-label="${t('Geri')}">‹</button>` : ''}<h1>${title}</h1></header>`;
// data-go="screen|arg1|arg2" on any element opens that screen; data-go="back" goes back
app.addEventListener('click', e => {
  const el = e.target.closest('[data-go]'); if (!el) return;
  if (el.dataset.go === 'back') return goBack();
  const [name, ...args] = el.dataset.go.split('|'); go(name, ...args);
});

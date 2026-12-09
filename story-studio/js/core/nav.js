/* Navigation facade — lets views import `go` without importing app.js
   (app.js registers the real implementation at boot). */
let impl = (module, param, sub, query) => {
  const parts = [module];
  if (param) parts.push(encodeURIComponent(param));
  if (sub) parts.push(encodeURIComponent(sub));
  location.hash = `#/${parts.join('/')}`;
};
export function registerNav(fn) { impl = fn; }
export function go(module, param = null, sub = null, query = null) { return impl(module, param, sub, query); }
export function route() { return { module: location.hash.replace(/^#\/?/, '').split('/')[0] || 'dashboard' }; }

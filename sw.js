/*
 * Retired RB Studio root service worker — now a self-unregistering kill switch.
 *
 * The root site is a plain static landing page and no longer needs a service
 * worker. Returning visitors who still have the old root worker installed will
 * fetch this file on the next update check. It installs, activates, removes the
 * old root-only precache, unregisters itself and reloads any open root-scope
 * tabs so they get the fresh landing page from the network.
 *
 * Project sites (/siralim-atlas/ and /FE-Field-Guide/) have their own scoped
 * service workers and caches; this script never touches them.
 */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // 1. Delete caches that belong to the old root shell only.
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys.map(async (key) => {
            try {
              const cache = await caches.open(key);
              const reqs = await cache.keys();
              const urls = reqs.map((req) => req.url);
              const hasOldRootShell = urls.some((url) =>
                /^https:\/\/irulansb\.github\.io\/(index\.html|registerSW\.js|workbox-[^/]+\.js)$/.test(url)
              );
              const touchesSibling = urls.some((url) =>
                /\/siralim-atlas(\/|$)|\/fe-field-guide(\/|$)/i.test(url)
              );
              if (hasOldRootShell && !touchesSibling) {
                await caches.delete(key);
              }
            } catch (_) {}
          })
        );
      } catch (_) {}

      // 2. Unregister this old root worker.
      try {
        await self.registration.unregister();
      } catch (_) {}

      // 3. Reload open landing-page tabs so they leave the old cached shell.
      try {
        const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        await Promise.all(
          clients.map((client) => {
            try {
              const url = new URL(client.url);
              if (url.origin === self.location.origin && url.pathname === "/") {
                return client.navigate(client.url).catch(() => {});
              }
            } catch (_) {}
            return Promise.resolve();
          })
        );
      } catch (_) {}
    })()
  );
});

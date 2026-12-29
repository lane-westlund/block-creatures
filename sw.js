// Adds the two headers that threads need and that some hosts (GitHub Pages) do not send. Keeps no copies of its own: every file is asked for anew,
// and the browser's own store answers when nothing has changed, so players always get the newest version.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
	const q = e.request;
	if (q.method !== "GET" || new URL(q.url).origin !== self.location.origin) return;
	e.respondWith((async () => {
		const r = await fetch(q.mode === "navigate" ? q.url : q, {cache: "no-cache"});
		if (r.status !== 200) return r;
		const h = new Headers(r.headers);
		h.set("Cross-Origin-Opener-Policy", "same-origin");
		h.set("Cross-Origin-Embedder-Policy", "require-corp");
		return new Response(r.body, {status: 200, statusText: r.statusText, headers: h});
	})());
});

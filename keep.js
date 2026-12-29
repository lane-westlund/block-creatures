// Breeding goes on when the computer takes the graphics away from the page (user 2026-12-29: breeding stopped when the Windows laptop's screen was locked). Godot answers that with a box
// "WebGL context lost, please reload the page", and an open box stops the whole page. Here the box is left out; app.gd (_keep) breeds on without drawing, and when the player is
// back it loads the page anew and goes on with the run.
(() => {
	const K = window.bcKeep = {lost: false, gen: 0};
	document.addEventListener("webglcontextlost", e => { if (e.target.id === "canvas") { e.stopImmediatePropagation(); K.lost = true; } }, true);   // before Godot's own
	// The tab's title tells the generation, also while the browser does not draw the page; "in the background" = the browser takes the page for hidden.
	const name = document.title;
	K.title = () => { const t = K.gen < 0 ? name : "Generation " + K.gen + (document.hidden ? " (in the background)" : "") + " - " + name; if (document.title !== t) document.title = t; };
	K.look = () => K.lost ? (document.hidden ? "hidden" : "seen") : "";
	K.again = run => { if (run) sessionStorage.bcResume = run; location.reload(); };
	K.run = () => { const r = sessionStorage.bcResume || ""; sessionStorage.removeItem("bcResume"); return r; };
	// Full speed while the screen is locked (user 2026-12-29, own idea): Chrome gives a hidden page the lowest priority, on Windows 11 also slow, saving cores; a page that plays
	// sound is left out of that. So: a hum far too low and quiet to hear (32 Hz, -63 dB; Chrome counts from -72 dB on). The tab shows a loudspeaker meanwhile.
	let ctx = null, gain = null;
	K.hum = on => {
		if (on && !ctx) {
			ctx = new AudioContext(); gain = ctx.createGain(); gain.gain.value = 0.001;
			const o = ctx.createOscillator(); o.frequency.value = 32; o.connect(gain).connect(ctx.destination); o.start();
		}
		if (ctx) on ? ctx.resume() : ctx.suspend();
		K.wants = on;
	};
	for (const e of ["pointerdown", "keydown"]) addEventListener(e, () => { if (K.wants && ctx.state !== "running") ctx.resume(); }, true);   // loaded anew: sound only after a click
	K.hums = () => !!ctx && ctx.state === "running";
	// Chrome's Energy Saver freezes busy hidden pages, but not one that holds a lock (developer.chrome.com/blog/freezing-on-energy-saver).
	if (navigator.locks) navigator.locks.request("block-creatures-" + Math.random(), () => new Promise(() => {}));
})();

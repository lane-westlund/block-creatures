// Breeding goes on when the computer takes the graphics away from the page (user 2026-12-29: breeding stopped when the Windows laptop's screen was locked). Godot answers that with a box
// "WebGL context lost, please reload the page", and an open box stops the whole page. Here the box is left out; app.gd (_keep) breeds on without drawing, and when the player is
// back it loads the page anew and goes on with the run.
(() => {
	const K = window.bcKeep = {lost: false, gen: 0, full: 1700};
	// How much memory the page has taken, in MB: it never gives any back and gets 2048 at most (2026-12-30: 300 random creatures filled it in 63 generations, the last save broke off).
	// Above `full` app.gd (_full) loads the page anew after a generation.
	const M = WebAssembly.Memory; let mem = null;
	WebAssembly.Memory = function (d) { K.max = d.maximum / 16; return mem = new M(d); }; WebAssembly.Memory.prototype = M.prototype;
	K.mb = () => mem ? Math.round(mem.buffer.byteLength / 1048576) : 0;
	document.addEventListener("webglcontextlost", e => { if (e.target.id === "canvas") { e.stopImmediatePropagation(); K.lost = true; } }, true);   // before Godot's own
	// The tab's title tells the generation, also while the browser does not draw the page; "in the background" = the browser takes the page for hidden.
	const name = document.title;
	K.title = gen => { const t = gen < 0 ? name : "Generation " + gen + (document.hidden ? " (in the background)" : "") + " - " + name; if (document.title !== t) document.title = t; };
	K.look = () => K.stop ? "stop" : K.lost ? (document.hidden ? "hidden" : "seen") : "";
	K.again = run => { if (run) sessionStorage.bcResume = run; location.reload(); };
	// Memory can also run out in the middle of a generation; the breeding then stands still without a word (tried 2026-12-30). So this looks every second, also when the game
	// itself is stuck: with less than 98 MB left (the engine takes up to 96 at a time) the page loads anew at once and breeds the generation in progress again. Twice at the same
	// generation, or before the first is saved = the run is too big for a page: it stops (K.stop, app.gd _keep) and says so.
	const watch = setInterval(() => {
		if (!K.id || !K.max || K.mb() <= K.max - 98 || K.look() === "hidden") return;
		clearInterval(watch);
		const at = K.id + " " + K.gen, before = K.done < 1 || sessionStorage.bcTight === at; sessionStorage.bcTight = at;
		console.log("page memory: " + K.mb() + " MB in the middle of generation " + K.gen + (before ? ", too big" : ""));
		if (before) { K.stop = true; return bcWait("This run needs more memory than a web page can have, so breeding has stopped. " + (K.done < 1 ? "Load this page again and breed with 100 creatures instead of 300." : "Generation " + K.done + " is saved. To get its creatures, load this page again, resume the run and stop it."), true); }
		bcWait("The page loads itself anew to free memory, then breeding goes on...");
		setTimeout(() => K.again(K.id), 1500);   // the browser has stored the last save
	}, 1000);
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

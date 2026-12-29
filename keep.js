// Breeding goes on when the computer takes the graphics away from the page (user 2026-12-29: breeding stopped when the Windows laptop's screen was locked). Godot answers that with a box
// "WebGL context lost, please reload the page", and an open box stops the whole page. Here the box is left out; app.gd (_keep) breeds on without drawing, and when the player is
// back it loads the page anew and goes on with the run.
(() => {
	const K = window.bcKeep = {lost: false, gen: 0};
	document.addEventListener("webglcontextlost", e => { if (e.target.id === "canvas") { e.stopImmediatePropagation(); K.lost = true; } }, true);   // before Godot's own
	K.look = () => K.lost ? (document.hidden ? "hidden" : "seen") : "";
	K.again = run => { if (run) sessionStorage.bcResume = run; location.reload(); };
	K.run = () => { const r = sessionStorage.bcResume || ""; sessionStorage.removeItem("bcResume"); return r; };
	// Chrome's Energy Saver freezes busy hidden pages, but not one that holds a lock (developer.chrome.com/blog/freezing-on-energy-saver).
	if (navigator.locks) navigator.locks.request("block-creatures-" + Math.random(), () => new Promise(() => {}));
})();

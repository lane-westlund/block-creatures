// The page's beat goes on while nobody sees it (another tab in front, the screen locked): the browser then stops requestAnimationFrame, and with it
// Godot and the breeding. A worker's clock is not stopped: it steps in when the browser's beat stays away.
(() => {
	if (!window.Worker) return;
	const raf = window.requestAnimationFrame.bind(window), asked = new Map();
	let id = 0, waiting = false, away = false, last = performance.now();
	const run = t => { const now = [...asked.values()]; asked.clear(); for (const f of now) { try { f(t); } catch (e) { reportError(e); } } last = performance.now(); };
	window.requestAnimationFrame = f => { asked.set(++id, f); if (!waiting) { waiting = true; raf(t => { waiting = false; away = false; run(t); }); } return id; };
	window.cancelAnimationFrame = i => { asked.delete(i); };
	const clock = new Worker(URL.createObjectURL(new Blob(["onmessage = e => setTimeout(() => postMessage(0), e.data)"], {type: "text/javascript"})));
	clock.onmessage = () => {
		if (asked.size && (away || document.hidden || performance.now() - last > 1000)) { away = true; run(performance.now()); }
		clock.postMessage(away ? 4 : 100);   // asked anew each time: nothing piles up behind a long step
	};
	clock.postMessage(100);
})();

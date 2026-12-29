// First visit at a host without the headers for threads: sw.js adds them, once it runs the page is loaded again (no more than 3 times).
(() => {
	if (window.crossOriginIsolated) { sessionStorage.removeItem("bcTries"); return; }
	const n = +(sessionStorage.bcTries || 0);
	if (!navigator.serviceWorker || n >= 3) return;   // Godot says what is missing
	document.head.insertAdjacentHTML("beforeend", "<style>#status-notice{display:none!important}</style>");   // not meanwhile
	navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).then(() => { sessionStorage.bcTries = n + 1; location.reload(); });
})();

// The creature skin's drawing programs take the graphics card's driver long to translate (7 s on the laptop, about 20 s on the user's Windows one: "webpage not responding"), and Godot
// waits for each. So they are translated beforehand, in the background, while the code is on the screen; when Godot then asks for one of them, it gets the finished one.
// programs.json: the programs Godot asked for in a whole play-through (link/record.mjs; record again after a change of Godot or of a shader). One that is not in it, or differs on
// some computer, is translated when Godot asks for it, as before.
(() => {
	const W = window.bcWarm = {done: 0, all: 0, state: "off", ms: 0, hit: 0, miss: 0};
	const P = WebGL2RenderingContext.prototype, O = {}, ready = new Map(), known = new Set(), linked = new Set();
	const key = (v, f) => v + "\u0000" + f, wrap = (k, f) => { O[k] = P[k]; P[k] = f; };
	let gl = null, head = null;
	// Godot's side. A shader whose text is prepared needs no translation of its own (__skip); a program with prepared texts stands for the finished one (__is).
	wrap("createShader", function (type) { const s = O.createShader.call(this, type); if (s) s.__type = type; return s; });
	wrap("shaderSource", function (s, t) { gl = gl || this; s.__text = t; if (!head && t.includes("#define MAX_LIGHT_DATA_STRUCTS")) head = t; return O.shaderSource.call(this, s, t); });
	wrap("compileShader", function (s) { if (this === gl && known.has(s.__text)) { s.__skip = true; return; } return O.compileShader.call(this, s); });
	wrap("getShaderParameter", function (s, w) { return s && s.__skip && w === this.COMPILE_STATUS ? true : O.getShaderParameter.call(this, s, w); });
	wrap("attachShader", function (p, s) { p[s.__type === this.VERTEX_SHADER ? "__v" : "__f"] = s; return O.attachShader.call(this, p, s); });
	wrap("linkProgram", function (p) {
		if (p.__v && p.__f) {
			const k = key(p.__v.__text, p.__f.__text), q = this === gl && ready.get(k);
			linked.add(k);
			if (q) { ready.delete(k); p.__is = q; W.hit++; return; }
			if (W.state !== "off") W.miss++;
			for (const s of [p.__v, p.__f]) if (s.__skip) { s.__skip = false; O.compileShader.call(this, s); }
		}
		return O.linkProgram.call(this, p);
	});
	for (const k of ["useProgram", "getProgramParameter", "getProgramInfoLog", "getUniformLocation", "getUniformBlockIndex", "getUniformIndices", "uniformBlockBinding", "getAttribLocation", "getActiveUniform", "getActiveUniforms",
		"getActiveAttrib", "getActiveUniformBlockName", "getActiveUniformBlockParameter", "getFragDataLocation", "getUniform", "getTransformFeedbackVarying", "validateProgram", "isProgram"])
		wrap(k, function (p, ...a) { return O[k].call(this, p && p.__is || p, ...a); });
	wrap("deleteProgram", function (p) { if (p && p.__is) O.deleteProgram.call(this, p.__is); return O.deleteProgram.call(this, p); });
	// The numbers in the head of Godot's programs that depend on the graphics card: as in the ones it has asked for here.
	const fit = s => head ? s.replace(/^#define (MAX_(?:LIGHT_DATA_STRUCTS|DIRECTIONAL_LIGHT_DATA_STRUCTS|FORWARD_LIGHTS|ROUGHNESS_LOD|DECALS)|GLOBAL_SHADER_UNIFORM_TEXTURE_WIDTH_SHIFT) .*$/gm,
		(l, n) => (head.match(new RegExp("^#define " + n + " .*$", "m")) || [l])[0]) : s;
	W.start = async () => {
		if (W.state !== "off") return;
		W.state = "busy"; const t0 = performance.now();
		try {
			const ext = gl && gl.getExtension("KHR_parallel_shader_compile");
			if (!ext) { W.state = "none"; return; }   // it would only stand still earlier
			const d = await (await fetch("programs.json")).json(), text = d.s.map(fit), todo = d.p.filter(p => !linked.has(key(text[p[0]], text[p[1]]))), made = {}, wait = [];
			W.all = todo.length;
			const shader = (type, i) => { if (made[i]) return made[i]; const s = made[i] = O.createShader.call(gl, type); O.shaderSource.call(gl, s, text[i]); O.compileShader.call(gl, s); return s; };
			// Two at a time: some drivers translate only while everything else waits, so in small portions.
			while (todo.length || wait.length) {
				while (todo.length && wait.length < 2) {
					const [v, f, at, tf] = todo.shift(), p = gl.createProgram();
					O.attachShader.call(gl, p, shader(gl.VERTEX_SHADER, v)); O.attachShader.call(gl, p, shader(gl.FRAGMENT_SHADER, f));
					for (const [n, name] of at) gl.bindAttribLocation(p, n, name);
					if (tf) gl.transformFeedbackVaryings(p, tf[0], tf[1]);
					O.linkProgram.call(gl, p); gl.flush(); wait.push([p, text[v], text[f]]);
				}
				await new Promise(r => setTimeout(r, 30));
				if (gl.isContextLost()) throw new Error("context lost");
				for (let i = 0; i < wait.length; i++) if (O.getProgramParameter.call(gl, wait[i][0], ext.COMPLETION_STATUS_KHR)) {
					const [p, v, f] = wait.splice(i--, 1)[0]; W.done++;
					if (O.getProgramParameter.call(gl, p, gl.LINK_STATUS)) { if (!linked.has(key(v, f))) { ready.set(key(v, f), p); known.add(v); known.add(f); } }
					else W.why = W.why || O.getProgramInfoLog.call(gl, p);
				}
			}
			W.state = "done";
		} catch (e) { W.state = "none"; W.why = String(e); }
		W.ms = Math.round(performance.now() - t0);
	};
	W.look = () => W.state === "busy" ? W.done + "/" + W.all : "";
})();

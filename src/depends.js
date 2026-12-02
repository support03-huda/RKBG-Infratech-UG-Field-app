// Last edited: 2026-12-01
// 2026-12-01: Frappe "depends_on" conditions (e.g. eval:doc.survey_status=='Done' && !doc.is_mobilization) checked on
// the phone, so a section screen shows the same fields as the desk form. A small, safe reader (no eval): doc.field,
// 'text', numbers, ! && || == != === !== > < >= <=, ( ), cint(x), [..].includes(x). Anything it cannot read = shown.

function tokens(src) {
	const out = [];
	const re = /\s*(?:(doc\.[A-Za-z_][\w]*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(\d+(?:\.\d+)?)|(===|!==|==|!=|>=|<=|&&|\|\||[!<>()[\],.])|([A-Za-z_]\w*))/y;
	let i = 0;
	while (i < src.length) {
		re.lastIndex = i;
		const m = re.exec(src);
		if (!m || m[0].length === 0) {
			if (/^\s*$/.test(src.slice(i))) break;
			throw new Error("token");
		}
		i = re.lastIndex;
		if (m[1]) out.push({ k: "field", v: m[1].slice(4) });
		else if (m[2]) out.push({ k: "val", v: m[2].slice(1, -1) });
		else if (m[3]) out.push({ k: "val", v: Number(m[3]) });
		else if (m[4]) out.push({ k: "op", v: m[4] });
		else out.push({ k: "name", v: m[5] });
	}
	return out;
}

function parse(list, doc) {
	let p = 0;
	const peek = () => list[p];
	const isOp = (v) => peek() && peek().k === "op" && peek().v === v;
	const take = (v) => { if (!isOp(v)) throw new Error("expected " + v); p++; };

	function primary() {
		const t = list[p++];
		if (!t) throw new Error("end");
		if (t.k === "val") return t.v;
		if (t.k === "field") return doc[t.v];
		if (t.k === "name") {
			if (t.v === "true") return true;
			if (t.v === "false") return false;
			if (t.v === "null" || t.v === "undefined") return null;
			if (t.v === "cint" || t.v === "flt") { take("("); const x = or(); take(")"); return t.v === "cint" ? parseInt(x, 10) || 0 : parseFloat(x) || 0; }
			throw new Error("name");
		}
		if (t.v === "(") { const x = or(); take(")"); return x; }
		if (t.v === "[") {
			const arr = [];
			while (!isOp("]")) { arr.push(or()); if (isOp(",")) p++; }
			take("]");
			if (isOp(".")) {
				p++;
				const fn = list[p++];
				if (!fn || fn.v !== "includes") throw new Error("method");
				take("(");
				const x = or();
				take(")");
				return arr.includes(x);
			}
			return arr;
		}
		if (t.v === "!") return !primary();
		throw new Error("bad");
	}
	function compare() {
		let a = primary();
		for (;;) {
			const t = peek();
			if (!t || t.k !== "op" || !["==", "!=", "===", "!==", ">", "<", ">=", "<="].includes(t.v)) return a;
			p++;
			const b = primary();
			// eslint-disable-next-line eqeqeq
			a = t.v === "==" ? a == b : t.v === "!=" ? a != b : t.v === "===" ? a === b : t.v === "!==" ? a !== b
				: t.v === ">" ? a > b : t.v === "<" ? a < b : t.v === ">=" ? a >= b : a <= b;
		}
	}
	function and() { let a = compare(); while (isOp("&&")) { p++; const b = compare(); a = a && b; } return a; }
	function or() { let a = and(); while (isOp("||")) { p++; const b = and(); a = a || b; } return a; }
	const r = or();
	if (p < list.length) throw new Error("rest");
	return r;
}

// true when the field should show (no condition, or the condition holds, or it cannot be read)
export function shows(cond, doc) {
	if (!cond) return true;
	const c = String(cond).trim();
	if (!c.startsWith("eval:")) return !!doc[c];
	try {
		return !!parse(tokens(c.slice(5)), doc);
	} catch {
		return true;
	}
}

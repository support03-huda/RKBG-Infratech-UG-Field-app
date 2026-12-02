// Last edited: 2026-11-30
// 2026-11-28: calls to the Frappe site (session cookie after login + CSRF token from underground.mobile.boot).
// All data lives in Frappe; no business rule here.
export const M = "underground.mobile.";
export const DPR = "underground.underground.doctype.ug_daily_progress.ug_daily_progress.";
export const SITE = "underground.underground.doctype.ug_site.ug_site.";

let base = "";
let csrf = "";
export const setServer = (url) => { base = String(url || "").trim().replace(/\/+$/, ""); };
export const getServer = () => base;
export const setCsrf = (token) => { csrf = token || ""; };
export const fileUrl = (path) => (!path ? null : /^https?:/.test(path) ? path : base + path);

export class ApiError extends Error {
	constructor(message, { status = 0, network = false } = {}) {
		super(message);
		this.status = status;
		this.network = network;
	}
}

const strip = (html) => String(html || "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim();

function errorText(data) {
	try {
		if (data._server_messages) return JSON.parse(data._server_messages).map((m) => strip(JSON.parse(m).message)).join("\n");
	} catch { /* fall through */ }
	if (data.exception) return strip(String(data.exception).split(":").slice(1).join(":") || data.exception);
	return data.message ? strip(String(data.message)) : "";
}

export async function call(method, args = {}, { post = false, timeout = 30000 } = {}) {
	if (!base) throw new ApiError("Server not set");
	const headers = { Accept: "application/json", "X-Frappe-CSRF-Token": csrf };
	let url = `${base}/api/method/${method}`;
	const ctrl = new AbortController();
	const timer = setTimeout(() => ctrl.abort(), timeout);
	const opts = { credentials: "include", headers, signal: ctrl.signal };
	if (post) {
		opts.method = "POST";
		headers["Content-Type"] = "application/json";
		opts.body = JSON.stringify(args);
	} else {
		const q = Object.entries(args).filter(([, v]) => v !== undefined && v !== null)
			.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(typeof v === "object" ? JSON.stringify(v) : v)}`);
		if (q.length) url += "?" + q.join("&");
	}
	let res;
	try {
		res = await fetch(url, opts);
	} catch {
		throw new ApiError("offline", { network: true });
	} finally {
		clearTimeout(timer);
	}
	let data = {};
	try { data = await res.json(); } catch { /* empty body */ }
	if (!res.ok) throw new ApiError(errorText(data) || `Error ${res.status}`, { status: res.status });
	return data.message;
}

export const login = (usr, pwd) => call("login", { usr, pwd }, { post: true });
export async function logout() {
	try { await call("logout", {}, { post: true }); } catch { /* already out */ }
}

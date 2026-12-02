// Last edited: 2026-12-01
// 2026-11-28: phone-side storage. "queue" = entries waiting to reach Frappe (photos as files in the app's own
// folder), "cache" = last data read, shown when there is no network. Temporary only: Frappe is the real store.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { File, Directory, Paths } from "expo-file-system";

const Q = "ug_queue";
const C = "ug_cache:";

export function uid() {
	return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
}

export async function getSetting(key, fallback = null) {
	try { const v = await AsyncStorage.getItem("ug_set:" + key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; }
}
export async function setSetting(key, value) {
	try { await AsyncStorage.setItem("ug_set:" + key, JSON.stringify(value)); } catch { /* ignore */ }
}

// 2026-12-01: the server to use. The phone keeps the one typed on the login screen, but when the app's own default
// (app.json extra.serverUrl) changes - e.g. test server -> live site - a phone still on the old default moves to the
// new one, and the old server's saved data is dropped. A server typed by hand (not the old default) is kept.
export async function getServer(appDefault) {
	const def = appDefault || "";
	const lastDef = await getSetting("server_default", null);
	let server = await getSetting("server", def);
	if (lastDef !== def) {
		if (!server || lastDef === null || server === lastDef) {
			if (server && server !== def) await clearCache().catch(() => null);
			server = def;
			await setSetting("server", server);
		}
		await setSetting("server_default", def);
	}
	return server;
}

// ---- cache
export async function cached(key, fn) {
	try {
		const data = await fn();
		AsyncStorage.setItem(C + key, JSON.stringify({ data, at: Date.now() })).catch(() => null);
		return { data, stale: false };
	} catch (e) {
		if (!e.network) throw e;
		const hit = await AsyncStorage.getItem(C + key);
		if (hit) return { ...JSON.parse(hit), stale: true };
		throw e;
	}
}
export async function clearCache() {
	const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(C));
	if (keys.length) await AsyncStorage.multiRemove(keys);
}

// ---- queue
export async function queueAll() {
	try { return JSON.parse((await AsyncStorage.getItem(Q)) || "[]"); } catch { return []; }
}
async function queueSave(items) {
	await AsyncStorage.setItem(Q, JSON.stringify(items));
}
export async function queueGet(id) {
	return (await queueAll()).find((x) => x.id === id) || null;
}
export async function queuePut(item) {
	const items = (await queueAll()).filter((x) => x.id !== item.id);
	items.push(item);
	await queueSave(items);
}
export async function queueDelete(id, { files = true } = {}) {
	const items = await queueAll();
	const it = items.find((x) => x.id === id);
	if (it && files) (it.photos || []).forEach((p) => deletePhotoFile(p.uri));
	await queueSave(items.filter((x) => x.id !== id));
}

// ---- photo files kept until sent
function photoDir() {
	const d = new Directory(Paths.document, "ugqueue");
	if (!d.exists) d.create();
	return d;
}
export async function keepPhoto(tmpUri) {
	const dest = new File(photoDir(), uid() + ".jpg");
	await new File(tmpUri).copy(dest);
	return dest.uri;
}
export function deletePhotoFile(uri) {
	try { const f = new File(uri); if (f.exists) f.delete(); } catch { /* gone */ }
}
export async function photoBase64(uri) {
	return new File(uri).base64();
}

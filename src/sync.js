// Last edited: 2026-12-02
// 2026-11-30: also the site Survey (kind "survey": save_survey, then add_survey_photo per photo)
// 2026-11-28: sends queued Daily Progress to Frappe - numbers first (underground.mobile.save_dpr: same site + date
// = same DPR, so a retry makes no duplicate), then each photo (add_dpr_photo with its own id). A photo / entry
// leaves the phone only after Frappe saved it.
import NetInfo from "@react-native-community/netinfo";
import { call, M } from "./api";
import { queueAll, queuePut, queueDelete, deletePhotoFile, photoBase64 } from "./store";

let running = false;
const listeners = new Set();
export const onQueueChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const changed = () => listeners.forEach((fn) => fn());

export async function queueDpr(item) {
	await queuePut({ ...item, failed: false, error: "", at: Date.now() });
	changed();
	syncAll();
}
export const queueSurvey = (item) => queueDpr({ ...item, kind: "survey" }); // 2026-11-30

async function sendItem(it) {
	if (it.kind === "survey") return sendSurvey(it); // 2026-11-30
	if (!it.dpr || it.dirty) {
		const r = await call(M + "save_dpr", { ug_site: it.site, progress_date: it.date, values: it.values }, { post: true });
		it.dpr = r.name;
		it.dirty = false;
		await queuePut(it);
		changed();
	}
	while (it.photos.length) {
		const p = it.photos[0];
		const data = await photoBase64(p.uri);
		await call(M + "add_dpr_photo", {
			dpr: it.dpr, client_id: p.id, data, latitude: p.lat, longitude: p.lng,
			taken_on: p.taken_on, accuracy: p.acc, caption: p.caption || "",
		}, { post: true, timeout: 120000 });
		deletePhotoFile(p.uri);
		it.photos.shift();
		await queuePut(it);
		changed();
	}
	await queueDelete(it.id, { files: false });
	changed();
}

// 2026-11-30: survey = UG Site fields + Survey Photos rows
async function sendSurvey(it) {
	if (it.dirty) {
		await call(M + "save_survey", { site: it.site, values: it.values }, { post: true });
		it.dirty = false;
		await queuePut(it);
		changed();
	}
	while (it.photos.length) {
		const p = it.photos[0];
		const data = await photoBase64(p.uri);
		await call(M + "add_survey_photo", {
			site: it.site, client_id: p.id, data, latitude: p.lat, longitude: p.lng,
			taken_on: p.taken_on, accuracy: p.acc, caption: p.caption || "",
		}, { post: true, timeout: 120000 });
		deletePhotoFile(p.uri);
		it.photos.shift();
		await queuePut(it);
		changed();
	}
	// 2026-12-02: "Save permanently" chosen - lock the survey section now that everything is in the ERP
	if (it.lock) {
		await call(M + "lock_site_section", { site: it.site, fieldname: "survey_status" }, { post: true });
		it.lock = false;
		await queuePut(it);
	}
	await queueDelete(it.id, { files: false });
	changed();
}

export async function syncAll({ retryFailed = false } = {}) {
	if (running) return;
	const net = await NetInfo.fetch();
	if (net.isConnected === false) return;
	running = true;
	try {
		const items = (await queueAll()).sort((a, b) => a.at - b.at);
		for (const it of items) {
			if (it.failed && !retryFailed) continue;
			try {
				await sendItem(it);
			} catch (e) {
				if (e.network) break;
				if (e.status === 401 || e.status === 403) break;
				it.failed = true;
				it.error = e.message;
				await queuePut(it);
				changed();
			}
		}
	} finally {
		running = false;
		changed();
	}
}

let started = false;
export function startAutoSync() {
	if (started) return;
	started = true;
	NetInfo.addEventListener((s) => { if (s.isConnected) syncAll(); });
	setInterval(() => syncAll(), 60000);
	syncAll();
}

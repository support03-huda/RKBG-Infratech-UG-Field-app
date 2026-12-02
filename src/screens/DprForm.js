// Last edited: 2026-12-02
// 2026-11-30: calendar button - any past date, not only the last 7 days
// 2026-11-28: Daily Progress (vendor / field). Saved on the phone first (queue), then sent to the site's
// UG Daily Progress record (one per site per day) with each camera photo + GPS + time. Metres here, km in Frappe.
// 2026-11-30: new look - teal date strip, camera tile, orange Save
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { call, M, fileUrl } from "../api";
import { queueGet, deletePhotoFile } from "../store";
import { t } from "../i18n";
import { queueDpr } from "../sync";
import CameraScreen from "../CameraScreen";
import { Badge, Btn, Card, DateButton, DecisionBanner, Field, Header, Icon, Status, T, C, date, isoDate, num, s, today, useData, useNav } from "../ui";

const toM = (km) => (km ? String(Math.round(Number(km) * 100000) / 100) : "");
const toKm = (m) => (Number(m) || 0) / 1000;
const EMPTY = { td: "", blowing: "", ibd: "", chambers: "", chainage: "", remarks: "" };

export default function DprForm({ site, date: firstDate, name: dprName }) {
	const nav = useNav();
	const { data: x, loading, error } = useData("site:" + site, () => call(M + "site_detail", { site }), [site]);
	const [day, setDay] = useState(firstDate || today());
	const [v, setV] = useState(EMPTY);
	const [photos, setPhotos] = useState([]);
	const [existing, setExisting] = useState(null);
	const [camera, setCamera] = useState(null); // null | "start" | "end" | "other"
	const [msg, setMsg] = useState("");
	const [err, setErr] = useState("");
	const key = `dpr:${site}:${day}`;

	// what is already there for this day: the unsent entry on the phone, else the DPR in Frappe
	useEffect(() => {
		let off = false;
		(async () => {
			const q = await queueGet(key);
			if (off) return;
			setExisting(null); // 2026-11-30: after the await (lint: no setState straight in an effect)
			if (q) {
				const a = q.values;
				setV({ td: toM(a.td_km), blowing: toM(a.cable_blowing_km), ibd: a.ibd_m ? String(a.ibd_m) : "", chambers: a.chambers ? String(a.chambers) : "", chainage: a.section_chainage || "", remarks: a.remarks || "" });
				setPhotos(q.photos || []);
				return;
			}
			setPhotos([]);
			// 2026-12-02: a DPR older than the site's last 30 (e.g. from My Work) is found by its name
			const found = x && ((x.dprs || []).find((d) => d.progress_date === day) || (dprName && day === firstDate ? { name: dprName } : null));
			if (!found) { setV(EMPTY); return; }
			try {
				const d = await call(M + "dpr_detail", { name: found.name });
				if (off) return;
				setExisting(d);
				setV({ td: toM(d.td_km), blowing: toM(d.cable_blowing_km), ibd: d.ibd_m ? String(d.ibd_m) : "", chambers: d.chambers ? String(d.chambers) : "", chainage: d.section_chainage || "", remarks: d.remarks || "" });
			} catch {
				if (!off) setExisting({ ...found, photos: [] });
			}
		})();
		return () => { off = true; };
	}, [key, x, day, dprName, firstDate]);

	// 2026-12-01: Approved and Rejected (final) cannot be changed; Needs Correction can, and goes back as Pending
	// 2026-12-02: only Approved is locked; a Rejected / Needs Correction DPR is corrected here and goes back to the PM
	const locked = !!existing && existing.approval_status === "Approved";
	const sentBack = !!existing && ["Rejected", "Needs Correction"].includes(existing.approval_status);
	const showIbd = x && (x.ibd_included || ["IBD", "FTTB"].includes(x.work_type));
	const label = `${x ? x.node_id || site : site} · ${date(day)}`;
	const set = (k) => (val) => setV({ ...v, [k]: val });

	// 2026-11-30: the two port photos (caption = PORTS name, read by the desk "Photo distance check"); a new one
	// replaces the old one, on the phone and (by caption) in Frappe
	const serverPhotos = (existing && existing.photos) || [];
	const portOf = (list, key) => list.find((p) => isPort(p.caption, key));
	const port = (key) => portOf(photos, key) || portOf(serverPhotos, key);
	function addPhoto(p) {
		setPhotos((a) => {
			const keep = p.caption ? a.filter((y) => (y.caption === p.caption ? (deletePhotoFile(y.uri), false) : true)) : a;
			return [...keep, p];
		});
	}

	async function save() {
		setErr("");
		const missing = Object.keys(PORTS).filter((k) => !port(k)).map((k) => t(PORTS[k]));
		if (missing.length) { setErr(`${t("Photo missing")}: ${missing.join(", ")}`); return; }
		const values = {
			td_km: toKm(v.td), cable_blowing_km: toKm(v.blowing), chambers: parseInt(v.chambers, 10) || 0,
			section_chainage: v.chainage, remarks: v.remarks,
		};
		if (showIbd) values.ibd_m = Number(v.ibd) || 0;
		await queueDpr({ id: key, site, date: day, values, photos, dirty: true, label: x ? x.node_id || site : site });
		setMsg(t("Saved on phone. Will send when online."));
		setTimeout(() => nav.pop(), 1000);
	}

	if (camera) {
		const caption = PORTS[camera] || "";
		return <CameraScreen label={label} caption={caption} single={!!caption} onPhoto={addPhoto} onClose={() => setCamera(null)} />;
	}
	const others = [...serverPhotos.filter((p) => !isPort(p.caption)), ...photos.filter((p) => !isPort(p.caption))];

	return (
		<View style={{ flex: 1 }}>
			<Header back title={t("Daily Progress")} />
			<ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
				<Status loading={loading && !x} error={error && !x ? error : ""} />
				{/* 2026-11-30: teal card - site + a 7-day date strip (selected day in an orange circle) */}
				<Card tone="teal">
					<T light bold numberOfLines={1}>{x ? x.node_id || site : site}</T>
					<T light small numberOfLines={1} style={{ opacity: 0.75 }}>{x ? x.node_name : ""}</T>
					<View style={st.month}>
						<T light bold style={{ fontSize: 16 }}>{MONTHS[Number(day.slice(5, 7)) - 1]} {day.slice(0, 4)}</T>
						<DateButton value={day} onChange={setDay} max={today()} size={26} />
					</View>
					<View style={st.days}>
						{lastDays(day).map((d) => {
							const on = d.iso === day;
							return (
								<Pressable key={d.iso} onPress={() => setDay(d.iso)} style={st.day} hitSlop={4}>
									<T light small style={{ opacity: 0.7 }}>{d.wd}</T>
									<View style={[st.dayNum, on && { backgroundColor: C.orange }]}><T light bold>{d.n}</T></View>
								</Pressable>
							);
						})}
					</View>
					{existing ? (
						<View style={[s.cardHead, { marginTop: 12 }]}>
							<T light small style={{ opacity: 0.75 }}>{existing.name}</T>
							<Badge text={existing.approval_status || "Pending"} />
						</View>
					) : null}
					{existing && existing.rejection_reason ? <T small color="#FFB4B4">{existing.rejection_reason}</T> : null}
				</Card>
				{/* 2026-12-02: the PM's decision, highlighted */}
				{existing && existing.approval_status && existing.approval_status !== "Pending" ? (
					<DecisionBanner status={existing.approval_status} reason={existing.rejection_reason}
						hint={sentBack ? t("Correct it below and Save: it goes back to the PM for approval.") : locked ? t("This DPR is approved and locked.") : null} />
				) : null}
				<Card>
					<T bold style={{ fontSize: 16, marginBottom: 10 }}>{t("Today's work")}</T>
					<Field label={t("Trenching & Ducting (m)")} value={v.td} onChangeText={set("td")} keyboardType="decimal-pad" editable={!locked} />
					<Field label={t("Chambers")} value={v.chambers} onChangeText={set("chambers")} keyboardType="number-pad" editable={!locked} />
					<Field label={t("Cable Blowing (m)")} value={v.blowing} onChangeText={set("blowing")} keyboardType="decimal-pad" editable={!locked} />
					{showIbd ? <Field label={t("IBD (m)")} value={v.ibd} onChangeText={set("ibd")} keyboardType="decimal-pad" editable={!locked} /> : null}
					<Field label={t("Chainage / Section")} value={v.chainage} onChangeText={set("chainage")} editable={!locked} />
					<Field label={t("Remarks")} value={v.remarks} onChangeText={set("remarks")} multiline editable={!locked} />
				</Card>
				{/* 2026-11-30: Start port + End port photos (required), then any other photos */}
				<Card>
					<T bold style={{ fontSize: 16 }}>{t("Port photos")}</T>
					<T muted small style={{ marginBottom: 12 }}>{t("At the start and at the end of today's work")}</T>
					<View style={st.ports}>
						{Object.keys(PORTS).map((k) => {
							const p = port(k);
							const uri = p ? p.uri || fileUrl(p.photo) : null;
							return (
								<Pressable key={k} onPress={() => setCamera(k)} style={[st.portTile, !p && st.portEmpty]}>
									{uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} /> : null}
									{p ? (
										<View style={st.portDone}>
											<Icon name="checkmark-circle" size={16} color="#fff" />
											<T small bold light>{t(PORTS[k])}</T>
											<T small light style={{ opacity: 0.85 }}>· {t("Retake")}</T>
										</View>
									) : (
										<>
											<Icon name={k === "start" ? "flag-outline" : "flag"} size={28} color={C.orange} />
											<T bold color={C.orange}>{t(PORTS[k])}</T>
											<T small muted>{t("Take Photo")}</T>
										</>
									)}
								</Pressable>
							);
						})}
					</View>
				</Card>
				<Card>
					<T bold style={{ fontSize: 16, marginBottom: 10 }}>{t("More photos")}</T>
					<View style={st.thumbs}>
						<Pressable onPress={() => setCamera("other")} style={st.camTile}>
							<Icon name="camera" size={26} color={C.orange} />
							<T small bold color={C.orange}>{t("Take Photo")}</T>
						</Pressable>
						{others.map((p) => (
							<View key={p.id || p.photo}>
								<Image source={{ uri: p.uri || fileUrl(p.photo) }} style={st.thumb} />
								{p.uri ? (
									<Pressable
										style={st.remove}
										hitSlop={8}
										onPress={() => { deletePhotoFile(p.uri); setPhotos((a) => a.filter((y) => y.id !== p.id)); }}
									>
										<T color="#fff" bold>×</T>
									</Pressable>
								) : null}
							</View>
						))}
					</View>
					{photos.length ? (
						<T small muted style={{ marginTop: 6 }}>{photos.length} {t("new")} · GPS ±{num(Math.max(...photos.map((p) => p.acc)), 0)} m</T>
					) : null}
				</Card>
				{err ? <T color={C.red} style={{ marginBottom: 10 }}>{err}</T> : null}
				{msg ? <T color={C.green} bold style={{ marginBottom: 10 }}>{msg}</T> : null}
				<Btn icon="cloud-upload-outline" title={t("Save")} disabled={!!msg} onPress={save} style={{ minHeight: 56 }} />
			</ScrollView>
		</View>
	);
}

// 2026-11-30: port photo captions - the desk "Photo distance check" (Client Script) finds the rows whose caption
// starts with "start" / "end"
const PORTS = { start: "Start port", end: "End port" };
function isPort(caption, key) {
	const c = String(caption || "").trim().toLowerCase();
	return key ? c.startsWith(key) : c.startsWith("start") || c.startsWith("end");
}

// 2026-11-30: date strip - the last 7 days ending today, or the 7 days ending on an older day picked from the calendar
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function lastDays(picked) {
	const out = [];
	const end = new Date();
	const p = new Date(picked + "T00:00:00");
	if (end - p > 6 * 86400000) end.setTime(p.getTime());
	for (let i = 6; i >= 0; i--) {
		const d = new Date(end);
		d.setDate(d.getDate() - i);
		out.push({ iso: isoDate(d), wd: t(WD[d.getDay()]), n: d.getDate() });
	}
	return out;
}

const st = StyleSheet.create({
	thumbs: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
	thumb: { width: 92, height: 92, borderRadius: 16, backgroundColor: C.line },
	camTile: { width: 92, height: 92, borderRadius: 16, backgroundColor: C.orange2, alignItems: "center", justifyContent: "center", gap: 2, borderWidth: 1.5, borderColor: C.orange, borderStyle: "dashed" },
	remove: { position: "absolute", top: -6, right: -6, width: 26, height: 26, borderRadius: 13, backgroundColor: C.red, alignItems: "center", justifyContent: "center" },
	ports: { flexDirection: "row", gap: 12 },
	portTile: { flex: 1, height: 130, borderRadius: 18, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: C.line },
	portEmpty: { backgroundColor: C.orange2, borderWidth: 1.5, borderColor: C.orange, borderStyle: "dashed", gap: 2 },
	portDone: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", alignItems: "center", gap: 4, padding: 8, backgroundColor: "rgba(23,26,53,0.85)" /* 2026-12-01: navy */ },
	month: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 14 }, // 2026-11-30
	days: { flexDirection: "row", justifyContent: "space-between", marginTop: 12 },
	day: { alignItems: "center", gap: 6, flex: 1 },
	dayNum: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
});

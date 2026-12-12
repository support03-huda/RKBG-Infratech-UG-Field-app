// Last edited: 2026-12-12  (step-by-step: Start photo -> Work done (big - / + boxes) -> End photo -> Check & Save; date chip)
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
import { Ask, Badge, BigPhoto, Card, CheckRow, DateButton, DecisionBanner, Field, Header, Icon, Status, StepFooter, Steps, Stepper, T, C, date, s, today, useData, useNav } from "../ui";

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
	const [step, setStep] = useState(0); // 2026-12-12: 0 start photo, 1 work done, 2 end photo, 3 check & save
	const [more, setMore] = useState(false);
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
		if (missing.length) {
			setErr(`${t("Photo missing")}: ${missing.join(", ")}`);
			setStep(port("start") ? 2 : 0); // 2026-12-12: straight to the step with the missing photo
			return;
		}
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

	// 2026-12-12: user's ask - data entry made simple for every worker: four steps, one thing per screen, big buttons,
	// plain words (Start photo -> Work done -> End photo -> Check & Save). An approved DPR opens on the check screen.
	const STEPS = [t("Start photo"), t("Work done"), t("End photo"), t("Check & Save")];
	const at = locked ? 3 : step;
	const go = (n) => { setErr(""); setStep(n); };
	const canNext = at === 0 ? !!port("start") : at === 2 ? !!port("end") : true;
	const works = [
		["td", t("Trenching & Ducting"), "m", "construct-outline", "decimal-pad"],
		["chambers", t("Chambers"), "", "cube-outline", "number-pad"],
		["blowing", t("Cable Blowing"), "m", "git-commit-outline", "decimal-pad"],
		showIbd ? ["ibd", t("IBD"), "m", "business-outline", "decimal-pad"] : null,
	].filter(Boolean);

	const portStep = (k, hint) => {
		const p = port(k);
		return (
			<Card>
				<Ask>{hint}</Ask>
				<BigPhoto uri={p ? p.uri || fileUrl(p.photo) : null} done={!!p} disabled={locked} onPress={() => setCamera(k)} />
			</Card>
		);
	};

	return (
		<View style={{ flex: 1 }}>
			<Header back title={t("Daily Progress")} />
			<ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
				<Status loading={loading && !x} error={error && !x ? error : ""} />
				{/* site + day (tap the calendar for another day) */}
				<Card tone="teal">
					<View style={s.cardHead}>
						<View style={{ flex: 1 }}>
							<T light bold numberOfLines={1} style={{ fontSize: 17 }}>{x ? x.node_id || site : site}</T>
							<T light small numberOfLines={1} style={{ opacity: 0.75 }}>{x ? x.node_name : ""}</T>
						</View>
						<View style={st.dayChip}>
							<T light bold>{day === today() ? t("Today") : date(day)}</T>
							<DateButton value={day} onChange={setDay} max={today()} size={22} />
						</View>
					</View>
					{existing ? (
						<View style={[s.cardHead, { marginTop: 10 }]}>
							<T light small style={{ opacity: 0.75 }}>{existing.name}</T>
							<Badge text={existing.approval_status || "Pending"} />
						</View>
					) : null}
				</Card>
				{existing && existing.approval_status && existing.approval_status !== "Pending" ? (
					<DecisionBanner status={existing.approval_status} reason={existing.rejection_reason}
						hint={sentBack ? t("Correct it and Save: it goes back to the PM for approval.") : locked ? t("This DPR is approved and locked.") : null} />
				) : null}
				{!locked ? <Steps labels={STEPS} at={at} onGo={go} canNext={canNext} /> : null}

				{at === 0 ? portStep("start", t("Take a photo where today's work STARTS")) : null}
				{at === 1 ? (
					<Card>
						<Ask hint={t("Leave 0 if not done")}>{t("How much work was done today?")}</Ask>
						{works.map(([k, label, unit, icon, kb]) => (
							<Stepper key={k} label={label} icon={icon} unit={unit ? t("metre") : ""} value={v[k]} onChange={set(k)}
								step={unit ? 10 : 1} keyboardType={kb} />
						))}
						<Pressable onPress={() => setMore(!more)} style={st.moreBtn}>
							<Icon name={more ? "chevron-up" : "chevron-down"} size={18} color={C.orange} />
							<T bold color={C.orange}>{t("More details (optional)")}</T>
						</Pressable>
						{more ? (
							<>
								<Field label={t("Chainage / Section")} value={v.chainage} onChangeText={set("chainage")} />
								<Field label={t("Remarks")} value={v.remarks} onChangeText={set("remarks")} multiline />
							</>
						) : null}
					</Card>
				) : null}
				{at === 2 ? (
					<>
						{portStep("end", t("Take a photo where today's work ENDS"))}
						<Card>
							<T bold style={{ fontSize: 16, marginBottom: 10 }}>{t("More photos (optional)")}</T>
							<View style={st.thumbs}>
								<Pressable onPress={() => setCamera("other")} style={st.camTile}>
									<Icon name="camera" size={26} color={C.orange} />
									<T small bold color={C.orange}>{t("Take Photo")}</T>
								</Pressable>
								{others.map((p) => (
									<View key={p.id || p.photo}>
										<Image source={{ uri: p.uri || fileUrl(p.photo) }} style={st.thumb} />
										{p.uri ? (
											<Pressable style={st.remove} hitSlop={8}
												onPress={() => { deletePhotoFile(p.uri); setPhotos((a) => a.filter((y) => y.id !== p.id)); }}>
												<T color="#fff" bold>×</T>
											</Pressable>
										) : null}
									</View>
								))}
							</View>
						</Card>
					</>
				) : null}
				{at === 3 ? (
					<Card>
						<Ask>{locked ? t("Today's work") : t("Check and Save")}</Ask>
						<CheckRow icon="flag-outline" label={t("Start photo")} ok={!!port("start")} value={port("start") ? t("Taken") : t("Missing")}
							onEdit={locked ? null : () => go(0)} />
						{works.map(([k, label, unit, icon]) => (
							<CheckRow key={k} icon={icon} label={label} ok value={`${v[k] || 0}${unit ? " " + t("metre") : ""}`}
								onEdit={locked ? null : () => go(1)} />
						))}
						{v.chainage ? <CheckRow icon="navigate-outline" label={t("Chainage / Section")} ok value={v.chainage} onEdit={locked ? null : () => go(1)} /> : null}
						{v.remarks ? <CheckRow icon="chatbox-outline" label={t("Remarks")} ok value={v.remarks} onEdit={locked ? null : () => go(1)} /> : null}
						<CheckRow icon="flag" label={t("End photo")} ok={!!port("end")} value={port("end") ? t("Taken") : t("Missing")}
							onEdit={locked ? null : () => go(2)} />
						{others.length ? <CheckRow icon="images-outline" label={t("More photos")} ok value={String(others.length)} onEdit={locked ? null : () => go(2)} /> : null}
					</Card>
				) : null}
				{err ? <T color={C.red} bold style={{ marginBottom: 10, fontSize: 15 }}>{err}</T> : null}
				{msg ? <T color={C.green} bold style={{ marginBottom: 10, fontSize: 15 }}>{msg}</T> : null}
			</ScrollView>
			{/* big Back / Next (Save on the last step) always at the bottom */}
			{!locked ? <StepFooter at={at} last={3} canNext={canNext} blocked={t("Take the photo first")} onGo={go} onSave={save} saving={!!msg} /> : null}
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

const st = StyleSheet.create({
	thumbs: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
	thumb: { width: 92, height: 92, borderRadius: 16, backgroundColor: C.line },
	camTile: { width: 92, height: 92, borderRadius: 16, backgroundColor: C.orange2, alignItems: "center", justifyContent: "center", gap: 2, borderWidth: 1.5, borderColor: C.orange, borderStyle: "dashed" },
	remove: { position: "absolute", top: -6, right: -6, width: 26, height: 26, borderRadius: 13, backgroundColor: C.red, alignItems: "center", justifyContent: "center" },
	// 2026-12-12: step-by-step form
	dayChip: { flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 12, paddingRight: 6, paddingVertical: 4, borderRadius: 20,
		backgroundColor: "rgba(255,255,255,0.14)" },
	moreBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10, marginBottom: 4 },
});

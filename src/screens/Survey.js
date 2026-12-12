// Last edited: 2026-12-12  (step-by-step: Status -> Route ("I am here" GPS buttons) -> Permissions -> Photos -> SLD -> Check & Save; big choices; 2026-12-10: uploading the SLD no longer wipes survey values typed but not saved yet)
// 2026-12-01: Survey Approval card (PM approves / rejects), SLD card (PM: SLD Prepared, SLD file, signatures),
// "Survey Photos Received" now shown as set by the server from the photos
// 2026-11-30: dates with a calendar; the saved survey photos open big on a tap (PhotoGrid)
// 2026-11-30: site Survey (PM / supervisor) - the UG Site "Survey / ROW" tab fields + geo-tagged survey photos from
// the app camera. Saved on the phone first (queue), then UG Site doc.save() on the server (underground.mobile
// save_survey), so the desk rules run there. Start (tapping) / End (tower) lat-long can be taken from the phone GPS.
import { useEffect, useRef, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import * as Location from "expo-location";
import * as DocumentPicker from "expo-document-picker";
import { call, M, SITE } from "../api";
import { queueGet, deletePhotoFile, photoBase64 } from "../store";
import { t } from "../i18n";
import { queueSurvey } from "../sync";
import CameraScreen from "../CameraScreen";
import { LinkField } from "../FormField"; // 2026-12-01
import { Ask, Badge, BigChoice, BigPhoto, Btn, Card, CheckRow, DateField, DecisionBanner, Field, PhotoGrid, Header, Icon, ReasonModal, Row, Status, StepFooter, Steps, Stepper, T, C, askPermanent, num, today, useData, useNav } from "../ui";

const str = (v) => (v === null || v === undefined || v === 0 ? "" : String(v));
const NUMS = ["survey_length", "survey_start_latitude", "survey_start_longitude", "survey_latitude", "survey_longitude", "recommended_length"];
// 2026-12-01: survey_photos_received left out (the server sets it from the photos); SLD signatures added
const TEXTS = ["survey_assigned_to", "survey_planned_date", "survey_spoc", "survey_status", "survey_actual_date", "survey_tapping_point", "survey_remarks",
	"length_extension_recommendation", "length_extension_reason", "airtel_sld_signature", "rkbg_sld_signature"];

function fromServer(x) {
	const v = {};
	[...NUMS, ...TEXTS].forEach((f) => { v[f] = str(x[f]); });
	v.survey_status = v.survey_status || "Pending";
	v.survey_authorities = x.survey_authorities || [];
	v.sld_prepared = x.sld_prepared ? "Yes" : "No"; // 2026-12-01
	return v;
}

// 2026-12-02: Unlock Section (COO / Admin / MIS) with the reason
function UnlockButton({ site, level, onDone }) {
	const [asking, setAsking] = useState(false);
	const [busy, setBusy] = useState(false);
	const [err, setErr] = useState("");
	async function unlock(reason) {
		setAsking(false);
		setBusy(true);
		setErr("");
		try {
			await call(SITE + "unlock_section", { site, section: level, reason }, { post: true });
			onDone();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setBusy(false);
	}
	return (
		<View style={{ marginBottom: 12 }}>
			<Btn ghost color={C.red} icon="lock-open-outline" title={busy ? t("Loading…") : t("Unlock Section")} disabled={busy} onPress={() => setAsking(true)} />
			{err ? <T small color={C.red}>{err}</T> : null}
			<ReasonModal visible={asking} title={t("Unlock Section")} onCancel={() => setAsking(false)} onOk={unlock} />
		</View>
	);
}

// 2026-12-01: Survey Approval - status, who / when, and Approve / Reject for the PM (UG Settings "Approve Survey")
function ApprovalCard({ x, onDone, onCorrect }) {
	const [busy, setBusy] = useState(false);
	const [asking, setAsking] = useState(false);
	const [err, setErr] = useState("");
	async function act(method, reason) {
		setAsking(false);
		setBusy(true);
		setErr("");
		try {
			await call(SITE + method, { site: x.name, reason }, { post: true });
			onDone();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setBusy(false);
	}
	const status = x.survey_approval_status || "Pending";
	return (
		<View>
			{/* 2026-12-02: the decision, highlighted; Rejected -> correct the survey below and Save (goes back for approval) */}
			<DecisionBanner status={status === "Pending" ? "Pending Approval" : status} reason={x.survey_rejection_reason}
				by={x.survey_approved_by} on={x.survey_approved_on}
				hint={status === "Rejected" && x.can_edit && !x.locked ? t("Correct the survey below and Save: it goes back for approval.") : null}
				onAction={status === "Rejected" && x.can_edit && !x.locked && onCorrect ? onCorrect : null} />
		<Card>
			<View style={st.head}><T bold>{t("Survey Approval")}</T><Badge text={status} /></View>
			{x.survey_done_by ? <Row label="Entered By" value={x.survey_done_by} /> : null}
			{err ? <T small color={C.red}>{err}</T> : null}
			{x.can_approve && status !== "Approved" ? (
				<View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
					{status !== "Rejected" ? <Btn ghost color={C.red} title={t("Reject")} disabled={busy} onPress={() => setAsking(true)} style={{ flex: 1 }} /> : null}
					<Btn icon="checkmark" title={t("Approve")} disabled={busy} onPress={() => act("approve_survey")} style={{ flex: 1.4 }} />
				</View>
			) : null}
			<ReasonModal visible={asking} title={t("Reject")} onCancel={() => setAsking(false)} onOk={(r) => act("reject_survey", r)} />
		</Card>
		</View>
	);
}

function Chips({ options, value, onChange, multi, disabled }) {
	const on = (o) => (multi ? value.includes(o) : value === o);
	const press = (o) => {
		if (disabled) return;
		if (multi) onChange(on(o) ? value.filter((y) => y !== o) : [...value, o]);
		else onChange(o);
	};
	return (
		<View style={st.chips}>
			{options.map((o) => (
				<Pressable key={o} onPress={() => press(o)} style={[st.chip, on(o) && st.chipOn, disabled && { opacity: 0.5 }]}>
					{on(o) ? <Icon name="checkmark" size={14} color="#fff" /> : null}
					<T bold={on(o)} color={on(o) ? "#fff" : C.text} style={{ fontSize: 15 }}>{t(o)}</T>
				</Pressable>
			))}
		</View>
	);
}

export default function Survey({ site }) {
	const nav = useNav();
	const { data: x, loading, error, reload } = useData("survey:" + site, () => call(M + "survey_detail", { site }));
	const [v, setV] = useState(null);
	const [sldBusy, setSldBusy] = useState(false); // 2026-12-01
	const [sldFile, setSldFile] = useState(null); // 2026-12-10: the SLD just uploaded (shown without reloading the form)
	const scroll = useRef(null); // 2026-12-02: "Correct & Send Again" scrolls to the form
	const [photos, setPhotos] = useState([]);
	const [camera, setCamera] = useState(false);
	const [gps, setGps] = useState("");
	const [msg, setMsg] = useState("");
	const [err, setErr] = useState("");
	const [step, setStep] = useState(0); // 2026-12-12: step-by-step survey
	const [typing, setTyping] = useState(""); // 2026-12-12: lat / long typed by hand (start / end)
	const key = `survey:${site}`;

	// the unsent survey on the phone first, else what Frappe has
	useEffect(() => {
		if (!x) return;
		let off = false;
		queueGet(key).then((q) => {
			if (off) return;
			setV(q ? { ...fromServer(x), ...q.form } : fromServer(x));
			setPhotos(q ? q.photos || [] : []);
		});
		return () => { off = true; };
	}, [x, key]);

	if (camera) {
		return (
			<CameraScreen
				label={x ? x.node_id || site : site}
				caption="Survey"
				onPhoto={(p) => setPhotos((a) => [...a, p])}
				onClose={() => setCamera(false)}
			/>
		);
	}

	// 2026-12-01: a survey section saved permanently (COO unlocks it) is read-only too
	const ro = !!x && (!x.can_edit || !!x.locked);
	const sldEdit = !!x && x.can_sld && !x.locked;
	const set = (k) => (val) => setV((a) => ({ ...a, [k]: val }));
	const done = v && v.survey_status === "Done";
	const overPo = v && x && Number(x.po_civil_length) > 0 && Number(v.survey_length) > Number(x.po_civil_length);

	// phone GPS into Start (tapping) or End (tower)
	async function here(which) {
		setGps(which);
		setErr("");
		try {
			const { granted } = await Location.requestForegroundPermissionsAsync();
			if (!granted) throw new Error(t("Location permission needed"));
			const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
			const lat = p.coords.latitude.toFixed(6);
			const lng = p.coords.longitude.toFixed(6);
			setV((a) => (which === "start"
				? { ...a, survey_start_latitude: lat, survey_start_longitude: lng }
				: { ...a, survey_latitude: lat, survey_longitude: lng }));
		} catch (e) {
			setErr(e.message);
		}
		setGps("");
	}

	async function save() {
		setErr("");
		if (done && !v.survey_actual_date) { setErr(t("Enter the Survey Actual Date")); setStep(0); return; }
		// 2026-11-30: a typed date must be YYYY-MM-DD
		if ([v.survey_planned_date, v.survey_actual_date].some((d) => d && !/^\d{4}-\d{2}-\d{2}$/.test(d))) { setErr(t("Date must be YYYY-MM-DD")); setStep(0); return; }
		if (overPo && !v.length_extension_recommendation) { setErr(t("Choose Length Extension")); setStep(1); return; }
		if (v.length_extension_recommendation === "Recommended" && overPo && !v.length_extension_reason) { setErr(t("Enter the Length Extension Reason")); setStep(1); return; }
		const values = { survey_authorities: v.survey_authorities };
		TEXTS.forEach((f) => { values[f] = v[f] || null; });
		NUMS.forEach((f) => { values[f] = v[f] === "" ? 0 : Number(v[f]) || 0; });
		if (sldEdit) values.sld_prepared = v.sld_prepared === "Yes" ? 1 : 0; // 2026-12-01
		else { delete values.airtel_sld_signature; delete values.rkbg_sld_signature; }
		// 2026-12-02: "Save permanently?" - the lock is applied after the survey and its photos reach the ERP
		// 2026-12-02: a survey still waiting for approval is saved as draft (a locked survey could not be approved or
		// corrected); "Save permanently?" is asked once it is approved, or when the saver is the approver (approved at once)
		const canLock = x.survey_approval_status === "Approved" || (done && x.can_approve_role);
		const choice = canLock ? await askPermanent() : "draft";
		if (!choice) return;
		await queueSurvey({ id: key, site, date: today(), values, form: v, photos, dirty: true, label: x.node_id || site, lock: choice === "lock" });
		setMsg(t("Saved on phone. Will send when online."));
		setTimeout(() => nav.pop(), 1000);
	}

	// 2026-12-01: the SLD file (PDF or photo) from the phone - sent at once (needs internet), ticks SLD Prepared
	async function uploadSld() {
		setErr("");
		try {
			const r = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "image/*"], copyToCacheDirectory: true });
			if (r.canceled || !r.assets || !r.assets.length) return;
			const a = r.assets[0];
			setSldBusy(true);
			const data = await photoBase64(a.uri);
			const r2 = await call(M + "upload_sld", { site, filename: a.name || "SLD.pdf", data }, { post: true, timeout: 120000 });
			// 2026-12-10: user's report - the reload here reset the form from the server and wiped the survey values typed
			// but not saved yet; only the SLD file name is updated now
			setSldFile((r2 && r2.sld_file) || a.name || "SLD");
			setV((o) => ({ ...o, sld_prepared: "Yes" }));
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setSldBusy(false);
	}

	// 2026-12-12: user's ask - simple data entry: the survey in steps, one thing per screen, big buttons, plain words.
	// A survey the user may only view shows every part one below the other.
	const hasSld = !!x && (x.can_sld || !!x.sld_file);
	const STEP_KEYS = ["status", "route", "authorities", "photos", ...(hasSld ? ["sld"] : []), "check"];
	const STEP_LABELS = { status: t("Status"), route: t("Route"), authorities: t("Permissions"), photos: t("Photos"), sld: t("SLD"), check: t("Check & Save") };
	const last = STEP_KEYS.length - 1;
	const at = Math.min(step, last);
	const go = (n) => { setErr(""); setStep(n); if (scroll.current) scroll.current.scrollTo({ y: 0, animated: false }); };
	const goKey = (k) => go(STEP_KEYS.indexOf(k));
	const gpsSet = (la, lo) => !!(v && v[la] && v[lo]);
	const allPhotos = ((x && x.photos) || []).length + photos.length;

	const blocks = !x || !v ? {} : {
		status: (
			<Card key="status">
				<Ask>{t("Is the survey done?")}</Ask>
				<BigChoice disabled={ro} value={v.survey_status}
					options={[["Pending", t("Not done yet"), "time-outline"], ["Done", t("Yes, survey done"), "checkmark-done-outline"]]}
					onChange={(o) => setV((a) => ({ ...a, survey_status: o, survey_actual_date: o === "Done" ? a.survey_actual_date || today() : a.survey_actual_date }))} />
				<DateField label={t("Planned Date")} value={v.survey_planned_date} onChange={set("survey_planned_date")} editable={!ro} />
				{done ? <DateField label={t("Actual Date")} value={v.survey_actual_date} onChange={set("survey_actual_date")} editable={!ro} /> : null}
				<Field label={t("Survey SPOC")} value={v.survey_spoc} onChangeText={set("survey_spoc")} editable={!ro} />
				<LinkField label={t("Survey Assigned To")} doctype="User" query={SITE + "survey_team_users"} value={v.survey_assigned_to || ""} onChange={set("survey_assigned_to")} editable={!ro} />
			</Card>
		),
		route: (
			<Card key="route">
				<Ask hint={t("Stand at the point and press the button: the phone fills the location")}>{t("Where does the route start and end?")}</Ask>
				{[["start", t("START point (Tapping)"), "survey_start_latitude", "survey_start_longitude", "flag-outline"],
					["end", t("END point (Tower)"), "survey_latitude", "survey_longitude", "flag"]].map(([k, label, la, lo, icon]) => (
					<View key={k} style={st.gpsBox}>
						<View style={st.gpsHead}>
							<Icon name={gpsSet(la, lo) ? "checkmark-circle" : icon} size={24} color={gpsSet(la, lo) ? C.green : C.orange} />
							<T bold style={{ fontSize: 16, flex: 1 }}>{label}</T>
						</View>
						{!ro ? (
							<Btn icon="locate" title={gps === k ? t("Finding location…") : gpsSet(la, lo) ? t("Take location again") : t("I am here – take location")}
								disabled={!!gps} onPress={() => here(k)} style={{ minHeight: 56, marginBottom: 8 }} ghost={gpsSet(la, lo)} />
						) : null}
						<T muted small>{gpsSet(la, lo) ? `${v[la]}, ${v[lo]}` : t("No location yet")}</T>
						{!ro ? (
							<Pressable onPress={() => setTyping(typing === k ? "" : k)} hitSlop={6}>
								<T small bold color={C.orange} style={{ marginTop: 6 }}>{typing === k ? t("Hide") : t("Type it by hand")}</T>
							</Pressable>
						) : null}
						{typing === k ? (
							<View style={{ flexDirection: "row", gap: 10, marginTop: 8 }}>
								<View style={{ flex: 1 }}><Field label={t("Latitude")} value={v[la]} onChangeText={set(la)} keyboardType="decimal-pad" /></View>
								<View style={{ flex: 1 }}><Field label={t("Longitude")} value={v[lo]} onChangeText={set(lo)} keyboardType="decimal-pad" /></View>
							</View>
						) : null}
					</View>
				))}
				<View style={{ height: 12 }} />
				<Stepper label={t("Survey Length")} icon="resize-outline" unit={t("metre")} value={v.survey_length} onChange={set("survey_length")} step={10} editable={!ro} />
				<T muted small style={{ marginTop: -8, marginBottom: 12 }}>
					{t("PO length")}: {x.po_civil_length ? `${num(x.po_civil_length, 0)} m` : "-"}{x.kmz_route_length ? `  ·  KMZ: ${num(x.kmz_route_length, 0)} m` : ""}
				</T>
				<Field label={t("Tapping Point")} value={v.survey_tapping_point} onChangeText={set("survey_tapping_point")} editable={!ro} />
				{overPo ? (
					<Card tone="cream">
						<Ask hint={`${num(v.survey_length, 0)} m > PO ${num(x.po_civil_length, 0)} m`}>{t("The route is longer than the PO. Extra length needed?")}</Ask>
						<BigChoice disabled={ro} value={v.length_extension_recommendation} onChange={set("length_extension_recommendation")}
							options={[["Recommended", t("Yes, extra length needed")], ["Not Required", t("No, not needed")]]} />
						{v.length_extension_recommendation === "Recommended" ? (
							<>
								<Field label={t("Reason")} value={v.length_extension_reason} onChangeText={set("length_extension_reason")} multiline editable={!ro} />
								<Stepper label={t("Recommended Length")} unit={t("metre")} value={v.recommended_length} onChange={set("recommended_length")} step={10} editable={!ro} />
							</>
						) : null}
					</Card>
				) : null}
			</Card>
		),
		authorities: (
			<Card key="authorities">
				<Ask hint={t("Tap every office whose permission is needed. Tap again to remove.")}>{t("Which permissions (ROW) are needed?")}</Ask>
				<Chips multi options={x.authority_types || []} value={v.survey_authorities} onChange={set("survey_authorities")} disabled={ro} />
				<Field label={t("Remarks")} value={v.survey_remarks} onChangeText={set("survey_remarks")} multiline editable={!ro} />
			</Card>
		),
		photos: (
			<Card key="photos">
				<Ask hint={t("Take photos along the route. Location and time are added by themselves.")}>{t("Take survey photos")}</Ask>
				{!ro ? <BigPhoto height={150} done={false} onPress={() => setCamera(true)} /> : null}
				<View style={[st.thumbs, { marginTop: 12 }]}>
					<PhotoGrid photos={x.photos || []} />
					{photos.map((p) => (
						<View key={p.id}>
							<Image source={{ uri: p.uri }} style={st.thumb} />
							<Pressable style={st.remove} hitSlop={8} onPress={() => { deletePhotoFile(p.uri); setPhotos((a) => a.filter((y) => y.id !== p.id)); }}>
								<T color="#fff" bold>×</T>
							</Pressable>
						</View>
					))}
				</View>
				<T bold style={{ marginTop: 10 }} color={allPhotos ? C.green : C.muted}>{allPhotos ? `${allPhotos} ${t("Photos")} ✓` : t("No photos yet")}</T>
			</Card>
		),
		sld: hasSld ? (
			<Card key="sld">
				<Ask>{t("Is the SLD ready?")}</Ask>
				<BigChoice disabled={!sldEdit} value={v.sld_prepared} onChange={set("sld_prepared")}
					options={[["Yes", t("Yes, SLD ready")], ["No", t("Not yet")]]} />
				<View style={[st.head, { marginBottom: 14 }]}>
					<T style={{ flex: 1 }} numberOfLines={1}>
						{sldFile || x.sld_file ? `📄 ${decodeURIComponent(String(sldFile || x.sld_file).split("/").pop())}` : t("No SLD file yet")}
					</T>
					{sldEdit ? (
						<Btn icon="attach-outline" title={sldBusy ? t("Loading…") : t(sldFile || x.sld_file ? "Change" : "Upload SLD")} disabled={sldBusy} onPress={uploadSld} />
					) : null}
				</View>
				<T bold style={{ marginBottom: 8 }}>{t("Airtel Signature on SLD")}</T>
				<BigChoice disabled={!sldEdit} value={v.airtel_sld_signature} onChange={set("airtel_sld_signature")}
					options={[["Pending", t("Not received")], ["Received", t("Received")]]} />
				<T bold style={{ marginBottom: 8 }}>{t("RKBG Signature on SLD")}</T>
				<BigChoice disabled={!sldEdit} value={v.rkbg_sld_signature} onChange={set("rkbg_sld_signature")}
					options={[["Pending", t("Not received")], ["Received", t("Received")]]} />
			</Card>
		) : null,
		check: (
			<Card key="check">
				<Ask>{t("Check and Save")}</Ask>
				<CheckRow icon="clipboard-outline" label={t("Survey Status")} ok={done} value={done ? t("Yes, survey done") : t("Not done yet")} onEdit={() => goKey("status")} />
				{done ? <CheckRow icon="calendar-outline" label={t("Actual Date")} ok={!!v.survey_actual_date} value={v.survey_actual_date} onEdit={() => goKey("status")} /> : null}
				<CheckRow icon="flag-outline" label={t("START point (Tapping)")} ok={gpsSet("survey_start_latitude", "survey_start_longitude")}
					value={gpsSet("survey_start_latitude", "survey_start_longitude") ? t("Taken") : t("Missing")} onEdit={() => goKey("route")} />
				<CheckRow icon="flag" label={t("END point (Tower)")} ok={gpsSet("survey_latitude", "survey_longitude")}
					value={gpsSet("survey_latitude", "survey_longitude") ? t("Taken") : t("Missing")} onEdit={() => goKey("route")} />
				<CheckRow icon="resize-outline" label={t("Survey Length")} ok={!!Number(v.survey_length)} value={v.survey_length ? `${v.survey_length} ${t("metre")}` : t("Missing")} onEdit={() => goKey("route")} />
				{overPo ? <CheckRow icon="alert-circle-outline" label={t("Length Extension")} ok={!!v.length_extension_recommendation}
					value={v.length_extension_recommendation ? t(v.length_extension_recommendation) : t("Missing")} onEdit={() => goKey("route")} /> : null}
				<CheckRow icon="document-text-outline" label={t("Permissions")} ok value={(v.survey_authorities || []).map(t).join(", ") || t("None")} onEdit={() => goKey("authorities")} />
				<CheckRow icon="images-outline" label={t("Photos")} ok={!!allPhotos} value={String(allPhotos)} onEdit={() => goKey("photos")} />
				{hasSld ? <CheckRow icon="git-network-outline" label={t("SLD")} ok={v.sld_prepared === "Yes"} value={v.sld_prepared === "Yes" ? t("Yes, SLD ready") : t("Not yet")} onEdit={() => goKey("sld")} /> : null}
			</Card>
		),
	};

	return (
		<View style={{ flex: 1 }}>
			<Header back title={t("Survey")} />
			<ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
				<Status loading={loading && !x} error={error && !x ? error : ""} />
				{x && v ? (
					<>
						<Card tone="teal">
							<T light bold numberOfLines={1} style={{ fontSize: 17 }}>{x.node_id || site}</T>
							<T light small numberOfLines={1} style={{ opacity: 0.75 }}>{x.node_name}</T>
						</Card>
						{ro ? <Card tone="cream"><T>{t(x.locked ? "Survey & SLD is saved permanently. Only the COO, Admin or MIS can unlock it." : "You can only view this survey.")}</T></Card> : null}
						{x.can_unlock ? <UnlockButton site={site} level={x.level} onDone={reload} /> : null}
						{x.survey_status === "Done" ? <ApprovalCard x={{ ...x, can_approve: x.can_approve && !x.locked }} onDone={reload} onCorrect={() => go(0)} /> : null}
						{ro ? STEP_KEYS.filter((k) => k !== "check").map((k) => blocks[k]) : (
							<>
								<Steps labels={STEP_KEYS.map((k) => STEP_LABELS[k])} at={at} onGo={go} canNext />
								{blocks[STEP_KEYS[at]]}
							</>
						)}
						{err ? <T color={C.red} bold style={{ marginBottom: 10, fontSize: 15 }}>{err}</T> : null}
						{msg ? <T color={C.green} bold style={{ marginBottom: 10, fontSize: 15 }}>{msg}</T> : null}
					</>
				) : null}
			</ScrollView>
			{x && v && !ro ? <StepFooter at={at} last={last} canNext onGo={go} onSave={save} saving={!!msg} /> : null}
		</View>
	);
}

const st = StyleSheet.create({
	h: { fontSize: 16, marginBottom: 10 },
	head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 6 }, // 2026-12-01
	chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
	chip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 24, minHeight: 48, /* 2026-12-12: bigger */ backgroundColor: C.bg, borderWidth: 1, borderColor: C.line },
	chipOn: { backgroundColor: C.teal, borderColor: C.teal },
	gpsBox: { borderTopWidth: 1, borderColor: C.line, paddingTop: 10, marginTop: 2 },
	gpsHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
	thumbs: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
	thumb: { width: 92, height: 92, borderRadius: 16, backgroundColor: C.line },
	camTile: { width: 92, height: 92, borderRadius: 16, backgroundColor: C.orange2, alignItems: "center", justifyContent: "center", gap: 2, borderWidth: 1.5, borderColor: C.orange, borderStyle: "dashed" },
	remove: { position: "absolute", top: -6, right: -6, width: 26, height: 26, borderRadius: 13, backgroundColor: C.red, alignItems: "center", justifyContent: "center" },
});

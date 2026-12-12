// Last edited: 2026-12-12  (step-by-step: one part of the form per step, then Check & Save; big Take Photo)
// 2026-12-01: one Punch Point / Material Request / ROW Application (new or existing) as a form built by the server
// (underground.mobile.record): fields in form order with sub-headings, shown like the desk (depends_on), editable only
// where the user's Role Permissions allow. Save = insert() / save() on the server (needs internet). Photo tables take
// geo-tagged camera photos, Attach fields a PDF / photo from the phone.
import { useRef, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { call, M } from "../api";
import { photoBase64, deletePhotoFile } from "../store";
import { t } from "../i18n";
import { shows } from "../depends";
import CameraScreen from "../CameraScreen";
import { ChildTable, FormField, ReadLine, outValue, shown } from "../FormField";
import { Ask, Badge, Btn, Card, CheckRow, DecisionBanner, Header, Icon, PhotoGrid, ReasonModal, Status, StepFooter, Steps, T, C, useData, useNav } from "../ui";

export default function Record({ doctype, name: firstName, site }) {
	const nav = useNav();
	const [name, setName] = useState(firstName || null);
	const { data: x, loading, error, stale, reload } = useData(`record:${doctype}:${name || "new:" + (site || "")}`,
		() => call(M + "record", { doctype, name: name || undefined, site: site || undefined }));
	const [edit, setEdit] = useState({});
	const [busy, setBusy] = useState("");
	const [camera, setCamera] = useState(null); // photo table fieldname
	const [msg, setMsg] = useState("");
	const [asking, setAsking] = useState(null);
	const scroll = useRef(null); // 2026-12-02: "Correct & Send Again" scrolls to the form
	const [step, setStep] = useState(0); // 2026-12-12: step-by-step form
	const [err, setErr] = useState("");

	const doc = { ...((x && x.doc) || {}), ...edit };
	const val = (f) => (f.fieldname in edit ? edit[f.fieldname] : f.value);
	const set = (f) => (v) => { setMsg(""); setEdit((e) => ({ ...e, [f.fieldname]: v })); };
	const changed = Object.keys(edit).length > 0;

	async function save() {
		setBusy("save");
		setErr("");
		setMsg("");
		try {
			const values = {};
			for (const f of x.fields) {
				// a new record sends every field it may fill (defaults too, e.g. the PO rows of a Material Request)
				if (!(f.fieldname in edit) && (name || !f.editable || f.fieldtype === "Photos" || f.value === null || f.value === undefined)) continue;
				const v = f.fieldname in edit ? edit[f.fieldname] : f.value;
				values[f.fieldname] = f.fieldtype === "Table"
					? (v || []).map((r) => {
						const out = r.name ? { name: r.name } : {};
						f.columns.filter((c) => c.editable).forEach((c) => { out[c.fieldname] = outValue(r[c.fieldname], c); });
						return out;
					})
					: outValue(v, f);
			}
			const r = await call(M + "save_record", { doctype, name: name || undefined, values, site: site || undefined }, { post: true });
			setEdit({});
			setMsg(t("Saved"));
			if (!name) setName(r.name); // the new record: reload as itself (photos / files can be added now)
			else reload();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setBusy("");
	}

	async function upload(f) {
		setErr("");
		try {
			const r = await DocumentPicker.getDocumentAsync({ type: f.fieldtype === "Attach Image" ? ["image/*"] : ["application/pdf", "image/*", "*/*"], copyToCacheDirectory: true });
			if (r.canceled || !r.assets || !r.assets.length) return;
			setBusy(f.fieldname);
			const a = r.assets[0];
			await call(M + "record_file", { doctype, name, fieldname: f.fieldname, filename: a.name || "file", data: await photoBase64(a.uri) }, { post: true, timeout: 120000 });
			reload();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setBusy("");
	}

	// a camera photo goes up at once (GPS + time on it), then the record reloads
	async function addPhoto(p) {
		setBusy(camera);
		setErr("");
		try {
			await call(M + "record_photo", {
				doctype, name, fieldname: camera, client_id: p.id, data: await photoBase64(p.uri),
				latitude: p.lat, longitude: p.lng, taken_on: p.taken_on, accuracy: p.acc, caption: p.caption || "",
			}, { post: true, timeout: 120000 });
			deletePhotoFile(p.uri);
			reload();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setBusy("");
	}

	// 2026-12-01: a desk button of the record (e.g. Material Request -> Send to Material Team)
	async function act(a, reason) {
		if (a.reason && reason === undefined) { setAsking(a); return; }
		setAsking(null);
		setBusy(a.label);
		setErr("");
		setMsg("");
		try {
			await call(a.method, { name, ...(a.args || {}), ...(a.reason ? { [a.reason]: reason } : {}) }, { post: true });
			setMsg(t("Done"));
			reload();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setBusy("");
	}

	if (camera) {
		return <CameraScreen label={x ? x.name || x.title : ""} caption="" onPhoto={addPhoto} onClose={() => setCamera(null)} />;
	}

	function input(f) {
		const v = val(f);
		if (f.fieldtype === "Photos") {
			return (
				<View key={f.fieldname} style={{ marginBottom: 12 }}>
					<T muted small style={{ marginBottom: 6 }}>{t(f.label)} · {(v || []).length}</T>
					<View style={st.thumbs}>
						<PhotoGrid photos={v || []} size={84} />
					</View>
					{f.editable ? (
						name ? (
							<Btn icon="camera-outline" title={busy === f.fieldname ? t("Loading…") : t("Take Photo")} disabled={!!busy} onPress={() => setCamera(f.fieldname)} style={{ marginTop: 8, minHeight: 56 }} />
						) : <T muted style={{ marginTop: 6 }}>{t("Photos can be added after you Save")}</T>
					) : null}
				</View>
			);
		}
		if (f.fieldtype === "Table" || f.fieldtype === "Table MultiSelect") {
			return <ChildTable key={f.fieldname} f={f} rows={v || []} onChange={set(f)} />;
		}
		if (!f.editable) return <ReadLine key={f.fieldname} f={f} value={v} />;
		const required = f.reqd || (f.mandatory_depends_on && shows(f.mandatory_depends_on, doc));
		return (
			<FormField key={f.fieldname} f={f} value={v} onChange={set(f)} required={required} busy={busy}
				onUpload={name ? upload : null} />
		);
	}

	const groups = [];
	for (const f of (x && x.fields) || []) {
		if (!f.show.every((c) => shows(c, doc))) continue;
		const last = groups[groups.length - 1];
		if (last && last.heading === f.heading) last.fields.push(f);
		else groups.push({ heading: f.heading, fields: [f] });
	}
	const status = x && (doc.status || doc.permission_status || doc.application_status);

	// 2026-12-12: user's ask - simple entry: each part of the form is one step (big Back / Next), then Check & Save
	// (every filled box in plain words, red cross on a required box left empty). Read-only records show all parts.
	const shownGroups = groups.map((g) => ({ ...g, items: g.fields.map(input).filter(Boolean) })).filter((g) => g.items.length);
	const wizard = !!x && x.can_write && shownGroups.length > 0;
	const lastStep = shownGroups.length; // the Check & Save step
	const at = Math.min(step, lastStep);
	const go = (n) => { setErr(""); setStep(n); if (scroll.current) scroll.current.scrollTo({ y: 0, animated: false }); };
	const needed = (f) => f.editable && (f.reqd || (f.mandatory_depends_on && shows(f.mandatory_depends_on, doc)));
	const empty = (v) => v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length);
	const missingIn = (g) => g.fields.filter((f) => needed(f) && f.fieldtype !== "Photos" && empty(val(f)));
	const stepOk = at >= lastStep || !shownGroups[at] || !missingIn(shownGroups[at]).length;
	const shownText = (f, v) => (f.fieldtype === "Check" ? (v ? t("Yes") : t("No")) : f.fieldtype === "Photos" || f.fieldtype === "Table"
		|| f.fieldtype === "Table MultiSelect" ? String((v || []).length) : shown(v, f));

	return (
		<View style={{ flex: 1 }}>
			<Header back title={x ? t(x.title) : ""} />
			<ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled"
				refreshControl={<RefreshControl refreshing={loading && !!x} onRefresh={reload} />}>
				<Status loading={loading && !x} error={error} stale={stale} />
				{x ? (
					<>
						<Card tone="teal">
							<View style={st.head}>
								<T light bold style={{ flex: 1 }}>{x.name || t("New")}</T>
								{status ? <Badge text={status} /> : null}
							</View>
							{doc.node_id || doc.ug_site ? (
								<View style={[st.head, { marginTop: 6 }]}>
									<Icon name="location-outline" size={14} color="#fff" />
									<T light small style={{ flex: 1, opacity: 0.8 }} onPress={() => doc.ug_site && nav.push("site", { site: doc.ug_site })}>{doc.node_id || doc.ug_site}</T>
								</View>
							) : null}
						</Card>
						{/* 2026-12-02: the decision (Rejected / Returned with the reason), highlighted */}
						{x.decision ? (
							<DecisionBanner {...x.decision}
								hint={x.decision.tone === "bad" && x.can_write ? t("Correct it below and send it again.") : null}
								onAction={x.decision.tone === "bad" && x.can_write ? () => go(0) : null} />
						) : null}
						{!wizard ? shownGroups.map((g, i) => (
							<Card key={i}>
								{g.heading ? <T bold style={{ fontSize: 15, marginBottom: 10 }}>{t(g.heading)}</T> : null}
								{g.items}
							</Card>
						)) : (
							<>
								{shownGroups.length > 0 ? (
									<Steps labels={[...shownGroups.map((g, i) => (g.heading ? t(g.heading) : `${t("Part")} ${i + 1}`)), t("Check & Save")]}
										at={at} onGo={go} canNext={stepOk} />
								) : null}
								{at < lastStep ? (
									<Card>
										<Ask hint={missingIn(shownGroups[at]).length ? t("Boxes with * must be filled") : null}>
											{shownGroups[at].heading ? t(shownGroups[at].heading) : t(x.title)}
										</Ask>
										{shownGroups[at].items}
									</Card>
								) : (
									<Card>
										<Ask>{t("Check and Save")}</Ask>
										{shownGroups.map((g, gi) => g.fields.filter((f) => f.editable || !empty(val(f))).map((f) => {
											const v = val(f);
											const bad = needed(f) && f.fieldtype !== "Photos" && empty(v);
											return (
												<CheckRow key={f.fieldname} label={t(f.label)} ok={!bad}
													value={bad ? t("Missing") : empty(v) ? "-" : shownText(f, v)} onEdit={() => go(gi)} />
											);
										}))}
									</Card>
								)}
							</>
						)}
						{err ? <T color={C.red} style={{ marginBottom: 10 }}>{err}</T> : null}
						{msg ? <T color={C.green} bold style={{ marginBottom: 10 }}>{msg}</T> : null}
						{(!wizard || at === lastStep) && (x.actions || []).map((a) => (
							<Btn key={a.label} ghost={!!a.reason} color={a.reason ? C.red : undefined} icon={a.reason ? "arrow-undo-outline" : "checkmark-done-outline"} title={busy === a.label ? t("Loading…") : a.label} disabled={!!busy || changed} onPress={() => act(a)} style={{ marginBottom: 10 }} />
						))}
						<ReasonModal visible={!!asking} title={asking ? asking.label : ""} onCancel={() => setAsking(null)} onOk={(r) => act(asking, r)} />
					</>
				) : null}
			</ScrollView>
			{wizard ? (
				<StepFooter at={at} last={lastStep} canNext={stepOk} blocked={t("Fill the * boxes first")} onGo={go}
					onSave={save} saving={(!changed && !!name) || !!busy} saveTitle={busy === "save" ? t("Loading…") : t("Save")} />
			) : null}
		</View>
	);
}

const st = StyleSheet.create({
	head: { flexDirection: "row", alignItems: "center", gap: 8 },
	thumbs: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});

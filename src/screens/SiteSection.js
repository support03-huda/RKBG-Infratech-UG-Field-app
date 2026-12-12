// Last edited: 2026-12-12  (step-by-step: one part per step, then Check & Save; big choices, Yes/No rows, - / + numbers)
// 2026-12-01: one UG Site section (PO & KMZ, CWIP / VLC / Job ID, ROW, Material, Execution & DPR, FF1 / PP / ATC,
// Client Billing) for the field team. What shows and what can be filled comes from the server (Role Permissions on
// UG Site, per section / permission level, and the section lock) - no role names in the app. Fields show / hide like the
// desk form (depends_on). Saved with UG Site doc.save() on the server (needs internet).
// 2026-12-01: child tables can be filled (e.g. deployment plan activities), photo tables shown as photos, and the
// section's desk buttons (Deployment Plan -> Send to COO)
import { useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { call, M, SITE } from "../api";
import { photoBase64 } from "../store";
import { t } from "../i18n";
import { shows } from "../depends";
import { ChildTable, outValue } from "../FormField";
import { Ask, Badge, BigChoice, Btn, Card, CheckRow, DateField, DecisionBanner, Field, Header, Icon, PhotoGrid, ReasonModal, Status, StepFooter, Steps, Stepper, T, C, askPermanent, date, dateTime, num, useData } from "../ui";

const NUM = ["Int", "Float", "Currency", "Percent"];
const shown = (v, f) => {
	if (v === null || v === undefined || v === "") return "";
	if (f.fieldtype === "Check") return t(v ? "Yes" : "No");
	if (f.fieldtype === "Date") return date(v);
	if (f.fieldtype === "Datetime") return dateTime(v);
	if (f.fieldtype === "Currency") return "₹ " + num(v, 0);
	if (NUM.includes(f.fieldtype)) return num(v);
	if (["Attach", "Attach Image"].includes(f.fieldtype)) return "📄 " + decodeURIComponent(String(v).split("/").pop());
	return String(v);
};

function Options({ options, value, onChange }) {
	const list = String(options || "").split("\n").filter(Boolean);
	return (
		<View style={st.chips}>
			{list.map((o) => {
				const on = value === o;
				return (
					<Pressable key={o} onPress={() => onChange(on ? "" : o)} style={[st.chip, on && st.chipOn]}>
						{on ? <Icon name="checkmark" size={14} color="#fff" /> : null}
						<T bold={on} color={on ? "#fff" : C.text} style={{ fontSize: 15 }}>{t(o)}</T>
					</Pressable>
				);
			})}
		</View>
	);
}

export default function SiteSection({ site, level }) {
	const { data: x, loading, error, stale, reload } = useData(`section:${site}:${level}`, () => call(M + "site_section", { site, level }));
	const [edit, setEdit] = useState({});
	const [busy, setBusy] = useState("");
	const [msg, setMsg] = useState("");
	const [err, setErr] = useState("");

	const doc = { ...((x && x.doc) || {}), ...edit };
	const val = (f) => (f.fieldname in edit ? edit[f.fieldname] : f.value);
	const set = (f) => (v) => { setMsg(""); setEdit((e) => ({ ...e, [f.fieldname]: v })); };
	const changed = Object.keys(edit).length > 0;
	const [unlocking, setUnlocking] = useState(false); // 2026-12-02
	const [step, setStep] = useState(0); // 2026-12-12: step-by-step section
	const scroll = useRef(null);

	// 2026-12-02: COO / Admin / MIS open a locked section again, with the reason (kept in the site's history)
	async function unlock(reason) {
		setUnlocking(false);
		setBusy("unlock");
		setErr("");
		try {
			await call(SITE + "unlock_section", { site, section: level, reason }, { post: true });
			setMsg(t("Unlocked"));
			reload();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setBusy("");
	}

	// 2026-12-01: a desk button of the section (e.g. Deployment Plan -> Send to COO)
	async function act(a) {
		setBusy(a.label);
		setErr("");
		setMsg("");
		try {
			await call(a.method, a.args || {}, { post: true });
			setMsg(t("Done"));
			reload();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setBusy("");
	}

	async function save() {
		// 2026-12-02: "Save permanently?" (as on the desk) - permanent = locked, only COO / Admin / MIS can unlock
		const choice = x.lockable ? await askPermanent() : "draft";
		if (!choice) return;
		setBusy("save");
		setErr("");
		setMsg("");
		try {
			const values = {};
			for (const f of x.fields) {
				if (!(f.fieldname in edit)) continue;
				const v = edit[f.fieldname];
				values[f.fieldname] = f.fieldtype === "Table"
					? (v || []).map((r) => {
						const out = r.name ? { name: r.name } : {};
						f.columns.filter((c) => c.editable).forEach((c) => { out[c.fieldname] = outValue(r[c.fieldname], c); });
						return out;
					})
					: NUM.includes(f.fieldtype) ? (v === "" ? 0 : Number(v) || 0) : f.fieldtype === "Check" ? (v ? 1 : 0) : v || null;
			}
			await call(M + "save_site_section", { site, level, values, lock: choice === "lock" ? 1 : 0 }, { post: true });
			setEdit({});
			setMsg(t("Saved"));
			reload();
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
			const data = await photoBase64(a.uri);
			await call(M + "upload_site_file", { site, level, fieldname: f.fieldname, filename: a.name || "file", data }, { post: true, timeout: 120000 });
			reload();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setBusy("");
	}

	function input(f) {
		const v = val(f);
		const label = t(f.label) + (f.reqd || (f.mandatory_depends_on && shows(f.mandatory_depends_on, doc)) ? " *" : "");
		// 2026-12-01: photo tables and editable child tables
		if (f.fieldtype === "Photos") {
			return (
				<View key={f.fieldname} style={{ marginBottom: 12 }}>
					<T muted small style={{ marginBottom: 6 }}>{t(f.label)} · {(v || []).length}</T>
					<View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}><PhotoGrid photos={v || []} size={84} /></View>
				</View>
			);
		}
		if (f.fieldtype === "Table" && f.columns && f.columns.some((c) => c.editable)) {
			return <ChildTable key={f.fieldname} f={f} rows={v || []} onChange={set(f)} />;
		}
		if (f.fieldtype === "Table" || f.fieldtype === "Table MultiSelect") {
			return (
				<View key={f.fieldname} style={{ marginBottom: 12 }}>
					<T muted small style={{ marginBottom: 5 }}>{t(f.label)} · {(f.value || []).length}</T>
					{(f.value || []).map((row, i) => (
						<View key={i} style={st.tableRow}>
							{f.columns.map((c) => (row[c.fieldname] !== null && row[c.fieldname] !== "" ? (
								<T key={c.fieldname} small><T small muted>{t(c.label)}: </T>{String(row[c.fieldname])}</T>
							) : null))}
						</View>
					))}
				</View>
			);
		}
		if (!f.editable) {
			const s = shown(v, f);
			return s ? (
				<View key={f.fieldname} style={st.ro}>
					<T muted small style={{ flex: 1 }}>{t(f.label)}</T>
					<T small bold style={{ flex: 1, textAlign: "right" }}>{s}</T>
				</View>
			) : null;
		}
		// 2026-12-12: user's ask - simple entry: short choice lists as big buttons, Yes/No as one big tap row, whole
		// numbers with - / +
		if (f.fieldtype === "Select") {
			const list = String(f.options || "").split("\n").filter(Boolean);
			return (
				<View key={f.fieldname}>
					<T bold style={{ marginBottom: 8, fontSize: 15 }}>{label}</T>
					{list.length <= 5
						? <BigChoice options={list.map((o) => [o, t(o)])} value={v || ""} onChange={set(f)} />
						: <Options options={f.options} value={v || ""} onChange={set(f)} />}
				</View>
			);
		}
		if (f.fieldtype === "Check") {
			return (
				<Pressable key={f.fieldname} onPress={() => set(f)(!v)} style={[st.checkBig, !!v && { borderColor: C.orange, backgroundColor: C.orange2 }]}>
					<Icon name={v ? "checkbox" : "square-outline"} size={28} color={v ? C.orange : C.grey} />
					<T bold={!!v} style={{ flex: 1, fontSize: 16 }}>{label}</T>
				</Pressable>
			);
		}
		if (f.fieldtype === "Int") {
			return <Stepper key={f.fieldname} label={label} value={v === null || v === undefined ? "" : String(v)} onChange={set(f)} keyboardType="number-pad" />;
		}
		if (f.fieldtype === "Date") {
			return <DateField key={f.fieldname} label={label} value={v || ""} onChange={set(f)} />;
		}
		if (f.fieldtype === "Attach" || f.fieldtype === "Attach Image") {
			return (
				<View key={f.fieldname} style={{ marginBottom: 12 }}>
					<T muted small style={{ marginBottom: 5 }}>{label}</T>
					<View style={st.ro}>
						<T small style={{ flex: 1 }} numberOfLines={1}>{v ? shown(v, f) : "-"}</T>
						<Btn small ghost icon="attach-outline" title={busy === f.fieldname ? t("Loading…") : t(v ? "Change" : "Upload")} disabled={!!busy} onPress={() => upload(f)} />
					</View>
				</View>
			);
		}
		return (
			<Field
				key={f.fieldname}
				label={label}
				value={v === null || v === undefined ? "" : String(v)}
				onChangeText={set(f)}
				keyboardType={NUM.includes(f.fieldtype) ? "decimal-pad" : "default"}
				multiline={["Small Text", "Long Text", "Text"].includes(f.fieldtype)}
			/>
		);
	}

	// group by the form's sub-headings, only the fields whose show conditions hold
	const groups = [];
	for (const f of (x && x.fields) || []) {
		if (!f.show.every((c) => shows(c, doc))) continue;
		const last = groups[groups.length - 1];
		if (last && last.heading === f.heading) last.fields.push(f);
		else groups.push({ heading: f.heading, fields: [f] });
	}

	// 2026-12-12: user's ask - each part of the section is one step (big Back / Next), then Check & Save
	const shownGroups = groups.map((g) => ({ ...g, items: g.fields.map(input).filter(Boolean) })).filter((g) => g.items.length);
	const wizard = !!x && x.can_write && !x.locked && shownGroups.length > 0;
	const lastStep = shownGroups.length;
	const at = Math.min(step, lastStep);
	const go = (n) => { setErr(""); setStep(n); if (scroll.current) scroll.current.scrollTo({ y: 0, animated: false }); };
	const needed = (f) => f.editable && (f.reqd || (f.mandatory_depends_on && shows(f.mandatory_depends_on, doc)));
	const empty = (v) => v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length);
	const missingIn = (g) => g.fields.filter((f) => needed(f) && f.fieldtype !== "Photos" && empty(val(f)));
	const stepOk = at >= lastStep || !missingIn(shownGroups[at]).length;
	const shownText = (f, v) => (["Photos", "Table", "Table MultiSelect"].includes(f.fieldtype) ? String((v || []).length) : shown(v, f));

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
								<T light bold style={{ flex: 1 }}>{x.node_id || site}</T>
								<Badge text={x.locked ? "Locked" : x.can_write ? "Edit" : "View"} />
							</View>
							{x.locked ? <T light small style={{ marginTop: 6 }}>{t("Saved permanently. Only the COO, Admin or MIS can unlock it.")}</T> : null}
						</Card>
						{/* 2026-12-02: the COO's decision on the deployment plan */}
						{x.decision ? (
							<DecisionBanner {...x.decision}
								hint={x.decision.tone === "bad" && x.can_write ? t("Correct the plan below, Save, then Send to COO again.") : null} />
						) : null}
						{!wizard ? shownGroups.map((g, i) => (
							<Card key={i}>
								{g.heading ? <T bold style={{ fontSize: 15, marginBottom: 10 }}>{t(g.heading)}</T> : null}
								{g.items}
							</Card>
						)) : (
							<>
								<Steps labels={[...shownGroups.map((g, i) => (g.heading ? t(g.heading) : `${t("Part")} ${i + 1}`)), t("Check & Save")]}
									at={at} onGo={go} canNext={stepOk} />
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
										{shownGroups.map((g, gi) => g.fields.filter((f) => f.editable).map((f) => {
											const v = val(f);
											const bad = needed(f) && f.fieldtype !== "Photos" && empty(v);
											return <CheckRow key={f.fieldname} label={t(f.label)} ok={!bad}
												value={bad ? t("Missing") : empty(v) ? "-" : shownText(f, v)} onEdit={() => go(gi)} />;
										}))}
									</Card>
								)}
							</>
						)}
						{err ? <T color={C.red} style={{ marginBottom: 10 }}>{err}</T> : null}
						{msg ? <T color={C.green} bold style={{ marginBottom: 10 }}>{msg}</T> : null}
						{x.can_unlock ? (
							<Btn ghost color={C.red} icon="lock-open-outline" title={busy === "unlock" ? t("Loading…") : t("Unlock Section")} disabled={!!busy} onPress={() => setUnlocking(true)} style={{ marginBottom: 10 }} />
						) : null}
						<ReasonModal visible={unlocking} title={t("Unlock Section")} onCancel={() => setUnlocking(false)} onOk={unlock} />
						{(!wizard || at === lastStep) && (x.actions || []).map((a) => (
							<Btn key={a.label} ghost icon="send-outline" title={busy === a.label ? t("Loading…") : a.label} disabled={!!busy || changed} onPress={() => act(a)} style={{ marginBottom: 10 }} />
						))}
					</>
				) : null}
			</ScrollView>
			{wizard ? (
				<StepFooter at={at} last={lastStep} canNext={stepOk} blocked={t("Fill the * boxes first")} onGo={go}
					onSave={save} saving={!changed || !!busy} saveTitle={busy === "save" ? t("Loading…") : t("Save")} />
			) : null}
		</View>
	);
}

const st = StyleSheet.create({
	head: { flexDirection: "row", alignItems: "center", gap: 8 },
	chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
	chip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 12, minHeight: 48, borderRadius: 24, /* 2026-12-12 */ backgroundColor: C.bg, borderWidth: 1, borderColor: C.line },
	chipOn: { backgroundColor: C.teal, borderColor: C.teal },
	checkBig: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 58, paddingHorizontal: 14, marginBottom: 12, borderRadius: 16,
		borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card }, // 2026-12-12
	ro: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6, borderBottomWidth: 1, borderColor: C.line },
	tableRow: { backgroundColor: C.bg, borderRadius: 12, padding: 10, marginBottom: 6, gap: 2 },
});

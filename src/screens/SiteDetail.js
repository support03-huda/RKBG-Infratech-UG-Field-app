// Last edited: 2026-12-01
// 2026-12-01: "Sections" card - the site's sections this login may see (V) or fill (E), from the server's Role Permissions
// 2026-12-01: PO / KMZ route / survey length shown separately
// 2026-12-01: survey card shows the survey approval
// 2026-11-30: Survey card - status + Fill / View Survey (PM / supervisor fill the UG Site survey from the phone)
// 2026-11-28: one site - PO, Job ID, route, lengths, vendor, progress, DPR history, navigate. PM: assign vendor and
// vendor rate (UG Vendor Commercial -> Send for Approval, the same server function as the desk button).
import { useState } from "react";
import { Alert, Linking, Platform, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { call, M } from "../api";
import { t } from "../i18n";
import { Badge, Bar, Btn, Card, Field, Header, PhotoGrid, Row, Status, T, C, date, money, num, s, today, useData, useNav, useTheme, Icon } from "../ui";

// 2026-12-01: the field records shown on a site (doctype, icon) - the server decides who may open them
export const FIELD_DOCS = [["UG Punch Point", "construct-outline"], ["UG Material Request", "cube-outline"], ["ROW Application", "document-text-outline"]];

function openMap(site) {
	const lat = site.kmz_start_latitude || site.kmz_latitude;
	const lng = site.kmz_start_longitude || site.kmz_longitude;
	const name = encodeURIComponent(site.node_id || site.name);
	Linking.openURL(Platform.OS === "ios" ? `maps:0,0?q=${name}@${lat},${lng}` : `geo:${lat},${lng}?q=${lat},${lng}(${name})`);
}

function AssignVendor({ site, onDone }) {
	const th = useTheme();
	const { data } = useData("vendors", () => call(M + "vendors"));
	const [v, setV] = useState("");
	const [busy, setBusy] = useState(false);
	const [err, setErr] = useState("");
	async function assign() {
		setBusy(true);
		setErr("");
		try {
			await call(M + "assign_vendor", { site, vendor: v }, { post: true });
			onDone();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setBusy(false);
	}
	// 2026-11-30: one vendor per site and it stays fixed - ask once more before saving
	function save() {
		Alert.alert(t("Assign Vendor"), `${v}\n\n${t("The vendor cannot be changed later.")}`, [
			{ text: t("Cancel"), style: "cancel" },
			{ text: t("OK"), onPress: assign },
		]);
	}
	return (
		<Card>
			<T bold style={{ marginBottom: 8 }}>{t("Assign Vendor")}</T>
			{(data || []).map((x) => (
				<Pressable key={x.name} onPress={() => setV(x.name)} style={[s.row, { borderColor: th.line }]}>
					<T>{v === x.name ? "◉ " : "○ "}{x.name}</T>
					<T muted small>{x.vendor_type}</T>
				</Pressable>
			))}
			{err ? <T color={C.red}>{err}</T> : null}
			<Btn title={t("Save")} disabled={!v || busy} onPress={save} style={{ marginTop: 10 }} />
		</Card>
	);
}

function VendorRate({ c, canSend, onDone }) {
	const open = ["Draft", "Rejected"].includes(c.approval_status);
	const [rate, setRate] = useState(c.vendor_rate ? String(c.vendor_rate) : "");
	const [extn, setExtn] = useState(c.extn_length ? String(c.extn_length) : "");
	const [busy, setBusy] = useState(false);
	const [err, setErr] = useState("");
	async function save(send) {
		setBusy(true);
		setErr("");
		try {
			await call(M + "set_vendor_rate", { commercial: c.name, vendor_rate: rate, extn_length: extn, send: send ? 1 : 0 }, { post: true });
			onDone();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setBusy(false);
	}
	return (
		<Card>
			<View style={s.cardHead}><T bold>{t("Vendor Rate")}</T><Badge text={c.approval_status} /></View>
			<Row label="Vendor" value={c.vendor} />
			<Row label="Length" value={`${num(c.total_length)} m`} />
			{c.approved_rate ? <Row label="Approved" value={money(c.approved_rate)} /> : null}
			{c.rejection_reason ? <T color={C.red} small>{c.rejection_reason}</T> : null}
			{open && canSend ? (
				<View style={{ marginTop: 10 }}>
					<Field label={`${t("Vendor Rate")} (₹/m)`} value={rate} onChangeText={setRate} keyboardType="decimal-pad" />
					<Field label={t("Extn Length (m)")} value={extn} onChangeText={setExtn} keyboardType="decimal-pad" />
					{err ? <T color={C.red}>{err}</T> : null}
					<View style={s.btns}>
						<Btn ghost title={t("Save")} disabled={busy} onPress={() => save(false)} style={{ flex: 1 }} />
						<Btn title={t("Send for Approval")} disabled={busy || !(Number(rate) > 0)} onPress={() => save(true)} style={{ flex: 1.4 }} />
					</View>
				</View>
			) : (
				<Row label="Vendor Rate" value={money(c.vendor_rate)} />
			)}
		</Card>
	);
}

export default function SiteDetail({ me, site }) {
	const nav = useNav();
	const { data: x, loading, error, stale, reload } = useData("site:" + site, () => call(M + "site_detail", { site }), [site]);
	const hasMap = x && (x.kmz_start_latitude || x.kmz_latitude);
	const todayDpr = x && (x.dprs || []).find((d) => d.progress_date === today());
	const { data: secs } = useData("sections:" + site, () => call(M + "site_sections", { site })); // 2026-12-01
	return (
		<View style={{ flex: 1 }}>
			<Header back title={x ? x.node_id || site : site} />
			<ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }} refreshControl={<RefreshControl refreshing={loading && !!x} onRefresh={reload} />}>
				<Status loading={loading && !x} error={error} stale={stale} />
				{/* 2026-12-02: a site not opened yet (assignment still waiting for approval / acceptance) - go to My Work */}
				{error && !x ? (
					<Card tone="cream">
						<T>{t("This site opens after the assignment is approved. Accept it in My Work.")}</T>
						<Btn small icon="briefcase-outline" title={t("My Work")} onPress={() => nav.tab("approvals")} style={{ marginTop: 10, alignSelf: "flex-start" }} />
					</Card>
				) : null}
				{x && (
					<>
						<Card>
							<View style={s.cardHead}><T bold style={{ flex: 1 }}>{x.node_name}</T><Badge text={x.stage_overdue ? "Late" : "On time"} /></View>
							<Row label="Stage" value={x.current_stage} />
							<Row label="Ageing" value={`${x.site_ageing || 0} ${t("days")}${x.stage_sla_end_day ? " / " + x.stage_sla_end_day : ""}`} />
							<Row label="PO" value={x.po_number} />
							<Row label="Job ID" value={x.job_id} />
							<Row label="Route" value={x.route} />
							{/* 2026-12-01: each length on its own line (vendor / PM): PO, KMZ route, survey */}
							<Row label="PO length" value={x.po_civil_length ? `${num(x.po_civil_length, 0)} m` : ""} />
							<Row label="KMZ Route" value={x.kmz_route_length ? `${num(x.kmz_route_length, 0)} m` : ""} />
							<Row label="Survey Length" value={x.survey_length ? `${num(x.survey_length, 0)} m` : ""} />
							<Row label="Vendor" value={x.execution_vendor} />
							<Row label="Open PP" value={x.open_pp || ""} />
							{/* 2026-11-30: KMZ map of the site (same layers as the desk map) + navigate */}
							<View style={s.btns}>
								<Btn icon="map-outline" title={t("KMZ Map")} onPress={() => nav.push("map", { site })} style={{ flex: 1 }} />
								{hasMap ? <Btn ghost icon="navigate-outline" title={t("Navigate")} onPress={() => openMap(x)} style={{ flex: 1 }} /> : null}
							</View>
						</Card>

						{/* 2026-11-30: survey (UG Site Survey / ROW tab) */}
						<Card>
							<View style={s.cardHead}><T bold>{t("Survey")}</T><Badge text={x.survey_status || "Pending"} /></View>
							{x.survey_length ? <Row label="Survey Length" value={`${num(x.survey_length)} m`} /> : null}
							{x.survey_actual_date ? <Row label="Actual Date" value={date(x.survey_actual_date)} /> : null}
							{x.survey_status === "Done" ? <Row label="Survey Approval" value={t(x.survey_approval_status || "Pending")} /> : null}
							{/* 2026-11-30: the survey photos (tap = big) */}
							{(x.survey_photos || []).length ? (
								<>
									<T small muted style={{ marginTop: 8, marginBottom: 6 }}>{t("Survey Photos")}: {x.survey_photos.length}</T>
									<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
										<PhotoGrid photos={x.survey_photos} size={76} />
									</ScrollView>
								</>
							) : null}
							<Btn
								ghost={!x.can_survey}
								icon={x.can_survey ? "create-outline" : "eye-outline"}
								title={t(x.can_survey ? (x.survey_status === "Done" ? "Edit Survey" : "Fill Survey") : "View Survey")}
								onPress={() => nav.push("survey", { site })}
								style={{ marginTop: 10 }}
							/>
						</Card>

						{/* 2026-12-01: field records of this site (Word file): Punch Points, Material Requests, ROW Applications */}
						{FIELD_DOCS.some(([dt]) => me.docs && me.docs[dt] && me.docs[dt].read) ? (
							<Card>
								<T bold style={{ marginBottom: 6 }}>{t("Field Work")}</T>
								{FIELD_DOCS.filter(([dt]) => me.docs && me.docs[dt] && me.docs[dt].read).map(([dt, icon]) => (
									<Pressable key={dt} onPress={() => nav.push("records", { doctype: dt, site })} style={[s.row, { alignItems: "center" }]}>
										<Icon name={icon} size={18} color={C.orange} />
										<T style={{ flex: 1 }}>{t(dt)}</T>
										<Icon name="chevron-forward" size={18} color={C.grey} />
									</Pressable>
								))}
							</Card>
						) : null}

						{/* 2026-12-01: sections as per the role sheet - Survey & SLD opens the survey screen */}
						{(secs || []).length ? (
							<Card>
								<T bold style={{ marginBottom: 6 }}>{t("Sections")}</T>
								{secs.map((g) => (
									<Pressable key={g.level} onPress={() => nav.push(g.level === 2 ? "survey" : "section", { site, level: g.level })} style={[s.row, { alignItems: "center" }]}>
										<T style={{ flex: 1 }}>{t(g.title)}</T>
										<Icon name={g.locked ? "lock-closed" : g.can_write ? "create-outline" : "eye-outline"} size={18} color={g.can_write ? C.orange : C.grey} />
										<T small muted style={{ width: 44, textAlign: "right" }}>{t(g.locked ? "Locked" : g.can_write ? "Edit" : "View")} ›</T>
									</Pressable>
								))}
							</Card>
						) : null}

						{/* 2026-11-30: PM assigns the execution vendor first (then the vendor rate card appears below) */}
						{x.can_assign_vendor && !x.execution_vendor ? <AssignVendor site={site} onDone={reload} /> : null}

						{x.execution_release_date ? (
							<Card>
								<T bold style={{ marginBottom: 6 }}>{t("Daily Progress")}</T>
								<T small>{t("T&D done")}: {num(x.td_cumulative_km, 3)} / {num(x.td_scope_km, 3)} {t("km")}</T>
								<Bar done={x.td_cumulative_km} total={x.td_scope_km} />
								<T small>{t("Blowing done")}: {num(x.cable_blowing_cumulative_km, 3)} {t("km")}</T>
								{me.can.dpr_create ? (
									<Btn title={todayDpr ? t("Today's DPR") : "+ " + t("Add Daily Progress")} onPress={() => nav.push("dprForm", { site })} style={{ marginTop: 10 }} />
								) : null}
							</Card>
						) : (
							<Card><T muted>{t("Not released for execution yet")}</T></Card>
						)}

						{x.material_received_qty || x.material_consumed_qty ? (
							<Card>
								<T bold style={{ marginBottom: 6 }}>{t("Material at site")}</T>
								<Row label="Received" value={num(x.material_received_qty)} />
								<Row label="Used" value={num(x.material_consumed_qty)} />
								<Row label="Balance" value={num(x.material_balance_qty)} />
							</Card>
						) : null}

						{x.commercial ? (
							<VendorRate key={x.commercial.name + x.commercial.approval_status} c={x.commercial} canSend={me.can.rate_send} onDone={reload} />
						) : null}
						{/* 2026-11-30: slab-wise vendor billing and payment requests */}
						{x.commercial ? (
							<Btn icon="wallet-outline" title={t("Vendor Billing / Payment Request")} onPress={() => nav.push("billing", { site })} style={{ marginBottom: 12 }} />
						) : null}

						{(x.dprs || []).length ? (
							<Card>
								<T bold style={{ marginBottom: 6 }}>{t("History")}</T>
								{x.dprs.map((d) => (
									<Pressable key={d.name} onPress={() => nav.push("dpr", { name: d.name })} style={[s.row, { alignItems: "center" }]}>
										<T small>{date(d.progress_date)}</T>
										<T small muted>T&D {num(d.td_km * 1000, 0)} m · {t("Chambers")} {d.chambers || 0}</T>
										<Badge text={d.approval_status || "Pending"} />
									</Pressable>
								))}
							</Card>
						) : null}
					</>
				)}
			</ScrollView>
		</View>
	);
}

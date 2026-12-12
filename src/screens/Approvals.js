// Last edited: 2026-12-12  (big Approve ✓ / Reject ✗ buttons with icons, no small action buttons)
// 2026-12-02: + DPRs to correct (sent back by the PM, with the remark)
// 2026-12-01: + surveys to approve
// 2026-12-01: "My Work" for every login (Word file work bucket): COO - PM allocations to approve; surveys assigned to me;
// open punch points on me / my sites
// 2026-11-28: PM's actions for today - new sites to accept, DPRs to approve, vendor rates to send, late sites
// 2026-11-30: + sites without vendor
import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { call, M, SITE } from "../api";
import { t } from "../i18n";
import { Badge, Btn, Card, Header, ReasonModal, Section, Status, T, C, date, num, s, useData, useNav } from "../ui";
import { ApproveButtons } from "./DprView";

// 2026-11-30: section titles in the new style (title + orange count)
function H({ text, n }) {
	return n ? <Section title={t(text)} count={n} /> : null;
}

export default function Approvals() {
	const nav = useNav();
	const { data, loading, error, stale, reload } = useData("pm_pending", () => call(M + "pm_pending"));
	const [rejecting, setRejecting] = useState(null);
	const [cooRejecting, setCooRejecting] = useState(null); // 2026-12-01
	const [planRejecting, setPlanRejecting] = useState(null); // 2026-12-01
	const [err, setErr] = useState("");

	// 2026-12-02: the assignment kind comes with the row (Project Manager / Supervisor)
	async function respond(x, ok, remarks) {
		const site = x.name;
		setRejecting(null);
		setErr("");
		try {
			await call(SITE + "respond_assignment", { site, kind: x.kind || "Project Manager", approve: ok ? 1 : 0, remarks: remarks || "" }, { post: true });
			reload();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
	}

	// 2026-12-01: COO approves / rejects the PM that MIS assigned (ug_site.coo_decide_assignment)
	async function cooDecide(site, ok, remarks) {
		setCooRejecting(null);
		setErr("");
		try {
			await call(SITE + "coo_decide_assignment", { site, kind: "Project Manager", approve: ok ? 1 : 0, remarks: remarks || "" }, { post: true });
			reload();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
	}

	// 2026-12-01: COO approves / rejects a deployment plan (ug_site.decide_deployment_plan)
	async function planDecide(site, ok, remarks) {
		setPlanRejecting(null);
		setErr("");
		try {
			await call(SITE + "decide_deployment_plan", { site, approve: ok ? 1 : 0, remarks: remarks || "" }, { post: true });
			reload();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
	}

	const coo = (data && data.coo) || []; // 2026-12-01
	const plans = (data && data.plans) || []; // 2026-12-01: deployment plans for the COO
	const ppVerify = (data && data.pp_verify) || []; // 2026-12-01: punch points for ROW & ATC to verify
	const mySurveys = (data && data.my_surveys) || []; // 2026-12-01
	const pps = (data && data.punch_points) || []; // 2026-12-01
	const corrections = (data && data.corrections) || []; // 2026-12-02: DPRs sent back by the PM
	const rejected = (data && data.rejected) || []; // 2026-12-02: survey / plan / material request / punch point
	// 2026-12-02: the form where a rejected item is corrected
	const openRejected = (r) => (r.screen === "survey" ? nav.push("survey", { site: r.site })
		: r.screen === "plan" ? nav.push("section", { site: r.site, level: 0 })
			: nav.push("record", { doctype: r.doctype, name: r.name }));
	const noVendor = (data && data.no_vendor) || []; // 2026-11-30
	const surveys = (data && data.surveys) || []; // 2026-12-01
	const empty = data && !data.dprs.length && !data.rates.length && !data.assignments.length && !data.late.length && !noVendor.length && !surveys.length && !coo.length && !mySurveys.length && !pps.length && !plans.length && !ppVerify.length && !corrections.length && !rejected.length;

	return (
		<View style={{ flex: 1 }}>
			<Header title={t("My Work")} />
			<ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }} refreshControl={<RefreshControl refreshing={loading && !!data} onRefresh={reload} />}>
				<Status loading={loading && !data} error={error} stale={stale} />
				{err ? <T color={C.red}>{err}</T> : null}
				{empty ? <T muted>{t("Nothing pending.")}</T> : null}
				{data && (
					<>
						{/* 2026-12-01: COO - PM allocations from MIS */}
						<H text="PM allocations to approve" n={coo.length} />
						{coo.map((x) => (
							<Card key={x.name}>
								<T bold onPress={() => nav.push("site", { site: x.name })}>{x.node_id || x.name}</T>
								<T small muted>{[x.project_manager, x.zone, x.work_type].filter(Boolean).join(" · ")}</T>
								<View style={s.btns}>
									<Btn ghost icon="close-circle-outline" color={C.red} title={t("Reject")} onPress={() => setCooRejecting(x.name)} style={{ flex: 1 }} />
									<Btn icon="checkmark-circle-outline" title={t("Approve")} onPress={() => cooDecide(x.name, true)} style={{ flex: 1 }} />
								</View>
							</Card>
						))}

						{/* 2026-12-01: COO - deployment plans (open the plan from the site's sections) */}
						<H text="Deployment plans to approve" n={plans.length} />
						{plans.map((x) => (
							<Card key={x.name}>
								<T bold onPress={() => nav.push("section", { site: x.name, level: 0 })}>{x.node_id || x.name} ›</T>
								<T small muted>{x.project_manager}</T>
								<View style={s.btns}>
									<Btn ghost icon="close-circle-outline" color={C.red} title={t("Reject")} onPress={() => setPlanRejecting(x.name)} style={{ flex: 1 }} />
									<Btn icon="checkmark-circle-outline" title={t("Approve")} onPress={() => planDecide(x.name, true)} style={{ flex: 1 }} />
								</View>
							</Card>
						))}

						{/* 2026-12-01: ROW & ATC - cleared punch points to verify (Verify / Return inside) */}
						<H text="Punch points to verify" n={ppVerify.length} />
						{ppVerify.map((x) => (
							<Card key={x.name} onPress={() => nav.push("record", { doctype: "UG Punch Point", name: x.name })}>
								<View style={s.cardHead}><T bold style={{ flex: 1 }}>{x.node_id || x.ug_site}</T><Badge text="Pending Verification" /></View>
								<T small numberOfLines={2}>{x.issue_description}</T>
								<T small muted>{x.pp_category}{x.nc_resolved_date ? ` · ${date(x.nc_resolved_date)}` : ""}</T>
							</Card>
						))}

						{/* 2026-12-02: DPRs the PM sent back with a remark - open, correct, save: it goes back to the PM */}
						<H text="Rejected – correct and send again" n={corrections.length + rejected.length} />
						{corrections.map((d) => (
							<Card key={d.name}>
								<View style={s.cardHead}>
									<T bold style={{ flex: 1 }}>{t("Daily Progress")} · {d.node_id || d.ug_site}</T>
									<Badge text={d.approval_status} />
								</View>
								<T small muted>{date(d.progress_date)}</T>
								{d.rejection_reason ? <T small color={C.red}>{t("PM remark")}: {d.rejection_reason}</T> : null}
								<Btn icon="refresh" color={C.red} title={t("Correct & Send Again")} onPress={() => nav.push("dprForm", { site: d.ug_site, date: d.progress_date, name: d.name })} style={{ marginTop: 8, alignSelf: "flex-start" }} />
							</Card>
						))}
						{rejected.map((r) => (
							<Card key={r.kind + r.name}>
								<View style={s.cardHead}>
									<T bold style={{ flex: 1 }}>{t(r.kind)} · {r.node_id || r.site}</T>
									<Badge text={r.doctype === "UG Punch Point" ? "Returned" : "Rejected"} />
								</View>
								{r.doctype !== "UG Site" ? <T small muted>{r.name}</T> : null}
								{r.reason ? <T small color={C.red}>{t("Reason")}: {r.reason}</T> : null}
								<Btn icon="refresh" color={C.red} title={t("Correct & Send Again")} onPress={() => openRejected(r)} style={{ marginTop: 8, alignSelf: "flex-start" }} />
							</Card>
						))}

						{/* 2026-12-01: surveys assigned to me (Assign Survey) */}
						<H text="Surveys assigned to you" n={mySurveys.length} />
						{mySurveys.map((x) => (
							<Card key={x.name} onPress={() => nav.push("survey", { site: x.name })}>
								<View style={s.cardHead}><T bold style={{ flex: 1 }}>{x.node_id || x.name}</T><T small color={C.blue2}>{t("Fill Survey")} ›</T></View>
								{x.survey_planned_date ? <T small muted>{t("Planned Date")}: {date(x.survey_planned_date)}</T> : null}
							</Card>
						))}

						{/* 2026-12-01: open punch points on me / my sites */}
						<H text="Open punch points" n={pps.length} />
						{pps.map((x) => (
							<Card key={x.name} onPress={() => nav.push("record", { doctype: "UG Punch Point", name: x.name })}>
								<View style={s.cardHead}><T bold style={{ flex: 1 }}>{x.node_id || x.ug_site}</T><Badge text={x.status} /></View>
								<T small numberOfLines={2}>{x.issue_description}</T>
								<T small muted>{x.pp_category} · {date(x.date_assigned)}{x.current_ageing ? ` · ${x.current_ageing} ${t("days")}` : ""}</T>
							</Card>
						))}

						<H text="New sites for you" n={data.assignments.length} />
						{data.assignments.map((x) => (
							<Card key={x.name + (x.kind || "")}>
								{/* 2026-12-02: the site opens only after accepting (hidden until then) */}
								<View style={s.cardHead}><T bold style={{ flex: 1 }}>{x.node_id || x.name}</T><Badge text={x.kind || "Project Manager"} /></View>
								<T small muted>{[x.zone, x.work_type, date(x.pm_request_date)].filter(Boolean).join(" · ")}</T>
								<View style={s.btns}>
									<Btn icon="close-circle-outline" color={C.red} title={t("Reject")} onPress={() => setRejecting(x)} style={{ flex: 1 }} />
									<Btn icon="checkmark-circle-outline" color={C.green} title={t("Accept")} onPress={() => respond(x, true)} style={{ flex: 1 }} />
								</View>
							</Card>
						))}

						{/* 2026-11-30: PM's sites with no execution vendor yet - open the site and assign one */}
						<H text="Sites without vendor" n={noVendor.length} />
						{noVendor.map((x) => (
							<Card key={x.name} onPress={() => nav.push("site", { site: x.name })}>
								<View style={s.cardHead}><T bold style={{ flex: 1 }}>{x.node_id || x.name}</T><T small color={C.blue2}>{t("Assign Vendor")} ›</T></View>
								<T small muted>{x.node_name} · {x.current_stage}</T>
							</Card>
						))}

						{/* 2026-12-01: surveys done by the field team, waiting for the PM - tap opens it with Approve / Reject */}
						<H text="Surveys to approve" n={surveys.length} />
						{surveys.map((x) => (
							<Card key={x.name} onPress={() => nav.push("survey", { site: x.name })}>
								<View style={s.cardHead}><T bold style={{ flex: 1 }}>{x.node_id || x.name}</T><T small color={C.blue2}>{t("Open")} ›</T></View>
								<T small muted>{date(x.survey_actual_date)}{x.survey_length ? ` · ${num(x.survey_length, 0)} m` : ""} · {x.survey_done_by}</T>
							</Card>
						))}

						<H text="DPRs to approve" n={data.dprs.length} />
						{data.dprs.map((d) => (
							<Card key={d.name}>
								<View style={s.cardHead}>
									<T bold style={{ flex: 1 }} onPress={() => nav.push("dpr", { name: d.name })}>{d.node_id || d.ug_site}</T>
									<T small onPress={() => nav.push("dpr", { name: d.name })}>{date(d.progress_date)} ›</T>
								</View>
								<T small>T&D {num(d.td_km * 1000, 0)} m · {t("Chambers")} {d.chambers || 0} · {t("Cable Blowing (m)")} {num(d.cable_blowing_km * 1000, 0)}</T>
								<T small muted>{d.vendor}</T>
								<ApproveButtons name={d.name} onDone={reload} />
							</Card>
						))}

						<H text="Vendor rates to send" n={data.rates.length} />
						{data.rates.map((c) => (
							<Card key={c.name} onPress={() => nav.push("site", { site: c.site })}>
								<View style={s.cardHead}><T bold style={{ flex: 1 }}>{c.job_id || c.node_name || c.site}</T><Badge text={c.approval_status} /></View>
								<T small>{c.vendor} · {num(c.total_length)} m</T>
								{c.rejection_reason ? <T small color={C.red}>{c.rejection_reason}</T> : null}
							</Card>
						))}

						<H text="Late sites" n={data.late.length} />
						{data.late.map((x) => (
							<Card key={x.name} onPress={() => nav.push("site", { site: x.name })}>
								<View style={s.cardHead}><T bold style={{ flex: 1 }}>{x.node_id || x.name}</T><Badge text="Late" /></View>
								<T small>{x.current_stage} · {x.site_ageing} / {x.stage_sla_end_day} {t("days")}</T>
							</Card>
						))}
					</>
				)}
			</ScrollView>
			<ReasonModal visible={!!planRejecting} title={t("Reject")} onCancel={() => setPlanRejecting(null)} onOk={(r) => planDecide(planRejecting, false, r)} />
			<ReasonModal visible={!!cooRejecting} title={t("Reject")} onCancel={() => setCooRejecting(null)} onOk={(r) => cooDecide(cooRejecting, false, r)} />
			<ReasonModal visible={!!rejecting} title={t("Reject")} onCancel={() => setRejecting(null)} onOk={(r) => respond(rejecting, false, r)} />
		</View>
	);
}

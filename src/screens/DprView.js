// Last edited: 2026-12-12  (big Approve ✓ / Reject ✗ buttons with icons, no small action buttons; Photo History: photos replaced after a reject / retake stay visible with the PM's remark then)
// 2026-12-01: + Needs Correction (PM returns the DPR with remarks); a Rejected DPR is final
// 2026-11-28: one Daily Progress with its GPS photos; the PM approves / rejects it (same server methods as the desk)
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { call, DPR, M } from "../api";
import { t } from "../i18n";
import { Badge, Btn, Card, DecisionBanner, Header, PhotoGrid, ReasonModal, Row, Status, T, C, date, num, s, useData, useNav } from "../ui";

export function ApproveButtons({ name, onDone }) {
	const [busy, setBusy] = useState(false);
	const [err, setErr] = useState("");
	const [asking, setAsking] = useState(""); // 2026-12-01: "reject" | "needs_correction"
	async function act(kind, reason) {
		setAsking("");
		setBusy(true);
		setErr("");
		try {
			await call(DPR + kind, { name, reason }, { post: true });
			if (onDone) onDone();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setBusy(false);
	}
	return (
		<View>
			<View style={s.btns}>
				<Btn ghost icon="close-circle-outline" color={C.red} title={t("Reject")} disabled={busy} onPress={() => setAsking("reject")} style={{ flex: 1 }} />
				<Btn icon="checkmark-circle-outline" color={C.green} title={t("Approve")} disabled={busy} onPress={() => act("approve")} style={{ flex: 1 }} />
			</View>
			{/* 2026-12-01: back to the team with remarks; the corrected DPR comes back as Pending */}
			<Btn ghost small color={C.amber} icon="arrow-undo-outline" title={t("Needs Correction")} disabled={busy} onPress={() => setAsking("needs_correction")} style={{ marginTop: 8 }} />
			{err ? <T small color={C.red}>{err}</T> : null}
			<ReasonModal visible={!!asking} title={t(asking === "reject" ? "Reject" : "Needs Correction")} onCancel={() => setAsking("")} onOk={(r) => act(asking, r)} />
		</View>
	);
}

export default function DprView({ me, name }) {
	const nav = useNav();
	const { data: d, loading, error, stale, reload } = useData("dpr:" + name, () => call(M + "dpr_detail", { name }), [name]);
	return (
		<View style={{ flex: 1 }}>
			<Header back title={t("Daily Progress")} />
			<ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
				<Status loading={loading && !d} error={error} stale={stale} />
				{d && (
					<>
						{/* 2026-12-02: the decision, highlighted, with the way back to the form */}
						{d.approval_status && d.approval_status !== "Pending" ? (
							<DecisionBanner status={d.approval_status} reason={d.rejection_reason}
								actionLabel={t("Correct & Send Again")}
								onAction={me.can.dpr_create && ["Rejected", "Needs Correction"].includes(d.approval_status) ? () => nav.push("dprForm", { site: d.ug_site, date: d.progress_date, name: d.name }) : null} />
						) : null}
						<Card>
							<View style={s.cardHead}><T bold style={{ flex: 1 }}>{d.node_id || d.ug_site}</T><Badge text={d.approval_status || "Pending"} /></View>
							<Row label="Date" value={date(d.progress_date)} />
							<Row label="Trenching & Ducting (m)" value={num(d.td_km * 1000)} />
							<Row label="Chambers" value={String(d.chambers || 0)} />
							<Row label="Cable Blowing (m)" value={num(d.cable_blowing_km * 1000)} />
							{d.ibd_m ? <Row label="IBD (m)" value={num(d.ibd_m)} /> : null}
							<Row label="Chainage / Section" value={d.section_chainage} />
							<Row label="Remarks" value={d.remarks} />
							<Row label="Vendor" value={d.vendor} />
							{d.rejection_reason ? <T small color={C.red}>{d.rejection_reason}</T> : null}
						</Card>
						<Card>
							<T bold style={{ marginBottom: 8 }}>{t("Photos")}</T>
							<View style={st.grid}>
								{/* 2026-11-30: tap opens the photo inside the app (the browser has no login for private files) */}
								<PhotoGrid photos={d.photos || []} size={104} />
							</View>
						</Card>
						{/* 2026-12-11: the photos replaced after a reject (retake) or removed, newest first */}
						{(d.photo_history || []).length ? (
							<Card>
								<T bold style={{ marginBottom: 8 }}>{t("Photo History")}</T>
								{d.photo_history.map((h, i) => (
									<View key={h.photo + i} style={st.hist}>
										<PhotoGrid photos={[h]} size={64} />
										<View style={{ flex: 1 }}>
											{h.caption ? <T small bold>{h.caption}</T> : null}
											<T small muted>{t("Replaced")} {String(h.replaced_on || "").slice(0, 16)}{h.status_then ? ` · ${t(h.status_then)}` : ""}</T>
											{h.pm_remarks ? <T small color={C.red}>{h.pm_remarks}</T> : null}
										</View>
									</View>
								))}
							</Card>
						) : null}
						{me.can.dpr_approve && ["Pending", "Needs Correction", "", null, undefined].includes(d.approval_status) ? <ApproveButtons name={d.name} onDone={reload} /> : null}
						{me.can.dpr_create && d.approval_status !== "Approved" ? (
							<Btn ghost icon="create-outline" title={t("Edit")} onPress={() => nav.push("dprForm", { site: d.ug_site, date: d.progress_date, name: d.name })} style={{ marginTop: 10 }} />
						) : null}
					</>
				)}
			</ScrollView>
		</View>
	);
}

const st = StyleSheet.create({
	grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
	hist: { flexDirection: "row", gap: 10, alignItems: "center", marginBottom: 10 },  // 2026-12-11
	cell: { width: "48%" },
	img: { width: "100%", aspectRatio: 1, borderRadius: 8, backgroundColor: "#ccc" },
});

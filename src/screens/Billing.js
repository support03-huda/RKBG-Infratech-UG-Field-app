// Last edited: 2026-11-30
// 2026-11-30: Vendor Billing of one site - slab-wise amount / eligible / requested / paid / can request today (same
// numbers as the desk Site Commercial), the payment requests with TDS and net paid, and "Raise Request" for the PM.
// The server (UG Vendor Payment) blocks a request over what the slab allows today.
import { useState } from "react";
import { KeyboardAvoidingView, Modal, RefreshControl, ScrollView, View } from "react-native";
import { call, M } from "../api";
import { t } from "../i18n";
import { Badge, Btn, Card, Field, Header, Ring, Row, Section, Status, T, C, date, money, num, s, useData } from "../ui";

function RaiseModal({ site, slab, onClose, onDone }) {
	const [amount, setAmount] = useState(slab ? String(Math.floor(slab.can_request)) : "");
	const [remarks, setRemarks] = useState("");
	const [busy, setBusy] = useState(false);
	const [err, setErr] = useState("");
	async function send() {
		setBusy(true);
		setErr("");
		try {
			await call(M + "raise_payment", { site, slab: slab.slab, amount, remarks }, { post: true });
			onDone();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setBusy(false);
	}
	return (
		<Modal visible={!!slab} transparent animationType="slide" onRequestClose={onClose}>
			{/* 2026-11-30: box moves above the keyboard */}
			<KeyboardAvoidingView behavior="padding" style={s.modalBack}>
				<View style={s.modal}>
					<T bold big>{t("Raise Payment Request")}</T>
					<T muted small style={{ marginBottom: 12 }}>{slab ? t(slab.slab) : ""} · {t("Can request")}: {money(slab && slab.can_request)}</T>
					<Field label={`${t("Amount")} (₹)`} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
					<Field label={t("Remarks")} value={remarks} onChangeText={setRemarks} multiline />
					{err ? <T color={C.red} style={{ marginBottom: 8 }}>{err}</T> : null}
					<View style={s.btns}>
						<Btn ghost title={t("Cancel")} onPress={onClose} style={{ flex: 1 }} />
						<Btn title={busy ? t("Loading…") : t("Send")} disabled={busy || !(Number(amount) > 0)} onPress={send} style={{ flex: 1 }} />
					</View>
				</View>
			</KeyboardAvoidingView>
		</Modal>
	);
}

export default function Billing({ site }) {
	const { data: b, loading, error, stale, reload } = useData("billing:" + site, () => call(M + "vendor_billing", { site }));
	const [raising, setRaising] = useState(null);
	const approved = b && b.approval_status === "Approved";
	const paidPct = b && b.projected_cost ? (b.total_paid / b.projected_cost) * 100 : 0;

	return (
		<View style={{ flex: 1 }}>
			<Header back title={t("Vendor Billing")} />
			<ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={loading && !!b} onRefresh={reload} colors={[C.orange]} />}>
				<Status loading={loading && !b} error={error} stale={stale} />
				{!loading && !error && !b ? <T muted>{t("No vendor commercial for this site yet.")}</T> : null}
				{b && (
					<>
						<Card tone="teal" style={{ flexDirection: "row", alignItems: "center" }}>
							<View style={{ flex: 1, paddingRight: 12 }}>
								<T light bold>{b.vendor}</T>
								<T light small style={{ opacity: 0.75 }}>{money(b.rate)}/m · {num(b.total_length)} m</T>
								<T light style={{ marginTop: 10 }}>{t("Paid")}: {money(b.total_paid)}</T>
								<T light small style={{ opacity: 0.75 }}>{t("Total")}: {money(b.projected_cost)}</T>
								<T light bold style={{ color: C.orange, marginTop: 6 }}>{t("Can request now")}: {money(b.can_request_now)}</T>
							</View>
							<Ring percent={paidPct} />
						</Card>

						{!approved ? (
							<Card tone="cream">
								<View style={s.cardHead}><T bold>{t("Vendor Rate")}</T><Badge text={b.approval_status} /></View>
								<T small>{t("Finance must approve the vendor rate before payment requests.")}</T>
							</Card>
						) : null}

						<Section title={t("Slabs")} />
						{b.slabs.map((r) => (
							<Card key={r.slab}>
								<View style={s.cardHead}>
									<T bold style={{ flex: 1 }}>{t(r.slab)}</T>
									<T small muted>{num(r.percent, 1)}% {r.basis}</T>
								</View>
								<Row label="Amount" value={money(r.amount)} />
								<Row label="Eligible today" value={money(r.eligible)} />
								<Row label="Requested" value={money(r.requested)} />
								<Row label="Paid" value={money(r.paid)} />
								<T small muted style={{ marginTop: 6 }}>{r.condition}</T>
								{approved && b.can_raise && r.can_request > 0 ? (
									<Btn small icon="cash-outline" title={`${t("Raise Request")} · ${money(r.can_request)}`} onPress={() => setRaising(r)} style={{ marginTop: 10 }} />
								) : null}
							</Card>
						))}

						{b.payments.length ? <Section title={t("Payment Requests")} count={b.payments.length} /> : null}
						{b.payments.map((p) => (
							<Card key={p.name} tone={p.payment_status === "Paid" ? undefined : "cream"}>
								<View style={s.cardHead}>
									<T bold style={{ flex: 1 }}>{t(p.slab)}</T>
									<Badge text={p.docstatus === 0 ? "Draft" : p.payment_status === "Paid" ? "Paid" : "Unpaid"} color={p.payment_status === "Paid" ? C.green : C.amber} />
								</View>
								<Row label="Request" value={`${p.name} · ${date(p.request_date)}`} />
								<Row label="Amount" value={money(p.amount)} />
								{p.payment_status === "Paid" ? (
									<>
										<Row label="TDS" value={money(p.tds_amount)} />
										<Row label="Net paid" value={money(p.net_paid)} />
										<Row label="Paid on" value={`${date(p.paid_on)}${p.payment_ref ? " · " + p.payment_ref : ""}`} />
									</>
								) : null}
							</Card>
						))}
					</>
				)}
			</ScrollView>
			<RaiseModal key={raising ? raising.slab : "none"} site={site} slab={raising} onClose={() => setRaising(null)} onDone={() => { setRaising(null); reload(); }} />
		</View>
	);
}

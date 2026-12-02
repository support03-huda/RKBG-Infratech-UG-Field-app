// Last edited: 2026-12-02
// 2026-12-01: My Work Bucket (Word file) - New assignments · Active sites · Pending actions, and shortcuts to the
// Punch Points / Material Requests / ROW Applications of all my sites
// 2026-11-28: PM dashboard / vendor "My Sites": the user's sites (same permission rules as the desk) with SLA status
// 2026-11-30: new home layout - greeting, teal progress card with ring, sites as a 2-column tile grid
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { call, M } from "../api";
import { FIELD_DOCS } from "./SiteDetail"; // 2026-12-01
import { nextLang, setLang, t, useLang } from "../i18n";
import { Badge, Bar, Btn, Card, Field, Icon, Ring, Section, Status, T, C, F, num, s, useData, useNav } from "../ui";

export default function Sites({ me, onLogout }) {
	useLang();
	const nav = useNav();
	const { data, loading, error, stale, reload } = useData("sites", () => call(M + "my_sites"));
	const { data: work } = useData("pm_pending", () => call(M + "pm_pending")); // 2026-12-01: the work bucket counts
	const [q, setQ] = useState("");
	const [searching, setSearching] = useState(false);
	const all = data || [];
	const list = all.filter((x) => !q || [x.name, x.node_id, x.node_name, x.job_id].join(" ").toLowerCase().includes(q.toLowerCase()));
	const late = all.filter((x) => x.stage_overdue).length;
	const released = all.filter((x) => x.execution_release_date);
	const dprDone = released.filter((x) => x.today_dpr).length;
	const fieldUser = me.can.dpr_create && !me.is_pm; // vendor / supervisor: today's DPR is the day's job
	const firstName = String(me.full_name || "").split(" ")[0];
	// 2026-12-01: My Work Bucket
	const w = work || {};
	const pending = ["dprs", "rates", "surveys", "coo", "my_surveys", "punch_points", "no_vendor", "corrections", "plans", "pp_verify", "rejected"] /* 2026-12-02 */.reduce((n, k) => n + ((w[k] || []).length), 0);
	const bucket = [
		["New assignments", (w.assignments || []).length, "sparkles-outline", () => nav.tab("approvals")],
		["Active sites", all.length, "location-outline", null],
		["Pending actions", pending, "time-outline", () => nav.tab("approvals")],
	];
	const docs = FIELD_DOCS.filter(([dt]) => me.docs && me.docs[dt] && me.docs[dt].read);

	const hero = fieldUser ? (
		<Card tone="teal" style={st.hero}>
			<View style={{ flex: 1, paddingRight: 12 }}>
				<T light style={{ fontSize: 15, lineHeight: 22 }}>{t("Today's DPR")}: {dprDone} / {released.length} {t("sites")}</T>
				<T light small style={{ opacity: 0.75, marginTop: 2 }}>{released.length - dprDone > 0 ? t("Fill today's progress with photos") : t("All done for today")}</T>
				{released.length - dprDone > 0 ? (
					<Btn small title={t("Add DPR")} onPress={() => nav.tab("pick")} style={{ alignSelf: "flex-start", marginTop: 12 }} />
				) : null}
			</View>
			<Ring percent={released.length ? (dprDone / released.length) * 100 : 0} />
		</Card>
	) : (
		<Card tone="teal" style={st.hero}>
			<View style={{ flex: 1, paddingRight: 12 }}>
				<T light style={{ fontSize: 15, lineHeight: 22 }}>{all.length - late} / {all.length} {t("sites on time")}</T>
				<T light small style={{ opacity: 0.75, marginTop: 2 }}>{late ? `${late} ${t("sites late")}` : t("No site is late")}</T>
				{me.is_pm ? <Btn small title={t("Approvals")} onPress={() => nav.tab("approvals")} style={{ alignSelf: "flex-start", marginTop: 12 }} /> : null}
			</View>
			<Ring percent={all.length ? ((all.length - late) / all.length) * 100 : 0} />
		</Card>
	);

	const top = (
		<View>
			<View style={st.greetRow}>
				<View style={{ flex: 1 }}>
					<T muted small>{t("Hello")}, {firstName}{me.vendor ? ` · ${me.vendor}` : ""}</T>
					<Text style={st.greet}>{t("Let's finish")}{"\n"}<Text style={{ color: C.orange }}>{t("today's work")}</Text></Text>
				</View>
				{/* 2026-11-30: language button for every login (PM, vendor, supervisor ...) - EN -> हि -> म */}
				<Pressable onPress={() => setLang(nextLang().code)} style={[s.round, { marginRight: 8 }]}>
					<Text style={{ fontFamily: F.semi, color: C.teal, fontSize: 13 }}>{nextLang().short}</Text>
				</Pressable>
				<Pressable onPress={() => nav.tab("alerts")} style={s.round}><Icon name="notifications-outline" size={20} color={C.teal} /></Pressable>
				<Pressable onPress={onLogout} style={[s.round, { marginLeft: 8 }]}><Icon name="log-out-outline" size={20} color={C.teal} /></Pressable>
			</View>
			{data ? hero : null}
			{/* 2026-12-01: My Work Bucket */}
			<View style={st.bucket}>
				{bucket.map(([label, n, icon, go]) => (
					<Pressable key={label} onPress={go || undefined} style={st.bucketTile}>
						<Icon name={icon} size={18} color={C.orange} />
						<Text style={st.bucketNum}>{n}</Text>
						<T small muted numberOfLines={2}>{t(label)}</T>
					</Pressable>
				))}
			</View>
			{docs.length ? (
				<View style={st.links}>
					{docs.map(([dt, icon]) => (
						<Pressable key={dt} onPress={() => nav.push("records", { doctype: dt })} style={st.link}>
							<Icon name={icon} size={16} color={C.orange} />
							<T small bold numberOfLines={1} style={{ flexShrink: 1 }}>{t(dt)}</T>
						</Pressable>
					))}
				</View>
			) : null}
			<Section
				title={t(me.is_vendor && !me.is_pm ? "My Sites" : "Sites")}
				count={all.length || ""}
				action={searching ? t("Close") : t("Search")}
				onAction={() => { setSearching(!searching); setQ(""); }}
			/>
			{searching ? <Field value={q} onChangeText={setQ} placeholder={t("Search")} autoFocus /> : null}
			<Status loading={loading && !data} error={error} stale={stale} />
			{data && !list.length ? <T muted>{t("No sites.")}</T> : null}
		</View>
	);

	return (
		<FlatList
			data={list}
			keyExtractor={(x) => x.name}
			numColumns={2}
			columnWrapperStyle={{ gap: 12 }}
			contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
			ListHeaderComponent={top}
			refreshControl={<RefreshControl refreshing={loading && !!data} onRefresh={reload} colors={[C.orange]} />}
			renderItem={({ item: x, index }) => {
				const tone = [0, 3].includes(index % 4) ? undefined : "cream";
				return (
					<View style={{ flex: 1, maxWidth: "50%" }}>
						<Card tone={tone} onPress={() => nav.push("site", { site: x.name })} style={st.tile}>
							<View style={s.cardHead}>
								<Icon name="location-outline" size={16} color={C.orange} />
								{x.stage_overdue ? <Badge text="Late" /> : null}
							</View>
							<T bold numberOfLines={2} style={{ fontSize: 14, lineHeight: 19 }}>{x.node_id || x.name}</T>
							<T muted small numberOfLines={1} style={{ marginTop: 2 }}>{x.job_id ? `${t("Job ID")} ${x.job_id}` : x.node_name}</T>
							<T small numberOfLines={1} style={{ marginTop: 6 }}>{String(x.current_stage || "").replace(/^\d+ - /, "")}</T>
							{x.execution_release_date ? (
								<>
									<Bar done={x.td_cumulative_km} total={x.td_scope_km} />
									<T muted small>T&D {num(x.td_cumulative_km, 2)}/{num(x.td_scope_km, 2)} {t("km")}</T>
								</>
							) : (
								<T muted small style={{ marginTop: 6 }}>{x.site_ageing || 0} {t("days")}</T>
							)}
							{x.today_dpr ? (
								<View style={{ marginTop: 8, alignSelf: "flex-start" }}><Badge text={x.today_dpr_status || "Pending"} /></View>
							) : null}
						</Card>
					</View>
				);
			}}
		/>
	);
}

const st = StyleSheet.create({
	greetRow: { flexDirection: "row", alignItems: "flex-start", marginBottom: 18, marginTop: 6 },
	greet: { fontSize: 24, lineHeight: 32, fontFamily: F.semi, color: C.text, marginTop: 4 },
	hero: { flexDirection: "row", alignItems: "center", paddingVertical: 20, marginBottom: 18 },
	tile: { minHeight: 150, marginBottom: 12 },
	// 2026-12-01: work bucket tiles + record shortcuts
	bucket: { flexDirection: "row", gap: 10, marginBottom: 12 },
	bucketTile: { flex: 1, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 12, gap: 2 },
	bucketNum: { fontSize: 22, fontFamily: F.black, color: C.text },
	links: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
	link: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: C.orange2, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, maxWidth: "100%" },
});

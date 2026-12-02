// Last edited: 2026-12-01
// 2026-12-01: list of Punch Points / Material Requests / ROW Applications - of one site or of all the user's sites
// (frappe.get_list on the server, so the desk permission rules apply), with "+ New" when the user may create them.
import { useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { call, M } from "../api";
import { t } from "../i18n";
import { shown } from "../FormField";
import { Badge, Btn, Card, Field, Header, HeaderButton, Status, T, C, date, s, useData, useNav } from "../ui";

export default function Records({ doctype, site }) {
	const nav = useNav();
	const { data: x, loading, error, stale, reload } = useData(`records:${doctype}:${site || ""}`, () => call(M + "records", { doctype, site: site || undefined }));
	const [q, setQ] = useState("");
	const rows = ((x && x.rows) || []).filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
	return (
		<View style={{ flex: 1 }}>
			<Header back title={x ? t(x.title) : t(doctype)}
				right={x && x.can_create ? <HeaderButton icon="add" onPress={() => nav.push("record", { doctype, site })} /> : null} />
			<FlatList
				data={rows}
				keyExtractor={(r) => r.name}
				contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
				refreshControl={<RefreshControl refreshing={loading && !!x} onRefresh={reload} />}
				ListHeaderComponent={(
					<>
						<Status loading={loading && !x} error={error} stale={stale} />
						{(x && x.rows.length > 5) ? <Field value={q} onChangeText={setQ} placeholder={t("Search")} /> : null}
						{x && !rows.length ? <T muted>{t("Nothing here yet.")}</T> : null}
					</>
				)}
				ListFooterComponent={x && x.can_create ? (
					<Btn icon="add" title={t("New")} onPress={() => nav.push("record", { doctype, site })} style={{ marginTop: 4 }} />
				) : null}
				renderItem={({ item: r }) => (
					<Card onPress={() => nav.push("record", { doctype, name: r.name })}>
						<View style={s.cardHead}>
							<T bold style={{ flex: 1 }}>{r.name}</T>
							{r.status ? <Badge text={r.status} /> : null}
						</View>
						{!site && (r.node_id || r.ug_site) ? <T small color={C.orange}>{r.node_id || r.ug_site}</T> : null}
						{x.columns.filter((c) => !["status", "ug_site", "node_id"].includes(c.fieldname)).map((c) => {
							const v = shown(r[c.fieldname], c);
							return v ? <T key={c.fieldname} small numberOfLines={2}><T small muted>{t(c.label)}: </T>{v}</T> : null;
						})}
						<T small muted style={{ marginTop: 4 }}>{date(r.modified)}</T>
					</Card>
				)}
			/>
		</View>
	);
}

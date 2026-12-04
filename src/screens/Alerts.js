// Last edited: 2026-12-04  (an alert for a site not accepted yet opens My Work)
// 2026-11-30: each alert shows its date and time (30-11-2026, 2:05 PM)
// 2026-11-28: the user's Frappe notifications (Notification Log: approvals, rates, payments, SLA ...)
import { FlatList, RefreshControl, View } from "react-native";
import { call, M } from "../api";
import { t } from "../i18n";
import { Card, Header, Icon, Status, T, C, dateTime, useData, useNav } from "../ui";

const OPEN = { "UG Site": ["site", "site"], "UG Daily Progress": ["dpr", "name"] };
const strip = (h) => String(h || "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");

export default function Alerts() {
	const nav = useNav();
	const { data, loading, error, stale, reload } = useData("alerts", () => call(M + "notifications"));

	function open(n) {
		if (!n.read) call("frappe.desk.doctype.notification_log.notification_log.mark_as_read", { docname: n.name }, { post: true }).catch(() => null);
		// 2026-12-04: a site not accepted yet opens My Work (Accept / Reject there); one taken away stays here
		if (n.screen) {
			if (n.screen !== "alerts") nav.tab(n.screen);
			return;
		}
		const target = OPEN[n.document_type];
		if (target) nav.push(target[0], { [target[1]]: n.document_name });
	}

	return (
		<View style={{ flex: 1 }}>
			<Header title={t("Alerts")} />
			<FlatList
				data={data || []}
				keyExtractor={(n) => n.name}
				contentContainerStyle={{ padding: 16 }}
				refreshControl={<RefreshControl refreshing={loading && !!data} onRefresh={reload} />}
				ListHeaderComponent={<Status loading={loading && !data} error={error} stale={stale} />}
				ListEmptyComponent={data ? <T muted>{t("No alerts.")}</T> : null}
				renderItem={({ item: n }) => (
					<Card onPress={() => open(n)} style={!n.read ? { borderLeftWidth: 4, borderLeftColor: C.blue2 } : null}>
						<T>{strip(n.subject)}</T>
						<T small muted><Icon name="time-outline" size={12} color={C.muted} /> {dateTime(n.creation)}</T>{/* 2026-11-30: date + time */}
					</Card>
				)}
			/>
		</View>
	);
}

// Last edited: 2026-12-12  (big Approve ✓ / Reject ✗ buttons with icons, no small action buttons)
// 2026-11-30: a queued Survey shows as Survey and Edit opens the Survey screen
// 2026-11-28: entries saved on the phone and not yet in Frappe
import { useEffect, useState } from "react";
import { Alert, FlatList, View } from "react-native";
import { queueAll, queueDelete } from "../store";
import { t } from "../i18n";
import { onQueueChange, syncAll } from "../sync";
import { Btn, Card, Header, HeaderButton, T, C, date, s, useNav } from "../ui";

export default function Queue() {
	const nav = useNav();
	const [items, setItems] = useState([]);

	useEffect(() => {
		const load = () => queueAll().then(setItems).catch(() => null);
		load();
		return onQueueChange(load);
	}, []);

	function remove(it) {
		Alert.alert(t("Delete this entry?"), it.label || it.site, [
			{ text: t("Cancel"), style: "cancel" },
			{ text: t("Delete"), style: "destructive", onPress: () => queueDelete(it.id).then(() => setItems((a) => a.filter((y) => y.id !== it.id))) },
		]);
	}

	return (
		<View style={{ flex: 1 }}>
			<Header title={t("Waiting to send")} right={<HeaderButton label={t("Sync now")} onPress={() => syncAll({ retryFailed: true })} />} />
			<FlatList
				data={items}
				keyExtractor={(x) => x.id}
				contentContainerStyle={{ padding: 16 }}
				ListEmptyComponent={<T muted>{t("Nothing waiting.")}</T>}
				renderItem={({ item: it }) => (
					<Card>
						<View style={s.cardHead}><T bold style={{ flex: 1 }}>{it.label || it.site}</T><T small>{date(it.date)}</T></View>
						<T small>{t(it.kind === "survey" ? "Survey" : "Daily Progress")} · {it.photos.length} {t("Photos")}{it.dpr ? ` · ${it.dpr}` : ""}</T>
						{it.failed ? <T small color={C.red}>{it.error}</T> : null}
						<View style={s.btns}>
							<Btn ghost icon="create-outline" title={t("Edit")} onPress={() => (it.kind === "survey" ? nav.push("survey", { site: it.site }) : nav.push("dprForm", { site: it.site, date: it.date }))} style={{ flex: 1 }} />
							{it.failed ? <Btn icon="refresh" title={t("Retry")} onPress={() => syncAll({ retryFailed: true })} style={{ flex: 1 }} /> : null}
							<Btn icon="trash-outline" color={C.red} title={t("Delete")} onPress={() => remove(it)} style={{ flex: 1 }} />
						</View>
					</Card>
				)}
			/>
		</View>
	);
}

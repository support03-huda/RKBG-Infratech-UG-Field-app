// Last edited: 2026-11-30
// 2026-11-30: the centre "+" button - pick a released site, then fill its Daily Progress
import { FlatList, View } from "react-native";
import { call, M } from "../api";
import { t } from "../i18n";
import { Badge, Card, Header, Icon, Status, T, C, s, useData, useNav } from "../ui";

export default function SitePick() {
	const nav = useNav();
	const { data, loading, error, stale } = useData("sites", () => call(M + "my_sites"));
	const list = (data || []).filter((x) => x.execution_release_date);
	return (
		<View style={{ flex: 1 }}>
			<Header title={t("Add Daily Progress")} />
			<FlatList
				data={list}
				keyExtractor={(x) => x.name}
				contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
				ListHeaderComponent={
					<>
						<T muted small style={{ marginBottom: 12 }}>{t("Choose the site")}</T>
						<Status loading={loading && !data} error={error} stale={stale} />
					</>
				}
				ListEmptyComponent={data ? <T muted>{t("No site is released for execution.")}</T> : null}
				renderItem={({ item: x, index }) => (
					<Card tone={index % 2 ? "cream" : undefined} onPress={() => nav.push("dprForm", { site: x.name })}>
						<View style={s.cardHead}>
							<View style={{ flex: 1 }}>
								<T bold>{x.node_id || x.name}</T>
								<T muted small>{x.node_name}</T>
							</View>
							{x.today_dpr ? <Badge text={x.today_dpr_status || "Pending"} /> : <Icon name="add-circle" size={30} color={C.orange} />}
						</View>
					</Card>
				)}
			/>
		</View>
	);
}

// Last edited: 2026-11-30
// 2026-11-30: the site's KMZ map, like the desk UG Site map (render_kmz_map): Pre-Survey KMZ (Proposed red, Existing blue
// dashed), Post-Survey KMZ (purple), survey track (cyan), ROW stretches (orange), Tower / Tapping points; Street /
// Satellite; "my location" (phone GPS). Leaflet in a WebView; tile + Leaflet URLs from app.json "extra.map".
import { useEffect, useMemo, useRef, useState } from "react";
import { Linking, Platform, Pressable, StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import * as Location from "expo-location";
import Constants from "expo-constants";
import { call, M } from "../api";
import { t } from "../i18n";
import { Header, Icon, Status, T, C, num, useData } from "../ui";

// Leaflet + tile URLs (app.json "extra.map")
const MAP_CFG = (Constants.expoConfig?.extra || {}).map || {};
// same colours as the desk map (ug_site.js KMZ_COLORS)
const COLORS = { proposed: "#dc2626", existing: "#2563eb", site: "#16a34a", tapping: "#f59e0b", point: "#6b7280", post: "#7c3aed", survey: "#0891b2", row: "#ea580c" };

function mapHtml(data, cfg, labels) {
	const json = JSON.stringify({ data, cfg, labels, colors: COLORS }).replace(/</g, "\\u003c");
	return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="${cfg.leafletCss}">
<style>html,body,#m{margin:0;height:100%;background:#eef1f3}.leaflet-tooltip{font:12px sans-serif}</style></head>
<body><div id="m"></div><script src="${cfg.leafletJs}"></script><script>
const P = ${json}; const C = P.colors, D = P.data, Lb = P.labels;
const map = L.map("m", { zoomControl: false, maxZoom: 20 });
const street = L.tileLayer(P.cfg.street.url, { attribution: P.cfg.street.attribution, maxZoom: 20 }).addTo(map);
const sat = L.tileLayer(P.cfg.satellite.url, { attribution: P.cfg.satellite.attribution, maxZoom: 20 });
L.control.scale({ imperial: false }).addTo(map);
const parse = (v) => { try { return v ? (typeof v === "string" ? JSON.parse(v) : v) : null; } catch (e) { return null; } };
const all = L.featureGroup();
function kmz(geo, post) {
  return L.geoJSON(geo, {
    style: (f) => f.properties.route === "Existing" ? { color: C.existing, weight: 4, dashArray: "8 6" }
      : f.properties.route === "Other" ? { color: "#9a9a93", weight: 3, dashArray: "4 6" } : { color: post ? C.post : C.proposed, weight: 5 },
    pointToLayer: (f, ll) => L.circleMarker(ll, { radius: post ? 9 : 8, color: post ? C.post : "#fff", weight: post ? 3 : 2, fillOpacity: 1,
      fillColor: { Site: C.site, "Tapping Point": C.tapping }[f.properties.kind] || C.point }),
    onEachFeature: (f, layer) => {
      const role = { Site: Lb.tower, "Tapping Point": Lb.start }[f.properties.kind];
      const label = [post ? Lb.post : "", role, f.properties.name].filter(Boolean).join(" · ");
      layer.bindTooltip(label, { permanent: f.geometry.type === "Point", direction: post ? "bottom" : "top", offset: [0, post ? 8 : -8] });
    },
  });
}
const pre = parse(D.kmz_map), post = parse(D.post_survey_kmz_map);
if (pre) kmz(pre, false).addTo(all);
if (post) kmz(post, true).addTo(all);
const pts = [];
const ok = (p) => p && Number(p[0]) && Number(p[1]);
if (ok(D.survey_start)) pts.push({ ll: D.survey_start, label: Lb.surveyStart, big: 1, color: C.tapping });
(D.survey_photos || []).forEach((p, i) => pts.push({ ll: [p.lat, p.lon], label: p.caption || (Lb.photo + " " + (i + 1)), color: C.survey }));
if (ok(D.survey_end)) pts.push({ ll: D.survey_end, label: Lb.surveyEnd, big: 1, color: C.site });
if (pts.length > 1) L.polyline(pts.map((p) => p.ll), { color: C.survey, weight: 4, dashArray: "2 8", lineCap: "round" }).addTo(all);
pts.forEach((p) => L.circleMarker(p.ll, { radius: p.big ? 8 : 5, color: "#fff", weight: 2, fillOpacity: 1, fillColor: p.color })
  .bindTooltip(p.label, { permanent: !!p.big, direction: "right", offset: [8, 0] }).addTo(all));
(D.row || []).forEach((r) => {
  const a = [r.start_latitude, r.start_longitude], b = [r.end_latitude, r.end_longitude];
  const label = (r.row_authority || r.ulb_name || r.name) + " · " + (r.permission_status || "") + (r.duct_length_m ? " · " + Math.round(r.duct_length_m) + " m" : "");
  L.polyline([a, b], { color: C.row, weight: 6, opacity: 0.85, dashArray: "2 10", lineCap: "round" }).bindTooltip(label, { sticky: true }).addTo(all);
});
all.addTo(map);
function fit() { if (all.getBounds().isValid()) map.fitBounds(all.getBounds(), { padding: [40, 40], maxZoom: 18 }); else map.setView([20.5, 78.9], 5); }
fit();
let me = null;
window.ugFit = fit;
window.ugLayer = (s) => { if (s) { map.removeLayer(street); sat.addTo(map); } else { map.removeLayer(sat); street.addTo(map); } };
window.ugMe = (lat, lng, acc, go) => {
  if (me) me.remove();
  me = L.layerGroup([L.circle([lat, lng], { radius: acc || 10, color: "#2563eb", weight: 1, fillOpacity: 0.12 }),
    L.circleMarker([lat, lng], { radius: 7, color: "#fff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 }).bindTooltip(Lb.me)]).addTo(map);
  if (go) map.setView([lat, lng], Math.max(map.getZoom(), 17));
};
</script></body></html>`;
}

export default function SiteMap({ site }) {
	const web = useRef(null);
	const { data, loading, error, stale } = useData("map:" + site, () => call(M + "site_map", { site }));
	const [satellite, setSatellite] = useState(false);
	const [pos, setPos] = useState(null);
	const html = useMemo(() => (data ? mapHtml(data, MAP_CFG, {
		tower: t("Tower (End)"), start: t("Tapping (Start)"), post: t("Post-Survey"), surveyStart: t("Survey Start"),
		surveyEnd: t("Survey End"), photo: t("Photo"), me: t("You are here"),
	}) : null), [data]);

	// phone GPS on the map (blue dot)
	useEffect(() => {
		let sub;
		let off = false;
		(async () => {
			const { granted } = await Location.requestForegroundPermissionsAsync();
			if (!granted || off) return;
			sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 5 }, (l) =>
				setPos({ lat: l.coords.latitude, lng: l.coords.longitude, acc: l.coords.accuracy || 0 }));
			if (off && sub) sub.remove();
		})().catch(() => null);
		return () => { off = true; if (sub) sub.remove(); };
	}, []);
	useEffect(() => {
		if (pos && web.current) web.current.injectJavaScript(`window.ugMe && window.ugMe(${pos.lat},${pos.lng},${pos.acc},false);true;`);
	}, [pos]);

	const js = (code) => web.current && web.current.injectJavaScript(`${code};true;`);
	const hasRoute = data && (data.kmz_map || data.post_survey_kmz_map || (data.survey_photos || []).length);

	function navigate() {
		const geo = (() => { try { return JSON.parse(data.kmz_map); } catch { return null; } })();
		const tap = geo && (geo.features || []).find((f) => f.properties && f.properties.kind === "Tapping Point");
		if (!tap) return;
		const [lng, lat] = tap.geometry.coordinates;
		Linking.openURL(Platform.OS === "ios" ? `maps:0,0?q=${lat},${lng}` : `geo:${lat},${lng}?q=${lat},${lng}`);
	}

	return (
		<View style={{ flex: 1 }}>
			<Header back title={data ? `${t("KMZ Map")} · ${data.node_id || site}` : t("KMZ Map")} />
			<Status loading={loading && !data} error={error} stale={stale} />
			{data && !hasRoute ? <T muted style={{ padding: 16 }}>{t("No KMZ attached to this site yet.")}</T> : null}
			{html ? (
				<View style={st.mapWrap}>
					<WebView
						ref={web}
						originWhitelist={["*"]}
						source={{ html }}
						style={{ flex: 1 }}
						javaScriptEnabled
						onLoadEnd={() => pos && js(`window.ugMe && window.ugMe(${pos.lat},${pos.lng},${pos.acc},false)`)}
					/>
					<View style={st.fabs}>
						<Pressable style={st.fab} onPress={() => { js(`window.ugLayer(${!satellite})`); setSatellite(!satellite); }}>
							<Icon name={satellite ? "map-outline" : "earth"} size={20} color={C.teal} />
						</Pressable>
						<Pressable style={st.fab} onPress={() => js("window.ugFit()")}><Icon name="scan-outline" size={20} color={C.teal} /></Pressable>
						<Pressable style={st.fab} onPress={() => pos && js(`window.ugMe(${pos.lat},${pos.lng},${pos.acc},true)`)}>
							<Icon name="locate" size={20} color={pos ? C.teal : C.grey} />
						</Pressable>
						<Pressable style={[st.fab, { backgroundColor: C.orange }]} onPress={navigate}><Icon name="navigate" size={20} color="#fff" /></Pressable>
					</View>
				</View>
			) : null}
			{data ? (
				<View style={st.legend}>
					<Legend color={COLORS.proposed} label={t("Proposed route")} value={data.kmz_route_length} />
					{data.kmz_existing_route_length ? <Legend color={COLORS.existing} dashed label={t("Existing route")} value={data.kmz_existing_route_length} /> : null}
					{data.post_survey_kmz_map ? <Legend color={COLORS.post} label={t("Post-Survey route")} value={data.survey_length} /> : null}
					{(data.survey_photos || []).length || data.survey_start[0] ? <Legend color={COLORS.survey} dashed label={t("Survey")} /> : null}
					{(data.row || []).length ? <Legend color={COLORS.row} dashed label={t("ROW stretches")} /> : null}
					<Legend dot color={COLORS.tapping} label={t("Tapping (Start)")} />
					<Legend dot color={COLORS.site} label={t("Tower (End)")} />
				</View>
			) : null}
		</View>
	);
}

function Legend({ color, label, value, dashed, dot }) {
	return (
		<View style={st.legendItem}>
			<View style={dot ? [st.dot, { backgroundColor: color }] : [st.swatch, { borderColor: color, borderStyle: dashed ? "dashed" : "solid" }]} />
			<T small>{label}{value ? <T small bold>  {num(value, 0)} m</T> : null}</T>
		</View>
	);
}

const st = StyleSheet.create({
	mapWrap: { flex: 1, marginHorizontal: 12, borderRadius: 22, overflow: "hidden", backgroundColor: C.line },
	fabs: { position: "absolute", right: 10, top: 10, gap: 10 },
	fab: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", elevation: 4, shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
	legend: { flexDirection: "row", flexWrap: "wrap", gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
	legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
	swatch: { width: 22, borderTopWidth: 4 },
	dot: { width: 11, height: 11, borderRadius: 6 },
});

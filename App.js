// Last edited: 2026-12-12  (new bell alerts shown as phone notifications by the app; 2026-12-04: a push for a site not accepted yet opens My Work)
// 2026-11-28: UG Field mobile app (Expo / React Native) for Project Managers and Vendors. Reads and writes only the
// Frappe site (underground.mobile APIs + the existing doctype methods). Login check, simple stack navigation,
// bottom tabs, Android back button, online / offline state with the send-queue count.
// 2026-11-30: new look - Poppins font, white tab bar with icons and a centre orange "+" (Daily Progress), small
// offline / waiting pill instead of the full-width bar
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, AppState, BackHandler, KeyboardAvoidingView, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import NetInfo from "@react-native-community/netinfo";
import Constants from "expo-constants";
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold } from "@expo-google-fonts/inter"; // 2026-12-01
import { call, logout, M, setCsrf, setServer } from "./src/api";
import { cached, clearCache, getSetting, queueAll, getServer } from "./src/store";
import { t, useLang } from "./src/i18n";
import { onQueueChange, startAutoSync } from "./src/sync";
import { announceNewAlerts, onPushTap, registerPush, unregisterPush } from "./src/push";
import { C, F, Icon, Nav } from "./src/ui";
import Login from "./src/screens/Login";
import Sites from "./src/screens/Sites";
import SitePick from "./src/screens/SitePick";
import SiteDetail from "./src/screens/SiteDetail";
import DprForm from "./src/screens/DprForm";
import DprView from "./src/screens/DprView";
import Approvals from "./src/screens/Approvals";
import Billing from "./src/screens/Billing";
import SiteMap from "./src/screens/SiteMap";
import Queue from "./src/screens/Queue";
import Alerts from "./src/screens/Alerts";
import Survey from "./src/screens/Survey"; // 2026-11-30
import SiteSection from "./src/screens/SiteSection"; // 2026-12-01
import Records from "./src/screens/Records"; // 2026-12-01: Punch Points / Material Requests / ROW Applications
import Record from "./src/screens/Record"; // 2026-12-01

function Main({ me, onLogout }) {
	useLang();
	const [stack, setStack] = useState([{ name: "sites", params: {} }]);
	const [online, setOnline] = useState(true);
	const [waiting, setWaiting] = useState(0);

	const nav = useMemo(() => ({
		push: (name, params = {}) => setStack((st) => [...st, { name, params }]),
		pop: () => setStack((st) => (st.length > 1 ? st.slice(0, -1) : st)),
		tab: (name) => setStack([{ name, params: {} }]),
	}), []);

	// Android back: one screen back; on a first screen go Home, then the phone handles it (closes the app)
	const cur = stack[stack.length - 1];
	const depth = useRef(1);
	const rootName = useRef("sites");
	depth.current = stack.length;
	rootName.current = stack[0].name;
	useEffect(() => {
		const sub = BackHandler.addEventListener("hardwareBackPress", () => {
			if (depth.current > 1) { nav.pop(); return true; }
			if (rootName.current !== "sites") { nav.tab("sites"); return true; }
			return false;
		});
		return () => sub.remove();
	}, [nav]);

	// 2026-11-30: push notifications (APK only): save this phone's token; a tap opens the record
	useEffect(() => {
		registerPush();
		return onPushTap((d) => {
			// 2026-12-04: a site not accepted yet (hidden until then) or taken away: the server says which tab to open
			if (d.screen) nav.tab(d.screen);
			else if (d.doctype === "UG Daily Progress" && d.name) nav.push("dpr", { name: d.name });
			else if (["UG Vendor Commercial", "UG Vendor Payment"].includes(d.doctype) && d.site) nav.push("billing", { site: d.site });
			else if (d.site) nav.push("site", { site: d.site });
			else nav.tab("alerts");
		});
	}, [nav]);

	// 2026-12-12: new bell alerts as phone notifications (no Firebase needed): on open, on coming back, and every
	// "alert_check_seconds" (UG Settings, 0 = off) while the app is open
	useEffect(() => {
		const every = Number(me.alert_check_seconds) || 0;
		if (!every) return undefined;
		const check = () => announceNewAlerts(me.user);
		check();
		const timer = setInterval(check, every * 1000);
		const sub = AppState.addEventListener("change", (s) => s === "active" && check());
		return () => { clearInterval(timer); sub.remove(); };
	}, [me.user, me.alert_check_seconds]);

	useEffect(() => NetInfo.addEventListener((x) => setOnline(x.isConnected !== false)), []);
	useEffect(() => {
		const count = () => queueAll().then((q) => setWaiting(q.length)).catch(() => null);
		count();
		startAutoSync();
		return onQueueChange(count);
	}, []);

	const p = cur.params;
	let screen;
	switch (cur.name) {
		case "site": screen = <SiteDetail key={p.site} me={me} site={p.site} />; break;
		case "pick": screen = <SitePick />; break;
		case "dprForm": screen = <DprForm key={p.site + (p.date || "")} me={me} site={p.site} date={p.date} name={p.name} />; break; // 2026-12-02: + name
		case "dpr": screen = <DprView key={p.name} me={me} name={p.name} />; break;
		case "billing": screen = <Billing key={p.site} site={p.site} />; break; // 2026-11-30
		case "records": screen = <Records key={p.doctype + (p.site || "")} doctype={p.doctype} site={p.site} />; break; // 2026-12-01
		case "record": screen = <Record key={p.doctype + (p.name || "new" + (p.site || ""))} doctype={p.doctype} name={p.name} site={p.site} />; break; // 2026-12-01
		case "section": screen = <SiteSection key={p.site + p.level} site={p.site} level={p.level} />; break; // 2026-12-01
		case "survey": screen = <Survey key={p.site} site={p.site} />; break; // 2026-11-30
		case "map": screen = <SiteMap key={p.site} site={p.site} />; break; // 2026-11-30
		case "approvals": screen = <Approvals me={me} />; break;
		case "queue": screen = <Queue />; break;
		case "alerts": screen = <Alerts />; break;
		default: screen = <Sites me={me} onLogout={onLogout} />;
	}

	// 2026-12-01: flat tab bar as in the redesign - icon + label, active in indigo, red count bubble; Daily Progress is a
	// normal tab (was the floating "+"). No language tab - the language button is on Home (top) for every login.
	const root = stack[0].name;
	const tabs = [
		["sites", "home", "Home"],
		["approvals", "briefcase", "My Work"], // 2026-12-01: every login - work bucket (approvals, assigned surveys, punch points, COO)
		me.can.dpr_create ? ["pick", "add-circle", "Add DPR"] : null,
		["queue", "sync", "Sync", waiting],
		["alerts", "notifications", "Alerts"],
	].filter(Boolean);
	const Tab = ([key, icon, label, count]) => {
		const active = root === key && cur.name !== "dprForm";
		return (
			<Pressable key={key} onPress={() => nav.tab(key)} style={st.tab}>
				<View>
					<Icon name={active ? icon : `${icon}-outline`} size={23} color={active ? C.orange : C.grey} />
					{count ? <View style={st.bubble}><Text style={st.bubbleText}>{count > 9 ? "9+" : count}</Text></View> : null}
				</View>
				<Text style={[st.tabText, active && { color: C.orange, fontFamily: F.semi }]} numberOfLines={1}>{t(label)}</Text>
			</Pressable>
		);
	};
	const showTabs = !["dprForm", "survey"].includes(cur.name); // 2026-11-30: survey form full screen too

	return (
		<Nav.Provider value={nav}>
			<SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={["top"]}>
				{!online || waiting ? (
					<View style={[st.pill, { backgroundColor: online ? "#FCF0D5" : "#FBE4E2" }]}>
						<Icon name={online ? "cloud-upload-outline" : "cloud-offline-outline"} size={14} color={online ? C.amber : C.red} />
						<Text style={[st.pillText, { color: online ? C.amber : C.red }]}>
							{online ? "" : t("Offline")}{!online && waiting ? "  ·  " : ""}{waiting ? `${t("Waiting to send")}: ${waiting}` : ""}
						</Text>
					</View>
				) : null}
				{/* 2026-11-30: keyboard pushes the screen up so the box being typed in stays visible (Android edge-to-edge does not resize) */}
				<KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>{screen}</KeyboardAvoidingView>
				{showTabs ? (
					<SafeAreaView edges={["bottom"]} style={st.tabs}>
						{tabs.map(Tab)}
					</SafeAreaView>
				) : null}
			</SafeAreaView>
		</Nav.Provider>
	);
}

export default function App() {
	const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold });
	const [me, setMe] = useState(undefined); // undefined = loading, null = login
	const [err, setErr] = useState("");

	const boot = useCallback(async () => {
		setErr("");
		const server = await getServer((Constants.expoConfig?.extra || {}).serverUrl); // 2026-12-01: follows a new app default
		if (!server) { setMe(null); return; }
		setServer(server);
		try {
			const r = await cached("boot", () => call(M + "boot"));
			setCsrf(r.data.csrf_token);
			setMe(r.data);
		} catch (e) {
			if (e.status === 401 || e.status === 403 || !e.network) setMe(null);
			else { setErr(t("Offline")); setMe(null); }
		}
	}, []);

	useEffect(() => { boot(); }, [boot]);

	async function onLogout() {
		await unregisterPush(); // 2026-11-30: before the session ends
		await logout();
		await clearCache().catch(() => null);
		setCsrf("");
		setMe(null);
	}

	const ready = (fontsLoaded || fontError) && me !== undefined;
	return (
		<SafeAreaProvider>
			<StatusBar style={!ready || me === null ? "light" : "dark"} />
			{!ready ? (
				<View style={[st.center, { backgroundColor: C.teal }]}><ActivityIndicator color={C.orange} size="large" /></View>
			) : me === null ? (
				<SafeAreaView style={{ flex: 1, backgroundColor: C.teal }} edges={["top"]}>
					{err ? <Text style={st.err}>{err}</Text> : null}
					<Login onLoggedIn={boot} />
				</SafeAreaView>
			) : me.allowed === false ? (
				// 2026-11-28: logged in, but the user has no UG role that can see sites
				<SafeAreaView style={[st.center, { padding: 24, backgroundColor: C.bg }]}>
					<Icon name="lock-closed-outline" size={44} color={C.orange} />
					<Text style={{ fontSize: 16, textAlign: "center", marginVertical: 8, fontFamily: F.semi, color: C.text }}>{me.user}</Text>
					<Text style={{ fontSize: 14, textAlign: "center", color: C.red, marginBottom: 20, fontFamily: F.regular }}>{t("This user has no UG role (e.g. UG Vendor / UG Project Manager).")}</Text>
					<Pressable onPress={onLogout} style={st.outBtn}><Text style={{ color: "#fff", fontFamily: F.semi }}>{t("Logout")}</Text></Pressable>
				</SafeAreaView>
			) : (
				<Main me={me} onLogout={onLogout} />
			)}
		</SafeAreaProvider>
	);
}

const st = StyleSheet.create({
	center: { flex: 1, alignItems: "center", justifyContent: "center" },
	pill: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "center", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4, marginTop: 4 },
	pillText: { fontSize: 12, fontFamily: F.medium },
	// 2026-12-01: flat white tab bar with a thin top line
	tabs: { flexDirection: "row", backgroundColor: C.card, borderTopWidth: 1, borderColor: C.line, paddingTop: 8, paddingHorizontal: 4 },
	tab: { flex: 1, alignItems: "center", paddingBottom: 8, minHeight: 54, justifyContent: "center", gap: 3 },
	tabText: { fontSize: 11, color: C.grey, fontFamily: F.medium },
	bubble: { position: "absolute", top: -4, right: -9, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: C.red, alignItems: "center", justifyContent: "center", paddingHorizontal: 3, borderWidth: 1.5, borderColor: C.card },
	bubbleText: { color: "#fff", fontSize: 9.5, fontFamily: F.bold },
	outBtn: { backgroundColor: C.orange, borderRadius: 12, paddingHorizontal: 28, paddingVertical: 12 },
	err: { color: C.red, textAlign: "center", padding: 8, fontFamily: F.medium },
});

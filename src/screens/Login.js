// Last edited: 2026-12-01
// 2026-11-28: login with the Frappe user (same user / roles as the desk). Server address editable, default from
// app.json "extra.serverUrl".
// 2026-11-30: new look - teal top with logo, white rounded sheet, orange button
// 2026-12-01: RKBG Group logo (assets/rkbg-logo.png, the same file as the ERP's public/images/rkbg_logo_hd.png) on a
// white card at the top
// 2026-12-01: redesign - navy top with the EN / हिंदी / मराठी switch and an indigo badge, white "Sign in" part below
import { useEffect, useState } from "react";
import { Image, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Constants from "expo-constants";
import { login, setServer } from "../api";
import { getSetting, setSetting, getServer } from "../store";
import { t, setLang, getLang, LANGS, useLang } from "../i18n";
import { Btn, Field, T, C, F } from "../ui";

export default function Login({ onLoggedIn }) {
	useLang();
	const [server, setSrv] = useState("");
	const [usr, setUsr] = useState("");
	const [pwd, setPwd] = useState("");
	const [busy, setBusy] = useState(false);
	const [err, setErr] = useState("");
	const [showServer, setShowServer] = useState(false);

	useEffect(() => {
		Promise.all([getServer((Constants.expoConfig?.extra || {}).serverUrl), getSetting("usr", "")]) /* 2026-12-01 */.then(([sv, u]) => {
			setSrv(sv);
			setUsr(u);
			if (!sv) setShowServer(true);
		});
	}, []);

	async function submit() {
		setBusy(true);
		setErr("");
		try {
			setServer(server);
			await login(usr.trim(), pwd);
			await setSetting("server", server.trim());
			await setSetting("usr", usr.trim());
			onLoggedIn();
		} catch (e) {
			setErr(e.network ? t("Offline") : e.message);
		}
		setBusy(false);
	}

	return (
		// 2026-11-30: behavior "padding" on Android too (edge-to-edge: the window does not resize for the keyboard)
		<KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.teal }} behavior="padding">
			<ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
				<View style={st.top}>
					{/* 2026-12-01: all three languages side by side, the chosen one white */}
					<View style={st.langs}>
						{LANGS.map((l) => {
							const on = getLang() === l.code;
							return (
								<Pressable key={l.code} onPress={() => setLang(l.code)} style={[st.lang, on && st.langOn]}>
									<Text style={[st.langText, on && { color: C.teal }]}>{l.code === "en" ? "EN" : l.name}</Text>
								</Pressable>
							);
						})}
					</View>
					<View style={st.logoCard}><Image source={require("../../assets/rkbg-logo.png")} style={st.logo} resizeMode="contain" /></View>
					<Text style={st.title}>UG Field</Text>
					<Text style={st.sub}>{t("Site work, photos and approvals")}</Text>
				</View>
				<View style={st.sheet}>
					<T bold style={{ fontSize: 20, fontFamily: F.black, marginBottom: 4 }}>{t("Sign in")}</T>
					<T muted small style={{ marginBottom: 18 }}>{t("Use your ERP login")}</T>
					<Field label={t("Email or User ID")} value={usr} onChangeText={setUsr} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
					<Field label={t("Password")} value={pwd} onChangeText={setPwd} secureTextEntry onSubmitEditing={submit} />
					{showServer ? (
						<Field label={t("Server")} value={server} onChangeText={setSrv} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
					) : (
						<Pressable onPress={() => setShowServer(true)} style={{ marginBottom: 12 }}>
							<T muted small>{t("Server")}: {server}  <Text style={{ color: C.orange }}>✎</Text></T>
						</Pressable>
					)}
					{err ? <T color={C.red} style={{ marginBottom: 10 }}>{err}</T> : null}
					<Btn title={busy ? t("Loading…") : t("Continue")} disabled={busy || !server || !usr || !pwd} onPress={submit} />
				</View>
			</ScrollView>
		</KeyboardAvoidingView>
	);
}

// 2026-12-01: redesign
const st = StyleSheet.create({
	top: { paddingTop: 16, paddingBottom: 30, paddingHorizontal: 24 },
	langs: { alignSelf: "flex-end", flexDirection: "row", backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 12, padding: 3 },
	lang: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 9 },
	langOn: { backgroundColor: "#fff" },
	langText: { color: "#fff", fontFamily: F.semi, fontSize: 12 },
	logoCard: { alignSelf: "flex-start", backgroundColor: "#fff", borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10, marginTop: 44, marginBottom: 18 },
	logo: { width: 132, height: 64 }, // logo is 1200 x 578
	title: { color: "#fff", fontSize: 28, fontFamily: F.black, letterSpacing: -0.4 },
	sub: { color: "rgba(255,255,255,0.72)", fontSize: 14, fontFamily: F.regular, marginTop: 6 },
	sheet: { flex: 1, backgroundColor: C.card, padding: 24, paddingTop: 28 },
});

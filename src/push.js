// Last edited: 2026-12-12  (new bell alerts shown as phone notifications by the app itself, no Firebase needed)
// 2026-11-30: phone push notifications. The phone's Expo push token is saved in Frappe (UG Push Device) for the logged-in
// user; the server pushes every bell alert (Notification Log) to it (underground.push). A tap opens the site / DPR.
// Remote push does not work in Expo Go on Android (Expo SDK 53+), so in Expo Go all of this is skipped quietly; it
// works in the APK.
import { Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { call, M } from "./api";
import { getSetting, setSetting } from "./store";

const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// loaded only outside Expo Go (expo-notifications warns there on load)
function lib() {
	if (inExpoGo) return null;
	try {
		return require("expo-notifications");
	} catch {
		return null;
	}
}

// 2026-12-12: banner + Android channel + permission, shared by server push and the app's own alerts
async function ready(N) {
	N.setNotificationHandler({
		handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
	});
	if (Platform.OS === "android") {
		await N.setNotificationChannelAsync("default", {
			name: "Alerts", importance: N.AndroidImportance.MAX, vibrationPattern: [0, 250, 250, 250],
		});
	}
	let { status } = await N.getPermissionsAsync();
	if (status !== "granted") status = (await N.requestPermissionsAsync()).status;
	return status === "granted";
}

export async function registerPush() {
	const N = lib();
	if (!N) return null;
	try {
		if (!(await ready(N))) return null; // 2026-12-12: was inline
		const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
		const token = (await N.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
		await call(M + "register_push", {
			token, platform: Platform.OS, device_name: Constants.deviceName || "", app_version: Constants.expoConfig?.version || "",
		}, { post: true });
		await setSetting("push_token", token);
		return token;
	} catch {
		return null; // no network / no Firebase setup yet: try again next start
	}
}

export async function unregisterPush() {
	const token = await getSetting("push_token", null);
	if (!token) return;
	try { await call(M + "unregister_push", { token }, { post: true }); } catch { /* offline: server stops on DeviceNotRegistered */ }
	await setSetting("push_token", null);
}

// a tap on a notification (also the one that opened the app): data = {doctype, name, site}
export function onPushTap(open) {
	const N = lib();
	if (!N) return () => {};
	N.getLastNotificationResponseAsync().then((r) => r && open(r.notification.request.content.data || {})).catch(() => null);
	const sub = N.addNotificationResponseReceivedListener((r) => open(r.notification.request.content.data || {}));
	return () => sub.remove();
}

// 2026-12-12: the app shows new bell alerts (Notification Log) as phone notifications itself, as the Location Tracker
// app does for new complaints: works without Firebase. Called on open, on coming back to the screen and every
// "alert_check_seconds" (UG Settings) while open. The first check on a phone only remembers (no burst of old alerts);
// an alert the server push already put in the tray is not shown twice. A tap works like a server push (onPushTap).
let checking = false;
export async function announceNewAlerts(user) {
	const N = lib();
	if (!N || !user || checking) return;
	checking = true;
	try {
		const rows = (await call(M + "notifications")) || [];
		const key = "alerts_seen:" + user;
		const seen = await getSetting(key, null);
		await setSetting(key, rows.map((r) => r.name));
		if (!seen) return;
		const fresh = rows.filter((r) => !r.read && !seen.includes(r.name)).reverse();
		if (!fresh.length || !(await ready(N))) return;
		const tray = new Set((await N.getPresentedNotificationsAsync().catch(() => [])).map((n) => n?.request?.content?.data?.log));
		for (const r of fresh) {
			if (tray.has(r.name)) continue;
			await N.scheduleNotificationAsync({
				content: {
					title: r.document_type || "UG", body: String(r.subject || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
					sound: "default",
					data: { log: r.name, doctype: r.document_type, name: r.document_name, site: r.site || null, screen: r.screen || null },
				},
				trigger: null,
			});
		}
	} catch {
		/* offline: next check */
	} finally {
		checking = false;
	}
}

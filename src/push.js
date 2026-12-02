// Last edited: 2026-11-30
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

export async function registerPush() {
	const N = lib();
	if (!N) return null;
	try {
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
		if (status !== "granted") return null;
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

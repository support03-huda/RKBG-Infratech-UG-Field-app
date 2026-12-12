// Last edited: 2026-12-12  (says in plain words when it is ready)
// 2026-11-28: live camera only (no gallery). A photo can be taken only with a GPS fix; date-time + GPS are printed
// on the photo (react-native-view-shot) and also returned as values for the UG Photo row fields.
import { useEffect, useRef, useState } from "react";
import { Image, PixelRatio, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import { captureRef } from "react-native-view-shot";
import { t } from "./i18n";
import { keepPhoto, uid } from "./store";
import { Btn, C, frappeDatetime } from "./ui";

const OUT_PX = 1600; // width of the saved photo, pixels

// 2026-11-30: caption (e.g. "Start port") is printed on the photo and returned; single = close after one photo
export default function CameraScreen({ label, caption, single, onPhoto, onClose }) {
	const cam = useRef(null);
	const shot = useRef(null);
	const [perm, requestPerm] = useCameraPermissions();
	const [locOk, setLocOk] = useState(null);
	const [pos, setPos] = useState(null);
	const [ready, setReady] = useState(false);
	const [busy, setBusy] = useState(false);
	const [pending, setPending] = useState(null);
	const [count, setCount] = useState(0);
	const [err, setErr] = useState("");
	const { width: sw, height: sh } = useWindowDimensions();

	useEffect(() => {
		let sub;
		let off = false;
		(async () => {
			const { granted } = await Location.requestForegroundPermissionsAsync();
			if (off) return;
			setLocOk(granted);
			if (!granted) return;
			sub = await Location.watchPositionAsync(
				{ accuracy: Location.Accuracy.High, timeInterval: 3000, distanceInterval: 1 },
				(l) => setPos({ lat: l.coords.latitude, lng: l.coords.longitude, acc: l.coords.accuracy || 0, mocked: !!l.mocked }),
				(e) => setErr(String(e)),
			);
			if (off && sub) sub.remove();
		})().catch((e) => setErr(e.message));
		return () => { off = true; if (sub) sub.remove(); };
	}, []);

	async function take() {
		if (!cam.current || !pos || busy) return;
		setBusy(true);
		setErr("");
		try {
			const p = await cam.current.takePictureAsync({ quality: 0.7, shutterSound: true });
			setPending({ ...p, pos, when: new Date() });
		} catch (e) {
			setErr(e.message);
			setBusy(false);
		}
	}

	// the stamped view is drawn, then saved as one JPEG
	async function stamped() {
		try {
			const w = OUT_PX / PixelRatio.get();
			const tmp = await captureRef(shot, { format: "jpg", quality: 0.8, result: "tmpfile", width: w, height: (w * pending.height) / pending.width });
			const uri = await keepPhoto(tmp);
			onPhoto({ id: uid(), uri, lat: pending.pos.lat, lng: pending.pos.lng, acc: pending.pos.acc, taken_on: frappeDatetime(pending.when), caption: caption || "" });
			setCount((n) => n + 1);
			if (single) { onClose(); return; }
		} catch (e) {
			setErr(e.message);
		}
		setPending(null);
		setBusy(false);
	}

	if (!perm) return <View style={st.full} />;
	if (!perm.granted || locOk === false) {
		return (
			<View style={[st.full, st.center]}>
				<Text style={st.white}>{!perm.granted ? t("Camera permission is needed.") : t("Location permission is needed.")}</Text>
				{!perm.granted && <Btn title={t("Allow")} onPress={requestPerm} style={{ marginTop: 16 }} />}
				<Btn ghost color="#fff" title={t("Close")} onPress={onClose} style={{ marginTop: 12 }} />
			</View>
		);
	}

	// stamp layout fitted to the screen (only its pixels change in the capture)
	let vw = sw, vh = pending ? (sw * pending.height) / pending.width : 0;
	if (vh > sh) { vw = (vw * sh) / vh; vh = sh; }
	const fs = Math.max(10, vw / 32);

	return (
		<View style={st.full}>
			<CameraView ref={cam} style={{ flex: 1 }} facing="back" mode="picture" onCameraReady={() => setReady(true)} />
			{pending && (
				<View style={[StyleSheet.absoluteFill, st.center, { backgroundColor: "#000" }]}>
					<View ref={shot} collapsable={false} style={{ width: vw, height: vh, backgroundColor: "#000" }}>
						<Image source={{ uri: pending.uri }} style={{ width: vw, height: vh }} onLoad={() => setTimeout(stamped, 50)} />
						<View style={[st.stamp, { padding: fs * 0.5 }]}>
							<Text style={[st.stampText, { fontSize: fs }]}>{frappeDatetime(pending.when)}</Text>
							<Text style={[st.stampText, { fontSize: fs }]}>
								{pending.pos.lat.toFixed(6)}, {pending.pos.lng.toFixed(6)}  ±{Math.round(pending.pos.acc)} m
							</Text>
							{label ? <Text style={[st.stampText, { fontSize: fs }]}>{caption ? `${caption} · ` : ""}{label}</Text> : null}
						</View>
					</View>
				</View>
			)}
			<View style={st.bar}>
				{caption ? <Text style={[st.white, { fontWeight: "700", fontSize: 17, marginBottom: 4 }]}>{t(caption)}</Text> : null}
				{/* 2026-12-12: plain words - wait for the location, then "Ready: press the red button" */}
				<Text style={[st.white, st.say, { color: pos && ready ? "#86EFAC" : "#FCD34D" }]}>
					{!pos ? t("Finding your location… please wait") : !ready ? t("Starting camera… please wait") : t("Ready: press the red button")}
				</Text>
				<Text style={[st.white, { opacity: 0.75 }]}>
					{pos ? `${t("GPS")} ±${Math.round(pos.acc)} m` : ""}
					{count ? `  ·  ${count} ${t("Photos")}` : ""}
				</Text>
				{pos && pos.mocked ? <Text style={{ color: "#FCA5A5" }}>Mock location!</Text> : null}
				{err ? <Text style={{ color: "#FCA5A5" }}>{err}</Text> : null}
				<View style={st.buttons}>
					<Btn ghost color="#fff" title={count ? t("Done") : t("Close")} onPress={onClose} style={{ minWidth: 100 }} />
					<Pressable
						onPress={take}
						disabled={!pos || !ready || busy}
						style={[st.shutter, { backgroundColor: !pos || !ready || busy ? "#555" : C.red }]}
					/>
					<View style={{ minWidth: 100 }} />
				</View>
			</View>
		</View>
	);
}

const st = StyleSheet.create({
	full: { flex: 1, backgroundColor: "#000" },
	center: { alignItems: "center", justifyContent: "center", padding: 20 },
	white: { color: "#fff", fontSize: 15 },
	say: { fontSize: 18, fontWeight: "700", marginBottom: 4 }, // 2026-12-12
	bar: { backgroundColor: "rgba(0,0,0,0.85)", padding: 14, paddingBottom: 24 },
	buttons: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 },
	shutter: { width: 74, height: 74, borderRadius: 37, borderWidth: 5, borderColor: "#fff" },
	stamp: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.55)" },
	stampText: { color: "#fff", fontWeight: "700" },
});

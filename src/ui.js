// Last edited: 2026-12-12  (shared simple-entry parts: Steps, StepFooter, Stepper, BigPhoto, CheckRow, BigChoice, Ask)
// 2026-12-01: new theme (redesign image) - dark navy hero cards, indigo buttons, white cards on light grey, Inter font,
// soft coloured status pills. Old colour names (teal / orange) are kept so every screen follows the new colours.
// 2026-11-28: shared UI of the UG Field app - simple stack navigation, header, cards, badges, buttons, styles
// 2026-11-30: new look - dark teal + orange, cream tiles, Poppins font, big rounded cards, progress ring
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import Svg, { Circle } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { t } from "./i18n";
import { cached } from "./store";
import { fileUrl } from "./api"; // 2026-11-30: PhotoGrid

// colours (one place)
export const C = {
	// 2026-12-01: teal = dark navy (hero cards, headers), orange = indigo (buttons, active), orange2 = soft indigo tint
	teal: "#171A35", teal2: "#262A4F", orange: "#4349C9", orange2: "#ECEDFC", bg: "#F2F3F7", card: "#FFFFFF",
	text: "#15172B", muted: "#6E7387", line: "#E6E7EE", red: "#C2413B", green: "#2E8A55", amber: "#B7791F", grey: "#9A9EAE",
	sky: "#8E95F2", // progress on navy
	// kept for older screens
	blue: "#4349C9", blue2: "#4349C9",
};
// fonts (loaded in App.js)
export const F = { regular: "Inter_400Regular", medium: "Inter_500Medium", semi: "Inter_600SemiBold", bold: "Inter_700Bold", black: "Inter_800ExtraBold" }; // 2026-12-01: Inter

export function useTheme() {
	return { bg: C.bg, card: C.card, text: C.text, muted: C.muted, line: C.line, dark: false };
}

export const Icon = Ionicons;

// ---- navigation: a stack of {name, params}
export const Nav = createContext(null);
export const useNav = () => useContext(Nav);

// ---- data with an offline copy
// 2026-11-30: reloads when the key changes (the key carries the params) or on reload()
export function useData(key, fn) {
	const [state, setState] = useState({ loading: true, data: null, error: "", stale: false });
	const [tick, setTick] = useState(0);
	useEffect(() => {
		let off = false;
		cached(key, fn)
			.then((r) => { if (!off) setState({ loading: false, data: r.data, stale: r.stale, error: "" }); })
			.catch((e) => { if (!off) setState((st) => ({ ...st, loading: false, error: e.network ? t("Offline") : e.message })); });
		return () => { off = true; };
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [key, tick]);
	const reload = useCallback(() => {
		setState((st) => ({ ...st, loading: true, error: "" }));
		setTick((n) => n + 1);
	}, []);
	return { ...state, reload };
}

// light header: back circle, bold title, right actions
export function Header({ title, back, right }) {
	const nav = useNav();
	return (
		<View style={s.header}>
			{back ? (
				<Pressable onPress={nav.pop} hitSlop={12} style={s.round}>
					<Icon name="chevron-back" size={22} color={C.teal} />
				</Pressable>
			) : null}
			<Text style={s.headerTitle} numberOfLines={1}>{title}</Text>
			<View style={s.headerRight}>{right}</View>
		</View>
	);
}
export function HeaderButton({ label, icon, onPress }) {
	return (
		<Pressable onPress={onPress} hitSlop={10} style={icon ? s.round : s.pill}>
			{icon ? <Icon name={icon} size={20} color={C.teal} /> : <Text style={s.pillText}>{label}</Text>}
		</Pressable>
	);
}

export function Status({ loading, error, stale }) {
	if (loading) return <ActivityIndicator style={{ margin: 20 }} color={C.orange} />;
	if (error) return <Text style={[s.pad, { color: C.red, fontFamily: F.medium }]}>{error}</Text>;
	if (stale) return <Text style={s.stale}>{t("Showing saved data")}</Text>;
	return null;
}

// tone: "white" (default) | "cream" | "teal"
export function Card({ children, onPress, style, tone }) {
	const bg = tone === "teal" ? C.teal : tone === "cream" ? C.orange2 : C.card;
	const body = <View style={[s.card, { backgroundColor: bg }, style]}>{children}</View>;
	return onPress ? <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>{body}</Pressable> : body;
}

export function T({ children, muted, small, bold, big, color, light, style, ...rest }) {
	return (
		<Text
			{...rest}
			style={[{
				color: color || (light ? "#fff" : muted ? C.muted : C.text),
				fontSize: big ? 20 : small ? 12.5 : 14.5,
				fontFamily: bold ? F.semi : F.regular,
			}, style]}
		>
			{children}
		</Text>
	);
}

// 2026-12-01: soft pills as in the redesign (green / amber / red / indigo)
const PILL = { green: [C.green, "#E3F5EA"], amber: [C.amber, "#FCF0D5"], red: [C.red, "#FBE4E2"], indigo: [C.orange, C.orange2], grey: [C.muted, "#ECEDF2"] };
const BADGE = {
	Approved: PILL.green, Rejected: PILL.red, Pending: PILL.amber, Late: PILL.red, "On time": PILL.green, Draft: PILL.grey,
	"Pending Approval": PILL.amber, Paid: PILL.green, Unpaid: PILL.amber, Done: PILL.green, Received: PILL.green, Yes: PILL.green,
	No: PILL.grey, Edit: PILL.indigo, View: PILL.grey, Locked: PILL.red, "In Progress": PILL.indigo,
	// 2026-12-01: DPR / punch point / plan / allocation statuses
	"Needs Correction": PILL.amber, "Pending Verification": PILL.amber, Verified: PILL.green, Returned: PILL.red, Open: PILL.amber,
	Closed: PILL.green, "Pending COO": PILL.amber, "With COO": PILL.amber, "Rejected by COO": PILL.red, Requested: PILL.indigo,
	Ordered: PILL.indigo, Dispatched: PILL.green,
};
export function Badge({ text, color }) {
	const [fg, bg] = color ? [color, PILL.grey[1]] : BADGE[text] || PILL.grey;
	return <Text style={[s.badge, { color: fg, backgroundColor: bg }]}>{t(text)}</Text>;
}

export function Bar({ done, total, light }) {
	const p = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
	return (
		<View style={[s.bar, { backgroundColor: light ? "rgba(255,255,255,0.18)" : C.line }]}>
			<View style={{ width: `${p}%`, height: "100%", backgroundColor: light ? C.sky : C.orange, borderRadius: 4 }} />
		</View>
	);
}

// progress ring like the design's "80%" circle
export function Ring({ percent = 0, size = 76, stroke = 8, label }) {
	const r = (size - stroke) / 2;
	const len = 2 * Math.PI * r;
	const p = Math.max(0, Math.min(100, percent));
	return (
		<View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
			<Svg width={size} height={size} style={StyleSheet.absoluteFill}>
				<Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.18)" strokeWidth={stroke} fill="none" />
				<Circle
					cx={size / 2} cy={size / 2} r={r} stroke={C.sky} strokeWidth={stroke} fill="none" strokeLinecap="round"
					strokeDasharray={`${len} ${len}`} strokeDashoffset={len * (1 - p / 100)} rotation={-90} originX={size / 2} originY={size / 2}
				/>
			</Svg>
			<Text style={{ color: "#fff", fontFamily: F.semi, fontSize: size / 5 }}>{label !== undefined ? label : `${Math.round(p)}%`}</Text>
		</View>
	);
}

export function Row({ label, value }) {
	if (value === undefined || value === null || value === "") return null;
	return (
		<View style={s.row}>
			<T muted small>{t(label)}</T>
			<T bold small style={{ flexShrink: 1, textAlign: "right" }}>{String(value)}</T>
		</View>
	);
}

// primary = orange pill; ghost = outline; color = solid of that colour
export function Btn({ title, icon, onPress, color, ghost, disabled, small, style }) {
	const bg = ghost ? "transparent" : color || C.orange;
	const fg = ghost ? color || C.teal : "#fff";
	return (
		<Pressable
			onPress={disabled ? undefined : onPress}
			style={({ pressed }) => [s.btn, small && s.btnSmall, { backgroundColor: bg, borderColor: ghost ? color || C.teal : bg, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 }, style]}
		>
			{icon ? <Icon name={icon} size={small ? 15 : 18} color={fg} style={{ marginRight: 6 }} /> : null}
			<Text style={[s.btnText, small && { fontSize: 13 }, { color: fg }]}>{title}</Text>
		</Pressable>
	);
}

export function Field({ label, ...props }) {
	return (
		<View style={{ marginBottom: 12 }}>
			{label ? <T muted small style={{ marginBottom: 5 }}>{label}</T> : null}
			<TextInput
				placeholderTextColor={C.muted}
				{...props}
				style={[s.input, props.multiline && { minHeight: 76, textAlignVertical: "top" }, props.editable === false && { opacity: 0.5 }]}
			/>
		</View>
	);
}

// 2026-11-30: a calendar icon that opens the phone's date picker (Android dialog / iPhone sheet); value + max are YYYY-MM-DD
export function DateButton({ value, onChange, max, size = 24, color = C.orange, style }) {
	const [ios, setIos] = useState(null);
	const ok = /^\d{4}-\d{2}-\d{2}$/.test(value || "");
	const cur = ok ? new Date(value + "T00:00:00") : new Date();
	const maximumDate = max ? new Date(max + "T00:00:00") : undefined;
	function open() {
		if (Platform.OS === "android") {
			DateTimePickerAndroid.open({ value: cur, mode: "date", maximumDate, onValueChange: (e, d) => d && onChange(iso(d)) });
		} else {
			setIos(cur);
		}
	}
	return (
		<>
			<Pressable onPress={open} hitSlop={8} style={style}>
				<Icon name="calendar" size={size} color={color} />
			</Pressable>
			{ios ? (
				<Modal transparent animationType="slide" onRequestClose={() => setIos(null)}>
					<View style={s.modalBack}>
						<View style={s.modal}>
							<DateTimePicker value={ios} mode="date" display="inline" maximumDate={maximumDate} onValueChange={(e, d) => d && setIos(d)} />
							<Btn title={t("OK")} onPress={() => { onChange(iso(ios)); setIos(null); }} />
						</View>
					</View>
				</Modal>
			) : null}
		</>
	);
}

// 2026-11-30: a date box - type it (YYYY-MM-DD) or pick it from the calendar icon
export function DateField({ label, value, onChange, editable = true }) {
	const ok = /^\d{4}-\d{2}-\d{2}$/.test(value || "");
	return (
		<View style={{ marginBottom: 12 }}>
			{label ? <T muted small style={{ marginBottom: 5 }}>{label}</T> : null}
			<View style={{ flexDirection: "row", alignItems: "center" }}>
				<TextInput
					value={value}
					onChangeText={onChange}
					editable={editable}
					placeholder="YYYY-MM-DD"
					placeholderTextColor={C.muted}
					keyboardType="numbers-and-punctuation"
					maxLength={10}
					style={[s.input, { flex: 1, paddingRight: 50 }, !editable && { opacity: 0.5 }, value && !ok && { borderColor: C.red }]}
				/>
				{editable ? <DateButton value={value} onChange={onChange} style={{ position: "absolute", right: 12 }} /> : null}
			</View>
		</View>
	);
}

// 2026-11-30: photos as tiles; a tap opens the photo big inside the app (a private Frappe file needs the app's login,
// the browser does not have it) with its caption, time and GPS
export function PhotoGrid({ photos, size = 92 }) {
	const [open, setOpen] = useState(null);
	const src = (p) => ({ uri: p.uri || fileUrl(p.photo) });
	return (
		<>
			{photos.map((p) => (
				<Pressable key={p.id || p.photo} onPress={() => setOpen(p)}>
					<Image source={src(p)} style={{ width: size, height: size, borderRadius: 16, backgroundColor: C.line }} />
				</Pressable>
			))}
			<Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
				{open ? (
					<View style={{ flex: 1, backgroundColor: "#000" }}>
						<Image source={src(open)} style={{ flex: 1 }} resizeMode="contain" />
						<View style={{ padding: 16, paddingBottom: 28 }}>
							{open.caption ? <T light bold>{open.caption}</T> : null}
							{open.taken_on ? <T light small>{String(open.taken_on).slice(0, 16)}</T> : null}
							{Number(open.latitude || open.lat) ? (
								<T light small>{Number(open.latitude || open.lat).toFixed(6)}, {Number(open.longitude || open.lng).toFixed(6)}</T>
							) : null}
						</View>
						<Pressable onPress={() => setOpen(null)} hitSlop={12} style={{ position: "absolute", top: 40, right: 16, backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 20, padding: 6 }}>
							<Icon name="close" size={28} color="#fff" />
						</Pressable>
					</View>
				) : null}
			</Modal>
		</>
	);
}

// 2026-12-02: the approval decision on top of a record - green Approved, red Rejected / Returned / Needs Correction
// with the reason (who / when), amber waiting - and the "Correct & Send Again" button that takes the person to the form
const TONE = {
	ok: { bg: "#E3F5EA", fg: "#2E8A55", icon: "checkmark-circle" },
	bad: { bg: "#FBE4E2", fg: "#C2413B", icon: "close-circle" },
	wait: { bg: "#FCF0D5", fg: "#B7791F", icon: "time" },
};
const BAD = ["Rejected", "Returned", "Needs Correction", "Rejected by COO"];
const OK = ["Approved", "Verified", "Received", "Ordered", "Dispatched"];
export function DecisionBanner({ status, tone, reason, by, on, hint, actionLabel, onAction }) {
	if (!status) return null;
	const k = tone || (BAD.includes(status) ? "bad" : OK.includes(status) ? "ok" : "wait");
	const c = TONE[k];
	return (
		<View style={{ backgroundColor: c.bg, borderRadius: 16, borderWidth: 1.5, borderColor: c.fg, padding: 14, marginBottom: 12 }}>
			<View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
				<Icon name={c.icon} size={24} color={c.fg} />
				<Text style={{ color: c.fg, fontFamily: F.black, fontSize: 17, flex: 1 }}>{t(status)}</Text>
			</View>
			{reason ? <T style={{ marginTop: 8 }}><T bold>{t("Reason")}: </T>{reason}</T> : null}
			{by || on ? <T small muted style={{ marginTop: 4 }}>{[by, on ? dateTime(on) : ""].filter(Boolean).join(" · ")}</T> : null}
			{hint ? <T small style={{ marginTop: 6, color: c.fg }}>{hint}</T> : null}
			{onAction ? <Btn small icon="refresh" title={actionLabel || t("Correct & Send Again")} color={c.fg} onPress={onAction} style={{ marginTop: 10, alignSelf: "flex-start" }} /> : null}
		</View>
	);
}

// 2026-12-02: "Save permanently?" before saving a site section / survey. Resolves "lock" | "draft" | null (cancel).
// Saved permanently = nobody can change it any more; only the COO, the ERP admin or MIS can unlock it.
export function askPermanent() {
	return new Promise((resolve) => {
		Alert.alert(
			t("Save permanently?"),
			t("After a permanent save nobody can change this section. Only the COO, Admin or MIS can unlock it."),
			[
				{ text: t("Cancel"), style: "cancel", onPress: () => resolve(null) },
				{ text: t("Save as Draft"), onPress: () => resolve("draft") },
				{ text: t("Save Permanently"), onPress: () => resolve("lock") },
			],
			{ cancelable: true, onDismiss: () => resolve(null) },
		);
	});
}

export function Section({ title, count, action, onAction }) {
	return (
		<View style={s.section}>
			<Text style={s.sectionTitle}>{title}{count ? <Text style={{ color: C.orange }}>  {count}</Text> : null}</Text>
			{action ? <Pressable onPress={onAction} hitSlop={8}><Text style={s.sectionAction}>{action}</Text></Pressable> : null}
		</View>
	);
}

// a reason box (Android has no text prompt)
export function ReasonModal({ visible, title, onCancel, onOk }) {
	const [text, setText] = useState("");
	// 2026-11-30: the box is emptied when it closes (not in an effect)
	const cancel = () => { setText(""); onCancel(); };
	const ok = () => { const v = text.trim(); setText(""); onOk(v); };
	return (
		<Modal visible={visible} transparent animationType="fade" onRequestClose={cancel}>
			{/* 2026-11-30: box moves above the keyboard */}
			<KeyboardAvoidingView behavior="padding" style={s.modalBack}>
				<View style={s.modal}>
					<T bold big style={{ marginBottom: 12 }}>{title}</T>
					<Field value={text} onChangeText={setText} multiline autoFocus placeholder={t("Reason")} />
					<View style={s.btns}>
						<Btn ghost title={t("Cancel")} onPress={cancel} style={{ flex: 1 }} />
						<Btn title={t("OK")} disabled={!text.trim()} onPress={ok} style={{ flex: 1 }} />
					</View>
				</View>
			</KeyboardAvoidingView>
		</Modal>
	);
}

export const num = (v, d = 2) => (Number(v) || 0).toLocaleString("en-IN", { maximumFractionDigits: d });
export const money = (v) => "₹ " + num(v, 0);
export function date(d) {
	if (!d) return "";
	const [y, m, day] = String(d).slice(0, 10).split("-");
	return `${day}-${m}-${y}`;
}
// 2026-11-30: "30-11-2026, 2:05 PM" from a Frappe datetime
export function dateTime(d) {
	if (!d) return "";
	const [hh, mm] = String(d).slice(11, 16).split(":").map(Number);
	if (Number.isNaN(hh)) return date(d);
	return `${date(d)}, ${hh % 12 || 12}:${String(mm).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`;
}
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const isoDate = iso;
export const today = () => iso(new Date());
export const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return iso(d); };
export function frappeDatetime(d) {
	const p = (n) => String(n).padStart(2, "0");
	return `${iso(d)} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export const s = StyleSheet.create({
	header: { backgroundColor: C.bg, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, flexDirection: "row", alignItems: "center", gap: 10 },
	headerTitle: { color: C.text, fontSize: 22, fontFamily: F.black, flex: 1, letterSpacing: -0.3 },
	headerRight: { flexDirection: "row", gap: 8, alignItems: "center" },
	round: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.card, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.line },
	pill: { borderRadius: 12, backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: C.line },
	pillText: { color: C.teal, fontSize: 13, fontFamily: F.medium },
	pad: { padding: 16 },
	stale: { backgroundColor: "#FCF0D5", color: C.amber, fontSize: 12.5, fontFamily: F.medium, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, marginBottom: 10, overflow: "hidden" },
	card: { borderRadius: 18, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: C.line, shadowColor: "#171A35", shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
	cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 },
	badge: { fontSize: 11.5, fontFamily: F.semi, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: "hidden" },
	bar: { height: 8, borderRadius: 4, overflow: "hidden", marginVertical: 6 },
	row: { flexDirection: "row", justifyContent: "space-between", gap: 10, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.line },
	btn: { borderRadius: 12, paddingHorizontal: 18, minHeight: 54, /* 2026-12-12: easier to press */ alignItems: "center", justifyContent: "center", borderWidth: 1.5, flexDirection: "row" },
	btnSmall: { minHeight: 36, paddingHorizontal: 14, borderRadius: 10 },
	btnText: { color: "#fff", fontSize: 16, fontFamily: F.semi },
	btns: { flexDirection: "row", gap: 10, marginTop: 12 },
	input: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: F.medium, color: C.text, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line },
	modalBack: { flex: 1, backgroundColor: "rgba(23,26,53,0.55)", justifyContent: "center", padding: 24 },
	modal: { borderRadius: 24, padding: 20, backgroundColor: C.card },
	section: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8, marginBottom: 12 },
	sectionTitle: { fontSize: 17, fontFamily: F.bold, color: C.text },
	sectionAction: { fontSize: 13, fontFamily: F.medium, color: C.orange },
	h2: { fontSize: 13, fontFamily: F.semi, letterSpacing: 0.4, marginTop: 14, marginBottom: 8 },
	// 2026-12-12: simple data entry (Steps / StepFooter / Stepper / BigPhoto / CheckRow / BigChoice)
	stepsRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 4, marginBottom: 6 },
	stepItem: { flex: 1, alignItems: "center", gap: 4 },
	stepDot: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: C.line },
	footer: { flexDirection: "row", gap: 10, padding: 12, paddingBottom: 16, backgroundColor: C.card, borderTopWidth: 1, borderColor: C.line },
	footBtn: { flex: 1, minHeight: 58 },
	stepperHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
	stepper: { flexDirection: "row", alignItems: "center", gap: 10 },
	stepBtn: { width: 58, height: 58, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: C.bg,
		borderWidth: 1, borderColor: C.line },
	bigInput: { flex: 1, height: 58, borderRadius: 16, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card, textAlign: "center",
		fontSize: 24, fontFamily: F.bold, color: C.text },
	bigPhoto: { borderRadius: 20, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: C.line, gap: 6 },
	bigPhotoEmpty: { backgroundColor: C.orange2, borderWidth: 1.5, borderColor: C.orange, borderStyle: "dashed" },
	bigPhotoDone: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", alignItems: "center", gap: 6, padding: 10,
		backgroundColor: "rgba(23,26,53,0.85)" },
	checkRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line },
	bigChoice: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 58, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1.5,
		borderColor: C.line, backgroundColor: C.card },
});

// ---- 2026-12-12: user's ask - simple data entry for every worker, shared by all forms (same colours / fonts):
// step dots, Back / Next bar, big number box with - / +, big photo box, Check & Save rows.
export function Steps({ labels, at, onGo, canNext }) {
	return (
		<View>
			<View style={s.stepsRow}>
				{labels.map((label, i) => (
					<Pressable key={label + i} onPress={() => (i <= at || (i === at + 1 && canNext)) && onGo(i)} style={s.stepItem} hitSlop={6}>
						<View style={[s.stepDot, i < at && { backgroundColor: C.green }, i === at && { backgroundColor: C.orange }]}>
							{i < at ? <Icon name="checkmark" size={16} color="#fff" /> : <T bold light={i === at} color={i === at ? undefined : C.muted}>{i + 1}</T>}
						</View>
						<T small bold={i === at} color={i === at ? C.text : C.muted} numberOfLines={1}>{label}</T>
					</Pressable>
				))}
			</View>
			<T muted style={{ textAlign: "center", marginBottom: 10 }}>{t("Step")} {at + 1} / {labels.length}</T>
		</View>
	);
}

export function StepFooter({ at, last, canNext, blocked, onGo, onSave, saving, saveTitle }) {
	return (
		<View style={s.footer}>
			{at > 0 ? <Btn ghost icon="arrow-back" title={t("Back")} onPress={() => onGo(at - 1)} style={s.footBtn} /> : null}
			{at < last ? (
				<Btn icon="arrow-forward" title={canNext ? t("Next") : blocked || t("Next")} disabled={!canNext}
					onPress={() => onGo(at + 1)} style={[s.footBtn, { flex: 2 }]} />
			) : onSave ? (
				<Btn icon="cloud-upload-outline" title={saveTitle || t("Save")} disabled={saving} onPress={onSave} style={[s.footBtn, { flex: 2 }]} />
			) : null}
		</View>
	);
}

// a big number box with - / + (step = how much one press adds)
export function Stepper({ label, icon, unit, value, onChange, step = 1, keyboardType = "decimal-pad", editable = true }) {
	const bump = (dir) => {
		const next = Math.max(0, (Number(value) || 0) + dir * step);
		onChange(next ? String(next) : "");
	};
	return (
		<View style={{ marginBottom: 16 }}>
			<View style={s.stepperHead}>
				{icon ? <Icon name={icon} size={22} color={C.orange} /> : null}
				<T bold style={{ fontSize: 16, flex: 1 }}>{label}</T>
				{unit ? <T muted>{unit}</T> : null}
			</View>
			<View style={s.stepper}>
				{editable ? <Pressable style={s.stepBtn} onPress={() => bump(-1)} hitSlop={6}><Icon name="remove" size={28} color={C.text} /></Pressable> : null}
				<TextInput value={value == null ? "" : String(value)} onChangeText={onChange} keyboardType={keyboardType} placeholder="0"
					placeholderTextColor={C.grey} style={[s.bigInput, !editable && { opacity: 0.6 }]} selectTextOnFocus editable={editable} />
				{editable ? <Pressable style={s.stepBtn} onPress={() => bump(1)} hitSlop={6}><Icon name="add" size={28} color={C.text} /></Pressable> : null}
			</View>
		</View>
	);
}

// one big photo box: empty = "Take Photo", taken = the picture with a green tick
export function BigPhoto({ uri, onPress, done, disabled, height = 230 }) {
	return (
		<Pressable onPress={disabled ? undefined : onPress} style={[s.bigPhoto, { height }, !done && s.bigPhotoEmpty]}>
			{uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} /> : null}
			{done ? (
				<View style={s.bigPhotoDone}>
					<Icon name="checkmark-circle" size={22} color="#fff" />
					<T bold light style={{ fontSize: 16 }}>{t("Photo taken")}</T>
					{!disabled ? <T light style={{ opacity: 0.85 }}>· {t("Tap to take again")}</T> : null}
				</View>
			) : (
				<>
					<Icon name="camera" size={54} color={C.orange} />
					<T bold color={C.orange} style={{ fontSize: 20 }}>{t("Take Photo")}</T>
				</>
			)}
		</Pressable>
	);
}

// one line of a Check & Save screen: green tick / red cross, what, value, Change
export function CheckRow({ icon, label, value, ok = true, onEdit }) {
	return (
		<View style={s.checkRow}>
			<Icon name={ok ? "checkmark-circle" : "close-circle"} size={24} color={ok ? C.green : C.red} />
			{icon ? <Icon name={icon} size={18} color={C.muted} /> : null}
			<View style={{ flex: 1 }}>
				<T muted small>{label}</T>
				<T bold style={{ fontSize: 16 }}>{value == null || value === "" ? "-" : value}</T>
			</View>
			{onEdit ? <Pressable onPress={onEdit} hitSlop={8}><T bold color={C.orange}>{t("Change")}</T></Pressable> : null}
		</View>
	);
}

// big choice buttons (one per line) - for Yes / No, Pending / Done ...
export function BigChoice({ options, value, onChange, disabled }) {
	return (
		<View style={{ gap: 10, marginBottom: 14 }}>
			{options.map(([key, label, icon]) => {
				const on = value === key;
				return (
					<Pressable key={key} onPress={disabled ? undefined : () => onChange(key)}
						style={[s.bigChoice, on && { borderColor: C.orange, backgroundColor: C.orange2 }, disabled && { opacity: 0.55 }]}>
						<Icon name={on ? "radio-button-on" : "radio-button-off"} size={24} color={on ? C.orange : C.grey} />
						{icon ? <Icon name={icon} size={22} color={on ? C.orange : C.muted} /> : null}
						<T bold={on} style={{ fontSize: 17, flex: 1 }}>{label}</T>
					</Pressable>
				);
			})}
		</View>
	);
}

// the question at the top of a step
export function Ask({ children, hint }) {
	return (
		<View style={{ marginBottom: 12 }}>
			<T bold style={{ fontSize: 19, lineHeight: 26 }}>{children}</T>
			{hint ? <T muted style={{ marginTop: 4 }}>{hint}</T> : null}
		</View>
	);
}

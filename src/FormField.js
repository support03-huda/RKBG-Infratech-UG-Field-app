// Last edited: 2026-12-12  (short Select = big choice buttons, Check = big tap row, Int = - / + box, bigger chips)
// 2026-12-01: form inputs built from a Frappe field (fieldtype / options / label) for the app's record screens: text,
// numbers, date (type or calendar), Select as buttons, Check as a switch, Link with a search list (Frappe's own
// frappe.desk.search.search_link, so the user's permissions apply), Attach upload, and child-table rows.
import { useEffect, useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from "react-native";
import { call } from "./api";
import { t } from "./i18n";
import { BigChoice, Btn, DateField, Field, Icon, Stepper, T, C, date, dateTime, num, s } from "./ui";

export const NUM = ["Int", "Float", "Currency", "Percent"];

// a value as text (read-only fields, lists)
export function shown(v, f) {
	if (v === null || v === undefined || v === "") return "";
	const type = f.fieldtype;
	if (type === "Check") return t(v ? "Yes" : "No");
	if (type === "Date") return date(v);
	if (type === "Datetime") return dateTime(v);
	if (type === "Currency") return "₹ " + num(v, 0);
	if (NUM.includes(type)) return num(v);
	if (type === "Attach" || type === "Attach Image") return "📄 " + decodeURIComponent(String(v).split("/").pop());
	return t(String(v));
}

// the value to send for a field
export function outValue(v, f) {
	if (NUM.includes(f.fieldtype)) return v === "" || v === null || v === undefined ? 0 : Number(v) || 0;
	if (f.fieldtype === "Check") return v ? 1 : 0;
	return v === "" || v === undefined ? null : v;
}

export function Options({ options, value, onChange }) {
	const list = String(options || "").split("\n").filter(Boolean);
	return (
		<View style={st.chips}>
			{list.map((o) => {
				const on = value === o;
				return (
					<Pressable key={o} onPress={() => onChange(on ? "" : o)} style={[st.chip, on && st.chipOn]}>
						{on ? <Icon name="checkmark" size={14} color="#fff" /> : null}
						<T bold={on} color={on ? "#fff" : C.text} style={{ fontSize: 15 }}>{t(o)}</T>
					</Pressable>
				);
			})}
		</View>
	);
}

// Link: a box that opens a search list of the linked doctype (query = a Frappe search query, e.g. Site Team users)
export function LinkField({ label, doctype, query, value, onChange, editable = true }) {
	const [open, setOpen] = useState(false);
	const [txt, setTxt] = useState("");
	const [list, setList] = useState([]);
	const [busy, setBusy] = useState(false);
	useEffect(() => {
		if (!open) return undefined;
		let off = false;
		const timer = setTimeout(() => {
			setBusy(true);
			call("frappe.desk.search.search_link", { doctype, txt, query: query || undefined, page_length: 30 })
				.then((r) => { if (!off) setList(r || []); })
				.catch(() => { if (!off) setList([]); })
				.finally(() => { if (!off) setBusy(false); });
		}, 250);
		return () => { off = true; clearTimeout(timer); };
	}, [open, txt, doctype, query]);
	return (
		<View style={{ marginBottom: 12 }}>
			{label ? <T muted small style={{ marginBottom: 5 }}>{label}</T> : null}
			<Pressable onPress={() => editable && setOpen(true)} style={[s.input, st.link, !editable && { opacity: 0.5 }]}>
				<T style={{ flex: 1 }} numberOfLines={1} color={value ? C.text : C.muted}>{value || t("Select")}</T>
				{editable && value ? (
					<Pressable hitSlop={10} onPress={() => onChange("")}><Icon name="close-circle" size={18} color={C.grey} /></Pressable>
				) : null}
				{editable ? <Icon name="chevron-down" size={18} color={C.grey} /> : null}
			</Pressable>
			<Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
				<View style={{ flex: 1, backgroundColor: C.bg, padding: 16, paddingTop: 40 }}>
					<View style={[s.cardHead, { marginBottom: 10 }]}>
						<T bold style={{ fontSize: 18, flex: 1 }}>{label}</T>
						<Pressable onPress={() => setOpen(false)} hitSlop={10} style={s.round}><Icon name="close" size={20} color={C.text} /></Pressable>
					</View>
					<TextInput value={txt} onChangeText={setTxt} placeholder={t("Search")} placeholderTextColor={C.muted} autoFocus style={s.input} />
					{busy ? <T muted small style={{ marginTop: 8 }}>{t("Loading…")}</T> : null}
					<FlatList
						data={list}
						keyExtractor={(x) => String(x.value)}
						keyboardShouldPersistTaps="handled"
						style={{ marginTop: 8 }}
						renderItem={({ item }) => (
							<Pressable onPress={() => { onChange(item.value); setOpen(false); setTxt(""); }} style={st.option}>
								<T bold>{item.label || item.value}</T>
								{item.label && item.label !== item.value ? <T small muted>{item.value}</T> : null}
								{item.description ? <T small muted numberOfLines={2}>{String(item.description).replace(/<[^>]*>/g, "")}</T> : null}
							</Pressable>
						)}
					/>
				</View>
			</Modal>
		</View>
	);
}

// one input for a field; onUpload(f) for Attach (the record must be saved first)
export function FormField({ f, value, onChange, onUpload, busy, required }) {
	const label = t(f.label) + (required ? " *" : "");
	// 2026-12-12: user's ask - simple entry: a short choice list is big buttons, Yes/No one big tap row, a whole number
	// the - / + box
	if (f.fieldtype === "Select") {
		const list = String(f.options || "").split("\n").filter(Boolean);
		return (
			<View>
				<T bold style={{ marginBottom: 8, fontSize: 15 }}>{label}</T>
				{list.length <= 5
					? <BigChoice options={list.map((o) => [o, t(o)])} value={value || ""} onChange={onChange} />
					: <Options options={f.options} value={value || ""} onChange={onChange} />}
			</View>
		);
	}
	if (f.fieldtype === "Check") {
		return (
			<Pressable onPress={() => onChange(!value)} style={[st.checkBig, !!value && { borderColor: C.orange, backgroundColor: C.orange2 }]}>
				<Icon name={value ? "checkbox" : "square-outline"} size={28} color={value ? C.orange : C.grey} />
				<T bold={!!value} style={{ flex: 1, fontSize: 16 }}>{label}</T>
			</Pressable>
		);
	}
	if (f.fieldtype === "Int") {
		return <Stepper label={label} value={value === null || value === undefined ? "" : String(value)} onChange={onChange} keyboardType="number-pad" />;
	}
	if (f.fieldtype === "Date") return <DateField label={label} value={value || ""} onChange={onChange} />;
	if (f.fieldtype === "Link") return <LinkField label={label} doctype={f.options} query={f.query} value={value || ""} onChange={onChange} />;
	if (f.fieldtype === "Attach" || f.fieldtype === "Attach Image") {
		return (
			<View style={{ marginBottom: 12 }}>
				<T muted small style={{ marginBottom: 5 }}>{label}</T>
				<View style={st.check}>
					<T small style={{ flex: 1 }} numberOfLines={1}>{value ? shown(value, f) : "-"}</T>
					{onUpload ? (
						<Btn small ghost icon="attach-outline" title={busy === f.fieldname ? t("Loading…") : t(value ? "Change" : "Upload")} disabled={!!busy} onPress={() => onUpload(f)} />
					) : <T small muted>{t("Save first")}</T>}
				</View>
			</View>
		);
	}
	return (
		<Field
			label={label}
			value={value === null || value === undefined ? "" : String(value)}
			onChangeText={onChange}
			keyboardType={NUM.includes(f.fieldtype) ? "decimal-pad" : "default"}
			multiline={["Small Text", "Long Text", "Text"].includes(f.fieldtype)}
		/>
	);
}

// a read-only line: label left, value right
export function ReadLine({ f, value }) {
	const v = shown(value, f);
	if (!v) return null;
	return (
		<View style={st.ro}>
			<T muted small style={{ flex: 1 }}>{t(f.label)}</T>
			<T small bold style={{ flex: 1, textAlign: "right" }}>{v}</T>
		</View>
	);
}

// child table: each row a small card; editable columns as inputs, the rest as text; add / remove rows
export function ChildTable({ f, rows, onChange }) {
	const editable = f.editable;
	const setCell = (i, k, v) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
	return (
		<View style={{ marginBottom: 12 }}>
			<T muted small style={{ marginBottom: 6 }}>{t(f.label)} · {rows.length}</T>
			{rows.map((r, i) => (
				<View key={r.name || `new${i}`} style={st.row}>
					<View style={[s.cardHead, { marginBottom: 6 }]}>
						<T small bold>#{i + 1}</T>
						{editable ? (
							<Pressable hitSlop={10} onPress={() => onChange(rows.filter((_, j) => j !== i))}>
								<Icon name="trash-outline" size={18} color={C.red} />
							</Pressable>
						) : null}
					</View>
					{f.columns.map((c) => (editable && c.editable ? (
						<FormField key={c.fieldname} f={c} value={r[c.fieldname]} required={c.reqd} onChange={(v) => setCell(i, c.fieldname, v)} />
					) : (
						<ReadLine key={c.fieldname} f={c} value={r[c.fieldname]} />
					)))}
				</View>
			))}
			{editable ? <Btn small ghost icon="add" title={t("Add Row")} onPress={() => onChange([...rows, {}])} /> : null}
		</View>
	);
}

const st = StyleSheet.create({
	chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
	chip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 12, minHeight: 48, borderRadius: 12, /* 2026-12-12: bigger */ backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line },
	chipOn: { backgroundColor: C.orange, borderColor: C.orange },
	link: { flexDirection: "row", alignItems: "center", gap: 8 },
	option: { paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line },
	checkBig: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 58, paddingHorizontal: 14, marginBottom: 12, borderRadius: 16,
		borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card }, // 2026-12-12
	check: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4, marginBottom: 8 },
	ro: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6, borderBottomWidth: 1, borderColor: C.line },
	row: { backgroundColor: C.bg, borderRadius: 12, padding: 10, marginBottom: 8 },
});

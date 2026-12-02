// Last edited: 2026-12-01
// 2026-12-01: new theme - indigo tile, white trench, navy chamber dot
// 2026-11-28: app icons drawn here (no image tool needed): blue tile, white fibre trench (U) with an orange chamber.
// Run: node scripts/icons.mjs
import fs from "node:fs";
import zlib from "node:zlib";

function crc32(buf) {
	let c, crc = 0xffffffff;
	for (let n = 0; n < buf.length; n++) {
		c = (crc ^ buf[n]) & 0xff;
		for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		crc = (crc >>> 8) ^ c;
	}
	return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
	const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
	const td = Buffer.concat([Buffer.from(type), data]);
	const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
	return Buffer.concat([len, td, crc]);
}
function png(size, pixel) {
	const raw = Buffer.alloc((size * 4 + 1) * size);
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const p = pixel(x / size, y / size);
			const o = y * (size * 4 + 1) + 1 + x * 4;
			raw[o] = p[0]; raw[o + 1] = p[1]; raw[o + 2] = p[2]; raw[o + 3] = p[3];
		}
	}
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
	ihdr[8] = 8; ihdr[9] = 6;
	return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr),
		chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const BLUE = [67, 73, 201, 255], WHITE = [255, 255, 255, 255], ORANGE = [23, 26, 53, 255], NONE = [0, 0, 0, 0]; // 2026-12-01: indigo / navy
// mark inside a box (scale s around the centre) so the adaptive icon keeps it in its safe zone
function mark(x, y, s) {
	x = 0.5 + (x - 0.5) / s; y = 0.5 + (y - 0.5) / s;
	const t = 0.035;
	const side = (Math.abs(x - 0.3) < t || Math.abs(x - 0.7) < t) && y > 0.25 && y < 0.6;
	const r = Math.hypot(x - 0.5, y - 0.6);
	const arc = y >= 0.6 && Math.abs(r - 0.2) < t;
	const ground = Math.abs(y - 0.25) < 0.015 && x > 0.18 && x < 0.82;
	if (Math.hypot(x - 0.5, y - 0.8) < 0.05) return "dot";
	return side || arc || ground ? "line" : null;
}
const write = (f, size, fn) => fs.writeFileSync(`assets/${f}`, png(size, fn));
write("icon.png", 1024, (x, y) => ({ dot: ORANGE, line: WHITE })[mark(x, y, 1)] || BLUE);
write("android-icon-foreground.png", 1024, (x, y) => ({ dot: ORANGE, line: WHITE })[mark(x, y, 0.62)] || NONE);
write("android-icon-monochrome.png", 1024, (x, y) => (mark(x, y, 0.62) ? WHITE : NONE));
write("splash-icon.png", 512, (x, y) => ({ dot: ORANGE, line: WHITE })[mark(x, y, 1)] || NONE);
write("favicon.png", 48, (x, y) => ({ dot: ORANGE, line: WHITE })[mark(x, y, 1)] || BLUE);
console.log("icons written");

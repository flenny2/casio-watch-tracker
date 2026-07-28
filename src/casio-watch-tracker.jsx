import { useEffect, useMemo, useState } from "react";
import { buildBackup, backupFilename, parseBackup, describe as describeState } from "./backup.js";

/* ─────────────────────────────────────────────
   PERSISTENCE
   Only status overrides + journal entries are saved,
   so new catalog additions still appear on refresh.
   ───────────────────────────────────────────── */

const STORAGE_KEY = "casio-watch-tracker/v1";

function loadState() {
  try {
    const raw = typeof localStorage !== "undefined" && localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

/* ─────────────────────────────────────────────
   CATALOG
   ───────────────────────────────────────────── */

const CATALOG = [
  {
    id: "f91w", model: "F-91W-1", nickname: "The Original", series: "Vintage", price: 15, collection: "icons",
    tags: ["digital", "everyday", "ultralight"],
    colorway: "Black resin, grey-green LCD",
    colors: ["#1a1a1a", "#2d3a2e", "#4a4a4a"],
    why: "The best-selling watch of all time. 7 years of battery, weighs nothing, and looks good on literally anyone. If you own one Casio, it's this one.",
    specs: "Resin · 33.2mm · 21g · WR30 · LED", status: "want",
    img: "",
  },
  {
    id: "a158wa", model: "A158WA-1", nickname: "Silver Classic", series: "Vintage", price: 30, collection: "icons",
    tags: ["digital", "retro", "dressy"],
    colorway: "Silver stainless steel, dark LCD",
    colors: ["#b0b0b0", "#c0c0c0", "#3a3a3a"],
    why: "The stainless steel step-up from the F-91W. Same reliable module in a metal case that catches the light. Pairs with a t-shirt or a blazer.",
    specs: "SS · 33.2mm · 46g · WR30 · LED", status: "want",
    img: "",
  },
  {
    id: "a158wega", model: "A158WEGA-9A", nickname: "Roadrunner", series: "Vintage", price: 40, collection: "icons",
    tags: ["digital", "retro", "gold"],
    colorway: "Full gold-tone steel, dark LCD",
    colors: ["#d4b35c", "#c8a449", "#2a2a2a"],
    why: "The gold A158. Same tiny case and dark LCD as the silver, flipped to full gold-tone steel. Louder, but still dressy — it gets noticed without shouting.",
    specs: "SS · 33.2mm · 46g · WR30 · LED", status: "next",
    img: "",
  },
  {
    id: "a168wa", model: "A168WA-1", nickname: "Illuminator", series: "Vintage", price: 40, collection: "icons",
    tags: ["digital", "retro", "EL backlight"],
    colorway: "Silver steel, amber EL backlight",
    colors: ["#b0b0b0", "#c0c0c0", "#d4a030"],
    why: "The Marty McFly watch. Same vibe as the A158 but with Casio's amber EL backlight — the glow that started a whole aesthetic.",
    specs: "SS · 36.3mm · 50g · WR30 · EL", status: "want",
    img: "",
  },
  {
    id: "ca53w", model: "CA-53W-1", nickname: "Calculator", series: "Databank", price: 40, collection: "icons",
    tags: ["digital", "calculator", "conversation piece"],
    colorway: "Black resin, silver buttons",
    colors: ["#1a1a1a", "#888888", "#3a3a3a"],
    why: "Walter White's watch. The tiny calculator actually works and people will always ask about it. Pure nerd chic.",
    specs: "Resin · 34.5mm · 29g · WR50 · Calc", status: "want",
    img: "",
  },
  {
    id: "lf20w", model: "LF-20W-8A", nickname: "Twin Graph", series: "POP", price: 30, collection: "style",
    tags: ["digital", "twin display", "bio-resin", "retro"],
    colorway: "Off-white / bone resin, black LCD",
    colors: ["#e8e0d0", "#d4cbb8", "#2a2a2a"],
    why: "Reimagines Casio's 1980s Twin-Graph design with both an analog-style clock graphic and digital readout. Bio-based resin band, 23g, packed with features for $30.",
    specs: "Resin · 33.7mm · 23g · WR · LED · World Time", status: "next",
    img: "",
  },
  {
    id: "ae1200wh", model: "AE-1200WH-1A", nickname: "Casio Royale", series: "Vintage", price: 40, collection: "value",
    tags: ["digital", "world time", "007 vibes"],
    colorway: "Black resin, silver bezel ring",
    colors: ["#1a1a1a", "#808080", "#3a3a3a"],
    why: "World time for 31 zones, 5 alarms, 100m WR — all under $40. Called 'Casio Royale' because it plays Bond watch on a Casio budget.",
    specs: "Resin · 42.1mm · 33g · WR100 · World Time", status: "want",
    img: "",
  },
  {
    id: "mdv106", model: "MDV-106-1AV", nickname: "Duro", series: "Classic", price: 55, collection: "value",
    tags: ["analog", "diver style", "200m"],
    colorway: "Black dial, silver bezel, black band",
    colors: ["#1a1a1a", "#909090", "#2a2a2a"],
    why: "A 200m diver-style watch for $55. Bill Gates wears one. Rotating bezel, screw-down crown, and it looks like it costs 10x the price.",
    specs: "Resin · 44.2mm · 91g · WR200 · Date", status: "want",
    img: "",
  },
  {
    id: "mrw200h", model: "MRW-200H-1BV", nickname: "Field Watch", series: "Classic", price: 23, collection: "value",
    tags: ["analog", "easy read", "100m"],
    colorway: "All black, white dial markings",
    colors: ["#1a1a1a", "#2a2a2a", "#e0e0e0"],
    why: "Big, bold, legible analog dial with 100m WR. The best cheap analog Casio you can buy. Perfect for gifts or a no-worry daily.",
    specs: "Resin · 44.6mm · 39g · WR100 · Date", status: "want",
    img: "",
  },
  {
    id: "w800h", model: "W-800H-1AV", nickname: "10-Year Battery", series: "Classic", price: 23, collection: "value",
    tags: ["digital", "10yr battery", "100m"],
    colorway: "Black resin, grey-green LCD",
    colors: ["#1a1a1a", "#2d3a2e", "#3a3a3a"],
    why: "10-year battery and 100m WR. Does everything the F-91W does but tougher and longer-lasting. The sleeper pick.",
    specs: "Resin · 36.8mm · 31g · WR100 · Dual Time", status: "want",
    img: "",
  },
  {
    id: "dw5600", model: "DW-5600E-1V", nickname: "The Square", series: "G-Shock", price: 55, collection: "gshock",
    tags: ["digital", "G-Shock", "icon"],
    colorway: "All black resin",
    colors: ["#1a1a1a", "#222222", "#3a3a3a"],
    why: "The original G-Shock square. 200m WR, shock resistant, and the silhouette that defined an entire genre. Hollywood's favorite beater.",
    specs: "Resin · 42.8mm · 53g · WR200 · Flash Alert", status: "want",
    img: "",
  },
  {
    id: "ga2100", model: "GA-2100-1A1", nickname: "CasiOak", series: "G-Shock", price: 100, collection: "gshock",
    tags: ["ana-digi", "G-Shock", "thin profile"],
    colorway: "Stealth all-black",
    colors: ["#111111", "#1a1a1a", "#2a2a2a"],
    why: "The watch that broke the internet. Octagonal bezel gives it Royal Oak energy at 1/100th the price. Thinnest G-Shock ever.",
    specs: "Carbon · 45.4mm · 51g · WR200 · World Time", status: "want",
    img: "",
  },
  {
    id: "gwm5610", model: "GW-M5610U-1", nickname: "Solar Square", series: "G-Shock", price: 130, collection: "gshock",
    tags: ["digital", "G-Shock", "solar", "atomic"],
    colorway: "Black resin, red accent",
    colors: ["#1a1a1a", "#c43030", "#3a3a3a"],
    why: "The ultimate set-and-forget daily. Solar powered, auto-syncs to atomic time. Never change a battery, never set the time.",
    specs: "Resin · 43.2mm · 52g · WR200 · MB6 · Solar", status: "want",
    img: "",
  },
  {
    id: "gab2100", model: "GA-B2100-1A1", nickname: "Solar CasiOak", series: "G-Shock", price: 150, collection: "gshock",
    tags: ["ana-digi", "G-Shock", "solar", "bluetooth"],
    colorway: "All black, carbon-fiber insert",
    colors: ["#111111", "#1a1a1a", "#333333"],
    why: "Everything great about the CasiOak plus solar charging and Bluetooth phone link. The upgrade the original deserved.",
    specs: "Carbon · 45.4mm · 52g · WR200 · Solar · BT", status: "want",
    img: "",
  },
  {
    id: "a700w", model: "A700W-1A", nickname: "The Slim", series: "Vintage", price: 46, collection: "style",
    tags: ["digital", "slim", "dressy"],
    colorway: "Silver steel, black dial",
    colors: ["#b0b0b0", "#1a1a1a", "#c0c0c0"],
    why: "Impossibly thin at 6.2mm. Clean dial, slim profile — the dressiest digital Casio. Looks way more expensive than it is.",
    specs: "SS · 36.8mm · 38g · WR30 · LED · 6.2mm", status: "want",
    img: "",
  },
  {
    id: "b640wb", model: "B640WB-1B", nickname: "Blacked Out", series: "Vintage", price: 55, collection: "style",
    tags: ["digital", "stealth", "negative display"],
    colorway: "All-black IP steel",
    colors: ["#1a1a1a", "#222222", "#333333"],
    why: "Classic digital form, fully blacked-out negative display. The IP-coated steel band gives it serious wrist presence without shouting.",
    specs: "SS · 35mm · 58g · WR50 · EL · World Time", status: "want",
    img: "",
  },
  {
    id: "aq230", model: "AQ-230A-1D", nickname: "Ana-Digi", series: "AQ-230", price: 60, collection: "style",
    tags: ["ana-digi", "slim", "hybrid"],
    colorway: "Silver steel, black dial, gold indices",
    colors: ["#b0b0b0", "#1a1a1a", "#c8a84a"],
    why: "Analog hands plus a digital sub-display in a slim retro package. Bridges dress and casual effortlessly. Underrated gem.",
    specs: "SS · 36.5mm · 42g · WR30 · Dual Time", status: "want",
    img: "",
  },
  {
    id: "mtpb145dc", model: "MTP-B145DC-3AV", nickname: "Green Retro", series: "MTP", price: 110, collection: "special",
    tags: ["analog", "retro", "green dial", "integrated bracelet"],
    colorway: "Brushed steel, vivid green sunray dial",
    colors: ["#808080", "#2d7a3a", "#b0b0b0"],
    why: "Pure 1980s throwback — minimalist green sunray dial on a slim integrated steel bracelet. Bold color, clean design, easy to read. The kind of watch that looks like it belongs in a Tokyo street style photo.",
    specs: "SS · 40×35mm · 7.4mm · WR50 · Date · Mineral", status: "want",
    img: "",
  },
];

const COLLECTIONS = {
  icons: { label: "Icons", sub: "Where it all starts" },
  value: { label: "Value", sub: "Max capability, minimum price" },
  gshock: { label: "G-Shock", sub: "Built to survive anything" },
  style: { label: "Style", sub: "Dress it up a notch" },
  special: { label: "Special", sub: "Ones that caught my eye" },
};

const STATUSES = {
  want: { label: "Want", color: "#d4a03c" },
  next: { label: "Up Next", color: "#5b9cf5" },
  own: { label: "Own", color: "#5cb97a" },
  gift: { label: "Gift Idea", color: "#d17ea8" },
};

/* ─────────────────────────────────────────────
   STYLES
   ───────────────────────────────────────────── */

const css = `
*{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#121214; --card:#1a1a1e; --card-h:#222228;
  --border:rgba(255,255,255,.08); --border-h:rgba(255,255,255,.16);
  --t1:#f2f0eb; --t2:rgba(255,255,255,.65); --t3:rgba(255,255,255,.38);
  --accent:#d4a03c; --accent-bg:rgba(212,160,60,.1);
  --serif:'Instrument Serif',Georgia,serif;
  --sans:'Nunito Sans',system-ui,sans-serif;
  --mono:'IBM Plex Mono',monospace;
  --radius:10px;
}
body{background:var(--bg);color:var(--t1)}
.fade{animation:fadeUp .45s ease both}
@keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}

.card{
  background:var(--card);border:1px solid var(--border);border-radius:var(--radius);
  overflow:hidden;cursor:pointer;transition:all .25s ease;
}
.card:hover{background:var(--card-h);border-color:var(--border-h);transform:translateY(-3px);box-shadow:0 12px 40px rgba(0,0,0,.4)}

.chip{
  font-family:var(--sans);font-size:15px;font-weight:500;
  color:var(--t3);background:none;border:1px solid var(--border);
  padding:8px 18px;border-radius:8px;cursor:pointer;transition:all .2s;white-space:nowrap;
}
.chip:hover{border-color:var(--border-h);color:var(--t2)}
.chip.on{border-color:var(--accent);color:var(--accent);background:var(--accent-bg)}

.sbtn{
  font-family:var(--sans);font-size:14px;font-weight:500;
  color:var(--t3);background:none;border:1px solid var(--border);
  padding:8px 16px;border-radius:8px;cursor:pointer;transition:all .2s;
}
.sbtn:hover{border-color:var(--border-h);color:var(--t2)}
.sbtn.on{border-color:currentColor;background:rgba(255,255,255,.05)}

/* Thumb targets on small screens.
   Measured at a 390px viewport before this rule: the filter chips and the small
   buttons came out 38px tall, the status buttons 37px, and the modal's close
   button 36x36 — all under the 44px that both Apple and Google publish as the
   minimum comfortable target. Nothing was broken; they were just fiddly.
   Scoped to narrow screens on purpose, so the desktop density stays exactly as
   it was. Uses min-height + inline-flex rather than more padding, so the labels
   stay centred and the type size does not change. */
@media (max-width: 700px){
  .chip, .sbtn, .tab{
    min-height:44px;
    display:inline-flex; align-items:center; justify-content:center;
  }
  select.field{ min-height:44px; }
  /* The close buttons carry inline styles (they are one-offs), so they get a
     class purely so this media query can reach them. */
  .close-dot{ width:44px !important; height:44px !important; }
  .close-x{ min-width:44px; min-height:44px; display:inline-flex; align-items:center; justify-content:center; }
}

.tab{
  font-family:var(--sans);font-size:16px;font-weight:500;
  color:var(--t3);background:none;border:none;
  padding:14px 0;cursor:pointer;border-bottom:2px solid transparent;transition:all .2s;
}
.tab:hover{color:var(--t2)}
.tab.on{color:var(--t1);border-bottom-color:var(--accent)}

.field{
  font-family:var(--sans);font-size:16px;
  background:rgba(255,255,255,.04);border:1px solid var(--border);
  border-radius:8px;color:var(--t1);padding:12px 16px;width:100%;
  outline:none;transition:border-color .2s;
}
.field:focus{border-color:rgba(212,160,60,.4)}
.field::placeholder{color:var(--t3)}
textarea.field{resize:vertical;min-height:80px}
select.field{cursor:pointer;appearance:auto}
option{background:#1a1a1e}
input[type="date"].field{color-scheme:dark}

.btn-primary{
  font-family:var(--sans);font-size:15px;font-weight:600;
  background:var(--accent);color:#111;border:none;
  padding:14px 32px;border-radius:8px;cursor:pointer;transition:opacity .2s;
}
.btn-primary:hover{opacity:.9}

.label{font-family:var(--mono);font-size:12px;font-weight:500;letter-spacing:.5px;color:var(--t3);display:block;margin-bottom:8px;text-transform:uppercase}
`;

/* ─────────────────────────────────────────────
   IMAGE WITH FALLBACK
   ───────────────────────────────────────────── */

function WatchImage({ src, model, colors, style = {} }) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    // Colorful fallback with watch colors
    return (
      <div
        style={{
          width: "100%", aspectRatio: "1", display: "flex",
          flexDirection: "column", alignItems: "center", justifyContent: "center",
          background: `linear-gradient(145deg, ${colors[0]}40, ${colors[1]}30, ${colors[2]}20)`,
          gap: 8, ...style,
        }}
      >
        <div style={{ display: "flex", gap: 6 }}>
          {colors.map((c, i) => (
            <div key={i} style={{ width: 24, height: 24, borderRadius: 6, background: c, border: "1px solid rgba(255,255,255,.15)" }} />
          ))}
        </div>
        <div style={{ fontFamily: "var(--mono)", fontSize: 16, fontWeight: 600, color: "var(--t2)", letterSpacing: 1 }}>
          {model}
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={model}
      loading="lazy"
      onError={() => setFailed(true)}
      style={{ width: "100%", aspectRatio: "1", objectFit: "cover", display: "block", ...style }}
    />
  );
}

/* ─────────────────────────────────────────────
   WATCH CARD
   ───────────────────────────────────────────── */

function WatchCard({ watch, onClick, delay = 0 }) {
  const st = STATUSES[watch.status] || STATUSES.want;
  return (
    <div className="card fade" style={{ animationDelay: `${delay}ms` }} onClick={() => onClick(watch)}>
      <div style={{ position: "relative" }}>
        <WatchImage src={watch.img} model={watch.model} colors={watch.colors} />
        {/* Status badge */}
        <div
          style={{
            position: "absolute", top: 12, left: 12,
            background: "rgba(0,0,0,.65)", backdropFilter: "blur(8px)",
            color: st.color, fontFamily: "var(--sans)",
            fontSize: 13, fontWeight: 600,
            padding: "5px 12px", borderRadius: 6,
            border: `1px solid ${st.color}40`,
          }}
        >
          {st.label}
        </div>
        {/* Price */}
        <div
          style={{
            position: "absolute", bottom: 12, right: 12,
            background: "rgba(0,0,0,.65)", backdropFilter: "blur(8px)",
            color: "#fff", fontFamily: "var(--mono)",
            fontSize: 16, fontWeight: 600,
            padding: "5px 12px", borderRadius: 6,
          }}
        >
          ${watch.price}
        </div>
      </div>

      <div style={{ padding: "18px 20px 22px" }}>
        <div style={{ fontFamily: "var(--mono)", fontSize: 15, fontWeight: 600, color: "var(--t1)", letterSpacing: .5, marginBottom: 4 }}>
          {watch.model}
        </div>
        {watch.nickname && (
          <div style={{ fontFamily: "var(--serif)", fontSize: 22, fontStyle: "italic", color: "var(--t2)", marginBottom: 10 }}>
            {watch.nickname}
          </div>
        )}

        {/* Colorway */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <span style={{ display: "flex", gap: 3 }}>
            {watch.colors.map((c, i) => (
              <span key={i} style={{ width: 10, height: 10, borderRadius: 3, background: c, border: "1px solid rgba(255,255,255,.15)" }} />
            ))}
          </span>
          <span style={{ fontFamily: "var(--sans)", fontSize: 14, color: "var(--t3)" }}>{watch.colorway}</span>
        </div>

        {/* Specs */}
        <div style={{ fontFamily: "var(--mono)", fontSize: 13, color: "var(--t3)" }}>
          {watch.specs}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   DETAIL MODAL
   ───────────────────────────────────────────── */

function WatchDetail({ watch, onClose, onStatusChange, onEdit, onDelete }) {
  if (!watch) return null;
  const st = STATUSES[watch.status];
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,.8)", backdropFilter: "blur(12px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div onClick={(e) => e.stopPropagation()} className="fade" style={{ background: "#161618", border: "1px solid var(--border)", borderRadius: 14, maxWidth: 520, width: "100%", maxHeight: "92vh", overflow: "auto" }}>
        <div style={{ position: "relative" }}>
          <WatchImage src={watch.img} model={watch.model} colors={watch.colors} style={{ borderRadius: "14px 14px 0 0" }} />
          <button onClick={onClose} className="close-dot" style={{ position: "absolute", top: 14, right: 14, background: "rgba(0,0,0,.55)", backdropFilter: "blur(6px)", border: "none", color: "#fff", width: 36, height: 36, borderRadius: "50%", cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
        </div>

        <div style={{ padding: "24px 24px 30px" }}>
          <div style={{ fontFamily: "var(--mono)", fontSize: 16, fontWeight: 600, color: "var(--t1)", letterSpacing: 1, marginBottom: 4 }}>
            {watch.model}
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginBottom: 10 }}>
            {watch.nickname && <span style={{ fontFamily: "var(--serif)", fontSize: 28, fontStyle: "italic", color: "var(--t2)" }}>{watch.nickname}</span>}
            <span style={{ fontFamily: "var(--mono)", fontSize: 20, fontWeight: 600, color: "var(--accent)" }}>${watch.price}</span>
          </div>

          {/* Colorway */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
            <span style={{ display: "flex", gap: 4 }}>
              {watch.colors.map((c, i) => <span key={i} style={{ width: 14, height: 14, borderRadius: 4, background: c, border: "1px solid rgba(255,255,255,.15)" }} />)}
            </span>
            <span style={{ fontFamily: "var(--sans)", fontSize: 16, color: "var(--t3)" }}>{watch.colorway}</span>
          </div>

          <p style={{ fontFamily: "var(--sans)", fontSize: 17, lineHeight: 1.7, color: "var(--t2)", marginBottom: 20 }}>{watch.why}</p>

          <div style={{ background: "rgba(255,255,255,.03)", border: "1px solid var(--border)", borderRadius: 8, padding: "14px 16px", marginBottom: 20 }}>
            <div style={{ fontFamily: "var(--mono)", fontSize: 13, color: "var(--t3)", marginBottom: 4 }}>{watch.series}</div>
            <div style={{ fontFamily: "var(--mono)", fontSize: 15, color: "var(--t2)" }}>{watch.specs}</div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 24 }}>
            {watch.tags.map((t) => (
              <span key={t} style={{ fontFamily: "var(--sans)", fontSize: 13, color: "var(--t3)", background: "rgba(255,255,255,.05)", border: "1px solid var(--border)", padding: "5px 12px", borderRadius: 6 }}>{t}</span>
            ))}
          </div>

          <div className="label" style={{ marginBottom: 10 }}>Status</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {Object.entries(STATUSES).map(([key, { label, color }]) => (
              <button key={key} className={`sbtn ${watch.status === key ? "on" : ""}`}
                style={watch.status === key ? { color, borderColor: color } : {}}
                onClick={() => onStatusChange(watch.id, key)}>
                {label}
              </button>
            ))}
          </div>

          <div className="label" style={{ marginTop: 24, marginBottom: 10 }}>Manage</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="sbtn" onClick={() => onEdit(watch)}>Edit</button>
            <button
              className="sbtn"
              onClick={() => onDelete(watch.id)}
              style={{ color: "#e57676", borderColor: "rgba(229,118,118,.3)" }}
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   JOURNAL
   ───────────────────────────────────────────── */

function Journal({ entries, onAdd }) {
  const [form, setForm] = useState({ model: "", date: "", store: "", price: "", reason: "" });
  const [showForm, setShowForm] = useState(false);
  const submit = () => {
    if (!form.model.trim()) return;
    onAdd({ ...form, id: Date.now().toString() });
    setForm({ model: "", date: "", store: "", price: "", reason: "" });
    setShowForm(false);
  };
  return (
    <div>
      {!showForm ? (
        <button onClick={() => setShowForm(true)} className="fade" style={{ width: "100%", padding: "40px 24px", background: "var(--card)", border: "1px dashed var(--border)", borderRadius: "var(--radius)", cursor: "pointer", fontFamily: "var(--sans)", fontSize: 16, fontWeight: 500, color: "var(--t3)", transition: "all .25s", marginBottom: 40 }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.color = "var(--accent)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--t3)"; }}>
          + Log a new purchase
        </button>
      ) : (
        <div className="fade" style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 28, marginBottom: 40 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
            <span style={{ fontFamily: "var(--sans)", fontSize: 18, fontWeight: 600, color: "var(--t1)" }}>New Purchase</span>
            <button onClick={() => setShowForm(false)} className="close-x" style={{ background: "none", border: "none", color: "var(--t3)", cursor: "pointer", fontSize: 20, padding: 4 }}>✕</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
            {[{ k: "model", l: "Model", ph: "e.g. F-91W-1" }, { k: "date", l: "Date", ph: "", t: "date" }, { k: "store", l: "Where", ph: "Amazon, shop, gift..." }, { k: "price", l: "Price", ph: "$24.99" }].map(({ k, l, ph, t }) => (
              <div key={k}><label className="label">{l}</label><input className="field" type={t || "text"} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} placeholder={ph} /></div>
            ))}
          </div>
          <div style={{ marginBottom: 20 }}><label className="label">Why this watch?</label><textarea className="field" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="What drew you to it?" /></div>
          <button className="btn-primary" onClick={submit}>Log Purchase</button>
        </div>
      )}
      {entries.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {entries.sort((a, b) => (b.date || b.id).localeCompare(a.date || a.id)).map((e, i) => (
            <div key={e.id} className="fade" style={{ paddingLeft: 20, borderLeft: "2px solid var(--border)", transition: "border-color .2s", animationDelay: `${i * 50}ms` }}
              onMouseEnter={(ev) => ev.currentTarget.style.borderLeftColor = "var(--accent)"}
              onMouseLeave={(ev) => ev.currentTarget.style.borderLeftColor = "var(--border)"}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginBottom: 4 }}>
                <span style={{ fontFamily: "var(--mono)", fontSize: 16, fontWeight: 600, color: "var(--t1)" }}>{e.model}</span>
                {e.price && <span style={{ fontFamily: "var(--mono)", fontSize: 15, color: "var(--accent)" }}>{e.price}</span>}
              </div>
              <div style={{ fontFamily: "var(--sans)", fontSize: 14, color: "var(--t3)", marginBottom: 6 }}>
                {e.date && new Date(e.date + "T00:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                {e.store && ` · ${e.store}`}
              </div>
              {e.reason && <p style={{ fontFamily: "var(--sans)", fontSize: 15, lineHeight: 1.6, color: "var(--t2)", fontStyle: "italic" }}>"{e.reason}"</p>}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ textAlign: "center", padding: "48px 20px", fontFamily: "var(--sans)", fontSize: 16, color: "var(--t3)" }}>No purchases logged yet.</div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   WATCH FORM (Add / Edit)
   ───────────────────────────────────────────── */

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 32);
}

function generateId(model, existingIds) {
  const base = slugify(model) || "watch";
  if (!existingIds.has(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const candidate = `${base}${i}`;
    if (!existingIds.has(candidate)) return candidate;
  }
  return `${base}-${Date.now()}`;
}

function WatchForm({ initial, existingIds, onSave, onCancel }) {
  const isEdit = !!initial;
  const [model, setModel] = useState(initial?.model ?? "");
  const [nickname, setNickname] = useState(initial?.nickname ?? "");
  const [series, setSeries] = useState(initial?.series ?? "Custom");
  const [price, setPrice] = useState(initial?.price?.toString() ?? "");
  const [collection, setCollection] = useState(initial?.collection ?? "icons");
  const [tagsStr, setTagsStr] = useState((initial?.tags ?? []).join(", "));
  const [colorway, setColorway] = useState(initial?.colorway ?? "");
  const [color0, setColor0] = useState(initial?.colors?.[0] ?? "#888888");
  const [color1, setColor1] = useState(initial?.colors?.[1] ?? "#666666");
  const [color2, setColor2] = useState(initial?.colors?.[2] ?? "#444444");
  const [why, setWhy] = useState(initial?.why ?? "");
  const [specs, setSpecs] = useState(initial?.specs ?? "");
  const [status, setStatus] = useState(initial?.status ?? "want");
  const [img, setImg] = useState(initial?.img ?? "");

  const canSave = model.trim().length > 0 && price !== "";

  const submit = () => {
    if (!canSave) return;
    const id = isEdit ? initial.id : generateId(model, existingIds);
    const priceNum = Number(price);
    const tags = tagsStr.split(",").map((t) => t.trim()).filter(Boolean);
    onSave({
      id,
      model: model.trim(),
      nickname: nickname.trim(),
      series: series.trim() || "Custom",
      price: Number.isFinite(priceNum) ? priceNum : 0,
      collection,
      tags,
      colorway: colorway.trim(),
      colors: [color0, color1, color2],
      why: why.trim(),
      specs: specs.trim(),
      status,
      img: img.trim(),
    });
  };

  return (
    <div
      onClick={onCancel}
      style={{ position: "fixed", inset: 0, zIndex: 1100, background: "rgba(0,0,0,.8)", backdropFilter: "blur(12px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="fade"
        style={{ background: "#161618", border: "1px solid var(--border)", borderRadius: 14, maxWidth: 620, width: "100%", maxHeight: "92vh", overflow: "auto" }}
      >
        <div style={{ padding: "24px 24px 28px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
            <span style={{ fontFamily: "var(--serif)", fontSize: 28, fontStyle: "italic", color: "var(--t1)" }}>
              {isEdit ? "Edit watch" : "Add watch"}
            </span>
            <button onClick={onCancel} className="close-x" style={{ background: "none", border: "none", color: "var(--t3)", cursor: "pointer", fontSize: 22, padding: 4 }}>✕</button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
            <div>
              <label className="label">Model <span style={{ color: "var(--accent)" }}>*</span></label>
              <input className="field" value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. F-91W-1" />
            </div>
            <div>
              <label className="label">Nickname</label>
              <input className="field" value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="e.g. The Original" />
            </div>
            <div>
              <label className="label">Series</label>
              <input className="field" value={series} onChange={(e) => setSeries(e.target.value)} placeholder="Vintage, G-Shock..." />
            </div>
            <div>
              <label className="label">Price (USD) <span style={{ color: "var(--accent)" }}>*</span></label>
              <input className="field" type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="15" />
            </div>
            <div>
              <label className="label">Collection</label>
              <select className="field" value={collection} onChange={(e) => setCollection(e.target.value)}>
                {Object.entries(COLLECTIONS).map(([k, { label }]) => <option key={k} value={k}>{label}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>
                {Object.entries(STATUSES).map(([k, { label }]) => <option key={k} value={k}>{label}</option>)}
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label className="label">Tags (comma-separated)</label>
            <input className="field" value={tagsStr} onChange={(e) => setTagsStr(e.target.value)} placeholder="digital, everyday, retro" />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label className="label">Colorway</label>
            <input className="field" value={colorway} onChange={(e) => setColorway(e.target.value)} placeholder="Black resin, grey-green LCD" />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label className="label">Colors (case / dial / accent)</label>
            <div style={{ display: "flex", gap: 10 }}>
              {[[color0, setColor0], [color1, setColor1], [color2, setColor2]].map(([c, set], i) => (
                <input key={i} type="color" value={c} onChange={(e) => set(e.target.value)} style={{ width: 56, height: 44, background: "none", border: "1px solid var(--border)", borderRadius: 8, cursor: "pointer", padding: 4 }} />
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label className="label">Why is it worth owning?</label>
            <textarea className="field" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Plain-language description..." />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label className="label">Specs</label>
            <input className="field" value={specs} onChange={(e) => setSpecs(e.target.value)} placeholder="Resin · 33.2mm · 21g · WR30 · LED" />
          </div>

          <div style={{ marginBottom: 22 }}>
            <label className="label">Image URL (optional — blank falls back to swatch)</label>
            <input className="field" value={img} onChange={(e) => setImg(e.target.value)} placeholder="/watches/f91w.png or https://..." />
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <button className="sbtn" onClick={onCancel}>Cancel</button>
            <button
              className="btn-primary"
              disabled={!canSave}
              onClick={submit}
              style={!canSave ? { opacity: 0.4, cursor: "not-allowed" } : {}}
            >
              {isEdit ? "Save changes" : "Add watch"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   APP
   ───────────────────────────────────────────── */

export default function App() {
  const [tab, setTab] = useState("explore");
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("default");

  const saved = useMemo(() => loadState() || {}, []);
  const [statusMap, setStatusMap] = useState(saved.statusMap || {});
  const [editedWatches, setEditedWatches] = useState(saved.editedWatches || {});
  const [customWatches, setCustomWatches] = useState(saved.customWatches || []);
  const [deletedIds, setDeletedIds] = useState(saved.deletedIds || []);
  const [purchases, setPurchases] = useState(saved.purchases || []);

  useEffect(() => {
    saveState({ statusMap, editedWatches, customWatches, deletedIds, purchases });
  }, [statusMap, editedWatches, customWatches, deletedIds, purchases]);

  const watches = useMemo(() => (
    CATALOG
      .filter((w) => !deletedIds.includes(w.id))
      .map((w) => editedWatches[w.id] ?? w)
      .concat(customWatches)
      .map((w) => ({ ...w, status: statusMap[w.id] ?? w.status }))
  ), [editedWatches, customWatches, deletedIds, statusMap]);

  const existingIds = useMemo(() => new Set(watches.map((w) => w.id)), [watches]);

  const changeStatus = (id, status) => {
    setStatusMap((m) => ({ ...m, [id]: status }));
    if (selected?.id === id) setSelected((s) => (s ? { ...s, status } : s));
  };

  const saveWatch = (watch) => {
    const isBuiltIn = CATALOG.some((w) => w.id === watch.id);
    if (isBuiltIn) {
      setEditedWatches((ew) => ({ ...ew, [watch.id]: watch }));
    } else {
      setCustomWatches((cw) => {
        const idx = cw.findIndex((w) => w.id === watch.id);
        if (idx >= 0) {
          const next = [...cw];
          next[idx] = watch;
          return next;
        }
        return [...cw, watch];
      });
    }
    setAdding(false);
    setEditing(null);
  };

  const deleteWatch = (id) => {
    if (!window.confirm("Delete this watch? You'll need to clear site data to restore a built-in.")) return;
    const isBuiltIn = CATALOG.some((w) => w.id === id);
    if (isBuiltIn) setDeletedIds((d) => [...d, id]);
    else setCustomWatches((cw) => cw.filter((w) => w.id !== id));
    setStatusMap((m) => { const n = { ...m }; delete n[id]; return n; });
    setEditedWatches((ew) => { const n = { ...ew }; delete n[id]; return n; });
    setSelected(null);
  };

  const startEdit = (watch) => {
    setSelected(null);
    setEditing(watch);
  };

  /* Backup / restore. localStorage is the only copy of all of this, so these
     two are the difference between "cleared my browser" and "lost my collection".
     Logic lives in src/backup.js so it can be tested without a browser. */

  const downloadBackup = () => {
    const backup = buildBackup({ statusMap, editedWatches, customWatches, deletedIds, purchases });
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = backupFilename(backup.exportedAt);
    a.click();
    URL.revokeObjectURL(url); // the Blob stays in memory until this runs
  };

  const restoreBackup = async (file) => {
    const { state, error } = parseBackup(await file.text());
    if (error) { window.alert(error); return; } // refuse loudly; never half-restore

    // Restore REPLACES everything, so name both sides before committing to it.
    const ok = window.confirm(
      `Restore from ${file.name}?\n\n` +
      `This replaces what is in this browser right now.\n\n` +
      `Now:  ${describeState({ statusMap, editedWatches, customWatches, deletedIds, purchases })}\n` +
      `File: ${describeState(state)}\n\n` +
      `This cannot be undone. Back up first if you are unsure.`
    );
    if (!ok) return;

    setStatusMap(state.statusMap);
    setEditedWatches(state.editedWatches);
    setCustomWatches(state.customWatches);
    setDeletedIds(state.deletedIds);
    setPurchases(state.purchases);
    setSelected(null); // the open watch may no longer exist after a restore
  };

  const visible = useMemo(() => {
    let list = filter === "all" ? [...watches] : watches.filter((w) => w.collection === filter);
    if (statusFilter !== "all") list = list.filter((w) => w.status === statusFilter);
    if (sort === "price-low") list.sort((a, b) => a.price - b.price);
    else if (sort === "price-high") list.sort((a, b) => b.price - a.price);
    return list;
  }, [watches, filter, statusFilter, sort]);

  const counts = useMemo(() => {
    const c = { own: 0, want: 0, next: 0, gift: 0 };
    watches.forEach((w) => { if (c[w.status] !== undefined) c[w.status]++; });
    return c;
  }, [watches]);

  return (
    <div style={{ background: "var(--bg)", minHeight: "100vh", color: "var(--t1)" }}>
      <style>{css}</style>
      {/* The single font request. There used to be two — this <link> and an
          identical @import at the top of the stylesheet above — so every load
          fetched the same Google Fonts CSS twice. */}
      <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Nunito+Sans:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet" />

      <header style={{ borderBottom: "1px solid var(--border)", padding: "0 clamp(16px,4vw,36px)" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 0" }}>
            <span style={{ fontFamily: "var(--mono)", fontSize: 10, fontWeight: 600, letterSpacing: 3, color: "var(--accent)", border: "1px solid rgba(212,160,60,.3)", padding: "4px 10px", borderRadius: 4 }}>CASIO</span>
            <span style={{ fontFamily: "var(--serif)", fontSize: 22, fontStyle: "italic", color: "var(--t1)" }}>Watch Guide</span>
          </div>
          <nav style={{ display: "flex", gap: 28 }}>
            {["explore", "journal"].map((t) => (
              <button key={t} className={`tab ${tab === t ? "on" : ""}`} onClick={() => setTab(t)}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main style={{ maxWidth: 1100, margin: "0 auto", padding: "32px clamp(16px,4vw,36px) 80px" }}>
        {tab === "explore" && (
          <>
            <div className="fade" style={{ marginBottom: 32 }}>
              <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(36px,5vw,50px)", fontWeight: 400, lineHeight: 1.15, marginBottom: 10 }}>
                What to wear <span style={{ fontStyle: "italic", color: "var(--accent)" }}>next</span>
              </h1>
              <p style={{ fontFamily: "var(--sans)", fontSize: 17, fontWeight: 400, color: "var(--t3)", maxWidth: 460, lineHeight: 1.6 }}>
                Curated picks across the Casio lineup. Tap any watch to learn more or mark it for your wishlist.
              </p>
            </div>

            {/* Counters — click to filter by status */}
            <div className="fade" style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 28, paddingBottom: 22, borderBottom: "1px solid var(--border)", animationDelay: "60ms" }}>
              {[{ k: "own", l: "Own" }, { k: "next", l: "Up Next" }, { k: "want", l: "Want" }, { k: "gift", l: "Gift Ideas" }].map(({ k, l }) => {
                const active = statusFilter === k;
                const color = STATUSES[k].color;
                return (
                  <button
                    key={k}
                    onClick={() => setStatusFilter(active ? "all" : k)}
                    title={active ? "Clear filter" : `Show only ${l}`}
                    style={{
                      display: "flex", alignItems: "baseline", gap: 8,
                      background: active ? `${color}1f` : "transparent",
                      border: `1px solid ${active ? color : "transparent"}`,
                      padding: "8px 16px", borderRadius: 10,
                      cursor: "pointer", transition: "all .2s", fontFamily: "inherit",
                    }}
                  >
                    <span style={{ fontFamily: "var(--mono)", fontSize: 28, fontWeight: 600, color }}>{counts[k]}</span>
                    <span style={{ fontFamily: "var(--sans)", fontSize: 14, color: active ? "var(--t1)" : "var(--t3)" }}>{l}</span>
                  </button>
                );
              })}
              {statusFilter !== "all" && (
                <button
                  onClick={() => setStatusFilter("all")}
                  style={{
                    alignSelf: "center", background: "none", border: "none",
                    color: "var(--t3)", cursor: "pointer",
                    fontFamily: "var(--sans)", fontSize: 14, textDecoration: "underline",
                    padding: "8px 4px",
                  }}
                >
                  Clear
                </button>
              )}
            </div>

            {/* Filters + Sort */}
            <div className="fade" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 28, animationDelay: "100ms" }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button className={`chip ${filter === "all" ? "on" : ""}`} onClick={() => setFilter("all")}>All</button>
                {Object.entries(COLLECTIONS).map(([k, { label }]) => (
                  <button key={k} className={`chip ${filter === k ? "on" : ""}`} onClick={() => setFilter(k)}>{label}</button>
                ))}
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <select className="field" value={sort} onChange={(e) => setSort(e.target.value)} style={{ width: "auto", padding: "8px 14px", fontSize: 14, borderRadius: 8 }}>
                  <option value="default">Default</option>
                  <option value="price-low">Price: Low → High</option>
                  <option value="price-high">Price: High → Low</option>
                </select>
                <button
                  className="chip"
                  onClick={() => setAdding(true)}
                  style={{ color: "var(--accent)", borderColor: "rgba(212,160,60,.45)", background: "rgba(212,160,60,.08)" }}
                >
                  + Add watch
                </button>
              </div>
            </div>

            {filter !== "all" && COLLECTIONS[filter] && (
              <div className="fade" style={{ marginBottom: 24 }}>
                <h2 style={{ fontFamily: "var(--serif)", fontSize: 28, fontWeight: 400, marginBottom: 4 }}>{COLLECTIONS[filter].label}</h2>
                <p style={{ fontFamily: "var(--sans)", fontSize: 15, color: "var(--t3)" }}>{COLLECTIONS[filter].sub}</p>
              </div>
            )}

            {visible.length === 0 ? (
              <div className="fade" style={{ textAlign: "center", padding: "60px 20px", fontFamily: "var(--sans)", fontSize: 16, color: "var(--t3)" }}>
                No watches match this filter.
              </div>
            ) : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
                  {visible.map((w, i) => <WatchCard key={w.id} watch={w} onClick={setSelected} delay={120 + i * 40} />)}
                </div>
                <div style={{ fontFamily: "var(--sans)", fontSize: 14, color: "var(--t3)", textAlign: "center", marginTop: 32 }}>
                  {visible.length} {visible.length === 1 ? "watch" : "watches"}
                </div>
              </>
            )}
          </>
        )}

        {tab === "journal" && (
          <>
            <div className="fade" style={{ marginBottom: 32 }}>
              <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(36px,5vw,50px)", fontWeight: 400, lineHeight: 1.15, marginBottom: 10 }}>
                Purchase <span style={{ fontStyle: "italic", color: "var(--accent)" }}>journal</span>
              </h1>
              <p style={{ fontFamily: "var(--sans)", fontSize: 17, fontWeight: 400, color: "var(--t3)", maxWidth: 420, lineHeight: 1.6 }}>
                The when, where, and why behind every pickup.
              </p>
            </div>
            <Journal entries={purchases} onAdd={(e) => setPurchases((p) => [...p, e])} />
          </>
        )}
      </main>

      {/* Backup bar. Deliberately at the bottom and quiet — it is insurance,
          not a feature you use daily — but present on every screen. */}
      <footer style={{ borderTop: "1px solid var(--border)", padding: "24px clamp(16px,4vw,36px) 40px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
          <p style={{ fontFamily: "var(--sans)", fontSize: 14, color: "var(--t3)", maxWidth: 460, lineHeight: 1.55, margin: 0 }}>
            Everything you mark, add, or log is saved <strong style={{ color: "var(--t2)", fontWeight: 600 }}>in this browser only</strong>.
            Save a copy so clearing your browser — or moving to a new phone or laptop — doesn&rsquo;t lose it.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="chip" onClick={downloadBackup} title="Download a .json copy of your collection">
              Back up to a file
            </button>
            {/* A styled <label> wrapping a hidden file input is the standard way
                to make "choose a file" look like the app's other buttons. */}
            <label className="chip" style={{ display: "inline-block" }}>
              Restore from a file
              <input
                type="file"
                accept="application/json,.json"
                style={{ display: "none" }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) restoreBackup(file);
                  e.target.value = ""; // so picking the same file twice still fires
                }}
              />
            </label>
          </div>
        </div>
      </footer>

      {selected && (
        <WatchDetail
          watch={selected}
          onClose={() => setSelected(null)}
          onStatusChange={changeStatus}
          onEdit={startEdit}
          onDelete={deleteWatch}
        />
      )}
      {adding && (
        <WatchForm
          existingIds={existingIds}
          onSave={saveWatch}
          onCancel={() => setAdding(false)}
        />
      )}
      {editing && (
        <WatchForm
          initial={editing}
          existingIds={existingIds}
          onSave={saveWatch}
          onCancel={() => setEditing(null)}
        />
      )}
    </div>
  );
}

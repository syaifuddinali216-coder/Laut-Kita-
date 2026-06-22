import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Anchor, Waves, Fish, Droplets, Globe2, AlertTriangle, Compass,
  ChevronLeft, ChevronRight, Menu, X, Check, RotateCcw, Sparkles,
  ShieldCheck, Recycle, Sun, Ship, Microscope, TrendingUp, BookOpen
} from "lucide-react";

/* ============================================================
   DESIGN TOKENS
   Palette: deep navy depths -> sunlit shallows
   Display face: Fraunces (serif, characterful, "printed book" feel)
   Body face: Inter (clean, legible on mobile)
   Signature: background gradient deepens as you move chapter -> chapter,
   literally "diving" further into the book.
============================================================ */

const CHAPTERS = [
  { id: "cover", label: "Sampul", short: "—" },
  { id: "bab1", label: "Laut Ada di Hidupmu", short: "1" },
  { id: "bab2", label: "Mengenal Wilayah Laut", short: "2" },
  { id: "bab3", label: "Kekayaan Laut Indonesia", short: "3" },
  { id: "bab4", label: "Masa Depan Kemaritiman", short: "4" },
  { id: "bab5", label: "Laut Kita Sedang Menangis", short: "5" },
  { id: "bab6", label: "Apa yang Bisa Kita Lakukan", short: "6" },
  { id: "bab7", label: "Evaluasi Pemahaman", short: "7" },
];

// depth-based background per chapter index (0 = sunlit surface, 7 = deep trench)
const DEPTH_BG = [
  "linear-gradient(180deg, #DCEEF2 0%, #BFE0E8 100%)",
  "linear-gradient(180deg, #BFE0E8 0%, #8FC6D6 100%)",
  "linear-gradient(180deg, #8FC6D6 0%, #5FA8C4 100%)",
  "linear-gradient(180deg, #5FA8C4 0%, #3D87AE 100%)",
  "linear-gradient(180deg, #3D87AE 0%, #2A6B95 100%)",
  "linear-gradient(180deg, #2A6B95 0%, #1B4E73 100%)",
  "linear-gradient(180deg, #1B4E73 0%, #123A58 100%)",
  "linear-gradient(180deg, #123A58 0%, #0B2740 100%)",
];

const INK = "#0B2D4D";
const SAND = "#F4ECDA";
const CORAL = "#E8A33D";
const TEAL = "#2A8C82";

/* ============================================================
   PERSISTENT STORAGE HOOK
============================================================ */
function useStoredState(key, initial) {
  const [value, setValue] = useState(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await window.storage.get(key, false);
        if (!cancelled && res && res.value != null) {
          setValue(JSON.parse(res.value));
        }
      } catch (e) {
        // key not found, keep initial
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => { cancelled = true; };
  }, [key]);

  useEffect(() => {
    if (!loaded) return;
    window.storage.set(key, JSON.stringify(value), false).catch(() => {});
  }, [key, value, loaded]);

  return [value, setValue, loaded];
}

/* ============================================================
   CROSSWORD DATA (matches the printed grid, 0-indexed, 12 rows x 15 cols)
============================================================ */
const CW_ROWS = 12, CW_COLS = 15;
const CW_WORDS = [
  { num: 2, dir: "H", row: 1, col: 0, word: "PASANG", clue: "Naiknya permukaan air laut yang bisa dimanfaatkan jadi energi" },
  { num: 4, dir: "H", row: 3, col: 0, word: "TELUK", clue: "Bagian laut yang menjorok ke daratan" },
  { num: 5, dir: "H", row: 5, col: 0, word: "ARLINDO", clue: "Arus Lintas Indonesia yang mengalir dari Pasifik ke Hindia (singkatan)" },
  { num: 8, dir: "H", row: 6, col: 8, word: "SELAT", clue: "Laut sempit di antara dua pulau, contohnya Malaka dan Lombok" },
  { num: 9, dir: "H", row: 7, col: 2, word: "TERUMBU", clue: "Karang yang menjadi rumah bagi puluhan ribu spesies laut" },
  { num: 10, dir: "H", row: 8, col: 10, word: "BIRU", clue: "Warna ekonomi laut yang berkelanjutan: ekonomi ..." },
  { num: 11, dir: "H", row: 9, col: 2, word: "NELAYAN", clue: "Sebutan untuk orang yang mencari ikan di laut" },
  { num: 13, dir: "H", row: 11, col: 7, word: "MANGROVE", clue: "Ekosistem pesisir Indonesia yang terluas di dunia, 3,49 juta hektare" },
  { num: 1, dir: "V", row: 0, col: 3, word: "NATUNA", clue: "Wilayah laut Indonesia yang menjadi sengketa dengan klaim Nine-Dash Line" },
  { num: 3, dir: "V", row: 1, col: 7, word: "LAMUN", clue: "Padang tumbuhan laut yang berperan sebagai penyerap karbon biru" },
  { num: 6, dir: "V", row: 5, col: 8, word: "DJUANDA", clue: "Nama deklarasi tahun 1957 yang menyatukan seluruh perairan Indonesia" },
  { num: 7, dir: "V", row: 5, col: 11, word: "PESISIR", clue: "Wilayah peralihan antara daratan dan lautan" },
  { num: 12, dir: "V", row: 9, col: 14, word: "ZEE", clue: "Zona laut sejauh 200 mil tempat negara berhak mengelola sumber daya (singkatan)" },
];

function buildCwSolution() {
  const grid = Array.from({ length: CW_ROWS }, () => Array(CW_COLS).fill(null));
  CW_WORDS.forEach(({ row, col, dir, word }) => {
    for (let i = 0; i < word.length; i++) {
      const r = dir === "V" ? row + i : row;
      const c = dir === "H" ? col + i : col;
      grid[r][c] = word[i];
    }
  });
  return grid;
}
const CW_SOLUTION = buildCwSolution();

function buildCwNumbers() {
  const map = {};
  CW_WORDS.forEach(({ row, col, num }) => { map[`${row}-${col}`] = num; });
  return map;
}
const CW_NUMBERS = buildCwNumbers();

/* ============================================================
   SHARED UI PRIMITIVES
============================================================ */
function ChapterTag({ n, label }) {
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
      <span style={{
        fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 14,
        background: INK, color: SAND, borderRadius: 999, padding: "6px 16px",
        letterSpacing: "0.08em",
      }}>BAB {n}</span>
      <span style={{ height: 1, width: 28, background: "rgba(255,255,255,0.5)" }} />
    </div>
  );
}

function GlassCard({ children, style }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.14)",
      backdropFilter: "blur(10px)",
      border: "1px solid rgba(255,255,255,0.25)",
      borderRadius: 18,
      padding: "20px 22px",
      ...style,
    }}>{children}</div>
  );
}

function StatPill({ value, label }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.92)", borderRadius: 14, padding: "14px 18px",
      minWidth: 110, textAlign: "center", boxShadow: "0 4px 14px rgba(0,0,0,0.12)",
    }}>
      <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 22, color: INK }}>{value}</div>
      <div style={{ fontSize: 11, color: "#4a6378", marginTop: 2, lineHeight: 1.3 }}>{label}</div>
    </div>
  );
}

function SectionHeading({ children }) {
  return (
    <h3 style={{
      fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 19,
      color: SAND, margin: "30px 0 12px", display: "flex", alignItems: "center", gap: 8,
    }}>{children}</h3>
  );
}

/* ============================================================
   COVER
============================================================ */
function Cover({ goTo }) {
  return (
    <div style={{ minHeight: "100%", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: "60px 24px", textAlign: "center" }}>
      <div style={{ marginBottom: 22 }}>
        <Waves size={46} color={SAND} strokeWidth={1.5} />
      </div>
      <p style={{ fontFamily: "Inter, sans-serif", fontSize: 13, letterSpacing: "0.3em", color: "rgba(244,236,218,0.75)", marginBottom: 18, textTransform: "uppercase" }}>
        Buku Saku Geografi Maritim
      </p>
      <h1 style={{
        fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: "clamp(36px, 8vw, 64px)",
        color: SAND, lineHeight: 1.08, margin: 0, maxWidth: 680,
      }}>
        Laut Kita,<br /><span style={{ fontStyle: "italic", color: CORAL }}>Masa Depan</span> Kita
      </h1>
      <p style={{ fontFamily: "Inter, sans-serif", color: "rgba(244,236,218,0.85)", maxWidth: 480, marginTop: 22, fontSize: 15, lineHeight: 1.6 }}>
        Edisi interaktif untuk siswa SMA kelas XI. Jelajahi tujuh bab, isi teka-teki silang,
        dan ikuti misi nyata menjaga laut Indonesia.
      </p>
      <button onClick={() => goTo(1)} style={{
        marginTop: 36, background: CORAL, color: INK, border: "none",
        borderRadius: 999, padding: "14px 32px", fontFamily: "Inter, sans-serif",
        fontWeight: 700, fontSize: 15, cursor: "pointer", display: "flex", alignItems: "center", gap: 8,
        boxShadow: "0 8px 24px rgba(232,163,61,0.35)",
      }}>
        Mulai Membaca <ChevronRight size={18} />
      </button>
      <div style={{ display: "flex", gap: 28, marginTop: 56, flexWrap: "wrap", justifyContent: "center" }}>
        <StatPill value="17.504" label="Pulau di Indonesia" />
        <StatPill value="6,4 jt km²" label="Luas wilayah laut" />
        <StatPill value="3 : 1" label="Rasio laut : daratan" />
      </div>
    </div>
  );
}

/* ============================================================
   BAB 1
============================================================ */
const BAB1_FACTS = [
  { icon: Fish, title: "Ikan di Meja Makanmu", body: "Lebih dari 60% kebutuhan protein hewani masyarakat Indonesia dipenuhi dari ikan laut." },
  { icon: Droplets, title: "Garam di Dapurmu", body: "Garam dibuat dari air laut yang diuapkan, namun pengelolaannya di Indonesia belum optimal." },
  { icon: Sun, title: "Energi yang Kamu Pakai", body: "Sekitar 40% minyak dan gas Indonesia dihasilkan dari pengeboran lepas pantai." },
  { icon: Globe2, title: "Iklim yang Kamu Rasakan", body: "Laut menyerap 93% panas berlebih di bumi dan menghasilkan 50% oksigen yang kita hirup." },
  { icon: Ship, title: "Sarana Penghubung", body: "Transportasi laut menghubungkan antarpulau, memudahkan distribusi makanan dan barang." },
  { icon: Waves, title: "Liburanmu di Pantai", body: "Destinasi bahari seperti Raja Ampat, Bunaken, Komodo, dan Wakatobi menarik jutaan wisatawan." },
];

function Bab1() {
  return (
    <ChapterShell n={1} title="Laut ada di hidupmu">
      <GlassCard style={{ marginBottom: 28 }}>
        <p style={{ margin: 0, fontFamily: "Inter, sans-serif", fontSize: 15, lineHeight: 1.7, color: SAND }}>
          Tanpa kita sadari, laut selalu menjadi bagian dari kehidupan sehari-hari kita.
          Laut bukan hanya hamparan air yang luas, tetapi juga sumber kehidupan yang
          sangat penting dan dekat dengan manusia.
        </p>
      </GlassCard>

      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 8 }}>
        <StatPill value="17.504" label="Pulau di Indonesia" />
        <StatPill value="5,8 jt km²" label="Luas laut" />
        <StatPill value="3 : 1" label="Rasio laut : daratan" />
      </div>

      <SectionHeading><Anchor size={18} /> Laut dalam keseharianmu</SectionHeading>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
        {BAB1_FACTS.map((f, i) => (
          <div key={i} style={{
            background: "rgba(255,255,255,0.10)", border: "1px solid rgba(255,255,255,0.2)",
            borderRadius: 14, padding: "16px 18px",
          }}>
            <f.icon size={20} color={CORAL} style={{ marginBottom: 8 }} />
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14, color: SAND, marginBottom: 4 }}>{f.title}</div>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "rgba(244,236,218,0.85)", lineHeight: 1.5 }}>{f.body}</div>
          </div>
        ))}
      </div>
    </ChapterShell>
  );
}

/* ============================================================
   BAB 2
============================================================ */
const BAB2_ZONES = [
  { title: "Laut Teritorial", body: "Wilayah laut selebar 12 mil laut diukur dari garis dasar kepulauan ke arah laut. Negara memiliki kedaulatan penuh, namun kapal asing tetap punya hak lintas damai." },
  { title: "Zona Tambahan", body: "Wilayah laut selebar 12 mil di luar laut teritorial (total 24 mil dari garis dasar). Negara berwenang mencegah pelanggaran keimigrasian, bea cukai, fiskal, dan karantina." },
  { title: "Landas Kontinen", body: "Dasar laut dan tanah di bawahnya yang merupakan kelanjutan alami daratan, bisa mencapai hingga 350 mil laut sesuai ketentuan UNCLOS 1982." },
  { title: "Perairan Kepulauan", body: "Wilayah perairan di antara pulau-pulau dalam negara kepulauan, juga disebut perairan nusantara, merupakan bagian penuh dari kedaulatan negara." },
  { title: "Perairan Pedalaman", body: "Wilayah perairan yang dibatasi garis penutup teluk, muara, pelabuhan, dan lekukan pantai, dengan panjang hingga 100-125 mil laut." },
  { title: "Zona Ekonomi Eksklusif (ZEE)", body: "Wilayah laut sejauh 200 mil dari garis dasar laut teritorial. Negara berhak eksplorasi, eksploitasi, konservasi, dan pengelolaan sumber daya." },
];

function Bab2() {
  const [active, setActive] = useState(0);
  return (
    <ChapterShell n={2} title="Mengenal Wilayah Laut Indonesia">
      <GlassCard style={{ marginBottom: 28 }}>
        <p style={{ margin: 0, fontFamily: "Inter, sans-serif", fontSize: 15, lineHeight: 1.7, color: SAND }}>
          Berdasarkan UNCLOS 1982, yang diratifikasi Indonesia melalui UU No. 17 Tahun 1985,
          wilayah perairan Indonesia dibagi menjadi enam jenis. Sentuh setiap kartu untuk membaca penjelasannya.
        </p>
      </GlassCard>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginBottom: 18 }}>
        {BAB2_ZONES.map((z, i) => (
          <button key={i} onClick={() => setActive(i)} style={{
            cursor: "pointer", textAlign: "left", border: "none",
            background: active === i ? CORAL : "rgba(255,255,255,0.12)",
            color: active === i ? INK : SAND,
            borderRadius: 12, padding: "12px 14px", fontFamily: "Inter, sans-serif",
            fontWeight: 700, fontSize: 13, transition: "all 0.2s",
          }}>
            {z.title}
          </button>
        ))}
      </div>

      <GlassCard>
        <h4 style={{ fontFamily: "'Fraunces', serif", color: CORAL, margin: "0 0 8px", fontSize: 18 }}>{BAB2_ZONES[active].title}</h4>
        <p style={{ margin: 0, fontFamily: "Inter, sans-serif", fontSize: 14, lineHeight: 1.7, color: SAND }}>{BAB2_ZONES[active].body}</p>
      </GlassCard>

      <SectionHeading><Compass size={18} /> Klasifikasi berdasarkan kedalaman</SectionHeading>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
        {[
          { t: "Zona Litoral", d: "0 meter — tergenang saat pasang, kering saat surut" },
          { t: "Zona Neritik", d: "0–200 meter — masih dapat sinar matahari, kaya ikan" },
          { t: "Zona Bathyal", d: "200–1.000 meter — cahaya mulai berkurang" },
          { t: "Zona Abyssal", d: "lebih dari 1.000 meter — gelap, hewan bercahaya sendiri" },
        ].map((z, i) => (
          <div key={i} style={{ background: "rgba(255,255,255,0.10)", borderRadius: 12, padding: "14px 16px", border: "1px solid rgba(255,255,255,0.18)" }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, color: CORAL }}>{z.t}</div>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12.5, color: "rgba(244,236,218,0.85)", marginTop: 4, lineHeight: 1.5 }}>{z.d}</div>
          </div>
        ))}
      </div>
    </ChapterShell>
  );
}

/* ============================================================
   BAB 3
============================================================ */
function Bab3() {
  return (
    <ChapterShell n={3} title="Kekayaan Laut Indonesia">
      <GlassCard style={{ marginBottom: 28 }}>
        <p style={{ margin: 0, fontFamily: "Inter, sans-serif", fontSize: 15, lineHeight: 1.7, color: SAND }}>
          Laut Indonesia dapat diibaratkan seperti "brankas raksasa" yang menyimpan kekayaan
          alam luar biasa — mulai dari ikan, minyak dan gas, hingga ekosistem pesisir penting bagi dunia.
        </p>
      </GlassCard>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginBottom: 28 }}>
        <StatPill value="12,5 jt ton/thn" label="Potensi tangkap ikan" />
        <StatPill value="288 GW" label="Potensi energi laut" />
        <StatPill value="2,53 jt ha" label="Luas terumbu karang" />
        <StatPill value="3,49 jt ha" label="Mangrove terluas di dunia" />
      </div>

      <SectionHeading><TrendingUp size={18} /> 4 sektor kekayaan laut</SectionHeading>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
        {[
          { t: "Keanekaragaman Hayati Laut", d: "Sekitar 3.000 spesies ikan, 600 spesies rumput laut, dan 600 jenis biota terumbu karang. Indonesia adalah pusat Coral Triangle dunia." },
          { t: "Ekosistem Pesisir", d: "Mangrove seluas 3,49 juta hektare dan padang lamun seluas 2.935 km², mendukung ekowisata, konservasi, dan budidaya perikanan." },
          { t: "Energi Laut Terbarukan", d: "Potensi 288 GW mencakup arus pasang surut, gelombang laut, dan angin lepas pantai di selat-selat seperti Riau, Sunda, dan Lombok." },
          { t: "Sumber Daya Non-hayati", d: "Minyak, gas bumi, logam dasar, serta peluang besar di bidang kabel bawah laut, bioteknologi, dan biofarmakologi laut." },
        ].map((s, i) => (
          <GlassCard key={i}>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14, color: CORAL, marginBottom: 6 }}>{s.t}</div>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "rgba(244,236,218,0.88)", lineHeight: 1.6 }}>{s.d}</div>
          </GlassCard>
        ))}
      </div>
    </ChapterShell>
  );
}

/* ============================================================
   BAB 4
============================================================ */
function Bab4() {
  return (
    <ChapterShell n={4} title="Masa Depan Kemaritiman Indonesia">
      <GlassCard style={{ marginBottom: 24 }}>
        <p style={{ margin: 0, fontFamily: "Inter, sans-serif", fontSize: 15, lineHeight: 1.7, color: SAND }}>
          Pemanfaatan laut perlu dilakukan secara bijak agar memberi manfaat ekonomi
          sekaligus menjaga kelestarian lingkungan — inilah konsep <em>Blue Economy</em>.
        </p>
      </GlassCard>

      <SectionHeading><Recycle size={18} /> 5 prinsip Blue Economy</SectionHeading>
      <div style={{ display: "grid", gap: 10, marginBottom: 28 }}>
        {[
          ["Efisiensi Sumber Daya", "Pemanfaatan optimal tanpa eksploitasi berlebih."],
          ["Meminimalkan Limbah", "Mendorong inovasi daur ulang dalam aktivitas perikanan."],
          ["Nilai Tambah Ganda", "Produktivitas tinggi yang menyerap banyak tenaga kerja."],
          ["Keterlibatan Masyarakat", "Pembangunan kelautan yang berkeadilan bagi pesisir."],
          ["Inovasi dan Adaptasi", "Teknologi untuk beradaptasi pada perubahan lingkungan."],
        ].map(([t, d], i) => (
          <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start", background: "rgba(255,255,255,0.10)", borderRadius: 12, padding: "12px 16px" }}>
            <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, color: CORAL, fontSize: 14 }}>{String(i + 1).padStart(2, "0")}</div>
            <div>
              <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13.5, color: SAND }}>{t}</div>
              <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12.5, color: "rgba(244,236,218,0.8)", marginTop: 2 }}>{d}</div>
            </div>
          </div>
        ))}
      </div>

      <SectionHeading><Microscope size={18} /> Teknologi kelautan masa kini</SectionHeading>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
        {[
          ["Satelit & AIS", "Melacak posisi kapal real-time untuk keselamatan pelayaran."],
          ["Drone & Penginderaan Jauh", "Memetakan dan memantau kondisi laut."],
          ["Robot Bawah Laut (ROV)", "Menjelajahi wilayah laut yang sulit dijangkau manusia."],
          ["Perikanan Berbasis Teknologi", "Sensor dan data satelit membantu nelayan lebih efisien."],
        ].map(([t, d], i) => (
          <GlassCard key={i}>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14, color: CORAL, marginBottom: 6 }}>{t}</div>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "rgba(244,236,218,0.88)", lineHeight: 1.6 }}>{d}</div>
          </GlassCard>
        ))}
      </div>

      <SectionHeading><Compass size={18} /> Profesi maritim masa depan</SectionHeading>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {["Peneliti & Ilmuwan Kelautan", "Oseanografer", "Ahli Teknik Maritim", "Ahli Kelautan & Perikanan", "Ahli Perkapalan", "Kewirausahaan Maritim"].map((p, i) => (
          <span key={i} style={{
            background: "rgba(232,163,61,0.18)", border: "1px solid rgba(232,163,61,0.4)",
            color: CORAL, borderRadius: 999, padding: "8px 16px", fontFamily: "Inter, sans-serif",
            fontSize: 12.5, fontWeight: 600,
          }}>{p}</span>
        ))}
      </div>
    </ChapterShell>
  );
}

/* ============================================================
   BAB 5
============================================================ */
function Bab5() {
  return (
    <ChapterShell n={5} title="Laut Kita Sedang Menangis">
      <GlassCard style={{ marginBottom: 24 }}>
        <p style={{ margin: 0, fontFamily: "Inter, sans-serif", fontSize: 15, lineHeight: 1.7, color: SAND }}>
          Indonesia memiliki salah satu wilayah laut terkaya di dunia. Namun aktivitas manusia
          dan perubahan lingkungan membuat kondisi laut menghadapi ancaman yang semakin serius.
        </p>
      </GlassCard>

      <SectionHeading><AlertTriangle size={18} color={CORAL} /> Ancaman yang dihadapi</SectionHeading>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginBottom: 28 }}>
        {[
          ["Pencemaran Sampah Plastik", "Sebagian besar berasal dari aktivitas manusia di daratan, terbawa sungai hingga ke laut."],
          ["Illegal Fishing & Overfishing", "Penangkapan ilegal dan berlebihan mengancam keberlanjutan sumber daya perikanan."],
          ["Kerusakan Mangrove & Lamun", "Alih fungsi lahan mengurangi luas ekosistem penyangga pesisir."],
          ["Kerusakan Terumbu Karang", "Akibat alat tangkap destruktif, jangkar kapal, dan suhu laut yang meningkat."],
        ].map(([t, d], i) => (
          <div key={i} style={{ background: "rgba(11,39,64,0.35)", border: "1px solid rgba(232,163,61,0.3)", borderRadius: 14, padding: "16px 18px" }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13.5, color: CORAL, marginBottom: 6 }}>{t}</div>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "rgba(244,236,218,0.85)", lineHeight: 1.6 }}>{d}</div>
          </div>
        ))}
      </div>

      <SectionHeading>Kasus nyata di Indonesia</SectionHeading>
      <div style={{ display: "grid", gap: 10, marginBottom: 28 }}>
        {[
          ["Laut Natuna Utara", "Kawasan strategis yang menghadapi aktivitas kapal asing melakukan penangkapan ikan secara ilegal."],
          ["Raja Ampat & Wakatobi", "Peningkatan suhu laut menyebabkan coral bleaching pada kawasan terumbu karang."],
          ["Teluk Jakarta", "Menerima kiriman sampah dari sungai-sungai Jabodetabek, terutama saat musim hujan."],
        ].map(([t, d], i) => (
          <div key={i} style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
            <div style={{ minWidth: 130, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, color: SAND }}>{t}</div>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "rgba(244,236,218,0.8)", lineHeight: 1.6 }}>{d}</div>
          </div>
        ))}
      </div>

      <GlassCard style={{ background: "rgba(232,163,61,0.12)", border: "1px solid rgba(232,163,61,0.35)" }}>
        <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, color: CORAL, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.05em" }}>Renungkan</div>
        <p style={{ margin: 0, fontFamily: "'Fraunces', serif", fontStyle: "italic", fontSize: 16, color: SAND, lineHeight: 1.6 }}>
          Jika laut menyediakan makanan, energi, dan berbagai kebutuhan hidup manusia,
          apa yang akan terjadi jika laut terus mengalami kerusakan?
        </p>
      </GlassCard>
    </ChapterShell>
  );
}

/* ============================================================
   BAB 6
============================================================ */
function Bab6() {
  return (
    <ChapterShell n={6} title="Apa yang Bisa Kita Lakukan?">
      <SectionHeading><ShieldCheck size={18} /> Langkah nyata sehari-hari</SectionHeading>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginBottom: 28 }}>
        {[
          ["Lindungi Hewan Laut", "Jangan menangkap atau membeli hewan laut yang dilindungi. Pilih hasil laut dari sumber bertanggung jawab."],
          ["Hemat Energi", "Matikan lampu dan alat elektronik saat tidak digunakan untuk mengurangi dampak terhadap lingkungan."],
          ["Kurangi Plastik Sekali Pakai", "Bawa tumbler dan tas kain sendiri, tolak kantong plastik saat berbelanja."],
          ["Dukung Produk Lokal Berkelanjutan", "Pilih hasil laut dan garam dari nelayan dan petambak lokal yang ramah lingkungan."],
        ].map(([t, d], i) => (
          <GlassCard key={i}>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14, color: CORAL, marginBottom: 6 }}>{t}</div>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "rgba(244,236,218,0.88)", lineHeight: 1.6 }}>{d}</div>
          </GlassCard>
        ))}
      </div>

      <SectionHeading>Mengapa laut Indonesia harus dijaga?</SectionHeading>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 28 }}>
        {["Habitat berbagai biota laut", "Sumber pangan masyarakat", "Jalan transportasi & perdagangan", "Pendukung kehidupan masyarakat pesisir"].map((p, i) => (
          <span key={i} style={{
            background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.25)",
            color: SAND, borderRadius: 999, padding: "8px 16px", fontFamily: "Inter, sans-serif", fontSize: 12.5,
          }}>{p}</span>
        ))}
      </div>

      <GlassCard style={{ background: "rgba(232,163,61,0.12)", border: "1px solid rgba(232,163,61,0.35)" }}>
        <p style={{ margin: 0, fontFamily: "'Fraunces', serif", fontStyle: "italic", fontSize: 17, color: SAND, lineHeight: 1.6 }}>
          "Generasi yang tidak mengenal lautnya adalah generasi yang mudah kehilangan lautnya."
        </p>
        <p style={{ margin: "10px 0 0", fontFamily: "Inter, sans-serif", fontSize: 13, color: "rgba(244,236,218,0.8)" }}>
          Literasi kelautan bukan tentang pengetahuan saja, tetapi bentuk kecintaan dan tanggung jawab terhadap laut Indonesia.
        </p>
      </GlassCard>
    </ChapterShell>
  );
}

/* ============================================================
   BAB 7 — INTERACTIVE EVALUATION
============================================================ */
function Crossword({ answers, setAnswers }) {
  const inputRefs = useRef({});
  const [checked, setChecked] = useState(false);

  const handleChange = (r, c, val) => {
    const ch = val.slice(-1).toUpperCase().replace(/[^A-Z]/g, "");
    setAnswers((prev) => ({ ...prev, [`${r}-${c}`]: ch }));
    if (ch) {
      // move to next cell in same word direction if possible
      const nextH = inputRefs.current[`${r}-${c + 1}`];
      const nextV = inputRefs.current[`${r + 1}-${c}`];
      if (nextH && CW_SOLUTION[r][c + 1]) nextH.focus();
      else if (nextV && CW_SOLUTION[r + 1] && CW_SOLUTION[r + 1][c]) nextV.focus();
    }
  };

  const totalCells = CW_SOLUTION.flat().filter(Boolean).length;
  const filledCorrect = CW_WORDS.reduce((acc, w) => {
    let count = 0;
    for (let i = 0; i < w.word.length; i++) {
      const r = w.dir === "V" ? w.row + i : w.row;
      const c = w.dir === "H" ? w.col + i : w.col;
      if ((answers[`${r}-${c}`] || "") === w.word[i]) count++;
    }
    return acc + count;
  }, 0);
  const progress = Math.round((filledCorrect / totalCells) * 100);

  return (
    <GlassCard style={{ marginBottom: 28 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
        <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, color: SAND, fontSize: 13 }}>
          Progres: {progress}% benar
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setChecked(true)} style={smallBtnStyle(CORAL, INK)}>
            <Check size={14} /> Periksa
          </button>
          <button onClick={() => { setAnswers({}); setChecked(false); }} style={smallBtnStyle("rgba(255,255,255,0.15)", SAND)}>
            <RotateCcw size={14} /> Ulangi
          </button>
        </div>
      </div>

      <div style={{ width: "100%", overflowX: "auto", paddingBottom: 8 }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: `repeat(${CW_COLS}, minmax(26px, 34px))`,
          gridTemplateRows: `repeat(${CW_ROWS}, minmax(26px, 34px))`,
          gap: 2, width: "fit-content", margin: "0 auto",
        }}>
          {Array.from({ length: CW_ROWS }).map((_, r) =>
            Array.from({ length: CW_COLS }).map((_, c) => {
              const solChar = CW_SOLUTION[r][c];
              if (!solChar) return <div key={`${r}-${c}`} />;
              const key = `${r}-${c}`;
              const num = CW_NUMBERS[key];
              const val = answers[key] || "";
              const isCorrect = checked && val === solChar;
              const isWrong = checked && val && val !== solChar;
              return (
                <div key={key} style={{ position: "relative" }}>
                  {num && (
                    <span style={{ position: "absolute", top: 1, left: 2, fontSize: 8, color: INK, fontWeight: 700, zIndex: 1, pointerEvents: "none" }}>{num}</span>
                  )}
                  <input
                    ref={(el) => (inputRefs.current[key] = el)}
                    value={val}
                    maxLength={1}
                    onChange={(e) => handleChange(r, c, e.target.value)}
                    style={{
                      width: "100%", height: "100%", textAlign: "center", textTransform: "uppercase",
                      fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14,
                      border: `1.5px solid ${isWrong ? "#D9534F" : isCorrect ? TEAL : "#0B2D4D"}`,
                      borderRadius: 4,
                      background: isCorrect ? "rgba(42,140,130,0.25)" : isWrong ? "rgba(217,83,79,0.18)" : "rgba(255,255,255,0.92)",
                      color: INK, outline: "none",
                    }}
                  />
                </div>
              );
            })
          )}
        </div>
      </div>
      {progress === 100 && (
        <div style={{ marginTop: 14, textAlign: "center", color: TEAL, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <Sparkles size={16} /> Semua jawaban benar — kerja bagus!
        </div>
      )}
    </GlassCard>
  );
}

function smallBtnStyle(bg, color) {
  return {
    background: bg, color, border: "none", borderRadius: 999, padding: "8px 14px",
    fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, cursor: "pointer",
    display: "flex", alignItems: "center", gap: 6,
  };
}

function CluesList() {
  const [tab, setTab] = useState("H");
  const filtered = CW_WORDS.filter((w) => w.dir === tab).sort((a, b) => a.num - b.num);
  return (
    <GlassCard style={{ marginBottom: 28 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {[["H", "Mendatar"], ["V", "Menurun"]].map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} style={{
            ...smallBtnStyle(tab === k ? CORAL : "rgba(255,255,255,0.12)", tab === k ? INK : SAND),
            padding: "8px 18px",
          }}>{label}</button>
        ))}
      </div>
      <div style={{ display: "grid", gap: 10 }}>
        {filtered.map((w) => (
          <div key={w.num} style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "rgba(244,236,218,0.9)", lineHeight: 1.5 }}>
            <strong style={{ color: CORAL }}>{w.num}.</strong> {w.clue} <span style={{ opacity: 0.6 }}>({w.word.length} huruf)</span>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

const MISI_LIST = [
  "Bawa botol minum dan tumbler sendiri",
  "Tolak kantong plastik, gunakan tas kain",
  "Hindari sedotan plastik sekali pakai",
  "Bawa bekal pakai wadah yang bisa dipakai ulang",
  "Pilih jajanan tanpa kemasan plastik berlebih",
  "Catat setiap kali berhasil menolak plastik",
  "Hitung total plastik yang berhasil dihindari",
];

function MissionTracker({ progress, setProgress }) {
  const completedDays = Object.values(progress).filter(Boolean).length;
  const pct = Math.round((completedDays / 7) * 100);
  return (
    <GlassCard style={{ marginBottom: 28 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
        <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, color: SAND, fontSize: 13 }}>
          {completedDays} dari 7 hari selesai
        </div>
        <div style={{ width: 160, height: 8, background: "rgba(255,255,255,0.2)", borderRadius: 999, overflow: "hidden" }}>
          <div style={{ width: `${pct}%`, height: "100%", background: CORAL, transition: "width 0.3s" }} />
        </div>
      </div>
      <div style={{ display: "grid", gap: 10 }}>
        {MISI_LIST.map((m, i) => {
          const day = i + 1;
          const done = !!progress[day];
          return (
            <label key={day} style={{
              display: "flex", alignItems: "center", gap: 12, cursor: "pointer",
              background: done ? "rgba(42,140,130,0.18)" : "rgba(255,255,255,0.08)",
              border: `1px solid ${done ? "rgba(42,140,130,0.5)" : "rgba(255,255,255,0.15)"}`,
              borderRadius: 12, padding: "12px 16px", transition: "all 0.2s",
            }}>
              <input
                type="checkbox"
                checked={done}
                onChange={() => setProgress((p) => ({ ...p, [day]: !p[day] }))}
                style={{ width: 18, height: 18, accentColor: TEAL, flexShrink: 0 }}
              />
              <div>
                <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: CORAL }}>Hari {day}</div>
                <div style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: SAND, textDecoration: done ? "line-through" : "none", opacity: done ? 0.7 : 1 }}>{m}</div>
              </div>
            </label>
          );
        })}
      </div>
      {completedDays === 7 && (
        <div style={{ marginTop: 14, textAlign: "center", color: TEAL, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <Sparkles size={16} /> Misi 7 hari selesai — kamu sudah membuat perbedaan!
        </div>
      )}
    </GlassCard>
  );
}

function Bab7({ cwAnswers, setCwAnswers, missionProgress, setMissionProgress }) {
  return (
    <ChapterShell n={7} title="Evaluasi Pemahaman">
      <GlassCard style={{ marginBottom: 28 }}>
        <p style={{ margin: 0, fontFamily: "Inter, sans-serif", fontSize: 15, lineHeight: 1.7, color: SAND }}>
          Sejauh mana kamu memahami laut Indonesia? Isi teka-teki silang dan jalankan misi
          7 hari berikut. Jawabanmu tersimpan otomatis.
        </p>
      </GlassCard>

      <SectionHeading><BookOpen size={18} /> Teka-teki silang kemaritiman</SectionHeading>
      <Crossword answers={cwAnswers} setAnswers={setCwAnswers} />
      <CluesList />

      <SectionHeading><Sparkles size={18} /> Mitos atau Fakta?</SectionHeading>
      <p style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "rgba(244,236,218,0.8)", marginTop: -6, marginBottom: 16, lineHeight: 1.6 }}>
        Uji pemahamanmu! Pilih MITOS atau FAKTA untuk setiap pernyataan berikut.
      </p>
      <MitosFakta />

      <SectionHeading><Recycle size={18} /> Misi 7 hari tanpa plastik sekali pakai</SectionHeading>
      <p style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "rgba(244,236,218,0.8)", marginTop: -6, marginBottom: 16, lineHeight: 1.6 }}>
        Setiap tahun, 620.000 ton sampah plastik dari Indonesia berakhir di laut.
        Centang setiap misi yang berhasil kamu jalankan.
      </p>
      <MissionTracker progress={missionProgress} setProgress={setMissionProgress} />

      <GlassCard>
        <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, color: CORAL, marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.05em" }}>
          Aktivitas lanjutan (offline)
        </div>
        <div style={{ display: "grid", gap: 8, fontFamily: "Inter, sans-serif", fontSize: 13, color: "rgba(244,236,218,0.88)", lineHeight: 1.6 }}>
          <div>• <strong style={{ color: SAND }}>Peta konsep</strong> — gambarkan peran laut dalam kehidupanmu sehari-hari di kertas.</div>
          <div>• <strong style={{ color: SAND }}>Diskusi kelompok</strong> — bahas kontribusi yang sudah kalian lakukan untuk menjaga laut.</div>
          <div>• <strong style={{ color: SAND }}>Proyek kampanye</strong> — buat ajakan peduli maritim di media sosial komunitasmu.</div>
        </div>
      </GlassCard>
    </ChapterShell>
  );
}

/* ============================================================
   MITOS ATAU FAKTA GAME
============================================================ */
const MITOS_FAKTA_DATA = [
  { id: 1, pernyataan: "Indonesia memiliki garis pantai terpanjang di dunia.", jawaban: "mitos", penjelasan: "Garis pantai Indonesia ±81.000 km adalah terpanjang kedua di dunia, setelah Kanada (±202.000 km)." },
  { id: 2, pernyataan: "Lebih dari 60% protein hewani masyarakat Indonesia berasal dari laut.", jawaban: "fakta", penjelasan: "Ikan laut — tuna, udang, cumi — menjadi sumber protein hewani utama bagi mayoritas masyarakat Indonesia." },
  { id: 3, pernyataan: "Nine-Dash Line China diakui oleh hukum internasional.", jawaban: "mitos", penjelasan: "Klaim ini tidak diakui hukum internasional dan ditolak Mahkamah Arbitrase Internasional pada 2016." },
  { id: 4, pernyataan: "Laut menghasilkan sekitar 50% oksigen yang kita hirup setiap hari.", jawaban: "fakta", penjelasan: "Fitoplankton dan alga laut menghasilkan sekitar 50% oksigen di atmosfer bumi." },
  { id: 5, pernyataan: "Indonesia adalah penyumbang sampah plastik laut terbesar di dunia.", jawaban: "mitos", penjelasan: "Indonesia adalah terbesar kedua, bukan pertama. Posisi pertama ditempati China. Indonesia menyumbang ±620.000 ton/tahun." },
  { id: 6, pernyataan: "Deklarasi Djuanda membuat Indonesia diakui sebagai negara kepulauan oleh dunia.", jawaban: "fakta", penjelasan: "Deklarasi Djuanda 13 Desember 1957 menyatukan perairan antarpulau. Pengakuan resmi diperoleh lewat UNCLOS 1982." },
  { id: 7, pernyataan: "ZEE memberi hak kepada negara lain untuk menangkap ikan di dalamnya.", jawaban: "mitos", penjelasan: "ZEE 200 mil memberikan Indonesia hak eksklusif mengelola SDA. Negara lain boleh berlayar melintas, tidak boleh mengeksploitasi." },
  { id: 8, pernyataan: "Indonesia memiliki 75% spesies karang dunia.", jawaban: "fakta", penjelasan: "Indonesia adalah jantung Coral Triangle. Sekitar 75% spesies karang yang dikenal dunia ada di perairan Indonesia." },
  { id: 9, pernyataan: "Plastik di laut terurai dalam waktu kurang dari 10 tahun.", jawaban: "mitos", penjelasan: "Plastik butuh 400–1.000 tahun untuk terurai. Sebelum itu, plastik hancur jadi mikroplastik yang masuk rantai makanan." },
  { id: 10, pernyataan: "Potensi blue economy Indonesia sudah dimanfaatkan lebih dari 70%.", jawaban: "mitos", penjelasan: "Potensi blue economy Indonesia US$ 1.338 triliun/tahun, namun baru sekitar 30% yang terealisasi." },
];

function MitosFakta() {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [finished, setFinished] = useState(false);

  const handleAnswer = (id: number, choice: string) => {
    if (revealed[id]) return;
    setAnswers(prev => ({ ...prev, [id]: choice }));
    setRevealed(prev => ({ ...prev, [id]: true }));
  };

  const score = MITOS_FAKTA_DATA.filter(q => answers[q.id] === q.jawaban).length;
  const total = MITOS_FAKTA_DATA.length;
  const allAnswered = Object.keys(revealed).length === total;

  const reset = () => { setAnswers({}); setRevealed({}); setFinished(false); };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 28 }}>
      {MITOS_FAKTA_DATA.map((q) => {
        const chosen = answers[q.id];
        const isRevealed = revealed[q.id];
        const isCorrect = chosen === q.jawaban;
        return (
          <div key={q.id} style={{
            background: isRevealed
              ? isCorrect ? "rgba(42,140,130,0.25)" : "rgba(220,80,60,0.22)"
              : "rgba(255,255,255,0.10)",
            border: `1px solid ${isRevealed ? (isCorrect ? "rgba(42,140,130,0.6)" : "rgba(220,80,60,0.5)") : "rgba(255,255,255,0.2)"}`,
            borderRadius: 16,
            padding: "16px 18px",
            transition: "all 0.3s ease",
          }}>
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 12 }}>
              <span style={{
                minWidth: 24, height: 24, borderRadius: "50%",
                background: "rgba(255,255,255,0.15)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: SAND,
              }}>{q.id}</span>
              <p style={{ margin: 0, fontFamily: "Inter, sans-serif", fontSize: 14, color: SAND, lineHeight: 1.5 }}>
                {q.pernyataan}
              </p>
            </div>
            {!isRevealed ? (
              <div style={{ display: "flex", gap: 10 }}>
                {["fakta", "mitos"].map(opt => (
                  <button key={opt} onClick={() => handleAnswer(q.id, opt)} style={{
                    flex: 1, padding: "10px 0",
                    background: opt === "fakta" ? "rgba(42,140,130,0.3)" : "rgba(220,80,60,0.3)",
                    border: `1.5px solid ${opt === "fakta" ? TEAL : "#DC503C"}`,
                    borderRadius: 10, color: SAND, fontFamily: "Inter, sans-serif",
                    fontWeight: 700, fontSize: 13, cursor: "pointer", textTransform: "uppercase", letterSpacing: "0.06em",
                  }}>
                    {opt === "fakta" ? "✅ Fakta" : "❌ Mitos"}
                  </button>
                ))}
              </div>
            ) : (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <span style={{
                    fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12,
                    color: isCorrect ? "#6EE7B7" : "#FCA5A5",
                    textTransform: "uppercase", letterSpacing: "0.06em",
                  }}>
                    {isCorrect ? "✅ Benar!" : "❌ Salah!"} — Jawaban: {q.jawaban.toUpperCase()}
                  </span>
                </div>
                <p style={{ margin: 0, fontFamily: "Inter, sans-serif", fontSize: 13, color: "rgba(244,236,218,0.85)", lineHeight: 1.55 }}>
                  {q.penjelasan}
                </p>
              </div>
            )}
          </div>
        );
      })}

      {allAnswered && (
        <div style={{
          background: "rgba(232,163,61,0.18)", border: `1.5px solid ${CORAL}`,
          borderRadius: 18, padding: "22px 20px", textAlign: "center",
        }}>
          <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 32, color: CORAL, marginBottom: 6 }}>
            {score}/{total}
          </div>
          <div style={{ fontFamily: "Inter, sans-serif", fontSize: 14, color: SAND, marginBottom: 4 }}>
            {score >= 9 ? "🏆 Luar biasa! Kamu benar-benar paham laut Indonesia!" :
             score >= 7 ? "🌊 Bagus! Pengetahuanmu tentang laut sudah baik." :
             score >= 5 ? "📖 Lumayan! Yuk baca ulang bab-babnya lagi." :
             "💪 Jangan menyerah! Coba lagi setelah baca ulang ya."}
          </div>
          <button onClick={reset} style={{
            marginTop: 14, background: CORAL, color: INK, border: "none",
            borderRadius: 999, padding: "10px 24px", fontFamily: "Inter, sans-serif",
            fontWeight: 700, fontSize: 13, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6,
          }}>
            <RotateCcw size={14} /> Coba Lagi
          </button>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   CHAPTER SHELL (shared header/footer per chapter)
============================================================ */
function ChapterShell({ n, title, children }) {
  return (
    <div style={{ padding: "40px 24px 80px", maxWidth: 760, margin: "0 auto" }}>
      <ChapterTag n={n} label={title} />
      <h2 style={{
        fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: "clamp(26px, 5vw, 38px)",
        color: SAND, margin: "0 0 26px", lineHeight: 1.15,
      }}>{title}</h2>
      {children}
    </div>
  );
}

/* ============================================================
   APP SHELL: nav + routing
============================================================ */
export default function App() {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const scrollRef = useRef(null);

  const [cwAnswers, setCwAnswers, cwLoaded] = useStoredState("laut-kita-cw-answers", {});
  const [missionProgress, setMissionProgress, missionLoaded] = useStoredState("laut-kita-mission", {});

  const goTo = useCallback((idx) => {
    setChapterIdx(idx);
    setMenuOpen(false);
    if (scrollRef.current) scrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const id = "fraunces-inter-fonts";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,500;0,600;0,700;1,500&family=Inter:wght@400;500;600;700&display=swap";
      document.head.appendChild(link);
    }
  }, []);

  const renderChapter = () => {
    switch (chapterIdx) {
      case 0: return <Cover goTo={goTo} />;
      case 1: return <Bab1 />;
      case 2: return <Bab2 />;
      case 3: return <Bab3 />;
      case 4: return <Bab4 />;
      case 5: return <Bab5 />;
      case 6: return <Bab6 />;
      case 7: return <Bab7 cwAnswers={cwAnswers} setCwAnswers={setCwAnswers} missionProgress={missionProgress} setMissionProgress={setMissionProgress} />;
      default: return null;
    }
  };

  return (
    <div style={{ width: "100%", height: "100vh", display: "flex", fontFamily: "Inter, sans-serif", overflow: "hidden" }}>
      {/* Desktop sidebar */}
      <aside style={{
        width: 240, flexShrink: 0, background: "#0B2740", padding: "28px 18px",
        display: "none", flexDirection: "column", gap: 4,
      }} className="lk-sidebar">
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 28, padding: "0 8px" }}>
          <Waves size={20} color={CORAL} />
          <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, color: SAND, fontSize: 15 }}>Laut Kita</span>
        </div>
        {CHAPTERS.map((c, i) => (
          <button key={c.id} onClick={() => goTo(i)} style={{
            display: "flex", alignItems: "center", gap: 10, textAlign: "left",
            background: chapterIdx === i ? "rgba(232,163,61,0.16)" : "transparent",
            border: "none", borderLeft: chapterIdx === i ? `3px solid ${CORAL}` : "3px solid transparent",
            color: chapterIdx === i ? CORAL : "rgba(244,236,218,0.7)",
            padding: "10px 12px", borderRadius: 8, cursor: "pointer",
            fontFamily: "Inter, sans-serif", fontWeight: chapterIdx === i ? 700 : 500, fontSize: 13,
          }}>
            <span style={{ width: 18, textAlign: "center", fontSize: 11, opacity: 0.7 }}>{c.short}</span>
            {c.label}
          </button>
        ))}
      </aside>

      {/* Mobile menu overlay */}
      {menuOpen && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(11,39,64,0.97)", zIndex: 50,
          display: "flex", flexDirection: "column", padding: "24px 20px",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 30 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Waves size={20} color={CORAL} />
              <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, color: SAND, fontSize: 16 }}>Daftar Bab</span>
            </div>
            <button onClick={() => setMenuOpen(false)} style={{ background: "none", border: "none", color: SAND, cursor: "pointer" }}>
              <X size={26} />
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {CHAPTERS.map((c, i) => (
              <button key={c.id} onClick={() => goTo(i)} style={{
                display: "flex", alignItems: "center", gap: 14, textAlign: "left",
                background: chapterIdx === i ? "rgba(232,163,61,0.16)" : "transparent",
                border: "none", color: chapterIdx === i ? CORAL : SAND,
                padding: "14px 14px", borderRadius: 10, cursor: "pointer",
                fontFamily: "Inter, sans-serif", fontWeight: chapterIdx === i ? 700 : 500, fontSize: 15,
              }}>
                <span style={{ width: 22, textAlign: "center", fontSize: 13, opacity: 0.7 }}>{c.short}</span>
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main content */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", height: "100vh", position: "relative" }}>
        {/* Top bar (mobile) */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "14px 18px", background: "rgba(11,39,64,0.9)", backdropFilter: "blur(8px)",
          position: "relative", zIndex: 10,
        }} className="lk-topbar">
          <button onClick={() => setMenuOpen(true)} style={{ background: "none", border: "none", color: SAND, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
            <Menu size={22} />
            <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, fontWeight: 600 }}>
              {CHAPTERS[chapterIdx].short !== "—" ? `Bab ${CHAPTERS[chapterIdx].short}` : "Sampul"}
            </span>
          </button>
          <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, color: SAND, fontSize: 14, display: "flex", alignItems: "center", gap: 6 }}>
            <Waves size={16} color={CORAL} /> Laut Kita
          </span>
        </div>

        {/* Scrollable chapter area */}
        <div ref={scrollRef} style={{
          flex: 1, overflowY: "auto", background: DEPTH_BG[chapterIdx],
          transition: "background 0.6s ease",
        }}>
          {renderChapter()}
        </div>

        {/* Bottom prev/next nav */}
        <div style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "14px 20px", background: "rgba(11,39,64,0.92)", backdropFilter: "blur(8px)",
        }}>
          <button
            onClick={() => goTo(Math.max(0, chapterIdx - 1))}
            disabled={chapterIdx === 0}
            style={{
              ...navBtnStyle, opacity: chapterIdx === 0 ? 0.3 : 1,
              cursor: chapterIdx === 0 ? "default" : "pointer",
            }}>
            <ChevronLeft size={16} /> Sebelumnya
          </button>
          <div style={{ display: "flex", gap: 5 }}>
            {CHAPTERS.map((_, i) => (
              <span key={i} onClick={() => goTo(i)} style={{
                width: 6, height: 6, borderRadius: "50%", cursor: "pointer",
                background: i === chapterIdx ? CORAL : "rgba(255,255,255,0.3)",
              }} />
            ))}
          </div>
          <button
            onClick={() => goTo(Math.min(CHAPTERS.length - 1, chapterIdx + 1))}
            disabled={chapterIdx === CHAPTERS.length - 1}
            style={{
              ...navBtnStyle, opacity: chapterIdx === CHAPTERS.length - 1 ? 0.3 : 1,
              cursor: chapterIdx === CHAPTERS.length - 1 ? "default" : "pointer",
            }}>
            Selanjutnya <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <style>{`
        @media (min-width: 900px) {
          .lk-sidebar { display: flex !important; }
          .lk-topbar { display: none !important; }
        }
        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 4px; }
        input:focus { outline: 2px solid #E8A33D !important; outline-offset: 1px; }
        button:focus-visible { outline: 2px solid #E8A33D; outline-offset: 2px; }
      `}</style>
    </div>
  );
}

const navBtnStyle = {
  background: "none", border: "none", color: SAND, fontFamily: "Inter, sans-serif",
  fontWeight: 600, fontSize: 13, display: "flex", alignItems: "center", gap: 6,
};

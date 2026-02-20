import { useState, useEffect, useRef } from "react";

const ANIMALS = [
  { id: "fox", emoji: "🦊", name: "Fox", color: "#FF6B35" },
  { id: "bear", emoji: "🐻", name: "Bear", color: "#8B5A2B" },
  { id: "owl", emoji: "🦉", name: "Owl", color: "#7B68EE" },
  { id: "penguin", emoji: "🐧", name: "Penguin", color: "#4A90D9" },
  { id: "cat", emoji: "🐱", name: "Cat", color: "#E8A0BF" },
  { id: "wolf", emoji: "🐺", name: "Wolf", color: "#6C757D" },
  { id: "rabbit", emoji: "🐰", name: "Rabbit", color: "#FF85A1" },
  { id: "dragon", emoji: "🐲", name: "Dragon", color: "#28C76F" },
];

const MOODS = [
  { min: 1, max: 2, label: "Rough", bg: "#FF4757" },
  { min: 3, max: 4, label: "Meh", bg: "#FF7043" },
  { min: 5, max: 6, label: "Okay", bg: "#FFD700" },
  { min: 7, max: 8, label: "Good", bg: "#7ED321" },
  { min: 9, max: 10, label: "Amazing", bg: "#00C9A7" },
];

function getMoodInfo(val) {
  return MOODS.find((m) => val >= m.min && val <= m.max) || MOODS[2];
}

function getRollingBaseline(entries, windowSize = 5) {
  if (entries.length < 2) return null;
  const recent = entries.slice(-Math.min(windowSize, entries.length));
  return recent.reduce((s, e) => s + e.score, 0) / recent.length;
}

function SparkChart({ entries, color, baseline, width = 220, height = 80 }) {
  if (entries.length < 2) return (
    <div style={{ width, height, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.4, fontSize: 12, color: "#fff" }}>
      Need more check-ins
    </div>
  );

  const pad = 12;
  const W = width - pad * 2;
  const H = height - pad * 2;

  const xs = entries.map((_, i) => pad + (i / (entries.length - 1)) * W);
  const ys = entries.map((e) => pad + H - ((e.score - 1) / 9) * H);

  const pathD = xs.map((x, i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(" ");
  const areaD = pathD + ` L${xs[xs.length - 1].toFixed(1)},${(pad + H).toFixed(1)} L${xs[0].toFixed(1)},${(pad + H).toFixed(1)} Z`;

  const baseY = baseline ? pad + H - ((baseline - 1) / 9) * H : null;

  return (
    <svg width={width} height={height} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={`g-${color.replace("#","")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.4" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Grid lines */}
      {[1,3,5,7,10].map(v => {
        const y = pad + H - ((v - 1) / 9) * H;
        return <line key={v} x1={pad} y1={y} x2={pad + W} y2={y} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />;
      })}
      {/* Baseline */}
      {baseY && (
        <line x1={pad} y1={baseY} x2={pad + W} y2={baseY}
          stroke={color} strokeWidth="1.5" strokeDasharray="5,4" opacity="0.7" />
      )}
      {/* Area */}
      <path d={areaD} fill={`url(#g-${color.replace("#","")})`} />
      {/* Line */}
      <path d={pathD} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {/* Dots */}
      {xs.map((x, i) => (
        <circle key={i} cx={x} cy={ys[i]} r={i === entries.length - 1 ? 5 : 3}
          fill={i === entries.length - 1 ? color : "#1a1a2e"} stroke={color} strokeWidth="2" />
      ))}
    </svg>
  );
}

function MoodSlider({ value, onChange }) {
  const mood = getMoodInfo(value);
  return (
    <div style={{ padding: "8px 0" }}>
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        marginBottom: 12
      }}>
        <span style={{ fontSize: 40, transition: "all 0.2s" }}>
          {value <= 2 ? "😞" : value <= 4 ? "😕" : value <= 6 ? "😐" : value <= 8 ? "🙂" : "😄"}
        </span>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 48, fontFamily: "'Fredoka One', cursive", color: mood.bg, lineHeight: 1 }}>{value}</div>
          <div style={{ fontSize: 14, color: mood.bg, fontWeight: 600, letterSpacing: 1 }}>{mood.label.toUpperCase()}</div>
        </div>
      </div>
      <input
        type="range" min="1" max="10" value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: "100%", accentColor: mood.bg, cursor: "pointer", height: 6 }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "rgba(255,255,255,0.4)", marginTop: 4 }}>
        <span>1 — rough</span><span>10 — amazing</span>
      </div>
    </div>
  );
}

export default function TeamBarometer() {
  const [screen, setScreen] = useState("home"); // home | setup | checkin | dashboard
  const [members, setMembers] = useState([]);
  const [currentMember, setCurrentMember] = useState(null);
  const [sliderVal, setSliderVal] = useState(5);
  const [submitted, setSubmitted] = useState([]);
  const [newName, setNewName] = useState("");
  const [newAnimal, setNewAnimal] = useState(ANIMALS[0]);
  const [flash, setFlash] = useState(null);
  const [viewMember, setViewMember] = useState(null);
  const nameRef = useRef(null);

  // Load from storage
  useEffect(() => {
    const load = async () => {
      try {
        const r = await window.storage.get("barometer-members");
        if (r) setMembers(JSON.parse(r.value));
      } catch (_) {}
    };
    load();
  }, []);

  const saveMembers = async (m) => {
    setMembers(m);
    try { await window.storage.set("barometer-members", JSON.stringify(m)); } catch (_) {}
  };

  const addMember = () => {
    if (!newName.trim()) return;
    if (members.find(m => m.animal.id === newAnimal.id)) {
      setFlash("That animal is taken! Pick another.");
      setTimeout(() => setFlash(null), 2000);
      return;
    }
    const updated = [...members, { name: newName.trim(), animal: newAnimal, entries: [] }];
    saveMembers(updated);
    setNewName("");
    setNewAnimal(ANIMALS.find(a => !updated.find(m => m.animal.id === a.id)) || ANIMALS[0]);
  };

  const submitCheckin = () => {
    const week = getWeekLabel();
    if (currentMember.entries.find(e => e.week === week)) {
      setFlash("Already checked in this week!");
      setTimeout(() => setFlash(null), 2000);
      return;
    }
    const updated = members.map(m =>
      m.name === currentMember.name
        ? { ...m, entries: [...m.entries, { score: sliderVal, week, date: new Date().toISOString() }] }
        : m
    );
    saveMembers(updated);
    setSubmitted([...submitted, currentMember.name]);
    setCurrentMember(null);
    setSliderVal(5);
  };

  const getWeekLabel = () => {
    const d = new Date();
    const jan1 = new Date(d.getFullYear(), 0, 1);
    const week = Math.ceil(((d - jan1) / 86400000 + jan1.getDay() + 1) / 7);
    return `W${week} '${String(d.getFullYear()).slice(2)}`;
  };

  const takenAnimals = members.map(m => m.animal.id);

  // ── SCREENS ──────────────────────────────────────────────────────────────

  const bg = "linear-gradient(135deg, #0f0c29 0%, #1a1a3e 50%, #24243e 100%)";

  const cardStyle = {
    background: "rgba(255,255,255,0.06)",
    backdropFilter: "blur(12px)",
    borderRadius: 20,
    border: "1px solid rgba(255,255,255,0.12)",
    padding: 24,
  };

  if (screen === "home") return (
    <div style={{ minHeight: "100vh", background: bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: "sans-serif", padding: 24 }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;600;700&display=swap'); * { box-sizing: border-box; } input[type=range] { -webkit-appearance: none; background: rgba(255,255,255,0.15); border-radius: 4px; } input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 22px; height: 22px; border-radius: 50%; background: currentColor; cursor: pointer; }`}</style>
      <div style={{ textAlign: "center", maxWidth: 480 }}>
        <div style={{ fontSize: 72, marginBottom: 8, filter: "drop-shadow(0 0 24px rgba(0,201,167,0.5))" }}>🌡️</div>
        <h1 style={{ fontFamily: "'Fredoka One', cursive", fontSize: 52, color: "#fff", margin: "0 0 8px", letterSpacing: 1 }}>
          Team Barometer
        </h1>
        <p style={{ color: "rgba(255,255,255,0.55)", fontSize: 16, fontFamily: "'Nunito', sans-serif", marginBottom: 40, lineHeight: 1.6 }}>
          How's the team feeling this week? Track vibes, spot trends, celebrate the good days.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <button onClick={() => setScreen("checkin")} style={{ background: "linear-gradient(135deg, #00C9A7, #00a88e)", color: "#fff", border: "none", borderRadius: 14, padding: "16px 32px", fontSize: 18, fontFamily: "'Fredoka One', cursive", cursor: "pointer", letterSpacing: 0.5, boxShadow: "0 4px 24px rgba(0,201,167,0.4)" }}>
            ✅ Weekly Check-In
          </button>
          <button onClick={() => setScreen("dashboard")} style={{ background: "rgba(255,255,255,0.1)", color: "#fff", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 14, padding: "16px 32px", fontSize: 18, fontFamily: "'Fredoka One', cursive", cursor: "pointer" }}>
            📊 View Dashboard
          </button>
          <button onClick={() => setScreen("setup")} style={{ background: "transparent", color: "rgba(255,255,255,0.4)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 14, padding: "12px 24px", fontSize: 15, fontFamily: "'Nunito', sans-serif", cursor: "pointer" }}>
            ⚙️ Manage Team
          </button>
        </div>
      </div>
    </div>
  );

  if (screen === "setup") return (
    <div style={{ minHeight: "100vh", background: bg, fontFamily: "'Nunito', sans-serif", padding: 24 }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;600;700&display=swap'); * { box-sizing: border-box; }`}</style>
      <div style={{ maxWidth: 520, margin: "0 auto" }}>
        <button onClick={() => setScreen("home")} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.5)", cursor: "pointer", fontSize: 14, marginBottom: 16, padding: 0 }}>← Back</button>
        <h2 style={{ fontFamily: "'Fredoka One', cursive", color: "#fff", fontSize: 32, marginBottom: 24 }}>Manage Team</h2>

        {flash && <div style={{ background: "#FF4757", borderRadius: 10, padding: "10px 16px", color: "#fff", marginBottom: 16, fontSize: 14 }}>{flash}</div>}

        <div style={{ ...cardStyle, marginBottom: 20 }}>
          <h3 style={{ color: "#fff", margin: "0 0 16px", fontFamily: "'Fredoka One', cursive", fontSize: 20 }}>Add Member</h3>
          <input
            ref={nameRef}
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && addMember()}
            placeholder="Team member name..."
            style={{ width: "100%", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 10, padding: "12px 16px", color: "#fff", fontSize: 16, marginBottom: 16, fontFamily: "'Nunito', sans-serif", outline: "none" }}
          />
          <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, marginBottom: 10 }}>Choose your character:</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
            {ANIMALS.map(a => {
              const taken = takenAnimals.includes(a.id);
              const selected = newAnimal.id === a.id;
              return (
                <button key={a.id} onClick={() => !taken && setNewAnimal(a)} disabled={taken}
                  style={{ width: 52, height: 52, fontSize: 26, borderRadius: 12, border: selected ? `2px solid ${a.color}` : "2px solid transparent", background: selected ? `${a.color}22` : "rgba(255,255,255,0.06)", cursor: taken ? "not-allowed" : "pointer", opacity: taken ? 0.3 : 1, transition: "all 0.15s", boxShadow: selected ? `0 0 12px ${a.color}66` : "none" }}>
                  {a.emoji}
                </button>
              );
            })}
          </div>
          <button onClick={addMember} style={{ background: `linear-gradient(135deg, ${newAnimal.color}, ${newAnimal.color}aa)`, color: "#fff", border: "none", borderRadius: 12, padding: "12px 24px", fontSize: 16, fontFamily: "'Fredoka One', cursive", cursor: "pointer", width: "100%" }}>
            Add {newAnimal.emoji} {newName || "Member"}
          </button>
        </div>

        <div style={cardStyle}>
          <h3 style={{ color: "#fff", margin: "0 0 16px", fontFamily: "'Fredoka One', cursive", fontSize: 20 }}>Current Team</h3>
          {members.length === 0 && <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 14 }}>No team members yet.</p>}
          {members.map((m, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: i < members.length - 1 ? "1px solid rgba(255,255,255,0.08)" : "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 28 }}>{m.animal.emoji}</span>
                <div>
                  <div style={{ color: "#fff", fontWeight: 700, fontSize: 16 }}>{m.name}</div>
                  <div style={{ color: m.animal.color, fontSize: 12 }}>{m.animal.name} · {m.entries.length} check-ins</div>
                </div>
              </div>
              <button onClick={() => saveMembers(members.filter((_, j) => j !== i))}
                style={{ background: "rgba(255,71,87,0.15)", border: "1px solid rgba(255,71,87,0.3)", color: "#FF4757", borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontSize: 13, fontFamily: "'Nunito', sans-serif" }}>
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  if (screen === "checkin") {
    const available = members.filter(m => !submitted.includes(m.name));
    const week = getWeekLabel();

    if (currentMember) {
      const mood = getMoodInfo(sliderVal);
      const memberEntries = currentMember.entries;
      const baseline = getRollingBaseline(memberEntries);
      const diff = baseline ? sliderVal - baseline : null;

      return (
        <div style={{ minHeight: "100vh", background: bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Nunito', sans-serif", padding: 24 }}>
          <style>{`@import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;600;700&display=swap'); * { box-sizing: border-box; } input[type=range] { -webkit-appearance: none; height: 6px; border-radius: 4px; background: rgba(255,255,255,0.15); } input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 24px; height: 24px; border-radius: 50%; background: ${mood.bg}; cursor: pointer; box-shadow: 0 0 12px ${mood.bg}88; }`}</style>
          <div style={{ width: "100%", maxWidth: 400 }}>
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 64, filter: `drop-shadow(0 0 20px ${currentMember.animal.color}88)` }}>{currentMember.animal.emoji}</div>
              <h2 style={{ fontFamily: "'Fredoka One', cursive", color: "#fff", fontSize: 28, margin: "8px 0 4px" }}>{currentMember.name}</h2>
              <span style={{ color: "rgba(255,255,255,0.45)", fontSize: 14 }}>{week}</span>
            </div>
            <div style={cardStyle}>
              <p style={{ color: "rgba(255,255,255,0.6)", textAlign: "center", marginBottom: 16, fontSize: 15 }}>How are you feeling this week?</p>
              <MoodSlider value={sliderVal} onChange={setSliderVal} />
              {baseline && (
                <div style={{ marginTop: 16, padding: "10px 14px", background: "rgba(255,255,255,0.06)", borderRadius: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ color: "rgba(255,255,255,0.5)", fontSize: 13 }}>vs your baseline ({baseline.toFixed(1)})</span>
                  <span style={{ fontWeight: 700, fontSize: 15, color: diff > 0.5 ? "#00C9A7" : diff < -0.5 ? "#FF4757" : "#FFD700" }}>
                    {diff > 0.5 ? `↑ +${diff.toFixed(1)}` : diff < -0.5 ? `↓ ${diff.toFixed(1)}` : "≈ On par"}
                  </span>
                </div>
              )}
              <button onClick={submitCheckin} style={{ marginTop: 20, width: "100%", background: `linear-gradient(135deg, ${mood.bg}, ${mood.bg}99)`, color: "#fff", border: "none", borderRadius: 14, padding: "16px", fontSize: 18, fontFamily: "'Fredoka One', cursive", cursor: "pointer", boxShadow: `0 4px 24px ${mood.bg}55`, letterSpacing: 0.5 }}>
                Submit Check-In ✓
              </button>
              <button onClick={() => setCurrentMember(null)} style={{ marginTop: 10, width: "100%", background: "transparent", color: "rgba(255,255,255,0.35)", border: "none", fontSize: 14, cursor: "pointer", fontFamily: "'Nunito', sans-serif" }}>Cancel</button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div style={{ minHeight: "100vh", background: bg, fontFamily: "'Nunito', sans-serif", padding: 24 }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;600;700&display=swap'); * { box-sizing: border-box; }`}</style>
        <div style={{ maxWidth: 520, margin: "0 auto" }}>
          <button onClick={() => { setScreen("home"); setSubmitted([]); }} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.5)", cursor: "pointer", fontSize: 14, marginBottom: 16, padding: 0 }}>← Back</button>
          <h2 style={{ fontFamily: "'Fredoka One', cursive", color: "#fff", fontSize: 32, marginBottom: 4 }}>Weekly Check-In</h2>
          <p style={{ color: "rgba(255,255,255,0.45)", marginBottom: 24, fontSize: 15 }}>{week} · Who's checking in?</p>
          {members.length === 0 && (
            <div style={{ ...cardStyle, textAlign: "center" }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>👋</div>
              <p style={{ color: "rgba(255,255,255,0.6)" }}>No team members yet.</p>
              <button onClick={() => setScreen("setup")} style={{ background: "linear-gradient(135deg, #00C9A7, #00a88e)", color: "#fff", border: "none", borderRadius: 12, padding: "12px 24px", fontSize: 16, fontFamily: "'Fredoka One', cursive", cursor: "pointer", marginTop: 8 }}>Set Up Team</button>
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {members.map((m, i) => {
              const done = submitted.includes(m.name);
              const alreadyThisWeek = m.entries.find(e => e.week === week);
              const isUnavailable = done || alreadyThisWeek;
              return (
                <button key={i} onClick={() => !isUnavailable && (setCurrentMember(m), setSliderVal(5))}
                  disabled={!!isUnavailable}
                  style={{ ...cardStyle, display: "flex", alignItems: "center", gap: 16, cursor: isUnavailable ? "default" : "pointer", opacity: isUnavailable ? 0.5 : 1, textAlign: "left", border: `1px solid ${isUnavailable ? "rgba(255,255,255,0.08)" : m.animal.color + "44"}`, transition: "all 0.15s", background: isUnavailable ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.07)" }}>
                  <span style={{ fontSize: 40 }}>{m.animal.emoji}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ color: "#fff", fontWeight: 700, fontSize: 18 }}>{m.name}</div>
                    <div style={{ color: m.animal.color, fontSize: 13 }}>{m.animal.name}</div>
                  </div>
                  {isUnavailable
                    ? <span style={{ color: "#00C9A7", fontSize: 22 }}>✓</span>
                    : <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 20 }}>→</span>}
                </button>
              );
            })}
          </div>
          {submitted.length > 0 && available.length === 0 && (
            <div style={{ marginTop: 24, textAlign: "center" }}>
              <div style={{ fontSize: 52, marginBottom: 8 }}>🎉</div>
              <p style={{ color: "#00C9A7", fontFamily: "'Fredoka One', cursive", fontSize: 22 }}>Everyone's checked in!</p>
              <button onClick={() => setScreen("dashboard")} style={{ marginTop: 12, background: "linear-gradient(135deg, #00C9A7, #00a88e)", color: "#fff", border: "none", borderRadius: 12, padding: "12px 28px", fontSize: 16, fontFamily: "'Fredoka One', cursive", cursor: "pointer" }}>View Dashboard →</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (screen === "dashboard") {
    const membersWithData = members.filter(m => m.entries.length > 0);

    if (viewMember) {
      const m = members.find(x => x.name === viewMember);
      const baseline = getRollingBaseline(m.entries);
      const last = m.entries[m.entries.length - 1];
      const diff = baseline && last ? last.score - baseline : null;
      const mood = getMoodInfo(last?.score || 5);

      return (
        <div style={{ minHeight: "100vh", background: bg, fontFamily: "'Nunito', sans-serif", padding: 24 }}>
          <style>{`@import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;600;700&display=swap'); * { box-sizing: border-box; }`}</style>
          <div style={{ maxWidth: 560, margin: "0 auto" }}>
            <button onClick={() => setViewMember(null)} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.5)", cursor: "pointer", fontSize: 14, marginBottom: 16, padding: 0 }}>← Back to Dashboard</button>
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 72, filter: `drop-shadow(0 0 24px ${m.animal.color}88)` }}>{m.animal.emoji}</div>
              <h2 style={{ fontFamily: "'Fredoka One', cursive", color: "#fff", fontSize: 34, margin: "8px 0 0" }}>{m.name}</h2>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
              <div style={{ ...cardStyle, textAlign: "center" }}>
                <div style={{ fontSize: 36, fontFamily: "'Fredoka One', cursive", color: mood.bg }}>{last?.score ?? "—"}</div>
                <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, marginTop: 4 }}>Latest</div>
              </div>
              <div style={{ ...cardStyle, textAlign: "center" }}>
                <div style={{ fontSize: 36, fontFamily: "'Fredoka One', cursive", color: m.animal.color }}>{baseline ? baseline.toFixed(1) : "—"}</div>
                <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, marginTop: 4 }}>Baseline (5-wk)</div>
              </div>
            </div>
            {diff !== null && (
              <div style={{ ...cardStyle, textAlign: "center", marginBottom: 20, borderColor: diff > 0.5 ? "#00C9A744" : diff < -0.5 ? "#FF475744" : "#FFD70044" }}>
                <div style={{ fontSize: 22, fontFamily: "'Fredoka One', cursive", color: diff > 0.5 ? "#00C9A7" : diff < -0.5 ? "#FF4757" : "#FFD700" }}>
                  {diff > 0.5 ? `🚀 Above baseline by ${diff.toFixed(1)}` : diff < -0.5 ? `💙 Below baseline by ${Math.abs(diff).toFixed(1)}` : "🎯 Right on baseline"}
                </div>
              </div>
            )}
            <div style={cardStyle}>
              <h3 style={{ color: "#fff", fontFamily: "'Fredoka One', cursive", fontSize: 20, marginBottom: 16 }}>History</h3>
              <SparkChart entries={m.entries} color={m.animal.color} baseline={baseline} width={Math.min(480, window.innerWidth - 80)} height={120} />
              <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 8 }}>
                {[...m.entries].reverse().map((e, i) => {
                  const em = getMoodInfo(e.score);
                  return (
                    <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "rgba(255,255,255,0.04)", borderRadius: 10 }}>
                      <span style={{ color: "rgba(255,255,255,0.5)", fontSize: 13 }}>{e.week}</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 60, height: 6, borderRadius: 3, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
                          <div style={{ width: `${(e.score / 10) * 100}%`, height: "100%", background: em.bg, borderRadius: 3 }} />
                        </div>
                        <span style={{ color: em.bg, fontWeight: 700, fontSize: 15, width: 20, textAlign: "right" }}>{e.score}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Sort by latest score desc
    const sorted = [...membersWithData].sort((a, b) => {
      const aLast = a.entries[a.entries.length - 1]?.score || 0;
      const bLast = b.entries[b.entries.length - 1]?.score || 0;
      return bLast - aLast;
    });

    // Team average this week
    const week = getWeekLabel();
    const thisWeek = members.map(m => m.entries.find(e => e.week === week)?.score).filter(Boolean);
    const teamAvg = thisWeek.length ? (thisWeek.reduce((s, v) => s + v, 0) / thisWeek.length) : null;

    return (
      <div style={{ minHeight: "100vh", background: bg, fontFamily: "'Nunito', sans-serif", padding: 24 }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;600;700&display=swap'); * { box-sizing: border-box; }`}</style>
        <div style={{ maxWidth: 600, margin: "0 auto" }}>
          <button onClick={() => setScreen("home")} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.5)", cursor: "pointer", fontSize: 14, marginBottom: 16, padding: 0 }}>← Back</button>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
            <div>
              <h2 style={{ fontFamily: "'Fredoka One', cursive", color: "#fff", fontSize: 32, margin: 0 }}>Dashboard</h2>
              <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 14, margin: "4px 0 0" }}>{week}</p>
            </div>
            {teamAvg && (
              <div style={{ ...cardStyle, padding: "12px 20px", textAlign: "center" }}>
                <div style={{ fontSize: 28, fontFamily: "'Fredoka One', cursive", color: getMoodInfo(Math.round(teamAvg)).bg }}>{teamAvg.toFixed(1)}</div>
                <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 12 }}>Team avg</div>
              </div>
            )}
          </div>

          {membersWithData.length === 0 ? (
            <div style={{ ...cardStyle, textAlign: "center" }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📊</div>
              <p style={{ color: "rgba(255,255,255,0.6)" }}>No data yet — complete a check-in first!</p>
              <button onClick={() => setScreen("checkin")} style={{ marginTop: 12, background: "linear-gradient(135deg, #00C9A7, #00a88e)", color: "#fff", border: "none", borderRadius: 12, padding: "12px 24px", fontSize: 16, fontFamily: "'Fredoka One', cursive", cursor: "pointer" }}>Go Check In</button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {sorted.map((m, i) => {
                const last = m.entries[m.entries.length - 1];
                const baseline = getRollingBaseline(m.entries);
                const diff = baseline && last ? last.score - baseline : null;
                const mood = getMoodInfo(last.score);
                return (
                  <button key={i} onClick={() => setViewMember(m.name)}
                    style={{ ...cardStyle, display: "flex", gap: 16, alignItems: "center", cursor: "pointer", textAlign: "left", borderColor: m.animal.color + "33", background: "rgba(255,255,255,0.05)", transition: "all 0.2s" }}>
                    <div style={{ textAlign: "center", minWidth: 56 }}>
                      <div style={{ fontSize: 44, filter: `drop-shadow(0 0 12px ${m.animal.color}66)` }}>{m.animal.emoji}</div>
                      <div style={{ background: mood.bg, borderRadius: 20, padding: "2px 8px", marginTop: 4, fontSize: 13, fontWeight: 700, color: "#fff", display: "inline-block" }}>{last.score}</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                        <span style={{ color: "#fff", fontWeight: 700, fontSize: 17 }}>{m.name}</span>
                        {diff !== null && (
                          <span style={{ fontSize: 13, color: diff > 0.5 ? "#00C9A7" : diff < -0.5 ? "#FF7070" : "#FFD700", fontWeight: 700 }}>
                            {diff > 0.5 ? `↑ +${diff.toFixed(1)}` : diff < -0.5 ? `↓ ${diff.toFixed(1)}` : "≈"}
                          </span>
                        )}
                      </div>
                      <SparkChart entries={m.entries} color={m.animal.color} baseline={baseline} width={220} height={60} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}

import { useEffect, useState } from "react";
import { API_BASE, api } from "../api";

export default function Live() {
  const [events, setEvents] = useState([]);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);

  // load current recording state
  useEffect(() => {
    const load = async () => {
      try {
        const r = await api.get("/api/settings");
        setRecording(Boolean(r.data?.recording));
      } catch (e) {
        console.warn("settings error:", e.message);
      }
    };
    load();
  }, []);

  // poll recent events
  useEffect(() => {
    const load = async () => {
      try {
        const r = await api.get("/api/events");
        setEvents(r.data || []);
      } catch (e) {
        // ignore when paused; backend doesn't add events but endpoint still works
      }
    };
    load();
    const id = setInterval(load, 1200);
    return () => clearInterval(id);
  }, []);

  async function toggleRecording() {
    try {
      setBusy(true);
      const r = await api.post("/api/recording", { recording: !recording });
      setRecording(Boolean(r.data?.recording));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Stream */}
      <GlassCard className="lg:col-span-2">
        <div className="flex items-center justify-between mb-2">
          <div className="text-sm text-slate-300">Camera 1 · Top View</div>

          <div className="flex items-center gap-3">
            <StatusBadge recording={recording} />
            <button
              onClick={toggleRecording}
              disabled={busy}
              className={`relative overflow-hidden rounded-xl px-4 py-2 text-sm font-semibold transition
                ${recording
                  ? "bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-400 hover:to-orange-400"
                  : "bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400"}
              `}
            >
              {busy ? "…" : recording ? "Stop Recording" : "Start Recording"}
            </button>
          </div>
        </div>

        <div className="aspect-video overflow-hidden rounded-xl border border-white/10 bg-black">
          {/* MJPEG stream from FastAPI */}
          <img className="w-full h-full object-contain" src={`${API_BASE}/webcam`} alt="Live" />
        </div>
      </GlassCard>

      {/* Recent detections */}
      <GlassCard>
        <div className="text-sm text-slate-300 mb-2">Recent Detections</div>
        <ul className="divide-y divide-white/5 max-h-[420px] overflow-auto pr-1">
          {events.length === 0 && (
            <li className="py-8 text-center text-slate-500">No detections yet</li>
          )}
          {events.map((e, i) => (
            <li
              key={i}
              className="py-2 flex items-center justify-between text-sm hover:bg-white/5 rounded-lg px-2"
            >
              <span className="font-medium">{e.label}</span>
              <span className="text-slate-400">{e.time}</span>
              <span className="text-slate-400">{Math.round(e.confidence * 100)}%</span>
            </li>
          ))}
        </ul>
      </GlassCard>
    </div>
  );
}

/* ---------- UI helpers ---------- */
function GlassCard({ children, className = "" }) {
  return (
    <div
      className={`rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-4 
      shadow-[0_10px_40px_rgba(0,0,0,0.35)] ${className}`}
    >
      {children}
    </div>
  );
}

function StatusBadge({ recording }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span
        className={`h-2.5 w-2.5 rounded-full ${
          recording ? "bg-rose-500 animate-pulse" : "bg-slate-500"
        }`}
      />
      <span className={`${recording ? "text-rose-300" : "text-slate-400"}`}>
        {recording ? "Recording" : "Paused"}
      </span>
    </div>
  );
}

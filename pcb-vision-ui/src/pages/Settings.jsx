import { useEffect, useState } from "react";
import { api } from "../api";

export default function Settings() {
  const [det, setDet] = useState(0.85);
  const [conf, setConf] = useState(0.5);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    try {
      setSaving(true);
      await api.post("/api/settings", {
        det_thresh: det,
        conf_thresh: conf,
      });
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    await api.post("/api/settings/reset");
    setDet(0.85);
    setConf(0.5);
  };

  // (optional) could load initial values from a GET endpoint if you add one
  useEffect(() => {}, []);

  return (
    <div className="grid gap-4">
      <Card title="Detection Threshold (%)">
        <Slider
          value={det}
          setValue={setDet}
          min={0}
          max={1}
          step={0.01}
        />
        <p className="text-sm text-slate-400 mt-2">
          Minimum score to accept a detection.
        </p>
      </Card>

      <Card title="AI Confidence Threshold (%)">
        <Slider
          value={conf}
          setValue={setConf}
          min={0}
          max={1}
          step={0.01}
        />
        <p className="text-sm text-slate-400 mt-2">
          Ignore detections below this confidence.
        </p>
      </Card>

      <div className="flex gap-2">
        <button
          onClick={save}
          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500"
        >
          {saving ? "Saving…" : "Save Changes"}
        </button>

        <button
          onClick={reset}
          className="px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600"
        >
          Reset to Defaults
        </button>
      </div>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
      <div className="text-sm text-slate-400 mb-2">{title}</div>
      {children}
    </div>
  );
}

function Slider({ value, setValue, min, max, step }) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        className="w-full accent-emerald-500"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => setValue(parseFloat(e.target.value))}
      />
      <div className="w-16 text-right">{Math.round(value * 100)}%</div>
    </div>
  );
}

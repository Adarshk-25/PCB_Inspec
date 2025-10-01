import { useEffect, useState } from "react";
import { api } from "../api";
import GlassCard from "../components/GlassCard";
import Kpi from "../components/Kpi";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell, Legend
} from "recharts";

const COLORS = ["#60a5fa","#34d399","#f59e0b","#ef4444","#a78bfa","#22d3ee","#fb7185","#10b981"];

export default function Dashboard() {
  const [metrics, setMetrics] = useState({
    total_inspected: 0, defects_total: 0, defect_rate: 0, yield_rate: 100, avg_cycle_time: 0,
  });
  const [breakdown, setBreakdown] = useState({});

  useEffect(() => {
    const loadMetrics = async () => {
      try { setMetrics((await api.get("/api/metrics")).data || {}); } catch {}
    };
    const loadBreakdown = async () => {
      try { setBreakdown((await api.get("/api/defect_breakdown")).data || {}); } catch {}
    };
    loadMetrics(); loadBreakdown();
    const a = setInterval(loadMetrics, 1500);
    const b = setInterval(loadBreakdown, 3500);
    return () => { clearInterval(a); clearInterval(b); };
  }, []);

  const total = Number(metrics.total_inspected||0);
  const defects = Number(metrics.defects_total||0);
  const defectRate = Number(metrics.defect_rate||0);
  const yieldRate = Number(metrics.yield_rate|| (total ? 100-defectRate : 100));
  const avgCycle = Number(metrics.avg_cycle_time||0);

  const barData = [
    { h: "00", pass: 120, fail: 8 },
    { h: "04", pass: 140, fail: 5 },
    { h: "08", pass: 180, fail: 10 },
    { h: "12", pass: 200, fail: 12 },
    { h: "16", pass: 170, fail: 9 },
    { h: "20", pass: 160, fail: 7 },
  ];

  const pieData = Object.entries(breakdown).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi title="Total Inspected" value={fmt(total)} subtitle="Since app start" />
        <Kpi title="Defect Rate" value={`${defectRate.toFixed(1)}%`} subtitle={`${fmt(defects)} total defects`} tone="bad" />
        <Kpi title="Yield Rate" value={`${yieldRate.toFixed(1)}%`} subtitle={`${fmt(total-defects)} passed`} tone="good" />
        <Kpi title="Avg Cycle Time" value={`${avgCycle.toFixed(3)} s`} subtitle="Moving average" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <GlassCard>
          <div className="text-sm text-slate-300 mb-2">Daily Production (demo)</div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <defs>
                  <linearGradient id="gPass" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity={0.9}/>
                    <stop offset="100%" stopColor="#34d399" stopOpacity={0.3}/>
                  </linearGradient>
                  <linearGradient id="gFail" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity={0.9}/>
                    <stop offset="100%" stopColor="#ef4444" stopOpacity={0.3}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="h" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip  
                contentStyle={{
                background: "rgba(15,23,42,0.95)",   // slate-900 almost opaque
                border: "1px solid #334155",         // slate-700
                borderRadius: "0.75rem",
                color: "#e2e8f0",                    // slate-200
                }}
                labelStyle={{ color: "#94a3b8" }}      // slate-400
                itemStyle={{ color: "#e2e8f0" }}       // slate-200
                cursor={{ fill: "rgba(148,163,184,0.08)" }} // soft hover
                 />
                <Legend wrapperStyle={{ color: "#cbd5e1" }} />
                <Bar dataKey="pass" fill="url(#gPass)" />
                <Bar dataKey="fail" fill="url(#gFail)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard>
          <div className="text-sm text-slate-300 mb-2">Defect Categories (live)</div>
          {pieData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-slate-500">No defects detected yet</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={110} label>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <ul className="mt-3 text-sm text-slate-300 divide-y divide-white/5">
            {pieData.map((d, i) => (
              <li key={i} className="flex items-center justify-between py-1.5">
                <span className="truncate">{d.name}</span>
                <span className="text-slate-400">{d.value}</span>
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>
    </div>
  );
}

function fmt(n) { try { return Number(n).toLocaleString(); } catch { return n; } }

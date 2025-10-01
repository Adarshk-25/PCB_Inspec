import { useEffect, useState } from "react";
import { api } from "../api";
import GlassCard from "../components/GlassCard";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from "recharts";

const COLORS = ["#f43f5e","#f59e0b","#22c55e","#60a5fa","#a78bfa","#06b6d4","#e879f9","#10b981"];

export default function Analysis() {
  const [breakdown, setBreakdown] = useState({});
  const [hourly, setHourly] = useState([]);
  const [weekly, setWeekly] = useState([]);

  useEffect(() => {
    const load = async () => {
      try { setBreakdown((await api.get("/api/defect_breakdown")).data || {}); } catch {}
      try { setHourly((await api.get("/api/trends/hourly")).data || []); } catch {}
      try { setWeekly((await api.get("/api/trends/weekly")).data || []); } catch {}
    };
    load();
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, []);

  const pieData = Object.entries(breakdown).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <GlassCard>
          <div className="text-sm text-slate-300 mb-2">Defect Distribution</div>
          {pieData.length ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={120} label>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <Empty />}
        </GlassCard>

        <GlassCard>
          <div className="text-sm text-slate-300 mb-2">Defect Types Summary</div>
          <ul className="divide-y divide-white/5">
            {pieData.length === 0 && <li className="py-8 text-center text-slate-500">No data</li>}
            {pieData.map((d,i)=>(
              <li key={i} className="py-3 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full" style={{background: COLORS[i % COLORS.length]}} />
                  {d.name}
                </span>
                <span className="text-slate-400">{d.value}</span>
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>

      <GlassCard>
        <div className="text-sm text-slate-300 mb-2">Hourly Defect Trends</div>
        {hourly.length ? (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourly}>
                <defs>
                  <linearGradient id="gPassH" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity={0.9}/>
                    <stop offset="100%" stopColor="#34d399" stopOpacity={0.3}/>
                  </linearGradient>
                  <linearGradient id="gFailH" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity={0.9}/>
                    <stop offset="100%" stopColor="#ef4444" stopOpacity={0.3}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="hour" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="pass" stackId="a" fill="url(#gPassH)" />
                <Bar dataKey="fail" stackId="a" fill="url(#gFailH)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <Empty />}
      </GlassCard>

      <GlassCard>
        <div className="text-sm text-slate-300 mb-2">Weekly Defect Rate Trends</div>
        {weekly.length ? (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weekly}>
                <XAxis dataKey="week" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0, 0.3]} tickFormatter={(v)=>`${Math.round(v*100)}%`} />
                <Tooltip formatter={(v)=>`${Math.round(v*100)}%`} />
                <Line type="monotone" dataKey="defect_rate" stroke="#60a5fa" strokeWidth={2} dot={false}/>
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : <Empty />}
      </GlassCard>
    </div>
  );
}

function Empty() {
  return <div className="h-72 flex items-center justify-center text-slate-500">No data yet</div>;
}

import { useEffect, useState } from "react";
import { api, API_BASE } from "../api";
import GlassCard from "../components/GlassCard";

export default function Reports() {
  const [rows, setRows] = useState([]);
  const [sel, setSel] = useState(null);

  useEffect(() => {
    const load = async () => {
      try { const r = await api.get("/api/reports"); setRows(r.data || []); if (!sel && r.data?.length) setSel(r.data[0]); } catch {}
    };
    load();
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, [sel]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <GlassCard className="lg:col-span-2">
        <div className="text-sm text-slate-300 mb-3">Inspection Reports</div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-white/5 text-slate-300">
              <tr><Th>ID</Th><Th>Time</Th><Th>Machine</Th><Th>Defects</Th><Th>Confidence</Th><Th>Status</Th></tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-slate-500">No reports yet</td></tr>}
              {rows.map((r, i) => (
                <tr key={i}
                    onClick={()=>setSel(r)}
                    className={`border-t border-white/5 cursor-pointer hover:bg-white/5 ${sel?.id===r.id ? "bg-white/10" : ""}`}>
                  <Td>{r.id}</Td>
                  <Td>{r.ts}</Td>
                  <Td>{r.machine}</Td>
                  <Td className={r.defects>0?"text-rose-400":"text-emerald-400"}>{r.defects}</Td>
                  <Td>{Math.round((r.confidence||0)*100)}%</Td>
                  <Td><StatusBadge status={r.status}/></Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <GlassCard>
        <div className="text-sm text-slate-300 mb-3">Report Details</div>
        {!sel ? (
          <div className="h-64 flex items-center justify-center text-slate-500">Select a report</div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-lg font-semibold">{sel.id}</div>
              <StatusBadge status={sel.status} />
            </div>
            <div className="text-sm text-slate-400">Time: <span className="text-slate-200">{sel.ts}</span></div>
            <div className="text-sm text-slate-400">Machine: <span className="text-slate-200">{sel.machine}</span></div>
            <div className="text-sm text-slate-400">Defects: <span className="text-slate-200">{sel.defects}</span></div>
            <div className="text-sm text-slate-400">AI Confidence</div>
            <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-sky-400 to-fuchsia-400" style={{width: `${Math.round((sel.confidence||0)*100)}%`}} />
            </div>
            <div className="aspect-video overflow-hidden rounded-xl border border-white/10 bg-black">
              <img className="w-full h-full object-contain" src={`${API_BASE}${sel.snapshot_url}`} alt="snapshot"/>
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  );
}

function Th({ children }) { return <th className="px-3 py-2 text-left">{children}</th>; }
function Td({ children, className="" }) { return <td className={`px-3 py-2 ${className}`}>{children}</td>; }

function StatusBadge({ status }) {
  const bad = status === "FAILED";
  return (
    <span className={`px-2 py-1 rounded-md text-xs font-semibold ${bad ? "bg-rose-500/20 text-rose-300" : "bg-emerald-500/20 text-emerald-300"}`}>
      {bad ? "FAILED" : "PASSED"}
    </span>
  );
}

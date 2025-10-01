export default function Kpi({ title, value, subtitle, tone }) {
  const ring =
    tone === "good" ? "from-emerald-400 to-teal-400" :
    tone === "bad"  ? "from-rose-400 to-orange-400" :
                      "from-sky-400 to-fuchsia-400";
  return (
    <div className="relative">
      <div className={`absolute -inset-px rounded-2xl bg-gradient-to-r ${ring} opacity-10 blur-lg`} />
      <div className="relative rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-4">
        <div className="text-sm text-slate-400">{title}</div>
        <div className={`text-3xl font-semibold mt-1 bg-gradient-to-r ${ring} bg-clip-text text-transparent`}>
          {value}
        </div>
        {subtitle && <div className="text-xs text-slate-400 mt-1">{subtitle}</div>}
      </div>
    </div>
  );
}

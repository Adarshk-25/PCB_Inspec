export default function GlassCard({ className = "", children }) {
  return (
    <div
      className={`rounded-2xl border border-white/8 bg-white/[0.03] backdrop-blur
      shadow-[0_8px_28px_rgba(0,0,0,0.35)] ${className}`}
    >
      {children}
    </div>
  );
}

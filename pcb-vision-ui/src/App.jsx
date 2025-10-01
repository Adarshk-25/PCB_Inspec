import { NavLink, Routes, Route, Navigate } from "react-router-dom";
import Dashboard from "./pages/Dashboard.jsx";
import Live from "./pages/Live.jsx";
import Analysis from "./pages/Analysis.jsx";
import Reports from "./pages/Reports.jsx";
import Inspect from "./pages/Inspect.jsx";
import Settings from "./pages/Settings.jsx";

// ✅ add this (adjust the path/filename to match your asset)
import spiritLogo from "./assets/spirit-logo.png";

export default function App() {
  return (
    <div className="min-h-screen relative text-slate-200">
      {/* animated neon background */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-40
        bg-[radial-gradient(900px_450px_at_20%_-10%,#0f1a3a_10%,transparent),
            radial-gradient(800px_400px_at_80%_110%,#1b0f2d_10%,transparent),
            linear-gradient(180deg,#0b1220,#0b1220)]"
      />

      {/* header */}
      <header className="sticky top-0 z-10 border-b border-white/10 backdrop-blur bg-black/30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-6">
          {/* Left: Spirit NTT Data Logo */}
          <div className="flex items-center">
            <img
              src={spiritLogo}
              alt="Spirit NTT Data"
              className="h-8 w-auto object-contain"
            />
          </div>

          {/* Center: Navigation */}
          <nav className="flex gap-1 text-sm flex-1 justify-center">
            <Tab to="/dashboard">Dashboard</Tab>
            <Tab to="/live">Live</Tab>
            <Tab to="/analysis">Analysis</Tab>
            <Tab to="/inspect">Image Inspect</Tab>
            <Tab to="/reports">Reports</Tab>
            <Tab to="/settings">Settings</Tab>
          </nav>

          {/* Right: App title + Online indicator */}
          <div className="ml-auto text-xs flex items-center gap-3">
            <span className="text-lg font-semibold bg-gradient-to-r from-sky-400 to-fuchsia-400 bg-clip-text text-transparent">
              PCB Vision QC
            </span>
            <span className="flex items-center text-emerald-400 gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Online
            </span>
          </div>
        </div>
      </header>

      {/* content */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/live" element={<Live />} />
          <Route path="/analysis" element={<Analysis />} />
          <Route path="/inspect" element={<Inspect />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
    </div>
  );
}

function Tab({ to, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `px-3 py-2 rounded-xl transition
         ${isActive ? "bg-white/10 shadow-[0_0_20px_rgba(255,255,255,0.08)]" : "hover:bg-white/5"}`
      }
    >
      {children}
    </NavLink>
  );
}

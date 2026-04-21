import { BrowserRouter, Routes, Route, Navigate, NavLink } from 'react-router-dom';
import { GlobalProvider } from './context/GlobalContext';
import GoalSetup from './pages/GoalSetup';
import SenseiChat from './pages/SenseiChat';
import Verdict from './pages/Verdict';
import SpendRoast from './pages/SpendRoast';

function Navbar() {
  const links = [
    { to: '/goal', label: '目標 Goal' },
    { to: '/chat', label: '師匠 Chat' },
    { to: '/verdict', label: '審判 Verdict' },
    { to: '/roast', label: '炎上 Roast' },
  ];

  return (
    <nav className="bg-dojo-surface/80 backdrop-blur-md border-b border-dojo-border sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 flex items-center justify-between h-14">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <span className="text-dojo-accent font-black text-xl tracking-tight" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
            道場
          </span>
          <span className="font-black text-lg tracking-tight">
            Debj<span className="text-dojo-accent">Dojo</span>
          </span>
        </div>

        {/* Links */}
        <div className="flex items-center gap-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-md text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-dojo-accent/15 text-dojo-accent'
                    : 'text-dojo-text-muted hover:text-white hover:bg-dojo-card/50'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}

export default function App() {
  return (
    <GlobalProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<Navigate to="/goal" replace />} />
          <Route path="/goal" element={<GoalSetup />} />
          <Route path="/chat" element={<SenseiChat />} />
          <Route path="/verdict" element={<Verdict />} />
          <Route path="/roast" element={<SpendRoast />} />
        </Routes>
      </BrowserRouter>
    </GlobalProvider>
  );
}

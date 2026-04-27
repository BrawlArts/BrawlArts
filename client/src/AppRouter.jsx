import { Routes, Route } from 'react-router';
import Dashboard from './pages/Dashboard';
import InkSusApp from './App';
import PaintBrawl from './pages/PaintBrawl';

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/inksus" element={<InkSusApp />} />
      <Route path="/paintbrawl" element={<PaintBrawl />} />
    </Routes>
  );
}

import { Outlet, Link } from 'react-router-dom';
import Button from '../components/Button';

export default function RootLayout() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Shared Global Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <Link to="/" className="text-2xl font-black tracking-tight text-slate-900">
            VELLA<span className="text-blue-600">.</span>
          </Link>
          
          <nav className="flex items-center gap-4">
            {/* Kept only the portal entry button for the Admin */}
            <Button to="/login" variant="primary">Admin Portal</Button>
          </nav>
        </div>
      </header>

      {/* Dynamic Content Window */}
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
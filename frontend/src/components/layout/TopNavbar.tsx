import { useEffect, useState } from 'react';
import { Menu, User } from 'lucide-react';
import { MENU_ITEMS } from './Sidebar';

const API_BASE = 'http://localhost:5000/api';

interface AuthUser {
  fullName?: string | null;
  role?: string | null;
}

interface TopNavbarProps {
  activePage: string;
  toggleSidebar: () => void;
}

function formatRole(role: string | null | undefined): string {
  const normalized = role?.trim().toLowerCase();
  if (!normalized) return 'Account User';

  return normalized
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export default function TopNavbar({ activePage, toggleSidebar }: TopNavbarProps) {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    let cancelled = false;

    const loadCurrentUser = async () => {
      try {
        const response = await fetch(`${API_BASE}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) return;

        const data = await response.json() as { user?: AuthUser };
        if (!cancelled && data.user) setUser(data.user);
      } catch {
        // Keep the safe profile fallbacks when user details cannot be loaded.
      }
    };

    void loadCurrentUser();
    return () => {
      cancelled = true;
    };
  }, []);

  const displayName = user?.fullName?.trim() || 'User';
  const displayRole = formatRole(user?.role);

  return (
    <header className="h-20 bg-white border-b-2 border-[#0F2D52] shadow-sm flex items-center justify-between px-4 lg:px-8 z-10 shrink-0">
      <div className="flex items-center space-x-4">
        <button onClick={toggleSidebar} className="text-[#0F2D52] hover:bg-gray-100 p-2 rounded-lg">
          <Menu className="w-6 h-6" />
        </button>
        <h2 className="text-xl font-bold text-[#0F2D52] hidden sm:block">
          {MENU_ITEMS.find(item => item.id === activePage)?.label || 'Procurement Monitoring System'}
        </h2>
      </div>

      <div className="flex items-center">
        <div className="flex items-center space-x-3">
          <div className="hidden md:block text-right">
            <p className="text-sm font-semibold text-[#0F2D52]">{displayName}</p>
            <p className="text-xs text-[#333333]/70">{displayRole}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-[#F5F7FA] border border-gray-200 flex items-center justify-center overflow-hidden shadow-sm">
            <User className="w-6 h-6 text-[#0F2D52]" />
          </div>
        </div>
      </div>
    </header>
  );
}

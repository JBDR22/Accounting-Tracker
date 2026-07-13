import React from 'react';
import { Menu, Bell, User } from 'lucide-react';
import { MENU_ITEMS } from './Sidebar';

interface TopNavbarProps {
  activePage: string;
  toggleSidebar: () => void;
}

export default function TopNavbar({ activePage, toggleSidebar }: TopNavbarProps) {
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

      <div className="flex items-center space-x-6">
        <button className="relative text-[#333333] hover:text-[#0F2D52] transition-colors">
          <Bell className="w-6 h-6" />
          <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-[#C62828] rounded-full border-2 border-white"></span>
        </button>
        
        <div className="flex items-center space-x-3 pl-6 border-l border-gray-200">
          <div className="hidden md:block text-right">
            <p className="text-sm font-semibold text-[#0F2D52]">Eleanor Shellstrop</p>
            <p className="text-xs text-[#333333]/70">Chief Accountant</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-[#F5F7FA] border border-gray-200 flex items-center justify-center overflow-hidden shadow-sm">
            <User className="w-6 h-6 text-[#0F2D52]" />
          </div>
        </div>
      </div>
    </header>
  );
}
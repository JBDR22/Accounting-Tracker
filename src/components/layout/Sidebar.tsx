import React from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  FileStack, 
  Receipt, 
  ClipboardCheck, 
  FileSpreadsheet, 
  Building2, 
  X, 
  LogOut 
} from 'lucide-react';

export const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transaction-monitoring', label: 'Transaction Monitoring', icon: FileSpreadsheet },
  { id: 'purchase-request', label: 'Purchase Request', icon: FileText },
  { id: 'requisition-issue-slip', label: 'Requisition and Issue Slip', icon: FileStack },
  { id: 'petty-cash-voucher', label: 'Petty Cash Voucher', icon: Receipt },
  { id: 'inspection-acceptance', label: 'Inspection & Acceptance Report', icon: ClipboardCheck },
  { id: 'official-receipt', label: 'Official Receipt', icon: FileSpreadsheet },
];

interface SidebarProps {
  activePage: string;
  setActivePage: (page: string) => void;
  isSidebarOpen: boolean;
  closeSidebar: () => void;
  onLogout: () => void;
}

export default function Sidebar({ activePage, setActivePage, isSidebarOpen, closeSidebar, onLogout }: SidebarProps) {
  return (
    <aside 
      className={`fixed inset-y-0 left-0 z-30 w-72 bg-[#0F2D52] text-white transform transition-transform duration-300 ease-in-out flex flex-col shadow-xl ${
        isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex items-center justify-between h-20 px-6 border-b border-white/10">
        <div className="flex items-center space-x-3">
          <div className="bg-white/10 p-2 rounded-lg">
            <Building2 className="w-6 h-6 text-[#F4C542]" />
          </div>
          <span className="font-bold text-lg tracking-wide">SysAccnt</span>
        </div>
        <button onClick={closeSidebar} className="text-gray-300 hover:text-white">
          <X className="w-6 h-6" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => {
                setActivePage(item.id);
                closeSidebar();
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 group ${
                isActive 
                  ? 'bg-white/10 text-[#F4C542]' 
                  : 'text-gray-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-[#F4C542]' : 'text-gray-400 group-hover:text-white'}`} />
              <span className="font-medium text-left">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <button 
          onClick={onLogout}
          className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-300 hover:bg-[#C62828] hover:text-white transition-all duration-200"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </aside>
  );
}
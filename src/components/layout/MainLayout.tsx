import React, { useState, ReactNode } from 'react';
import Sidebar from './Sidebar';
import TopNavbar from './TopNavbar';

interface MainLayoutProps {
  activePage: string;
  setActivePage: (page: string) => void;
  onLogout: () => void;
  children: ReactNode;
}

export default function MainLayout({ activePage, setActivePage, onLogout, children }: MainLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);

  return (
    <div className="flex h-screen bg-[#F5F7FA] font-sans text-[#333333] overflow-hidden">
      
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-[#0F2D52]/50 z-20 lg:hidden transition-opacity"
          onClick={closeSidebar}
        ></div>
      )}

      <Sidebar 
        activePage={activePage} 
        setActivePage={setActivePage} 
        isSidebarOpen={isSidebarOpen} 
        closeSidebar={closeSidebar} 
        onLogout={onLogout} 
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopNavbar activePage={activePage} toggleSidebar={toggleSidebar} />

        <main className="flex-1 p-4 lg:p-8 overflow-y-auto">
          <div className="bg-white w-full h-full min-h-[500px] rounded-[12px] shadow-[0_4px_20px_rgb(0,0,0,0.03)] p-6 lg:p-8 flex flex-col">
             {children}
          </div>
        </main>
      </div>
    </div>
  );
}
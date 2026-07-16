import React, { useState } from 'react';
import { Building2 } from 'lucide-react';
import { Toaster } from 'sonner';
import MainLayout from './components/layout/MainLayout';
import PurchaseRequest from './pages/PurchaseRequest';
import RequisitionIssueSlip from './pages/RequisitionIssueSlip';
import Dashboard from './pages/Dashboard';
import TransactionMonitoring from './pages/TransactionMonitoring';
import PettyCashVoucher from './pages/PettyCashVoucher';
import InspectionAcceptanceReport from './pages/InspectionAcceptanceReport';
import OfficialReceipt from './pages/OfficialReceipt';
import { MENU_ITEMS } from './components/layout/Sidebar';

export default function AccountingTracker() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('token'));
  const [activePage, setActivePage] = useState('dashboard');
  
  if (!isLoggedIn) {
    return <LoginScreen onLogin={() => setIsLoggedIn(true)} />;
  }

  // Basic component router based on activePage state
  const renderActivePage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard setActivePage={setActivePage} />;
      case 'transaction-monitoring':
        return <TransactionMonitoring setActivePage={setActivePage} />;
      case 'purchase-request':
        return <PurchaseRequest />;
      case 'requisition-issue-slip':
        return <RequisitionIssueSlip />;
      case 'petty-cash-voucher':
        return <PettyCashVoucher />;
      case 'inspection-acceptance':
        return <InspectionAcceptanceReport />;
      case 'official-receipt':
        return <OfficialReceipt />;
      default:
        // Default placeholder for unbuilt pages
        return (
          <div className="opacity-0 hover:opacity-10 transition-opacity duration-300 w-full h-full flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg flex-1">
            <p className="text-xl font-medium text-[#0F2D52]">
              {MENU_ITEMS.find(item => item.id === activePage)?.label} Module Workspace
            </p>
            <p className="text-sm text-gray-500 mt-2">Ready for implementation</p>
          </div>
        );
    }
  };

  return (
    <>
      <Toaster position="top-center" duration={3000} richColors />
      <MainLayout 
        activePage={activePage} 
        setActivePage={setActivePage} 
        onLogout={() => {
          localStorage.removeItem('token');
          setIsLoggedIn(false);
        }}
      >
        {renderActivePage()}
      </MainLayout>
    </>
  );
}

// ==========================================
// LOGIN SCREEN COMPONENT
// ==========================================
function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setError('');
    
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Login failed');
      }

      localStorage.setItem('token', data.token);
      onLogin();
    } catch (err: any) {
      setError(err.message || 'An error occurred during login.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-4 font-sans text-[#333333] relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-[#0F2D52]/5 to-transparent pointer-events-none"></div>
      
      <div className="bg-white w-full max-w-md p-10 rounded-[12px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] z-10">
        
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-[#0F2D52] rounded-xl flex items-center justify-center mb-4 shadow-md">
            <Building2 className="text-white w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#0F2D52] text-center">Procurement Monitoring System</h1>
          <p className="text-[#333333]/70 text-sm mt-2 text-center">Please sign in to continue.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-100 text-[#C62828] text-sm rounded-lg flex items-center">
              {error}
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-[#333333] mb-1">Email</label>
            <input 
              type="text" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all"
              placeholder="Enter your email"
            />
          </div>
          
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-[#333333]">Password</label>
              <a href="#" className="text-sm text-[#0F2D52] hover:text-[#F4C542] transition-colors">Forgot Password?</a>
            </div>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all"
              placeholder="Enter your password"
            />
          </div>

          <button 
            type="submit" 
            className="w-full bg-[#0F2D52] hover:bg-[#F4C542] text-white hover:text-[#0F2D52] font-semibold py-3 px-4 rounded-lg transition-all duration-300 shadow-sm mt-4 flex justify-center items-center"
          >
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}
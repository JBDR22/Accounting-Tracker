import { useState } from 'react';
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
import Login from './pages/Login';
import Signup from './pages/Signup';

export default function AccountingTracker() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('token'));
  const [authPage, setAuthPage] = useState<'login' | 'signup'>('login');
  const [activePage, setActivePage] = useState('dashboard');
  
  if (!isLoggedIn) {
    return authPage === 'login'
      ? <Login onLogin={() => setIsLoggedIn(true)} onShowSignup={() => setAuthPage('signup')} />
      : <Signup onSignup={() => setIsLoggedIn(true)} onShowLogin={() => setAuthPage('login')} />;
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

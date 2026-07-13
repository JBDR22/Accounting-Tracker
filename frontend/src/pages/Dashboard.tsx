import { 
  FileText, 
  FileStack, 
  Receipt, 
  ClipboardCheck, 
  TrendingUp, 
  Clock, 
  CheckCircle,
  Plus,
  ArrowRight
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

// --- Dummy Data ---
const EXPENSE_DATA = [
  { name: 'Administrative', value: 45000 },
  { name: 'Finance', value: 25000 },
  { name: 'Operations', value: 65000 },
];

const COLORS = ['#0F2D52', '#F4C542', '#333333'];

const MONTHLY_TREND_DATA = [
  { name: 'Week 1', pr: 12, ris: 8 },
  { name: 'Week 2', pr: 19, ris: 15 },
  { name: 'Week 3', pr: 15, ris: 22 },
  { name: 'Week 4', pr: 25, ris: 18 },
];

const RECENT_ACTIVITY = [
  { id: 1, action: 'approved PR-2026-07-002', user: 'Eleanor Shellstrop', time: '2 hours ago', type: 'pr' },
  { id: 2, action: 'generated new RIS for HR Dept', user: 'Tahani Al-Jamil', time: '4 hours ago', type: 'ris' },
  { id: 3, action: 'liquidated Control Number 014', user: 'Jason Mendoza', time: '1 day ago', type: 'pcv' },
  { id: 4, action: 'submitted Inspection Report #005', user: 'Chidi Anagonye', time: '2 days ago', type: 'iar' },
];

const PENDING_APPROVALS = [
  { id: 1, doc: 'PR-2026-07-010', type: 'Purchase Request', urgency: 'High', date: '2026-07-06' },
  { id: 2, doc: 'RIS-2026-07-004', type: 'Requisition Slip', urgency: 'Medium', date: '2026-07-05' },
  { id: 3, doc: 'CTRL-015', type: 'Petty Cash Voucher', urgency: 'Low', date: '2026-07-04' },
];

interface DashboardProps {
  setActivePage: (page: string) => void;
}

export default function Dashboard({ setActivePage }: DashboardProps) {
  return (
    <div className="flex flex-col space-y-6 h-full pb-6">
      
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-[#0F2D52]">Dashboard Overview</h2>
          <p className="text-sm text-gray-500 mt-1">Welcome back, here is what's happening today.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setActivePage('purchase-request')}
            className="flex items-center space-x-2 bg-white border border-gray-200 hover:border-[#0F2D52] text-[#333333] hover:text-[#0F2D52] font-semibold py-2 px-4 rounded-lg transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New PR</span>
          </button>
          <button 
            onClick={() => setActivePage('requisition-issue-slip')}
            className="flex items-center space-x-2 bg-[#0F2D52] hover:bg-[#F4C542] text-white hover:text-[#0F2D52] font-semibold py-2 px-4 rounded-lg transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New RIS</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 shrink-0">
        
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between group hover:shadow-md transition-all">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Pending PRs</p>
            <h3 className="text-3xl font-bold text-[#0F2D52]">12</h3>
            <p className="text-xs text-[#C62828] mt-2 flex items-center font-medium"><Clock className="w-3 h-3 mr-1" /> Awaiting Approval</p>
          </div>
          <div className="w-12 h-12 rounded-full bg-[#0F2D52]/5 flex items-center justify-center group-hover:bg-[#0F2D52] transition-colors">
            <FileText className="w-6 h-6 text-[#0F2D52] group-hover:text-white transition-colors" />
          </div>
        </div>
        
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between group hover:shadow-md transition-all">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Issued RIS</p>
            <h3 className="text-3xl font-bold text-[#0F2D52]">45</h3>
            <p className="text-xs text-green-600 mt-2 flex items-center font-medium"><CheckCircle className="w-3 h-3 mr-1" /> This Month</p>
          </div>
          <div className="w-12 h-12 rounded-full bg-[#F4C542]/10 flex items-center justify-center group-hover:bg-[#F4C542] transition-colors">
            <FileStack className="w-6 h-6 text-[#F4C542] group-hover:text-[#0F2D52] transition-colors" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between group hover:shadow-md transition-all">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Petty Cash</p>
            <h3 className="text-3xl font-bold text-[#0F2D52]">$1,250</h3>
            <p className="text-xs text-gray-500 mt-2 flex items-center font-medium">Disbursed Q3</p>
          </div>
          <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center group-hover:bg-gray-200 transition-colors">
            <Receipt className="w-6 h-6 text-gray-600" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between group hover:shadow-md transition-all">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Inspections</p>
            <h3 className="text-3xl font-bold text-[#0F2D52]">8</h3>
            <p className="text-xs text-[#0F2D52] mt-2 flex items-center font-medium"><TrendingUp className="w-3 h-3 mr-1" /> +2 from last week</p>
          </div>
          <div className="w-12 h-12 rounded-full bg-[#0F2D52]/5 flex items-center justify-center group-hover:bg-[#0F2D52] transition-colors">
            <ClipboardCheck className="w-6 h-6 text-[#0F2D52] group-hover:text-white transition-colors" />
          </div>
        </div>

      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
        
        {/* Left Column (Charts) */}
        <div className="lg:col-span-2 space-y-6 flex flex-col">
          
          {/* Line Chart */}
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex-1 min-h-[300px] flex flex-col">
            <h3 className="text-lg font-bold text-[#0F2D52] mb-6">Document Volume Trend (Last 30 Days)</h3>
            <div className="flex-1 w-full min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={MONTHLY_TREND_DATA} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  <Line type="monotone" name="Purchase Requests" dataKey="pr" stroke="#0F2D52" strokeWidth={3} dot={{ r: 4, fill: '#0F2D52', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                  <Line type="monotone" name="Requisition Slips" dataKey="ris" stroke="#F4C542" strokeWidth={3} dot={{ r: 4, fill: '#F4C542', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Pending Approvals Table */}
          <div className="bg-white p-0 rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col shrink-0">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-[#F5F7FA]/50">
              <h3 className="text-lg font-bold text-[#0F2D52]">Needs Your Attention</h3>
              <button className="text-sm font-semibold text-[#0F2D52] hover:text-[#F4C542] transition-colors flex items-center">
                View All <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-white">
                  <tr>
                    <th className="p-4 text-xs font-semibold text-gray-500 uppercase border-b">Document</th>
                    <th className="p-4 text-xs font-semibold text-gray-500 uppercase border-b">Type</th>
                    <th className="p-4 text-xs font-semibold text-gray-500 uppercase border-b">Date</th>
                    <th className="p-4 text-xs font-semibold text-gray-500 uppercase border-b text-center">Urgency</th>
                  </tr>
                </thead>
                <tbody>
                  {PENDING_APPROVALS.map((doc) => (
                    <tr key={doc.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors cursor-pointer group">
                      <td className="p-4 font-medium text-[#0F2D52] group-hover:text-[#F4C542] transition-colors">{doc.doc}</td>
                      <td className="p-4 text-sm text-gray-600">{doc.type}</td>
                      <td className="p-4 text-sm text-gray-500">{doc.date}</td>
                      <td className="p-4 text-center">
                        <span className={`inline-block px-2.5 py-1 text-xs font-bold rounded-full ${
                          doc.urgency === 'High' ? 'bg-red-100 text-[#C62828]' : 
                          doc.urgency === 'Medium' ? 'bg-orange-100 text-orange-700' : 
                          'bg-green-100 text-green-700'
                        }`}>
                          {doc.urgency}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Right Column (Pie Chart & Activity) */}
        <div className="space-y-6 flex flex-col">
          
          {/* Donut Chart */}
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col shrink-0">
            <h3 className="text-lg font-bold text-[#0F2D52] mb-2">Expenses by Division</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={EXPENSE_DATA}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {EXPENSE_DATA.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: any) => `$${value?.toLocaleString() || '0'}`}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Activity Feed */}
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex-1 flex flex-col min-h-0">
            <h3 className="text-lg font-bold text-[#0F2D52] mb-6">Recent Activity</h3>
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-gray-200 before:to-transparent">
                
                {RECENT_ACTIVITY.map((activity) => (
                  <div key={activity.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    
                    {/* Icon */}
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-[#F5F7FA] text-[#0F2D52] shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                      {activity.type === 'pr' ? <FileText className="w-4 h-4" /> : 
                       activity.type === 'ris' ? <FileStack className="w-4 h-4" /> :
                       activity.type === 'pcv' ? <Receipt className="w-4 h-4" /> :
                       <ClipboardCheck className="w-4 h-4" />}
                    </div>
                    
                    {/* Content */}
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-gray-100 bg-white shadow-sm">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-[#0F2D52] text-sm">{activity.user}</span>
                        <span className="text-xs font-medium text-gray-400">{activity.time}</span>
                      </div>
                      <div className="text-sm text-gray-600">
                        {activity.action}
                      </div>
                    </div>
                  </div>
                ))}
                
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  TrendingUp, 
  Calculator, 
  PiggyBank, 
  FileText,
  Menu,
  X,
  DollarSign,
  Globe
} from 'lucide-react';

import Dashboard from './pages/Dashboard';
import Simulation from './pages/Simulation';
import Retirement from './pages/Retirement';
import TaxOptimizer from './pages/TaxOptimizer';
import Portfolio from './pages/Portfolio';
import { CurrencyProvider, useCurrency } from './CurrencyContext';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/simulation', icon: TrendingUp, label: 'Investment Simulator' },
  { path: '/retirement', icon: PiggyBank, label: 'Retirement Planner' },
  { path: '/tax', icon: FileText, label: 'Tax Optimizer' },
  { path: '/portfolio', icon: Calculator, label: 'Portfolio' },
];

function CurrencySelector() {
  const { currency, setCurrency, currencies, symbol } = useCurrency();
  
  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-lg">
      <Globe className="w-4 h-4 text-gray-500" />
      <select
        value={currency}
        onChange={(e) => setCurrency(e.target.value)}
        className="bg-transparent text-sm font-medium focus:outline-none cursor-pointer"
      >
        {currencies.map(c => (
          <option key={c.code} value={c.code}>
            {c.symbol} {c.code}
          </option>
        ))}
      </select>
    </div>
  );
}

function Sidebar({ isOpen, setIsOpen }) {
  const location = useLocation();

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 z-30 h-full w-64 bg-white shadow-xl transform transition-transform duration-300
        lg:translate-x-0 lg:static lg:z-0
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-2">
            <DollarSign className="w-8 h-8 text-primary-600" />
            <span className="text-xl font-bold text-gray-900">FinanceAI</span>
          </div>
          <button 
            className="lg:hidden"
            onClick={() => setIsOpen(false)}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Currency Selector in Sidebar */}
        <div className="p-4 border-b">
          <CurrencySelector />
        </div>

        <nav className="p-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-lg transition-colors
                  ${isActive 
                    ? 'bg-primary-100 text-primary-700' 
                    : 'text-gray-600 hover:bg-gray-100'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <CurrencyProvider>
      <Router>
        <div className="min-h-screen flex">
          <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
          
          <main className="flex-1 min-h-screen">
            {/* Mobile header */}
            <header className="lg:hidden bg-white shadow-sm p-4 flex items-center gap-4">
              <button onClick={() => setSidebarOpen(true)}>
                <Menu className="w-6 h-6" />
              </button>
              <h1 className="text-lg font-semibold">AI Financial Advisor</h1>
            </header>

            <div className="p-6">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/simulation" element={<Simulation />} />
                <Route path="/retirement" element={<Retirement />} />
                <Route path="/tax" element={<TaxOptimizer />} />
                <Route path="/portfolio" element={<Portfolio />} />
              </Routes>
            </div>
          </main>
        </div>
      </Router>
    </CurrencyProvider>
  );
}

export default App;

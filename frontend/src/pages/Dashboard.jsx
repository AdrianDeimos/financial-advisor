import { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  PiggyBank,
  AlertCircle,
  CheckCircle,
  Plus,
  Trash2
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { useCurrency } from '../CurrencyContext';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6b7280', '#14b8a6', '#f97316'];

const DEFAULT_EXPENSE_CATEGORIES = [
  { id: 1, name: 'Housing', amount: 0 },
  { id: 2, name: 'Transportation', amount: 0 },
  { id: 3, name: 'Food', amount: 0 },
  { id: 4, name: 'Utilities', amount: 0 },
  { id: 5, name: 'Insurance', amount: 0 },
  { id: 6, name: 'Entertainment', amount: 0 },
];

const DEFAULT_DEBTS = [
  { id: 1, type: 'Credit Card', balance: 0, rate: 20.0 },
  { id: 2, type: 'Car Loan', balance: 0, rate: 7.0 },
  { id: 3, type: 'Student Loan', balance: 0, rate: 5.0 },
];

function StatCard({ title, value, subtitle, icon: Icon, trend, trendValue, color = 'blue' }) {
  const colorClasses = {
    blue: { bg: 'bg-blue-100', text: 'text-blue-600' },
    green: { bg: 'bg-green-100', text: 'text-green-600' },
    red: { bg: 'bg-red-100', text: 'text-red-600' },
    yellow: { bg: 'bg-yellow-100', text: 'text-yellow-600' },
  };
  
  return (
    <div className="card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color]?.bg || colorClasses.blue.bg}`}>
          <Icon className={`w-6 h-6 ${colorClasses[color]?.text || colorClasses.blue.text}`} />
        </div>
      </div>
      {trendValue && (
        <div className={`flex items-center gap-1 mt-3 text-sm ${trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
          {trend === 'up' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
          <span>{trendValue}</span>
        </div>
      )}
    </div>
  );
}

function HealthScore({ score }) {
  const getColor = (s) => {
    if (s >= 80) return 'text-green-500';
    if (s >= 60) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getMessage = (s) => {
    if (s >= 80) return 'Excellent';
    if (s >= 60) return 'Good';
    if (s >= 40) return 'Fair';
    return 'Needs Attention';
  };

  return (
    <div className="card">
      <h3 className="text-lg font-semibold mb-4">Financial Health Score</h3>
      <div className="flex items-center justify-center">
        <div className="relative w-40 h-40">
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="80"
              cy="80"
              r="70"
              stroke="#e5e7eb"
              strokeWidth="12"
              fill="none"
            />
            <circle
              cx="80"
              cy="80"
              r="70"
              stroke={score >= 80 ? '#22c55e' : score >= 60 ? '#eab308' : '#ef4444'}
              strokeWidth="12"
              fill="none"
              strokeDasharray={`${score * 4.4} 440`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-4xl font-bold ${getColor(score)}`}>{score}</span>
            <span className="text-sm text-gray-500">{getMessage(score)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { formatCurrency, convertFromBase, convertToBase, symbol } = useCurrency();
  
  // Load saved data from localStorage
  const [monthlyIncome, setMonthlyIncome] = useState(() => {
    const saved = localStorage.getItem('dashboard_income');
    return saved ? JSON.parse(saved) : 0;
  });
  
  const [expenses, setExpenses] = useState(() => {
    const saved = localStorage.getItem('dashboard_expenses');
    return saved ? JSON.parse(saved) : DEFAULT_EXPENSE_CATEGORIES;
  });
  
  const [debts, setDebts] = useState(() => {
    const saved = localStorage.getItem('dashboard_debts');
    return saved ? JSON.parse(saved) : DEFAULT_DEBTS;
  });

  const [emergencyFund, setEmergencyFund] = useState(() => {
    const saved = localStorage.getItem('dashboard_emergency');
    return saved ? JSON.parse(saved) : 0;
  });

  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showAddDebt, setShowAddDebt] = useState(false);
  const [newExpense, setNewExpense] = useState({ name: '', amount: 0 });
  const [newDebt, setNewDebt] = useState({ type: '', balance: 0, rate: 0 });

  // Save to localStorage whenever data changes
  useEffect(() => {
    localStorage.setItem('dashboard_income', JSON.stringify(monthlyIncome));
  }, [monthlyIncome]);

  useEffect(() => {
    localStorage.setItem('dashboard_expenses', JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem('dashboard_debts', JSON.stringify(debts));
  }, [debts]);

  useEffect(() => {
    localStorage.setItem('dashboard_emergency', JSON.stringify(emergencyFund));
  }, [emergencyFund]);

  // Calculate totals
  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const totalDebt = debts.reduce((sum, d) => sum + d.balance, 0);
  const monthlySavings = monthlyIncome - totalExpenses;
  const savingsRate = monthlyIncome > 0 ? ((monthlySavings / monthlyIncome) * 100).toFixed(1) : 0;
  const debtToIncomeRatio = monthlyIncome > 0 ? ((totalDebt / (monthlyIncome * 12)) * 100).toFixed(0) : 0;
  const emergencyMonths = totalExpenses > 0 ? (emergencyFund / totalExpenses).toFixed(1) : 0;

  // Calculate financial health score
  const calculateHealthScore = () => {
    let score = 50;
    
    if (savingsRate >= 20) score += 25;
    else if (savingsRate >= 10) score += 15;
    else if (savingsRate > 0) score += 5;
    else if (savingsRate < 0) score -= 10;
    
    if (emergencyMonths >= 6) score += 15;
    else if (emergencyMonths >= 3) score += 10;
    else if (emergencyMonths >= 1) score += 5;
    
    if (debtToIncomeRatio < 20) score += 10;
    else if (debtToIncomeRatio < 40) score += 5;
    else if (debtToIncomeRatio > 50) score -= 10;
    
    const housingExpense = expenses.find(e => e.name.toLowerCase() === 'housing');
    if (housingExpense && monthlyIncome > 0) {
      const housingRatio = (housingExpense.amount / monthlyIncome) * 100;
      if (housingRatio <= 30) score += 5;
      else if (housingRatio > 40) score -= 5;
    }
    
    return Math.max(0, Math.min(100, score));
  };

  const healthScore = calculateHealthScore();

  // Generate recommendations
  const generateRecommendations = () => {
    const recs = [];
    
    const housingExpense = expenses.find(e => e.name.toLowerCase() === 'housing');
    if (housingExpense && monthlyIncome > 0) {
      const housingRatio = ((housingExpense.amount / monthlyIncome) * 100).toFixed(1);
      if (housingRatio <= 30) {
        recs.push(`Your housing costs are ${housingRatio}% of income - within the recommended 30% limit.`);
      } else {
        recs.push(`Your housing costs are ${housingRatio}% of income - consider reducing to below 30%.`);
      }
    }
    
    if (savingsRate < 20) {
      recs.push(`Your savings rate is ${savingsRate}%. Aim for at least 20% for long-term financial health.`);
    } else {
      recs.push(`Great job! Your ${savingsRate}% savings rate exceeds the recommended 20% target.`);
    }
    
    if (emergencyMonths < 3) {
      recs.push(`Your emergency fund covers ${emergencyMonths} months. Aim for 3-6 months of expenses.`);
    } else if (emergencyMonths >= 6) {
      recs.push(`Excellent! Your emergency fund of ${emergencyMonths} months provides strong financial security.`);
    } else {
      recs.push(`Your emergency fund covers ${emergencyMonths} months - good progress toward the 6-month goal.`);
    }
    
    if (totalDebt > 0) {
      const highInterestDebt = debts.filter(d => d.rate >= 15 && d.balance > 0);
      if (highInterestDebt.length > 0) {
        recs.push(`Consider prioritizing high-interest debt (${highInterestDebt.map(d => d.type).join(', ')}) to save on interest.`);
      }
    }
    
    return recs;
  };

  const recommendations = generateRecommendations();

  // Sort debts by interest rate (avalanche method)
  const sortedDebts = [...debts]
    .filter(d => d.balance > 0)
    .sort((a, b) => b.rate - a.rate)
    .map((d, i) => ({ ...d, priority: i + 1 }));

  // Expense chart data
  const expenseData = expenses
    .filter(e => e.amount > 0)
    .map(e => ({
      name: e.name,
      value: convertFromBase(e.amount)
    }));

  // Monthly trend data
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const currentMonth = new Date().getMonth();
  const monthlyData = monthNames.map((month, i) => {
    const variance = 1 + (Math.random() * 0.1 - 0.05);
    return {
      month,
      income: convertFromBase(monthlyIncome * (i <= currentMonth ? variance : 1)),
      expenses: convertFromBase(totalExpenses * (i <= currentMonth ? variance : 1))
    };
  });

  // Handlers
  const handleIncomeChange = (value) => {
    setMonthlyIncome(convertToBase(Number(value) || 0));
  };

  const handleEmergencyChange = (value) => {
    setEmergencyFund(convertToBase(Number(value) || 0));
  };

  const handleExpenseChange = (id, value) => {
    setExpenses(expenses.map(e => 
      e.id === id ? { ...e, amount: convertToBase(Number(value) || 0) } : e
    ));
  };

  const addExpense = () => {
    if (newExpense.name.trim()) {
      setExpenses([...expenses, { 
        id: Date.now(), 
        name: newExpense.name, 
        amount: convertToBase(Number(newExpense.amount) || 0)
      }]);
      setNewExpense({ name: '', amount: 0 });
      setShowAddExpense(false);
    }
  };

  const deleteExpense = (id) => {
    setExpenses(expenses.filter(e => e.id !== id));
  };

  const handleDebtChange = (id, field, value) => {
    setDebts(debts.map(d => 
      d.id === id ? { 
        ...d, 
        [field]: field === 'balance' ? convertToBase(Number(value) || 0) : Number(value) || 0 
      } : d
    ));
  };

  const addDebt = () => {
    if (newDebt.type.trim()) {
      setDebts([...debts, { 
        id: Date.now(), 
        type: newDebt.type, 
        balance: convertToBase(Number(newDebt.balance) || 0),
        rate: Number(newDebt.rate) || 0
      }]);
      setNewDebt({ type: '', balance: 0, rate: 0 });
      setShowAddDebt(false);
    }
  };

  const deleteDebt = (id) => {
    setDebts(debts.filter(d => d.id !== id));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500">Enter your financial data to see your personalized overview</p>
      </div>

      {/* Income & Emergency Fund Inputs */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Monthly Income & Savings</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Monthly Income</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">{symbol}</span>
              <input
                type="number"
                value={Math.round(convertFromBase(monthlyIncome)) || ''}
                onChange={(e) => handleIncomeChange(e.target.value)}
                placeholder="Enter your monthly income"
                className="input pl-16"
              />
            </div>
          </div>
          <div>
            <label className="label">Emergency Fund Balance</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">{symbol}</span>
              <input
                type="number"
                value={Math.round(convertFromBase(emergencyFund)) || ''}
                onChange={(e) => handleEmergencyChange(e.target.value)}
                placeholder="Your emergency savings"
                className="input pl-16"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Monthly Income"
          value={formatCurrency(monthlyIncome)}
          icon={DollarSign}
          color="blue"
        />
        <StatCard
          title="Monthly Expenses"
          value={formatCurrency(totalExpenses)}
          subtitle={monthlyIncome > 0 ? `${((totalExpenses / monthlyIncome) * 100).toFixed(1)}% of income` : ''}
          icon={TrendingDown}
          color={totalExpenses > monthlyIncome ? 'red' : 'yellow'}
        />
        <StatCard
          title="Savings Rate"
          value={`${savingsRate}%`}
          icon={PiggyBank}
          trend={savingsRate >= 20 ? 'up' : 'down'}
          trendValue={savingsRate >= 20 ? 'Above 20% target' : 'Below 20% target'}
          color={savingsRate >= 20 ? 'green' : 'yellow'}
        />
        <StatCard
          title="Total Debt"
          value={formatCurrency(totalDebt)}
          subtitle={`${debtToIncomeRatio}% DTI ratio`}
          icon={AlertCircle}
          color={totalDebt > 0 ? 'red' : 'green'}
        />
      </div>

      {/* Expenses Section */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Monthly Expenses</h3>
          <button
            onClick={() => setShowAddExpense(true)}
            className="btn-primary flex items-center gap-2 text-sm py-2"
          >
            <Plus className="w-4 h-4" />
            Add Category
          </button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {expenses.map((expense) => (
            <div key={expense.id} className="flex items-center gap-2">
              <div className="flex-1">
                <label className="text-sm text-gray-600">{expense.name}</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">{symbol}</span>
                  <input
                    type="number"
                    value={Math.round(convertFromBase(expense.amount)) || ''}
                    onChange={(e) => handleExpenseChange(expense.id, e.target.value)}
                    className="input pl-12 py-2 text-sm"
                    placeholder="0"
                  />
                </div>
              </div>
              <button
                onClick={() => deleteExpense(expense.id)}
                className="mt-5 text-gray-400 hover:text-red-500"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        {showAddExpense && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
              <h3 className="text-lg font-semibold mb-4">Add Expense Category</h3>
              <div className="space-y-4">
                <div>
                  <label className="label">Category Name</label>
                  <input
                    type="text"
                    value={newExpense.name}
                    onChange={(e) => setNewExpense({ ...newExpense, name: e.target.value })}
                    className="input"
                    placeholder="e.g., Subscriptions"
                  />
                </div>
                <div>
                  <label className="label">Monthly Amount</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">{symbol}</span>
                    <input
                      type="number"
                      value={newExpense.amount || ''}
                      onChange={(e) => setNewExpense({ ...newExpense, amount: Number(e.target.value) })}
                      className="input pl-12"
                      placeholder="0"
                    />
                  </div>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setShowAddExpense(false)} className="btn-secondary flex-1">Cancel</button>
                <button onClick={addExpense} className="btn-primary flex-1">Add Category</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Expense Breakdown</h3>
          {expenseData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={expenseData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {expenseData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-2 mt-4">
                {expenseData.map((item, index) => (
                  <div key={item.name} className="flex items-center gap-2 text-sm">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                    <span className="text-gray-600 truncate">{item.name}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-400">
              <p>Add expenses to see breakdown</p>
            </div>
          )}
        </div>

        <div className="card lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4">Income vs Expenses (6 Months)</h3>
          {monthlyIncome > 0 || totalExpenses > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" stroke="#6b7280" />
                <YAxis stroke="#6b7280" tickFormatter={(value) => formatCurrency(value)} />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Bar dataKey="income" fill="#3b82f6" name="Income" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" fill="#f59e0b" name="Expenses" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-72 text-gray-400">
              <p>Enter income and expenses to see trends</p>
            </div>
          )}
        </div>
      </div>

      {/* Debts Section */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Debts & Loans</h3>
          <button onClick={() => setShowAddDebt(true)} className="btn-primary flex items-center gap-2 text-sm py-2">
            <Plus className="w-4 h-4" />
            Add Debt
          </button>
        </div>
        
        <div className="space-y-3">
          {debts.map((debt) => (
            <div key={debt.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
              <div className="flex-1"><p className="font-medium">{debt.type}</p></div>
              <div className="flex items-center gap-3">
                <div>
                  <label className="text-xs text-gray-500">Balance</label>
                  <div className="relative">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500 text-sm">{symbol}</span>
                    <input
                      type="number"
                      value={Math.round(convertFromBase(debt.balance)) || ''}
                      onChange={(e) => handleDebtChange(debt.id, 'balance', e.target.value)}
                      className="input w-32 py-1 pl-10 text-sm"
                      placeholder="0"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-gray-500">APR %</label>
                  <input
                    type="number"
                    value={debt.rate || ''}
                    onChange={(e) => handleDebtChange(debt.id, 'rate', e.target.value)}
                    className="input w-20 py-1 text-sm"
                    placeholder="0"
                    step="0.1"
                  />
                </div>
                <button onClick={() => deleteDebt(debt.id)} className="text-gray-400 hover:text-red-500 mt-4">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {showAddDebt && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
              <h3 className="text-lg font-semibold mb-4">Add Debt</h3>
              <div className="space-y-4">
                <div>
                  <label className="label">Debt Type</label>
                  <input type="text" value={newDebt.type} onChange={(e) => setNewDebt({ ...newDebt, type: e.target.value })} className="input" placeholder="e.g., Personal Loan" />
                </div>
                <div>
                  <label className="label">Balance</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">{symbol}</span>
                    <input type="number" value={newDebt.balance || ''} onChange={(e) => setNewDebt({ ...newDebt, balance: Number(e.target.value) })} className="input pl-12" placeholder="0" />
                  </div>
                </div>
                <div>
                  <label className="label">Interest Rate (APR %)</label>
                  <input type="number" value={newDebt.rate || ''} onChange={(e) => setNewDebt({ ...newDebt, rate: Number(e.target.value) })} className="input" placeholder="0" step="0.1" />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setShowAddDebt(false)} className="btn-secondary flex-1">Cancel</button>
                <button onClick={addDebt} className="btn-primary flex-1">Add Debt</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <HealthScore score={healthScore} />

        <div className="card lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4">AI Recommendations</h3>
          {monthlyIncome > 0 ? (
            <>
              <div className="space-y-3">
                {recommendations.map((rec, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                    <CheckCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-gray-700">{rec}</p>
                  </div>
                ))}
              </div>

              {sortedDebts.length > 0 && (
                <div className="mt-6">
                  <h4 className="font-medium mb-3">Debt Payoff Priority (Avalanche Method)</h4>
                  <div className="space-y-2">
                    {sortedDebts.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-primary-600 text-white text-sm flex items-center justify-center">{item.priority}</span>
                          <span className="font-medium">{item.type}</span>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">{formatCurrency(item.balance)}</p>
                          <p className="text-sm text-red-600">{item.rate}% APR</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center justify-center h-48 text-gray-400">
              <p>Enter your financial data to receive personalized recommendations</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

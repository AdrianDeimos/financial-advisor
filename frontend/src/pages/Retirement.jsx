import { useState } from 'react';
import { 
  Calculator, 
  CheckCircle, 
  XCircle, 
  Target,
  Calendar,
  TrendingUp,
  Sparkles
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { useCurrency } from '../CurrencyContext';

function generateRetirementProjection(currentAge, retirementAge, currentSavings, monthlyContribution, risk) {
  const returns = { conservative: 0.05, moderate: 0.07, aggressive: 0.09 };
  const r = returns[risk];
  
  const years = retirementAge - currentAge;
  const data = [];
  let savings = currentSavings;
  
  for (let age = currentAge; age <= retirementAge; age++) {
    data.push({
      age,
      savings: Math.round(savings),
      year: age - currentAge
    });
    savings = (savings + monthlyContribution * 12) * (1 + r);
  }
  
  return data;
}

export default function Retirement() {
  const { formatCurrency, symbol, convertFromBase, convertToBase, localized, currency } = useCurrency();
  
  const [formData, setFormData] = useState({
    currentAge: 30,
    retirementAge: 65,
    currentSavings: 50000,
    monthlyContribution: 1000,
    monthlyRetirementExpense: 5000,
    socialSecurity: 2000,
    riskTolerance: 'moderate'
  });
  
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleCurrencyChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: convertToBase(Number(value)) }));
  };

  const calculateRetirement = () => {
    setLoading(true);
    
    setTimeout(() => {
      const projection = generateRetirementProjection(
        formData.currentAge,
        formData.retirementAge,
        formData.currentSavings,
        formData.monthlyContribution,
        formData.riskTolerance
      );
      
      const finalSavings = projection[projection.length - 1].savings;
      
      // Calculate how long savings will last
      const annualExpense = (formData.monthlyRetirementExpense - formData.socialSecurity) * 12;
      const yearsWillLast = annualExpense > 0 ? finalSavings / annualExpense : 100;
      
      // Using 4% rule
      const safeWithdrawal = finalSavings * 0.04 / 12;
      const canRetire = safeWithdrawal + formData.socialSecurity >= formData.monthlyRetirementExpense;
      
      // Calculate savings gap
      const requiredSavings = annualExpense / 0.04;
      const savingsGap = Math.max(0, requiredSavings - finalSavings);
      
      // FIRE calculation
      const fireNumber = (formData.monthlyRetirementExpense * 12) / 0.04;
      
      setResult({
        projection,
        canRetire,
        projectedSavings: finalSavings,
        yearsWillLast: Math.min(yearsWillLast, 100),
        savingsGap,
        safeMonthlyWithdrawal: safeWithdrawal + formData.socialSecurity,
        fireNumber,
        currentProgress: (formData.currentSavings / fireNumber) * 100
      });
      setLoading(false);
    }, 800);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Retirement Planner</h1>
        <p className="text-gray-500">Plan your path to financial independence</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Form */}
        <div className="card space-y-5">
          <h3 className="text-lg font-semibold">Your Information</h3>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Current Age</label>
              <input
                type="number"
                value={formData.currentAge}
                onChange={(e) => handleChange('currentAge', Number(e.target.value))}
                className="input"
              />
            </div>
            <div>
              <label className="label">Retirement Age</label>
              <input
                type="number"
                value={formData.retirementAge}
                onChange={(e) => handleChange('retirementAge', Number(e.target.value))}
                className="input"
              />
            </div>
          </div>

          <div>
            <label className="label">Current Retirement Savings</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 mr-1">{symbol}</span>
              <input
                type="number"
                value={Math.round(convertFromBase(formData.currentSavings))}
                onChange={(e) => handleCurrencyChange('currentSavings', e.target.value)}
                className="input pl-16"
              />
            </div>
          </div>

          <div>
            <label className="label">Monthly Contribution</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 mr-1">{symbol}</span>
              <input
                type="number"
                value={Math.round(convertFromBase(formData.monthlyContribution))}
                onChange={(e) => handleCurrencyChange('monthlyContribution', e.target.value)}
                className="input pl-16"
              />
            </div>
          </div>

          <div>
            <label className="label">Expected Monthly Expense in Retirement</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 mr-1">{symbol}</span>
              <input
                type="number"
                value={Math.round(convertFromBase(formData.monthlyRetirementExpense))}
                onChange={(e) => handleCurrencyChange('monthlyRetirementExpense', e.target.value)}
                className="input pl-16"
              />
            </div>
          </div>

          <div>
            <label className="label">{localized.socialSecurityLabel}</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 mr-1">{symbol}</span>
              <input
                type="number"
                value={Math.round(convertFromBase(formData.socialSecurity))}
                onChange={(e) => handleCurrencyChange('socialSecurity', e.target.value)}
                className="input pl-16"
              />
            </div>
          </div>

          <div>
            <label className="label">Investment Risk Tolerance</label>
            <select
              value={formData.riskTolerance}
              onChange={(e) => handleChange('riskTolerance', e.target.value)}
              className="input"
            >
              <option value="conservative">Conservative (5% return)</option>
              <option value="moderate">Moderate (7% return)</option>
              <option value="aggressive">Aggressive (9% return)</option>
            </select>
          </div>

          <button
            onClick={calculateRetirement}
            disabled={loading}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Calculator className="w-4 h-4" />
                Calculate Retirement
              </>
            )}
          </button>
        </div>

        {/* Results */}
        <div className="lg:col-span-2 space-y-6">
          {result ? (
            <>
              {/* Status Card */}
              <div className={`card ${result.canRetire ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'} border`}>
                <div className="flex items-start gap-4">
                  {result.canRetire ? (
                    <CheckCircle className="w-12 h-12 text-green-500" />
                  ) : (
                    <XCircle className="w-12 h-12 text-red-500" />
                  )}
                  <div>
                    <h3 className={`text-xl font-bold ${result.canRetire ? 'text-green-700' : 'text-red-700'}`}>
                      {result.canRetire ? 'You\'re on track for retirement!' : 'You may need to adjust your plan'}
                    </h3>
                    <p className="text-gray-600 mt-1">
                      {result.canRetire 
                        ? `Your projected savings can sustain ${Math.round(result.yearsWillLast)} years of retirement expenses.`
                        : `There's a gap of ${formatCurrency(result.savingsGap)} between your projected savings and what you need.`
                      }
                    </p>
                  </div>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="card text-center">
                  <Target className="w-8 h-8 text-primary-500 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">Projected Savings</p>
                  <p className="text-xl font-bold">{formatCurrency(result.projectedSavings)}</p>
                </div>
                <div className="card text-center">
                  <Calendar className="w-8 h-8 text-green-500 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">Years to Retirement</p>
                  <p className="text-xl font-bold">{formData.retirementAge - formData.currentAge}</p>
                </div>
                <div className="card text-center">
                  <TrendingUp className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">Safe Monthly Income</p>
                  <p className="text-xl font-bold">{formatCurrency(result.safeMonthlyWithdrawal)}</p>
                </div>
                <div className="card text-center">
                  <Sparkles className="w-8 h-8 text-purple-500 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">FIRE Number</p>
                  <p className="text-xl font-bold">{formatCurrency(result.fireNumber)}</p>
                </div>
              </div>

              {/* FIRE Progress */}
              <div className="card">
                <h3 className="text-lg font-semibold mb-4">Financial Independence Progress</h3>
                <div className="mb-2 flex justify-between text-sm">
                  <span>Current Progress</span>
                  <span className="font-medium">{result.currentProgress.toFixed(1)}%</span>
                </div>
                <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(result.currentProgress, 100)}%` }}
                  />
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  FIRE Number: {formatCurrency(result.fireNumber)} (25x annual expenses)
                </p>
              </div>

              {/* Projection Chart */}
              <div className="card">
                <h3 className="text-lg font-semibold mb-4">Savings Projection</h3>
                <ResponsiveContainer width="100%" height={350}>
                  <LineChart data={result.projection}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="age" 
                      stroke="#6b7280"
                      label={{ value: 'Age', position: 'insideBottom', offset: -5 }}
                    />
                    <YAxis 
                      stroke="#6b7280"
                      tickFormatter={(value) => formatCurrency(value)}
                    />
                    <Tooltip 
                      formatter={(value) => formatCurrency(value)}
                      labelFormatter={(label) => `Age ${label}`}
                    />
                    <ReferenceLine 
                      x={formData.retirementAge} 
                      stroke="#ef4444" 
                      strokeDasharray="5 5"
                      label={{ value: 'Retirement', position: 'top' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="savings" 
                      stroke="#3b82f6" 
                      strokeWidth={3}
                      dot={false}
                      name="Projected Savings"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <div className="card flex flex-col items-center justify-center h-96 text-gray-400">
              <Calculator className="w-16 h-16 mb-4" />
              <p className="text-lg">Enter your details and calculate to see your retirement projection</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

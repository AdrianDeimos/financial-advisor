import { useState } from 'react';
import { Play, Info, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area
} from 'recharts';
import { useCurrency } from '../CurrencyContext';

const STRATEGIES = {
  conservative: {
    allocation: { stocks: 30, bonds: 50, cash: 15, real_estate: 5 },
    expected_return: '5.0%',
    volatility: '8.0%',
    description: 'Lower risk, stable returns. Best for near-term goals or risk-averse investors.'
  },
  moderate: {
    allocation: { stocks: 50, bonds: 30, cash: 5, real_estate: 10, commodities: 5 },
    expected_return: '7.0%',
    volatility: '12.0%',
    description: 'Balanced approach. Good for medium-term goals with some market exposure.'
  },
  aggressive: {
    allocation: { stocks: 70, bonds: 10, real_estate: 10, crypto: 5, commodities: 5 },
    expected_return: '9.0%',
    volatility: '18.0%',
    description: 'Higher risk, higher potential returns. Best for long-term goals.'
  }
};

function generateMockSimulation(initial, monthly, years, risk) {
  const returns = { conservative: 0.05, moderate: 0.07, aggressive: 0.09 };
  const volatility = { conservative: 0.08, moderate: 0.12, aggressive: 0.18 };
  
  const r = returns[risk];
  const v = volatility[risk];
  
  const data = [];
  let p10 = initial, p50 = initial, p90 = initial;
  
  for (let year = 0; year <= years; year++) {
    data.push({
      year,
      pessimistic: Math.round(p10),
      expected: Math.round(p50),
      optimistic: Math.round(p90),
      invested: initial + monthly * 12 * year
    });
    
    // Simplified projection
    p10 = (p10 + monthly * 12) * (1 + r - v);
    p50 = (p50 + monthly * 12) * (1 + r);
    p90 = (p90 + monthly * 12) * (1 + r + v);
  }
  
  return data;
}

export default function Simulation() {
  const { formatCurrency, symbol, convertFromBase, convertToBase } = useCurrency();
  
  const [initialInvestment, setInitialInvestment] = useState(10000);
  const [monthlyContribution, setMonthlyContribution] = useState(500);
  const [years, setYears] = useState(20);
  const [riskTolerance, setRiskTolerance] = useState('moderate');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const runSimulation = () => {
    setLoading(true);
    // Simulate API call delay
    setTimeout(() => {
      const data = generateMockSimulation(
        initialInvestment,
        monthlyContribution,
        years,
        riskTolerance
      );
      
      const finalExpected = data[data.length - 1].expected;
      const totalInvested = data[data.length - 1].invested;
      
      setResults({
        data,
        finalValues: {
          pessimistic: data[data.length - 1].pessimistic,
          expected: finalExpected,
          optimistic: data[data.length - 1].optimistic
        },
        totalInvested,
        totalGain: finalExpected - totalInvested,
        returnPercent: ((finalExpected - totalInvested) / totalInvested * 100).toFixed(1)
      });
      setLoading(false);
    }, 1000);
  };

  const strategy = STRATEGIES[riskTolerance];

  // Convert results data for display
  const displayData = results?.data.map(d => ({
    year: d.year,
    pessimistic: convertFromBase(d.pessimistic),
    expected: convertFromBase(d.expected),
    optimistic: convertFromBase(d.optimistic),
    invested: convertFromBase(d.invested)
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Investment Simulator</h1>
        <p className="text-gray-500">Monte Carlo simulation to project your investment growth</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Form */}
        <div className="card space-y-6">
          <h3 className="text-lg font-semibold">Simulation Parameters</h3>
          
          <div>
            <label className="label">Initial Investment</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 mr-1">{symbol}</span>
              <input
                type="number"
                value={Math.round(convertFromBase(initialInvestment))}
                onChange={(e) => setInitialInvestment(convertToBase(Number(e.target.value)))}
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
                value={Math.round(convertFromBase(monthlyContribution))}
                onChange={(e) => setMonthlyContribution(convertToBase(Number(e.target.value)))}
                className="input pl-16"
              />
            </div>
          </div>

          <div>
            <label className="label">Investment Period (Years)</label>
            <input
              type="range"
              min="1"
              max="40"
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-sm text-gray-500">
              <span>1 year</span>
              <span className="font-medium text-primary-600">{years} years</span>
              <span>40 years</span>
            </div>
          </div>

          <div>
            <label className="label">Risk Tolerance</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.keys(STRATEGIES).map((level) => (
                <button
                  key={level}
                  onClick={() => setRiskTolerance(level)}
                  className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                    riskTolerance === level
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {level.charAt(0).toUpperCase() + level.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={runSimulation}
            disabled={loading}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Play className="w-4 h-4" />
                Run Simulation
              </>
            )}
          </button>
        </div>

        {/* Strategy Info */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Selected Strategy</h3>
          <div className="space-y-4">
            <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-lg">
              <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-gray-700">{strategy.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-green-50 rounded-lg">
                <p className="text-sm text-gray-500">Expected Return</p>
                <p className="text-xl font-bold text-green-600">{strategy.expected_return}</p>
              </div>
              <div className="p-3 bg-orange-50 rounded-lg">
                <p className="text-sm text-gray-500">Volatility</p>
                <p className="text-xl font-bold text-orange-600">{strategy.volatility}</p>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Asset Allocation</p>
              {Object.entries(strategy.allocation).map(([asset, percent]) => (
                <div key={asset} className="mb-2">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="capitalize">{asset.replace('_', ' ')}</span>
                    <span>{percent}%</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary-500 rounded-full"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Results Summary */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Projected Results</h3>
          {results ? (
            <div className="space-y-4">
              <div className="p-4 bg-gradient-to-r from-primary-500 to-primary-600 rounded-lg text-white">
                <p className="text-sm opacity-90">Expected Final Value</p>
                <p className="text-3xl font-bold">{formatCurrency(results.finalValues.expected)}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-red-50 rounded-lg">
                  <div className="flex items-center gap-1 text-red-600 mb-1">
                    <TrendingDown className="w-4 h-4" />
                    <span className="text-xs">Pessimistic (10%)</span>
                  </div>
                  <p className="font-bold">{formatCurrency(results.finalValues.pessimistic)}</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-1 text-green-600 mb-1">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-xs">Optimistic (90%)</span>
                  </div>
                  <p className="font-bold">{formatCurrency(results.finalValues.optimistic)}</p>
                </div>
              </div>

              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Total Invested</span>
                  <span className="font-medium">{formatCurrency(results.totalInvested)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Total Gain (Expected)</span>
                  <span className="font-medium text-green-600">+{formatCurrency(results.totalGain)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Total Return</span>
                  <span className="font-medium text-green-600">+{results.returnPercent}%</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400">
              <AlertTriangle className="w-12 h-12 mb-2" />
              <p>Run a simulation to see results</p>
            </div>
          )}
        </div>
      </div>

      {/* Chart */}
      {results && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Projected Growth Over Time</h3>
          <ResponsiveContainer width="100%" height={400}>
            <AreaChart data={displayData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="year" 
                stroke="#6b7280"
                label={{ value: 'Years', position: 'insideBottom', offset: -5 }}
              />
              <YAxis 
                stroke="#6b7280"
                tickFormatter={(value) => formatCurrency(value)}
              />
              <Tooltip 
                formatter={(value) => formatCurrency(value)}
                labelFormatter={(label) => `Year ${label}`}
              />
              <Legend />
              <Area 
                type="monotone" 
                dataKey="optimistic" 
                stroke="#22c55e" 
                fill="#dcfce7"
                name="Optimistic (90%)"
              />
              <Area 
                type="monotone" 
                dataKey="expected" 
                stroke="#3b82f6" 
                fill="#dbeafe"
                name="Expected (50%)"
              />
              <Area 
                type="monotone" 
                dataKey="pessimistic" 
                stroke="#ef4444" 
                fill="#fee2e2"
                name="Pessimistic (10%)"
              />
              <Line 
                type="monotone" 
                dataKey="invested" 
                stroke="#6b7280" 
                strokeDasharray="5 5"
                name="Total Invested"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

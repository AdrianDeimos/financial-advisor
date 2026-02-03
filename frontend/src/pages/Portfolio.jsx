import { useState } from 'react';
import { Plus, Trash2, RefreshCw, TrendingUp, TrendingDown, PieChart as PieChartIcon } from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend
} from 'recharts';
import { useCurrency } from '../CurrencyContext';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const SAMPLE_HOLDINGS = [
  { id: 1, symbol: 'VTI', name: 'Vanguard Total Stock Market ETF', quantity: 50, purchasePrice: 200, currentPrice: 245, assetType: 'stock' },
  { id: 2, symbol: 'BND', name: 'Vanguard Total Bond Market ETF', quantity: 100, purchasePrice: 80, currentPrice: 76, assetType: 'bond' },
  { id: 3, symbol: 'VNQ', name: 'Vanguard Real Estate ETF', quantity: 30, purchasePrice: 85, currentPrice: 92, assetType: 'real_estate' },
  { id: 4, symbol: 'AAPL', name: 'Apple Inc.', quantity: 20, purchasePrice: 150, currentPrice: 185, assetType: 'stock' },
  { id: 5, symbol: 'MSFT', name: 'Microsoft Corp.', quantity: 15, purchasePrice: 280, currentPrice: 380, assetType: 'stock' },
];

const TARGET_ALLOCATIONS = {
  conservative: { stock: 30, bond: 50, cash: 15, real_estate: 5 },
  moderate: { stock: 50, bond: 30, cash: 10, real_estate: 10 },
  aggressive: { stock: 70, bond: 15, cash: 5, real_estate: 10 }
};

export default function Portfolio() {
  const { formatCurrency, symbol: currencySymbol, convertFromBase, convertToBase } = useCurrency();
  
  const [holdings, setHoldings] = useState(SAMPLE_HOLDINGS);
  const [showAddForm, setShowAddForm] = useState(false);
  const [targetAllocation, setTargetAllocation] = useState('moderate');
  const [newHolding, setNewHolding] = useState({
    symbol: '',
    name: '',
    quantity: 0,
    purchasePrice: 0,
    currentPrice: 0,
    assetType: 'stock'
  });

  // Calculate portfolio metrics
  const totalValue = holdings.reduce((sum, h) => sum + h.quantity * h.currentPrice, 0);
  const totalCost = holdings.reduce((sum, h) => sum + h.quantity * h.purchasePrice, 0);
  const totalGainLoss = totalValue - totalCost;
  const totalReturn = totalCost > 0 ? (totalGainLoss / totalCost * 100) : 0;

  // Calculate allocation
  const allocationByType = holdings.reduce((acc, h) => {
    const value = h.quantity * h.currentPrice;
    acc[h.assetType] = (acc[h.assetType] || 0) + value;
    return acc;
  }, {});

  const allocationPercent = Object.entries(allocationByType).map(([name, value]) => ({
    name: name.replace('_', ' ').charAt(0).toUpperCase() + name.replace('_', ' ').slice(1),
    value: Math.round(value),
    percent: ((value / totalValue) * 100).toFixed(1)
  }));

  // Rebalancing suggestions
  const target = TARGET_ALLOCATIONS[targetAllocation];
  const rebalanceSuggestions = Object.entries(target).map(([assetType, targetPercent]) => {
    const currentValue = allocationByType[assetType] || 0;
    const currentPercent = totalValue > 0 ? (currentValue / totalValue * 100) : 0;
    const diff = targetPercent - currentPercent;
    const diffValue = (diff / 100) * totalValue;
    
    return {
      assetType: assetType.replace('_', ' '),
      currentPercent: currentPercent.toFixed(1),
      targetPercent,
      diff: diff.toFixed(1),
      action: diff > 2 ? 'buy' : diff < -2 ? 'sell' : 'hold',
      amount: Math.abs(diffValue).toFixed(0)
    };
  }).filter(s => Math.abs(parseFloat(s.diff)) > 2);

  const addHolding = () => {
    if (newHolding.symbol && newHolding.quantity > 0) {
      setHoldings([...holdings, { ...newHolding, id: Date.now() }]);
      setNewHolding({
        symbol: '',
        name: '',
        quantity: 0,
        purchasePrice: 0,
        currentPrice: 0,
        assetType: 'stock'
      });
      setShowAddForm(false);
    }
  };

  const removeHolding = (id) => {
    setHoldings(holdings.filter(h => h.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Portfolio</h1>
          <p className="text-gray-500">Track and manage your investments</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Holding
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card">
          <p className="text-sm text-gray-500">Total Value</p>
          <p className="text-2xl font-bold">{formatCurrency(totalValue)}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Total Cost</p>
          <p className="text-2xl font-bold">{formatCurrency(totalCost)}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Total Gain/Loss</p>
          <p className={`text-2xl font-bold ${totalGainLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {totalGainLoss >= 0 ? '+' : ''}{formatCurrency(totalGainLoss)}
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Total Return</p>
          <p className={`text-2xl font-bold ${totalReturn >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {totalReturn >= 0 ? '+' : ''}{totalReturn.toFixed(1)}%
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Holdings Table */}
        <div className="card lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4">Holdings</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-gray-500 border-b">
                  <th className="pb-3">Symbol</th>
                  <th className="pb-3">Qty</th>
                  <th className="pb-3">Price</th>
                  <th className="pb-3">Value</th>
                  <th className="pb-3">Gain/Loss</th>
                  <th className="pb-3"></th>
                </tr>
              </thead>
              <tbody>
                {holdings.map((holding) => {
                  const value = holding.quantity * holding.currentPrice;
                  const cost = holding.quantity * holding.purchasePrice;
                  const gainLoss = value - cost;
                  const returnPct = (gainLoss / cost * 100);
                  
                  return (
                    <tr key={holding.id} className="border-b last:border-0">
                      <td className="py-3">
                        <div>
                          <p className="font-semibold">{holding.symbol}</p>
                          <p className="text-xs text-gray-500 truncate max-w-[150px]">{holding.name}</p>
                        </div>
                      </td>
                      <td className="py-3">{holding.quantity}</td>
                      <td className="py-3">{formatCurrency(holding.currentPrice)}</td>
                      <td className="py-3 font-medium">{formatCurrency(value)}</td>
                      <td className="py-3">
                        <div className={`flex items-center gap-1 ${gainLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {gainLoss >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                          <span>{returnPct >= 0 ? '+' : ''}{returnPct.toFixed(1)}%</span>
                        </div>
                      </td>
                      <td className="py-3">
                        <button
                          onClick={() => removeHolding(holding.id)}
                          className="text-gray-400 hover:text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Allocation Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <PieChartIcon className="w-5 h-5" />
            Asset Allocation
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={allocationPercent}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
              >
                {allocationPercent.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => formatCurrency(value)} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-4">
            {allocationPercent.map((item, index) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span>{item.name}</span>
                </div>
                <span className="font-medium">{item.percent}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Rebalancing */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <RefreshCw className="w-5 h-5" />
            Rebalancing Suggestions
          </h3>
          <select
            value={targetAllocation}
            onChange={(e) => setTargetAllocation(e.target.value)}
            className="input w-auto"
          >
            <option value="conservative">Conservative</option>
            <option value="moderate">Moderate</option>
            <option value="aggressive">Aggressive</option>
          </select>
        </div>
        
        {rebalanceSuggestions.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {rebalanceSuggestions.map((suggestion) => (
              <div 
                key={suggestion.assetType}
                className={`p-4 rounded-lg ${
                  suggestion.action === 'buy' ? 'bg-green-50' : 'bg-red-50'
                }`}
              >
                <p className="font-medium capitalize">{suggestion.assetType}</p>
                <p className="text-sm text-gray-600">
                  {suggestion.currentPercent}% → {suggestion.targetPercent}%
                </p>
                <p className={`text-lg font-bold mt-2 ${
                  suggestion.action === 'buy' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {suggestion.action === 'buy' ? 'Buy' : 'Sell'} {formatCurrency(parseInt(suggestion.amount))}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-500 py-8">
            Your portfolio is well balanced! No rebalancing needed.
          </p>
        )}
      </div>

      {/* Add Holding Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Add New Holding</h3>
            
            <div className="space-y-4">
              <div>
                <label className="label">Symbol</label>
                <input
                  type="text"
                  value={newHolding.symbol}
                  onChange={(e) => setNewHolding({...newHolding, symbol: e.target.value.toUpperCase()})}
                  className="input"
                  placeholder="e.g., AAPL"
                />
              </div>
              
              <div>
                <label className="label">Name</label>
                <input
                  type="text"
                  value={newHolding.name}
                  onChange={(e) => setNewHolding({...newHolding, name: e.target.value})}
                  className="input"
                  placeholder="e.g., Apple Inc."
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Quantity</label>
                  <input
                    type="number"
                    value={newHolding.quantity}
                    onChange={(e) => setNewHolding({...newHolding, quantity: Number(e.target.value)})}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Asset Type</label>
                  <select
                    value={newHolding.assetType}
                    onChange={(e) => setNewHolding({...newHolding, assetType: e.target.value})}
                    className="input"
                  >
                    <option value="stock">Stock</option>
                    <option value="bond">Bond</option>
                    <option value="real_estate">Real Estate</option>
                    <option value="crypto">Crypto</option>
                    <option value="cash">Cash</option>
                  </select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Purchase Price</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 mr-1">{currencySymbol}</span>
                    <input
                      type="number"
                      value={newHolding.purchasePrice}
                      onChange={(e) => setNewHolding({...newHolding, purchasePrice: Number(e.target.value)})}
                      className="input pl-16"
                    />
                  </div>
                </div>
                <div>
                  <label className="label">Current Price</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 mr-1">{currencySymbol}</span>
                    <input
                      type="number"
                      value={newHolding.currentPrice}
                      onChange={(e) => setNewHolding({...newHolding, currentPrice: Number(e.target.value)})}
                      className="input pl-12"
                    />
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAddForm(false)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={addHolding}
                className="btn-primary flex-1"
              >
                Add Holding
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

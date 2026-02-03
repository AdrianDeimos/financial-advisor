import { useState, useEffect } from 'react';
import { Calculator, Lightbulb, DollarSign, Percent, TrendingDown } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';
import { useCurrency } from '../CurrencyContext';

function calculateTax(income, brackets) {
  let tax = 0;
  let prevLimit = 0;
  
  for (const bracket of brackets) {
    if (income <= prevLimit) break;
    const taxableInBracket = Math.min(income, bracket.limit) - prevLimit;
    tax += taxableInBracket * (bracket.rate / 100);
    prevLimit = bracket.limit;
  }
  
  return tax;
}

export default function TaxOptimizer() {
  const { formatCurrency, symbol, convertFromBase, convertToBase, localized, currency } = useCurrency();
  
  const [formData, setFormData] = useState({
    annualIncome: 100000,
    filingStatus: 'single',
    region: localized.regions[0]?.value || 'CA',
    retirementContributions: 0,
    itemizedDeductions: 0,
    capitalGains: 0,
    capitalLosses: 0
  });
  
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // Reset region when currency changes
  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      region: localized.regions[0]?.value || 'CA',
      filingStatus: localized.filingStatuses[0]?.value || 'single'
    }));
    setResult(null);
  }, [currency]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleCurrencyChange = (field, value) => {
    const baseValue = convertToBase(Number(value) || 0);
    setFormData(prev => ({ ...prev, [field]: baseValue }));
  };

  const calculateTaxes = () => {
    setLoading(true);
    
    setTimeout(() => {
      const standardDeduction = localized.standardDeduction[formData.filingStatus === 'married_jointly' || formData.filingStatus === 'married' ? 'married' : 'single'];
      const deduction = Math.max(standardDeduction, formData.itemizedDeductions);
      
      // Current tax using localized brackets
      const currentTaxable = Math.max(0, formData.annualIncome - deduction - formData.retirementContributions);
      const currentFederal = calculateTax(currentTaxable, localized.taxBrackets);
      
      // Regional tax
      const selectedRegion = localized.regions.find(r => r.value === formData.region);
      const regionRate = selectedRegion?.taxRate || 0;
      const currentRegional = currentTaxable * regionRate;
      const currentTotal = currentFederal + currentRegional;
      
      // Optimized contributions
      const maxRetirement = localized.maxRetirement;
      const maxHSA = localized.maxHSA;
      const optimizedContributions = Math.max(formData.retirementContributions, maxRetirement + maxHSA);
      const optimizedTaxable = Math.max(0, formData.annualIncome - deduction - optimizedContributions);
      const optimizedFederal = calculateTax(optimizedTaxable, localized.taxBrackets);
      const optimizedRegional = optimizedTaxable * regionRate;
      const optimizedTotal = optimizedFederal + optimizedRegional;
      
      // Social contributions (FICA for US, SSS/PhilHealth for PH)
      let socialSecurity, medicare;
      if (currency === 'PHP') {
        // Philippine contributions (simplified)
        socialSecurity = Math.min(formData.annualIncome, 1000000) * 0.045; // SSS
        medicare = formData.annualIncome * 0.025; // PhilHealth
      } else {
        socialSecurity = Math.min(formData.annualIncome, 168600) * 0.062;
        medicare = formData.annualIncome * 0.0145;
      }
      
      // Recommendations based on currency
      const recommendations = [];
      if (currency === 'PHP') {
        if (formData.retirementContributions < maxRetirement) {
          recommendations.push({
            title: 'Maximize SSS/GSIS Contributions',
            description: `Voluntary SSS contributions can reduce your taxable income and increase your future pension benefits.`,
            impact: 'high'
          });
        }
        recommendations.push({
          title: 'Pag-IBIG MP2 Savings',
          description: 'Consider MP2 savings for tax-free dividends (typically 5-7% annually) and additional retirement funds.',
          impact: 'high'
        });
        if (formData.capitalGains > 0) {
          recommendations.push({
            title: 'Stock Transaction Tax',
            description: 'Stock sales are subject to 0.6% stock transaction tax. Consider holding period for better tax treatment.',
            impact: 'medium'
          });
        }
      } else {
        if (formData.retirementContributions < maxRetirement) {
          recommendations.push({
            title: 'Maximize 401(k) Contributions',
            description: `You can contribute ${formatCurrency(maxRetirement - formData.retirementContributions)} more to your 401(k), potentially saving ${formatCurrency(Math.round((maxRetirement - formData.retirementContributions) * 0.24))} in taxes.`,
            impact: 'high'
          });
        }
        if (maxHSA > 0) {
          recommendations.push({
            title: 'Consider HSA Contributions',
            description: `Contribute up to ${formatCurrency(maxHSA)} to an HSA for triple tax benefits: deductible, grows tax-free, tax-free withdrawals for medical expenses.`,
            impact: 'high'
          });
        }
        if (formData.capitalGains > 0) {
          recommendations.push({
            title: 'Tax-Loss Harvesting',
            description: 'Consider selling losing investments to offset your capital gains and reduce tax liability.',
            impact: 'medium'
          });
        }
        if (formData.itemizedDeductions < standardDeduction) {
          recommendations.push({
            title: 'Deduction Bunching Strategy',
            description: 'Consider bunching charitable donations in alternating years to exceed the standard deduction.',
            impact: 'low'
          });
        }
      }
      
      setResult({
        currentTax: Math.round(currentTotal),
        optimizedTax: Math.round(optimizedTotal),
        potentialSavings: Math.round(currentTotal - optimizedTotal),
        effectiveRate: ((currentTotal / formData.annualIncome) * 100).toFixed(1),
        marginalRate: currency === 'PHP' ? 25 : 24,
        breakdown: {
          federal: Math.round(currentFederal),
          regional: Math.round(currentRegional),
          socialSecurity: Math.round(socialSecurity),
          medicare: Math.round(medicare)
        },
        recommendations,
        takeHome: formData.annualIncome - currentTotal - socialSecurity - medicare
      });
      
      setLoading(false);
    }, 600);
  };

  const taxBreakdownData = result ? [
    { name: currency === 'PHP' ? 'Income Tax' : 'Federal', value: result.breakdown.federal, fill: '#3b82f6' },
    { name: currency === 'PHP' ? 'Regional' : 'State', value: result.breakdown.regional, fill: '#10b981' },
    { name: currency === 'PHP' ? 'SSS' : 'Social Security', value: result.breakdown.socialSecurity, fill: '#f59e0b' },
    { name: currency === 'PHP' ? 'PhilHealth' : 'Medicare', value: result.breakdown.medicare, fill: '#ef4444' }
  ] : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tax Optimizer</h1>
        <p className="text-gray-500">Optimize your tax strategy and maximize savings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Form */}
        <div className="card space-y-5">
          <h3 className="text-lg font-semibold">Tax Information</h3>
          
          <div>
            <label className="label">Annual Income</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 mr-1">{symbol}</span>
              <input
                type="number"
                value={Math.round(convertFromBase(formData.annualIncome))}
                onChange={(e) => handleCurrencyChange('annualIncome', e.target.value)}
                className="input pl-16"
              />
            </div>
          </div>

          <div>
            <label className="label">Filing Status</label>
            <select
              value={formData.filingStatus}
              onChange={(e) => handleChange('filingStatus', e.target.value)}
              className="input"
            >
              {localized.filingStatuses.map(status => (
                <option key={status.value} value={status.value}>{status.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">{localized.regionLabel}</label>
            <select
              value={formData.region}
              onChange={(e) => handleChange('region', e.target.value)}
              className="input"
            >
              {localized.regions.map(region => (
                <option key={region.value} value={region.value}>{region.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">{localized.retirementLabel}</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 mr-1">{symbol}</span>
              <input
                type="number"
                value={Math.round(convertFromBase(formData.retirementContributions))}
                onChange={(e) => handleCurrencyChange('retirementContributions', e.target.value)}
                className="input pl-16"
              />
            </div>
          </div>

          <div>
            <label className="label">Itemized Deductions</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 mr-1">{symbol}</span>
              <input
                type="number"
                value={Math.round(convertFromBase(formData.itemizedDeductions))}
                onChange={(e) => handleCurrencyChange('itemizedDeductions', e.target.value)}
                className="input pl-16"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Capital Gains</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 mr-1">{symbol}</span>
                <input
                  type="number"
                  value={Math.round(convertFromBase(formData.capitalGains))}
                  onChange={(e) => handleCurrencyChange('capitalGains', e.target.value)}
                  className="input pl-16"
                />
              </div>
            </div>
            <div>
              <label className="label">Capital Losses</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 mr-1">{symbol}</span>
                <input
                  type="number"
                  value={Math.round(convertFromBase(formData.capitalLosses))}
                  onChange={(e) => handleCurrencyChange('capitalLosses', e.target.value)}
                  className="input pl-16"
                />
              </div>
            </div>
          </div>

          <button
            onClick={calculateTaxes}
            disabled={loading}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Calculator className="w-4 h-4" />
                Calculate Taxes
              </>
            )}
          </button>
        </div>

        {/* Results */}
        <div className="lg:col-span-2 space-y-6">
          {result ? (
            <>
              {/* Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="card text-center">
                  <DollarSign className="w-8 h-8 text-red-500 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">Current Tax</p>
                  <p className="text-xl font-bold">{formatCurrency(result.currentTax)}</p>
                </div>
                <div className="card text-center">
                  <TrendingDown className="w-8 h-8 text-green-500 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">Potential Savings</p>
                  <p className="text-xl font-bold text-green-600">{formatCurrency(result.potentialSavings)}</p>
                </div>
                <div className="card text-center">
                  <Percent className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">Effective Rate</p>
                  <p className="text-xl font-bold">{result.effectiveRate}%</p>
                </div>
                <div className="card text-center">
                  <DollarSign className="w-8 h-8 text-primary-500 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">Take Home</p>
                  <p className="text-xl font-bold">{formatCurrency(Math.round(result.takeHome))}</p>
                </div>
              </div>

              {/* Tax Breakdown Chart */}
              <div className="card">
                <h3 className="text-lg font-semibold mb-4">Tax Breakdown</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={taxBreakdownData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis type="number" tickFormatter={(v) => formatCurrency(v)} />
                    <YAxis dataKey="name" type="category" width={100} />
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                      {taxBreakdownData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Recommendations */}
              <div className="card">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-yellow-500" />
                  Tax Optimization Recommendations
                </h3>
                <div className="space-y-4">
                  {result.recommendations.map((rec, index) => (
                    <div 
                      key={index} 
                      className={`p-4 rounded-lg border-l-4 ${
                        rec.impact === 'high' 
                          ? 'bg-green-50 border-green-500' 
                          : rec.impact === 'medium'
                            ? 'bg-yellow-50 border-yellow-500'
                            : 'bg-blue-50 border-blue-500'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="font-semibold">{rec.title}</h4>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          rec.impact === 'high' 
                            ? 'bg-green-200 text-green-800' 
                            : rec.impact === 'medium'
                              ? 'bg-yellow-200 text-yellow-800'
                              : 'bg-blue-200 text-blue-800'
                        }`}>
                          {rec.impact} impact
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{rec.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="card flex flex-col items-center justify-center h-96 text-gray-400">
              <Calculator className="w-16 h-16 mb-4" />
              <p className="text-lg">Enter your tax information to see optimization suggestions</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

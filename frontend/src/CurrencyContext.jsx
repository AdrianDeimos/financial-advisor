import { createContext, useContext, useState, useEffect } from 'react';

const CurrencyContext = createContext();

// Exchange rate: 1 USD = ~56 PHP (approximate)
const EXCHANGE_RATES = {
  USD: 1,
  PHP: 56
};

const CURRENCY_SYMBOLS = {
  USD: '$ ',
  PHP: '₱ '
};

const CURRENCY_NAMES = {
  USD: 'US Dollar',
  PHP: 'Philippine Peso'
};

// Localized content for each currency/country
const LOCALIZED_CONTENT = {
  USD: {
    regionLabel: 'State',
    regions: [
      { value: 'CA', label: 'California', taxRate: 0.093 },
      { value: 'NY', label: 'New York', taxRate: 0.085 },
      { value: 'TX', label: 'Texas (No State Tax)', taxRate: 0 },
      { value: 'FL', label: 'Florida (No State Tax)', taxRate: 0 },
      { value: 'WA', label: 'Washington (No State Tax)', taxRate: 0 },
      { value: 'IL', label: 'Illinois', taxRate: 0.0495 },
      { value: 'PA', label: 'Pennsylvania', taxRate: 0.0307 },
      { value: 'OH', label: 'Ohio', taxRate: 0.04 },
      { value: 'GA', label: 'Georgia', taxRate: 0.055 },
      { value: 'NC', label: 'North Carolina', taxRate: 0.0525 }
    ],
    retirementLabel: 'Retirement Contributions (401k, IRA)',
    socialSecurityLabel: 'Expected Social Security (Monthly)',
    taxBrackets: [
      { limit: 11600, rate: 10 },
      { limit: 47150, rate: 12 },
      { limit: 100525, rate: 22 },
      { limit: 191950, rate: 24 },
      { limit: 243725, rate: 32 },
      { limit: 609350, rate: 35 },
      { limit: Infinity, rate: 37 }
    ],
    filingStatuses: [
      { value: 'single', label: 'Single' },
      { value: 'married_jointly', label: 'Married Filing Jointly' },
      { value: 'married_separately', label: 'Married Filing Separately' },
      { value: 'head_of_household', label: 'Head of Household' }
    ],
    standardDeduction: { single: 14600, married: 29200 },
    maxRetirement: 23000,
    maxHSA: 4150
  },
  PHP: {
    regionLabel: 'Region',
    regions: [
      { value: 'NCR', label: 'NCR (Metro Manila)', taxRate: 0 },
      { value: 'CAR', label: 'CAR (Cordillera)', taxRate: 0 },
      { value: 'R1', label: 'Region I (Ilocos)', taxRate: 0 },
      { value: 'R2', label: 'Region II (Cagayan Valley)', taxRate: 0 },
      { value: 'R3', label: 'Region III (Central Luzon)', taxRate: 0 },
      { value: 'R4A', label: 'Region IV-A (CALABARZON)', taxRate: 0 },
      { value: 'R4B', label: 'Region IV-B (MIMAROPA)', taxRate: 0 },
      { value: 'R5', label: 'Region V (Bicol)', taxRate: 0 },
      { value: 'R6', label: 'Region VI (Western Visayas)', taxRate: 0 },
      { value: 'R7', label: 'Region VII (Central Visayas)', taxRate: 0 },
      { value: 'R11', label: 'Region XI (Davao)', taxRate: 0 },
      { value: 'BARMM', label: 'BARMM (Bangsamoro)', taxRate: 0 }
    ],
    retirementLabel: 'SSS/GSIS/Pag-IBIG Contributions',
    socialSecurityLabel: 'Expected SSS/GSIS Pension (Monthly)',
    taxBrackets: [
      { limit: 250000, rate: 0 },
      { limit: 400000, rate: 15 },
      { limit: 800000, rate: 20 },
      { limit: 2000000, rate: 25 },
      { limit: 8000000, rate: 30 },
      { limit: Infinity, rate: 35 }
    ],
    filingStatuses: [
      { value: 'single', label: 'Single' },
      { value: 'married', label: 'Married' },
      { value: 'head_of_family', label: 'Head of Family' }
    ],
    standardDeduction: { single: 0, married: 0 },
    maxRetirement: 100000,
    maxHSA: 0
  }
};

export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState(() => {
    // Load from localStorage if available
    const saved = localStorage.getItem('preferredCurrency');
    return saved || 'USD';
  });

  useEffect(() => {
    localStorage.setItem('preferredCurrency', currency);
  }, [currency]);

  const formatCurrency = (amount, showSymbol = true) => {
    if (amount === null || amount === undefined) return showSymbol ? `${CURRENCY_SYMBOLS[currency]}0` : '0';
    
    // Convert from USD (base) to selected currency
    const converted = amount * EXCHANGE_RATES[currency];
    
    const formatted = new Intl.NumberFormat(currency === 'PHP' ? 'en-PH' : 'en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.round(converted));
    
    return showSymbol ? `${CURRENCY_SYMBOLS[currency]}${formatted}` : formatted;
  };

  const formatCurrencyFull = (amount) => {
    if (amount === null || amount === undefined) return `${CURRENCY_SYMBOLS[currency]}0.00`;
    
    const converted = amount * EXCHANGE_RATES[currency];
    
    return new Intl.NumberFormat(currency === 'PHP' ? 'en-PH' : 'en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(converted);
  };

  const convertToBase = (amount) => {
    // Convert from selected currency to USD (base)
    return amount / EXCHANGE_RATES[currency];
  };

  const convertFromBase = (amount) => {
    // Convert from USD (base) to selected currency
    return amount * EXCHANGE_RATES[currency];
  };

  const value = {
    currency,
    setCurrency,
    symbol: CURRENCY_SYMBOLS[currency],
    currencyName: CURRENCY_NAMES[currency],
    exchangeRate: EXCHANGE_RATES[currency],
    formatCurrency,
    formatCurrencyFull,
    convertToBase,
    convertFromBase,
    localized: LOCALIZED_CONTENT[currency],
    currencies: Object.keys(CURRENCY_SYMBOLS).map(code => ({
      code,
      symbol: CURRENCY_SYMBOLS[code],
      name: CURRENCY_NAMES[code]
    }))
  };

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}

export default CurrencyContext;

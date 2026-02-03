import axios from 'axios';

const API_BASE = '/api';

export const api = {
  // Financial Analysis
  createProfile: (data) => axios.post(`${API_BASE}/financial/profile`, data),
  getProfile: (userId) => axios.get(`${API_BASE}/financial/profile/${userId}`),
  getSpendingAnalysis: (userId) => axios.get(`${API_BASE}/financial/spending-analysis/${userId}`),
  getDebtAnalysis: (userId) => axios.get(`${API_BASE}/financial/debt-analysis/${userId}`),

  // Investment Simulation
  runSimulation: (data) => axios.post(`${API_BASE}/simulation/monte-carlo`, data),
  getStrategies: () => axios.get(`${API_BASE}/simulation/strategies`),
  compareStrategies: (data) => axios.post(`${API_BASE}/simulation/compare-strategies`, null, { params: data }),
  calculateGoalProbability: (data) => axios.post(`${API_BASE}/simulation/goal-probability`, null, { params: data }),

  // Predictions
  predictRetirement: (data) => axios.post(`${API_BASE}/prediction/retirement`, data),
  getRetirementProjection: (userId) => axios.get(`${API_BASE}/prediction/retirement-projection/${userId}`),
  calculateFire: (data) => axios.post(`${API_BASE}/prediction/financial-independence`, null, { params: data }),

  // Tax
  optimizeTaxes: (data) => axios.post(`${API_BASE}/tax/optimize`, data),
  getTaxBrackets: (status) => axios.get(`${API_BASE}/tax/brackets/${status}`),
  getContributionLimits: () => axios.get(`${API_BASE}/tax/contribution-limits`),
  estimateTaxes: (data) => axios.post(`${API_BASE}/tax/estimate`, null, { params: data }),

  // Portfolio
  createPortfolio: (data) => axios.post(`${API_BASE}/portfolio`, data),
  getPortfolio: (id) => axios.get(`${API_BASE}/portfolio/${id}`),
  getUserPortfolios: (userId) => axios.get(`${API_BASE}/portfolio/user/${userId}`),
  addHolding: (portfolioId, data) => axios.post(`${API_BASE}/portfolio/${portfolioId}/holdings`, data),
  getRebalanceSuggestions: (portfolioId, allocation) => 
    axios.get(`${API_BASE}/portfolio/${portfolioId}/rebalance`, { params: { target_allocation: allocation } }),
};

export default api;

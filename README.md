# AI Financial Advisor

A comprehensive AI-powered financial planning application with investment simulation, retirement prediction, and tax optimization.

## Features

### 📊 Dashboard
- Financial health score
- Spending analysis with recommendations
- Debt analysis with payoff priority
- Income vs expenses tracking

### 📈 Investment Simulator
- Monte Carlo simulations for investment projections
- Multiple risk tolerance strategies (Conservative, Moderate, Aggressive)
- Visual projections with confidence intervals
- Goal probability calculator

### 🏖️ Retirement Planner
- Retirement savings projections
- FIRE (Financial Independence, Retire Early) calculator
- Social Security integration
- Years until retirement countdown

### 💰 Tax Optimizer
- Federal and state tax calculations
- Tax bracket visualization
- Personalized optimization recommendations
- 401(k), IRA, and HSA contribution strategies

### 📁 Portfolio Management
- Holdings tracking with real-time performance
- Asset allocation visualization
- Rebalancing suggestions
- Diversification analysis

## Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **SQLAlchemy** - ORM for database management
- **SQLite** - Lightweight database
- **NumPy** - Numerical computations for simulations
- **Pydantic** - Data validation

### Frontend
- **React 18** - UI library
- **Vite** - Build tool
- **Tailwind CSS** - Utility-first styling
- **Recharts** - Data visualization
- **React Router** - Navigation
- **Axios** - HTTP client
- **Lucide React** - Icons

## Getting Started

### Prerequisites
- Python 3.9+
- Node.js 18+
- npm or yarn

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run the server
uvicorn app.main:app --reload --port 8000
```

The API will be available at http://localhost:8000

API Documentation: http://localhost:8000/docs

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

The frontend will be available at http://localhost:3000

## API Endpoints

### Financial Analysis
- `POST /api/financial/profile` - Create/update financial profile
- `GET /api/financial/profile/{user_id}` - Get financial profile
- `GET /api/financial/spending-analysis/{user_id}` - Analyze spending patterns
- `GET /api/financial/debt-analysis/{user_id}` - Analyze debt situation

### Investment Simulation
- `POST /api/simulation/monte-carlo` - Run Monte Carlo simulation
- `GET /api/simulation/strategies` - Get investment strategies
- `POST /api/simulation/compare-strategies` - Compare all strategies
- `POST /api/simulation/goal-probability` - Calculate goal probability

### Predictions
- `POST /api/prediction/retirement` - Predict retirement readiness
- `GET /api/prediction/retirement-projection/{user_id}` - Get retirement projection
- `POST /api/prediction/financial-independence` - Calculate FIRE number

### Tax Optimization
- `POST /api/tax/optimize` - Get tax optimization recommendations
- `GET /api/tax/brackets/{filing_status}` - Get tax brackets
- `GET /api/tax/contribution-limits` - Get retirement contribution limits
- `POST /api/tax/estimate` - Quick tax estimate

### Portfolio
- `POST /api/portfolio` - Create portfolio
- `GET /api/portfolio/{id}` - Get portfolio with metrics
- `GET /api/portfolio/user/{user_id}` - Get all user portfolios
- `POST /api/portfolio/{id}/holdings` - Add holding
- `GET /api/portfolio/{id}/rebalance` - Get rebalancing suggestions

## Project Structure

```
financial-advisor/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py           # FastAPI application
│   │   ├── database.py       # Database configuration
│   │   ├── models.py         # SQLAlchemy models
│   │   ├── schemas.py        # Pydantic schemas
│   │   └── routers/
│   │       ├── financial.py  # Financial analysis endpoints
│   │       ├── simulation.py # Investment simulation
│   │       ├── prediction.py # Retirement predictions
│   │       ├── tax.py        # Tax optimization
│   │       └── portfolio.py  # Portfolio management
│   └── requirements.txt
│
└── frontend/
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx
    │   ├── api.js            # API client
    │   ├── index.css
    │   └── pages/
    │       ├── Dashboard.jsx
    │       ├── Simulation.jsx
    │       ├── Retirement.jsx
    │       ├── TaxOptimizer.jsx
    │       └── Portfolio.jsx
    ├── package.json
    ├── vite.config.js
    └── tailwind.config.js
```

## License

MIT License

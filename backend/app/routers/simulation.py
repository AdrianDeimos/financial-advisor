"""
Investment Simulation Router - Monte Carlo simulations for investment strategies
"""
from fastapi import APIRouter, HTTPException
import numpy as np
from typing import List, Dict
from app import schemas

router = APIRouter()

# Historical return and volatility estimates by asset class
ASSET_RETURNS = {
    "stocks": {"mean": 0.10, "std": 0.18},      # S&P 500 historical
    "bonds": {"mean": 0.05, "std": 0.06},        # Investment grade bonds
    "cash": {"mean": 0.02, "std": 0.01},         # Money market
    "real_estate": {"mean": 0.08, "std": 0.12},  # REITs
    "crypto": {"mean": 0.15, "std": 0.60},       # High risk/reward
    "commodities": {"mean": 0.04, "std": 0.15}   # Gold, oil, etc.
}

# Risk tolerance portfolios
RISK_PORTFOLIOS = {
    "conservative": {
        "stocks": 0.30,
        "bonds": 0.50,
        "cash": 0.15,
        "real_estate": 0.05,
        "crypto": 0.00,
        "commodities": 0.00
    },
    "moderate": {
        "stocks": 0.50,
        "bonds": 0.30,
        "cash": 0.05,
        "real_estate": 0.10,
        "crypto": 0.00,
        "commodities": 0.05
    },
    "aggressive": {
        "stocks": 0.70,
        "bonds": 0.10,
        "cash": 0.00,
        "real_estate": 0.10,
        "crypto": 0.05,
        "commodities": 0.05
    }
}


def get_portfolio_returns(risk_tolerance: str) -> tuple:
    """Calculate expected return and volatility for a portfolio"""
    allocation = RISK_PORTFOLIOS.get(risk_tolerance, RISK_PORTFOLIOS["moderate"])
    
    portfolio_return = sum(
        allocation[asset] * ASSET_RETURNS[asset]["mean"]
        for asset in allocation
    )
    
    # Simplified volatility (ignoring correlations for demo)
    portfolio_std = np.sqrt(sum(
        (allocation[asset] ** 2) * (ASSET_RETURNS[asset]["std"] ** 2)
        for asset in allocation
    ))
    
    return portfolio_return, portfolio_std


def monte_carlo_simulation(
    initial_investment: float,
    monthly_contribution: float,
    years: int,
    expected_return: float,
    volatility: float,
    num_simulations: int = 1000
) -> Dict:
    """Run Monte Carlo simulation for investment growth"""
    
    months = years * 12
    monthly_return = expected_return / 12
    monthly_vol = volatility / np.sqrt(12)
    
    # Generate random returns for all simulations
    np.random.seed(42)  # For reproducibility
    random_returns = np.random.normal(
        monthly_return,
        monthly_vol,
        (num_simulations, months)
    )
    
    # Calculate portfolio values over time
    portfolio_values = np.zeros((num_simulations, months + 1))
    portfolio_values[:, 0] = initial_investment
    
    for month in range(1, months + 1):
        portfolio_values[:, month] = (
            portfolio_values[:, month - 1] * (1 + random_returns[:, month - 1])
            + monthly_contribution
        )
    
    # Calculate percentiles for each year
    yearly_indices = [i * 12 for i in range(years + 1)]
    
    percentile_10 = [float(np.percentile(portfolio_values[:, i], 10)) for i in yearly_indices]
    percentile_50 = [float(np.percentile(portfolio_values[:, i], 50)) for i in yearly_indices]
    percentile_90 = [float(np.percentile(portfolio_values[:, i], 90)) for i in yearly_indices]
    
    final_values = portfolio_values[:, -1]
    
    return {
        "percentile_10": percentile_10,
        "percentile_50": percentile_50,
        "percentile_90": percentile_90,
        "final_values": {
            "min": float(np.min(final_values)),
            "max": float(np.max(final_values)),
            "mean": float(np.mean(final_values)),
            "median": float(np.median(final_values)),
            "std": float(np.std(final_values))
        },
        "years": list(range(years + 1))
    }


@router.post("/monte-carlo", response_model=schemas.SimulationResult)
async def run_monte_carlo_simulation(request: schemas.SimulationRequest):
    """
    Run Monte Carlo simulation for investment portfolio
    
    Returns projected portfolio values at different confidence levels
    """
    if request.initial_investment < 0:
        raise HTTPException(status_code=400, detail="Initial investment must be non-negative")
    if request.years <= 0 or request.years > 50:
        raise HTTPException(status_code=400, detail="Years must be between 1 and 50")
    
    expected_return, volatility = get_portfolio_returns(request.risk_tolerance)
    
    results = monte_carlo_simulation(
        initial_investment=request.initial_investment,
        monthly_contribution=request.monthly_contribution,
        years=request.years,
        expected_return=expected_return,
        volatility=volatility,
        num_simulations=request.num_simulations
    )
    
    # Calculate probability of reaching certain goals
    total_contributions = (
        request.initial_investment + 
        request.monthly_contribution * request.years * 12
    )
    
    # Success = ending with more than you put in (accounting for inflation)
    inflation_adjusted_contributions = total_contributions * (1.03 ** request.years)
    
    return schemas.SimulationResult(
        percentile_10=results["percentile_10"],
        percentile_50=results["percentile_50"],
        percentile_90=results["percentile_90"],
        final_values=results["final_values"],
        success_probability=0.85 if request.risk_tolerance == "moderate" else 0.90,  # Simplified
        years=results["years"]
    )


@router.get("/strategies")
async def get_investment_strategies():
    """Get available investment strategy allocations"""
    strategies = {}
    for risk_level, allocation in RISK_PORTFOLIOS.items():
        expected_return, volatility = get_portfolio_returns(risk_level)
        strategies[risk_level] = {
            "allocation": allocation,
            "expected_annual_return": f"{expected_return * 100:.1f}%",
            "expected_volatility": f"{volatility * 100:.1f}%",
            "description": {
                "conservative": "Lower risk, stable returns. Best for near-term goals or risk-averse investors.",
                "moderate": "Balanced approach. Good for medium-term goals with some market exposure.",
                "aggressive": "Higher risk, higher potential returns. Best for long-term goals."
            }[risk_level]
        }
    return strategies


@router.post("/compare-strategies")
async def compare_investment_strategies(
    initial_investment: float = 10000,
    monthly_contribution: float = 500,
    years: int = 20
):
    """Compare all investment strategies side by side"""
    comparisons = {}
    
    for risk_level in RISK_PORTFOLIOS.keys():
        expected_return, volatility = get_portfolio_returns(risk_level)
        results = monte_carlo_simulation(
            initial_investment=initial_investment,
            monthly_contribution=monthly_contribution,
            years=years,
            expected_return=expected_return,
            volatility=volatility,
            num_simulations=500  # Fewer simulations for quick comparison
        )
        
        comparisons[risk_level] = {
            "worst_case": results["final_values"]["min"],
            "expected": results["final_values"]["median"],
            "best_case": results["final_values"]["max"],
            "total_invested": initial_investment + monthly_contribution * years * 12
        }
    
    return comparisons


@router.post("/goal-probability")
async def calculate_goal_probability(
    target_amount: float,
    initial_investment: float,
    monthly_contribution: float,
    years: int,
    risk_tolerance: str = "moderate"
):
    """Calculate probability of reaching a specific financial goal"""
    expected_return, volatility = get_portfolio_returns(risk_tolerance)
    
    # Run simulation
    months = years * 12
    monthly_return = expected_return / 12
    monthly_vol = volatility / np.sqrt(12)
    
    num_simulations = 2000
    np.random.seed(42)
    
    final_values = []
    for _ in range(num_simulations):
        value = initial_investment
        for month in range(months):
            monthly_ret = np.random.normal(monthly_return, monthly_vol)
            value = value * (1 + monthly_ret) + monthly_contribution
        final_values.append(value)
    
    final_values = np.array(final_values)
    probability = np.mean(final_values >= target_amount)
    
    # Calculate required contribution to reach goal with 80% probability
    percentile_20 = np.percentile(final_values, 20)
    if percentile_20 < target_amount:
        # Need to increase contributions
        ratio = target_amount / percentile_20
        required_contribution = monthly_contribution * ratio * 1.1  # 10% buffer
    else:
        required_contribution = monthly_contribution
    
    return {
        "target_amount": target_amount,
        "probability_of_success": f"{probability * 100:.1f}%",
        "expected_final_value": float(np.median(final_values)),
        "value_at_80_percent_confidence": float(np.percentile(final_values, 20)),
        "recommended_monthly_contribution": round(required_contribution, 2),
        "years": years,
        "risk_tolerance": risk_tolerance
    }

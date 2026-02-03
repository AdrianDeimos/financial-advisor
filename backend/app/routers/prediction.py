"""
Prediction Router - Retirement predictions and financial forecasting
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import numpy as np
from app.database import get_db
from app import models, schemas

router = APIRouter()


def calculate_retirement_projection(
    current_age: int,
    retirement_age: int,
    current_savings: float,
    monthly_contribution: float,
    risk_tolerance: str = "moderate",
    inflation_rate: float = 0.03
) -> dict:
    """Project retirement savings using deterministic and Monte Carlo methods"""
    
    years_to_retirement = retirement_age - current_age
    if years_to_retirement <= 0:
        return {"error": "Already at or past retirement age"}
    
    # Expected returns by risk tolerance
    returns = {
        "conservative": 0.05,
        "moderate": 0.07,
        "aggressive": 0.09
    }
    
    annual_return = returns.get(risk_tolerance, 0.07)
    
    # Deterministic projection (expected case)
    projected_savings = current_savings
    yearly_projections = [current_savings]
    
    for year in range(years_to_retirement):
        projected_savings = (projected_savings + monthly_contribution * 12) * (1 + annual_return)
        yearly_projections.append(projected_savings)
    
    # Monte Carlo simulation for confidence intervals
    num_simulations = 1000
    volatility = {"conservative": 0.08, "moderate": 0.12, "aggressive": 0.18}
    vol = volatility.get(risk_tolerance, 0.12)
    
    final_values = []
    np.random.seed(42)
    
    for _ in range(num_simulations):
        value = current_savings
        for year in range(years_to_retirement):
            annual_ret = np.random.normal(annual_return, vol)
            value = (value + monthly_contribution * 12) * (1 + annual_ret)
        final_values.append(value)
    
    final_values = np.array(final_values)
    
    return {
        "expected_savings": projected_savings,
        "pessimistic_savings": float(np.percentile(final_values, 10)),
        "optimistic_savings": float(np.percentile(final_values, 90)),
        "yearly_projections": yearly_projections,
        "years": list(range(current_age, retirement_age + 1))
    }


def calculate_retirement_income(
    retirement_savings: float,
    monthly_expense: float,
    social_security: float = 0,
    withdrawal_rate: float = 0.04,  # 4% rule
    inflation_rate: float = 0.03
) -> dict:
    """Calculate how long retirement savings will last"""
    
    annual_expense = monthly_expense * 12
    annual_ss = social_security * 12
    annual_needed = annual_expense - annual_ss
    
    if annual_needed <= 0:
        return {
            "years_savings_last": 100,  # Essentially forever
            "annual_withdrawal": 0,
            "safe_monthly_withdrawal": monthly_expense
        }
    
    # Calculate years savings will last with inflation
    savings = retirement_savings
    years = 0
    annual_withdrawal = annual_needed
    
    while savings > 0 and years < 100:
        savings -= annual_withdrawal
        savings *= 1.04  # Assume 4% growth even in retirement
        annual_withdrawal *= (1 + inflation_rate)  # Increase for inflation
        years += 1
    
    # Safe withdrawal amount (4% rule)
    safe_annual = retirement_savings * withdrawal_rate
    safe_monthly = safe_annual / 12 + social_security
    
    return {
        "years_savings_last": years,
        "annual_withdrawal": annual_needed,
        "safe_monthly_withdrawal": safe_monthly,
        "sustainable_monthly_expense": safe_monthly
    }


@router.post("/retirement", response_model=schemas.RetirementPrediction)
async def predict_retirement(request: schemas.RetirementRequest):
    """
    Predict retirement readiness and provide recommendations
    """
    if request.current_age >= request.retirement_age:
        raise HTTPException(status_code=400, detail="Current age must be less than retirement age")
    
    # Project savings at retirement
    projection = calculate_retirement_projection(
        current_age=request.current_age,
        retirement_age=request.retirement_age,
        current_savings=request.current_savings,
        monthly_contribution=request.monthly_contribution,
        risk_tolerance=request.risk_tolerance
    )
    
    projected_savings = projection["expected_savings"]
    
    # Calculate retirement income sustainability
    income_analysis = calculate_retirement_income(
        retirement_savings=projected_savings,
        monthly_expense=request.monthly_retirement_expense,
        social_security=request.social_security_estimate
    )
    
    years_savings_last = income_analysis["years_savings_last"]
    expected_retirement_years = 95 - request.retirement_age  # Assume living to 95
    
    can_retire_on_time = years_savings_last >= expected_retirement_years
    
    # Calculate savings gap
    if can_retire_on_time:
        savings_gap = 0
    else:
        # Calculate how much more is needed
        annual_expense = request.monthly_retirement_expense * 12
        annual_ss = request.social_security_estimate * 12
        annual_needed = annual_expense - annual_ss
        
        # Use 4% rule to calculate required savings
        required_savings = (annual_needed / 0.04)
        savings_gap = max(0, required_savings - projected_savings)
    
    # Calculate recommended contribution
    if savings_gap > 0:
        years_to_retirement = request.retirement_age - request.current_age
        # Simplified calculation for required monthly contribution
        required_total = savings_gap + (request.monthly_contribution * 12 * years_to_retirement)
        returns = {"conservative": 0.05, "moderate": 0.07, "aggressive": 0.09}
        r = returns.get(request.risk_tolerance, 0.07)
        
        # Future value of annuity formula rearranged
        monthly_rate = r / 12
        months = years_to_retirement * 12
        if monthly_rate > 0:
            recommended_contribution = savings_gap / (
                ((1 + monthly_rate) ** months - 1) / monthly_rate
            )
        else:
            recommended_contribution = savings_gap / months
        
        recommended_contribution = max(request.monthly_contribution, recommended_contribution)
    else:
        recommended_contribution = request.monthly_contribution
    
    # Confidence score based on Monte Carlo results
    pessimistic = projection["pessimistic_savings"]
    income_pessimistic = calculate_retirement_income(
        retirement_savings=pessimistic,
        monthly_expense=request.monthly_retirement_expense,
        social_security=request.social_security_estimate
    )
    
    if income_pessimistic["years_savings_last"] >= expected_retirement_years:
        confidence = 0.90
    elif income_analysis["years_savings_last"] >= expected_retirement_years:
        confidence = 0.70
    else:
        confidence = 0.30 + (years_savings_last / expected_retirement_years) * 0.40
    
    return schemas.RetirementPrediction(
        can_retire_on_time=can_retire_on_time,
        projected_retirement_savings=projected_savings,
        years_savings_will_last=years_savings_last,
        recommended_monthly_contribution=round(recommended_contribution, 2),
        savings_gap=savings_gap,
        confidence_score=min(0.99, confidence)
    )


@router.get("/retirement-projection/{user_id}")
async def get_retirement_projection(user_id: int, db: Session = Depends(get_db)):
    """Get retirement projection based on user's profile"""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    profile = db.query(models.FinancialProfile).filter(
        models.FinancialProfile.user_id == user_id
    ).first()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Financial profile not found")
    
    # Estimate monthly contribution from savings rate
    monthly_income = (profile.annual_income + profile.other_income) / 12
    total_expenses = (
        profile.housing_expense + profile.transportation_expense +
        profile.food_expense + profile.utilities_expense +
        profile.insurance_expense + profile.entertainment_expense +
        profile.other_expense
    )
    monthly_savings = monthly_income - total_expenses
    
    projection = calculate_retirement_projection(
        current_age=user.age,
        retirement_age=user.retirement_age,
        current_savings=profile.savings + profile.investments,
        monthly_contribution=max(0, monthly_savings * 0.5),  # Assume 50% goes to retirement
        risk_tolerance=user.risk_tolerance
    )
    
    return {
        "user": user.name,
        "current_age": user.age,
        "retirement_age": user.retirement_age,
        "current_retirement_savings": profile.savings + profile.investments,
        "projected_savings_at_retirement": projection["expected_savings"],
        "pessimistic_projection": projection["pessimistic_savings"],
        "optimistic_projection": projection["optimistic_savings"],
        "yearly_projections": projection["yearly_projections"],
        "projection_years": projection["years"]
    }


@router.post("/financial-independence")
async def calculate_fire_number(
    annual_expenses: float,
    current_savings: float,
    monthly_contribution: float,
    current_age: int,
    withdrawal_rate: float = 0.04
):
    """Calculate FIRE (Financial Independence, Retire Early) number and timeline"""
    
    # FIRE number = annual expenses / withdrawal rate
    fire_number = annual_expenses / withdrawal_rate
    
    # Calculate years to FIRE
    savings = current_savings
    years = 0
    annual_return = 0.07  # Assume moderate returns
    annual_contribution = monthly_contribution * 12
    
    while savings < fire_number and years < 100:
        savings = (savings + annual_contribution) * (1 + annual_return)
        years += 1
    
    fire_age = current_age + years if years < 100 else None
    
    # Calculate lean FIRE (bare minimum expenses)
    lean_fire = annual_expenses * 0.7 / withdrawal_rate
    
    # Calculate fat FIRE (comfortable lifestyle)
    fat_fire = annual_expenses * 1.5 / withdrawal_rate
    
    return {
        "fire_number": fire_number,
        "lean_fire_number": lean_fire,
        "fat_fire_number": fat_fire,
        "years_to_fire": years if years < 100 else "100+",
        "fire_age": fire_age,
        "current_progress": (current_savings / fire_number) * 100,
        "monthly_contribution_needed": round(
            (fire_number - current_savings) / (years * 12) if years > 0 else 0, 2
        )
    }

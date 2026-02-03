"""
Financial Analysis Router - Spending patterns, debt analysis, financial health
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app import models, schemas

router = APIRouter()


def calculate_financial_health_score(profile: models.FinancialProfile) -> float:
    """Calculate a financial health score from 0-100"""
    score = 50.0  # Start at neutral
    
    total_income = profile.annual_income + profile.other_income
    monthly_income = total_income / 12 if total_income > 0 else 1
    
    total_expenses = (
        profile.housing_expense + profile.transportation_expense +
        profile.food_expense + profile.utilities_expense +
        profile.insurance_expense + profile.entertainment_expense +
        profile.other_expense
    )
    
    total_debt = (
        profile.mortgage + profile.car_loan + profile.student_loan +
        profile.credit_card_debt + profile.other_debt
    )
    
    total_assets = (
        profile.savings + profile.investments +
        profile.real_estate + profile.other_assets
    )
    
    # Savings rate scoring (+/- 20 points)
    if total_income > 0:
        savings_rate = (monthly_income - total_expenses) / monthly_income
        if savings_rate >= 0.20:
            score += 20
        elif savings_rate >= 0.10:
            score += 10
        elif savings_rate >= 0:
            score += 5
        else:
            score -= 15
    
    # Debt-to-income ratio scoring (+/- 15 points)
    if total_income > 0:
        dti = total_debt / total_income
        if dti <= 0.2:
            score += 15
        elif dti <= 0.35:
            score += 5
        elif dti <= 0.5:
            score -= 5
        else:
            score -= 15
    
    # Emergency fund scoring (+/- 10 points)
    emergency_months = profile.savings / total_expenses if total_expenses > 0 else 0
    if emergency_months >= 6:
        score += 10
    elif emergency_months >= 3:
        score += 5
    elif emergency_months < 1:
        score -= 10
    
    # Net worth scoring (+/- 5 points)
    net_worth = total_assets - total_debt
    if net_worth > total_income:
        score += 5
    elif net_worth < 0:
        score -= 5
    
    return max(0, min(100, score))


def get_spending_recommendations(profile: models.FinancialProfile) -> List[str]:
    """Generate personalized spending recommendations"""
    recommendations = []
    
    total_income = profile.annual_income + profile.other_income
    monthly_income = total_income / 12 if total_income > 0 else 0
    
    # Housing (should be < 30% of income)
    if monthly_income > 0 and profile.housing_expense / monthly_income > 0.30:
        recommendations.append(
            f"Your housing costs are {profile.housing_expense / monthly_income * 100:.1f}% of income. "
            "Consider reducing to under 30% for better financial health."
        )
    
    # Transportation (should be < 15% of income)
    if monthly_income > 0 and profile.transportation_expense / monthly_income > 0.15:
        recommendations.append(
            "Transportation costs are high. Consider carpooling, public transit, or refinancing your car loan."
        )
    
    # Entertainment (should be < 10% of income)
    if monthly_income > 0 and profile.entertainment_expense / monthly_income > 0.10:
        recommendations.append(
            "Entertainment spending is above recommended levels. Look for free or low-cost activities."
        )
    
    # Credit card debt
    if profile.credit_card_debt > 0:
        recommendations.append(
            f"You have ${profile.credit_card_debt:,.2f} in credit card debt. "
            "Prioritize paying this off as it typically has high interest rates."
        )
    
    # Emergency fund
    total_expenses = (
        profile.housing_expense + profile.transportation_expense +
        profile.food_expense + profile.utilities_expense +
        profile.insurance_expense + profile.entertainment_expense +
        profile.other_expense
    )
    emergency_months = profile.savings / total_expenses if total_expenses > 0 else 0
    if emergency_months < 3:
        recommendations.append(
            f"Your emergency fund covers only {emergency_months:.1f} months of expenses. "
            "Aim for 3-6 months of expenses in savings."
        )
    
    # Investment diversification
    if profile.investments == 0 and total_income > 50000:
        recommendations.append(
            "Consider starting to invest for long-term growth. "
            "Even small regular contributions can grow significantly over time."
        )
    
    if not recommendations:
        recommendations.append("Great job! Your finances appear to be well-managed.")
    
    return recommendations


@router.post("/profile", response_model=schemas.FinancialProfile)
async def create_financial_profile(
    profile: schemas.FinancialProfileCreate,
    db: Session = Depends(get_db)
):
    """Create or update a user's financial profile"""
    existing = db.query(models.FinancialProfile).filter(
        models.FinancialProfile.user_id == profile.user_id
    ).first()
    
    if existing:
        for key, value in profile.dict().items():
            setattr(existing, key, value)
        db.commit()
        db.refresh(existing)
        return existing
    
    db_profile = models.FinancialProfile(**profile.dict())
    db.add(db_profile)
    db.commit()
    db.refresh(db_profile)
    return db_profile


@router.get("/profile/{user_id}", response_model=schemas.FinancialProfile)
async def get_financial_profile(user_id: int, db: Session = Depends(get_db)):
    """Get a user's financial profile"""
    profile = db.query(models.FinancialProfile).filter(
        models.FinancialProfile.user_id == user_id
    ).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Financial profile not found")
    return profile


@router.get("/spending-analysis/{user_id}", response_model=schemas.SpendingAnalysis)
async def analyze_spending(user_id: int, db: Session = Depends(get_db)):
    """Analyze user's spending patterns"""
    profile = db.query(models.FinancialProfile).filter(
        models.FinancialProfile.user_id == user_id
    ).first()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Financial profile not found")
    
    total_income = (profile.annual_income + profile.other_income) / 12
    total_expenses = (
        profile.housing_expense + profile.transportation_expense +
        profile.food_expense + profile.utilities_expense +
        profile.insurance_expense + profile.entertainment_expense +
        profile.other_expense
    )
    
    savings_rate = (total_income - total_expenses) / total_income if total_income > 0 else 0
    
    expense_breakdown = {
        "housing": profile.housing_expense,
        "transportation": profile.transportation_expense,
        "food": profile.food_expense,
        "utilities": profile.utilities_expense,
        "insurance": profile.insurance_expense,
        "entertainment": profile.entertainment_expense,
        "other": profile.other_expense
    }
    
    return schemas.SpendingAnalysis(
        total_income=total_income,
        total_expenses=total_expenses,
        savings_rate=savings_rate * 100,
        expense_breakdown=expense_breakdown,
        recommendations=get_spending_recommendations(profile),
        financial_health_score=calculate_financial_health_score(profile)
    )


@router.get("/debt-analysis/{user_id}", response_model=schemas.DebtAnalysis)
async def analyze_debt(user_id: int, db: Session = Depends(get_db)):
    """Analyze user's debt situation"""
    profile = db.query(models.FinancialProfile).filter(
        models.FinancialProfile.user_id == user_id
    ).first()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Financial profile not found")
    
    total_debt = (
        profile.mortgage + profile.car_loan + profile.student_loan +
        profile.credit_card_debt + profile.other_debt
    )
    
    total_income = profile.annual_income + profile.other_income
    dti_ratio = total_debt / total_income if total_income > 0 else 0
    
    # Estimate monthly payments (simplified)
    monthly_payments = {
        "mortgage": profile.mortgage * 0.005,  # ~6% annual, 30 year
        "car_loan": profile.car_loan * 0.02,   # ~7% annual, 5 year
        "student_loan": profile.student_loan * 0.01,  # ~5% annual, 10 year
        "credit_card": profile.credit_card_debt * 0.03,  # minimum payment
        "other": profile.other_debt * 0.02
    }
    
    total_monthly_payment = sum(monthly_payments.values())
    
    # Debt priority (avalanche method - highest interest first)
    debt_priority = []
    if profile.credit_card_debt > 0:
        debt_priority.append({
            "type": "Credit Card",
            "balance": profile.credit_card_debt,
            "estimated_rate": 20.0,
            "priority": 1
        })
    if profile.other_debt > 0:
        debt_priority.append({
            "type": "Other Debt",
            "balance": profile.other_debt,
            "estimated_rate": 10.0,
            "priority": 2
        })
    if profile.car_loan > 0:
        debt_priority.append({
            "type": "Car Loan",
            "balance": profile.car_loan,
            "estimated_rate": 7.0,
            "priority": 3
        })
    if profile.student_loan > 0:
        debt_priority.append({
            "type": "Student Loan",
            "balance": profile.student_loan,
            "estimated_rate": 5.0,
            "priority": 4
        })
    if profile.mortgage > 0:
        debt_priority.append({
            "type": "Mortgage",
            "balance": profile.mortgage,
            "estimated_rate": 6.5,
            "priority": 5
        })
    
    # Payoff timeline (simplified)
    payoff_timeline = {}
    for debt in debt_priority:
        if debt["balance"] > 0:
            monthly = monthly_payments.get(debt["type"].lower().replace(" ", "_"), debt["balance"] * 0.02)
            if monthly > 0:
                months = debt["balance"] / monthly
                payoff_timeline[debt["type"]] = f"{int(months)} months ({months/12:.1f} years)"
    
    recommendations = []
    if profile.credit_card_debt > 0:
        recommendations.append(
            "Focus on paying off credit card debt first - it has the highest interest rate."
        )
    if dti_ratio > 0.4:
        recommendations.append(
            f"Your debt-to-income ratio is {dti_ratio*100:.1f}%. Consider debt consolidation or increasing income."
        )
    if total_monthly_payment > (total_income / 12) * 0.5:
        recommendations.append(
            "Debt payments exceed 50% of monthly income. Consider refinancing options."
        )
    if not recommendations:
        recommendations.append("Your debt levels are manageable. Keep up the good work!")
    
    return schemas.DebtAnalysis(
        total_debt=total_debt,
        debt_to_income_ratio=dti_ratio * 100,
        monthly_debt_payments=total_monthly_payment,
        payoff_timeline=payoff_timeline,
        recommendations=recommendations,
        debt_priority_order=debt_priority
    )

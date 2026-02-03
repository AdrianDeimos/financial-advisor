"""
Pydantic schemas for request/response validation
"""
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime


# User schemas
class UserBase(BaseModel):
    email: EmailStr
    name: str
    age: int
    retirement_age: Optional[int] = 65
    risk_tolerance: Optional[str] = "moderate"


class UserCreate(UserBase):
    pass


class User(UserBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True


# Financial Profile schemas
class FinancialProfileBase(BaseModel):
    annual_income: float = 0
    other_income: float = 0
    savings: float = 0
    investments: float = 0
    real_estate: float = 0
    other_assets: float = 0
    mortgage: float = 0
    car_loan: float = 0
    student_loan: float = 0
    credit_card_debt: float = 0
    other_debt: float = 0
    housing_expense: float = 0
    transportation_expense: float = 0
    food_expense: float = 0
    utilities_expense: float = 0
    insurance_expense: float = 0
    entertainment_expense: float = 0
    other_expense: float = 0
    filing_status: str = "single"
    state: str = "CA"


class FinancialProfileCreate(FinancialProfileBase):
    user_id: int


class FinancialProfile(FinancialProfileBase):
    id: int
    user_id: int
    updated_at: datetime
    
    class Config:
        from_attributes = True


# Transaction schemas
class TransactionBase(BaseModel):
    type: str
    category: str
    amount: float
    description: Optional[str] = None


class TransactionCreate(TransactionBase):
    user_id: int


class Transaction(TransactionBase):
    id: int
    user_id: int
    date: datetime
    
    class Config:
        from_attributes = True


# Portfolio schemas
class HoldingBase(BaseModel):
    symbol: str
    name: str
    quantity: float
    purchase_price: float
    current_price: float
    asset_type: str


class HoldingCreate(HoldingBase):
    portfolio_id: int


class Holding(HoldingBase):
    id: int
    portfolio_id: int
    purchase_date: Optional[datetime]
    
    class Config:
        from_attributes = True


class PortfolioBase(BaseModel):
    name: str
    description: Optional[str] = None
    stocks: float = 0
    bonds: float = 0
    cash: float = 0
    real_estate: float = 0
    crypto: float = 0
    commodities: float = 0


class PortfolioCreate(PortfolioBase):
    user_id: int


class Portfolio(PortfolioBase):
    id: int
    user_id: int
    total_value: float
    created_at: datetime
    holdings: List[Holding] = []
    
    class Config:
        from_attributes = True


# Financial Goal schemas
class FinancialGoalBase(BaseModel):
    name: str
    target_amount: float
    current_amount: float = 0
    target_date: datetime
    priority: int = 1
    category: str


class FinancialGoalCreate(FinancialGoalBase):
    user_id: int


class FinancialGoal(FinancialGoalBase):
    id: int
    user_id: int
    
    class Config:
        from_attributes = True


# Simulation schemas
class SimulationRequest(BaseModel):
    initial_investment: float
    monthly_contribution: float
    years: int
    risk_tolerance: str = "moderate"
    num_simulations: int = 1000


class SimulationResult(BaseModel):
    percentile_10: List[float]
    percentile_50: List[float]
    percentile_90: List[float]
    final_values: dict
    success_probability: float
    years: List[int]


# Retirement schemas
class RetirementRequest(BaseModel):
    current_age: int
    retirement_age: int
    current_savings: float
    monthly_contribution: float
    monthly_retirement_expense: float
    risk_tolerance: str = "moderate"
    social_security_estimate: float = 0


class RetirementPrediction(BaseModel):
    can_retire_on_time: bool
    projected_retirement_savings: float
    years_savings_will_last: float
    recommended_monthly_contribution: float
    savings_gap: float
    confidence_score: float


# Tax schemas
class TaxOptimizationRequest(BaseModel):
    annual_income: float
    filing_status: str
    state: str
    retirement_contributions: float = 0
    itemized_deductions: float = 0
    capital_gains: float = 0
    capital_losses: float = 0


class TaxOptimizationResult(BaseModel):
    current_tax_liability: float
    optimized_tax_liability: float
    potential_savings: float
    recommendations: List[str]
    effective_tax_rate: float
    marginal_tax_rate: float


# Analysis schemas
class SpendingAnalysis(BaseModel):
    total_income: float
    total_expenses: float
    savings_rate: float
    expense_breakdown: dict
    recommendations: List[str]
    financial_health_score: float


class DebtAnalysis(BaseModel):
    total_debt: float
    debt_to_income_ratio: float
    monthly_debt_payments: float
    payoff_timeline: dict
    recommendations: List[str]
    debt_priority_order: List[dict]

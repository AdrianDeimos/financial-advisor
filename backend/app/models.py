"""
SQLAlchemy database models
"""
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, JSON, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from app.database import Base


class TransactionType(enum.Enum):
    INCOME = "income"
    EXPENSE = "expense"
    INVESTMENT = "investment"
    TRANSFER = "transfer"


class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    name = Column(String)
    age = Column(Integer)
    retirement_age = Column(Integer, default=65)
    risk_tolerance = Column(String, default="moderate")  # conservative, moderate, aggressive
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    financial_profile = relationship("FinancialProfile", back_populates="user", uselist=False)
    transactions = relationship("Transaction", back_populates="user")
    portfolios = relationship("Portfolio", back_populates="user")
    goals = relationship("FinancialGoal", back_populates="user")


class FinancialProfile(Base):
    __tablename__ = "financial_profiles"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    
    # Income
    annual_income = Column(Float, default=0)
    other_income = Column(Float, default=0)
    
    # Assets
    savings = Column(Float, default=0)
    investments = Column(Float, default=0)
    real_estate = Column(Float, default=0)
    other_assets = Column(Float, default=0)
    
    # Liabilities
    mortgage = Column(Float, default=0)
    car_loan = Column(Float, default=0)
    student_loan = Column(Float, default=0)
    credit_card_debt = Column(Float, default=0)
    other_debt = Column(Float, default=0)
    
    # Monthly expenses
    housing_expense = Column(Float, default=0)
    transportation_expense = Column(Float, default=0)
    food_expense = Column(Float, default=0)
    utilities_expense = Column(Float, default=0)
    insurance_expense = Column(Float, default=0)
    entertainment_expense = Column(Float, default=0)
    other_expense = Column(Float, default=0)
    
    # Tax info
    filing_status = Column(String, default="single")  # single, married_jointly, married_separately, head_of_household
    state = Column(String, default="CA")
    
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    user = relationship("User", back_populates="financial_profile")


class Transaction(Base):
    __tablename__ = "transactions"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    type = Column(String)
    category = Column(String)
    amount = Column(Float)
    description = Column(String)
    date = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="transactions")


class Portfolio(Base):
    __tablename__ = "portfolios"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    name = Column(String)
    description = Column(String)
    
    # Asset allocation (percentages)
    stocks = Column(Float, default=0)
    bonds = Column(Float, default=0)
    cash = Column(Float, default=0)
    real_estate = Column(Float, default=0)
    crypto = Column(Float, default=0)
    commodities = Column(Float, default=0)
    
    total_value = Column(Float, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    user = relationship("User", back_populates="portfolios")
    holdings = relationship("Holding", back_populates="portfolio")


class Holding(Base):
    __tablename__ = "holdings"
    
    id = Column(Integer, primary_key=True, index=True)
    portfolio_id = Column(Integer, ForeignKey("portfolios.id"))
    symbol = Column(String)
    name = Column(String)
    quantity = Column(Float)
    purchase_price = Column(Float)
    current_price = Column(Float)
    asset_type = Column(String)  # stock, bond, etf, crypto, etc.
    purchase_date = Column(DateTime)
    
    portfolio = relationship("Portfolio", back_populates="holdings")


class FinancialGoal(Base):
    __tablename__ = "financial_goals"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    name = Column(String)
    target_amount = Column(Float)
    current_amount = Column(Float, default=0)
    target_date = Column(DateTime)
    priority = Column(Integer, default=1)
    category = Column(String)  # retirement, house, education, emergency, vacation, other
    
    user = relationship("User", back_populates="goals")

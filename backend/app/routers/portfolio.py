"""
Portfolio Management Router - Portfolio tracking and analysis
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from app.database import get_db
from app import models, schemas

router = APIRouter()


def calculate_portfolio_metrics(holdings: List[models.Holding]) -> dict:
    """Calculate portfolio performance metrics"""
    if not holdings:
        return {
            "total_value": 0,
            "total_cost": 0,
            "total_gain_loss": 0,
            "total_return_percent": 0,
            "asset_allocation": {}
        }
    
    total_value = sum(h.quantity * h.current_price for h in holdings)
    total_cost = sum(h.quantity * h.purchase_price for h in holdings)
    total_gain_loss = total_value - total_cost
    total_return = (total_gain_loss / total_cost * 100) if total_cost > 0 else 0
    
    # Calculate asset allocation
    allocation = {}
    for holding in holdings:
        asset_type = holding.asset_type or "other"
        value = holding.quantity * holding.current_price
        allocation[asset_type] = allocation.get(asset_type, 0) + value
    
    # Convert to percentages
    allocation_percent = {
        asset: (value / total_value * 100) if total_value > 0 else 0
        for asset, value in allocation.items()
    }
    
    return {
        "total_value": round(total_value, 2),
        "total_cost": round(total_cost, 2),
        "total_gain_loss": round(total_gain_loss, 2),
        "total_return_percent": round(total_return, 2),
        "asset_allocation": allocation_percent
    }


def analyze_diversification(allocation: dict) -> dict:
    """Analyze portfolio diversification and provide recommendations"""
    recommendations = []
    score = 100
    
    # Check for over-concentration
    for asset, percent in allocation.items():
        if percent > 50:
            recommendations.append(
                f"Your portfolio is heavily concentrated in {asset} ({percent:.1f}%). "
                "Consider diversifying to reduce risk."
            )
            score -= 20
        elif percent > 30:
            recommendations.append(
                f"{asset} represents {percent:.1f}% of your portfolio. "
                "Monitor this allocation."
            )
            score -= 5
    
    # Check for missing asset classes
    recommended_assets = ["stock", "bond", "cash"]
    for asset in recommended_assets:
        if asset not in allocation or allocation.get(asset, 0) < 5:
            recommendations.append(
                f"Consider adding {asset}s to your portfolio for better diversification."
            )
            score -= 10
    
    # Check for crypto over-allocation
    if allocation.get("crypto", 0) > 10:
        recommendations.append(
            "Cryptocurrency allocation is high. Consider limiting to 5-10% due to volatility."
        )
        score -= 10
    
    if not recommendations:
        recommendations.append("Your portfolio appears well-diversified!")
    
    return {
        "diversification_score": max(0, min(100, score)),
        "recommendations": recommendations
    }


@router.post("/", response_model=schemas.Portfolio)
async def create_portfolio(
    portfolio: schemas.PortfolioCreate,
    db: Session = Depends(get_db)
):
    """Create a new portfolio"""
    db_portfolio = models.Portfolio(**portfolio.dict())
    db.add(db_portfolio)
    db.commit()
    db.refresh(db_portfolio)
    return db_portfolio


@router.get("/{portfolio_id}")
async def get_portfolio(portfolio_id: int, db: Session = Depends(get_db)):
    """Get portfolio with metrics"""
    portfolio = db.query(models.Portfolio).filter(
        models.Portfolio.id == portfolio_id
    ).first()
    
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    
    metrics = calculate_portfolio_metrics(portfolio.holdings)
    diversification = analyze_diversification(metrics["asset_allocation"])
    
    return {
        "id": portfolio.id,
        "name": portfolio.name,
        "description": portfolio.description,
        "holdings": [
            {
                "symbol": h.symbol,
                "name": h.name,
                "quantity": h.quantity,
                "purchase_price": h.purchase_price,
                "current_price": h.current_price,
                "value": round(h.quantity * h.current_price, 2),
                "gain_loss": round((h.current_price - h.purchase_price) * h.quantity, 2),
                "return_percent": round((h.current_price - h.purchase_price) / h.purchase_price * 100, 2) if h.purchase_price > 0 else 0
            }
            for h in portfolio.holdings
        ],
        "metrics": metrics,
        "diversification": diversification
    }


@router.get("/user/{user_id}")
async def get_user_portfolios(user_id: int, db: Session = Depends(get_db)):
    """Get all portfolios for a user"""
    portfolios = db.query(models.Portfolio).filter(
        models.Portfolio.user_id == user_id
    ).all()
    
    result = []
    for portfolio in portfolios:
        metrics = calculate_portfolio_metrics(portfolio.holdings)
        result.append({
            "id": portfolio.id,
            "name": portfolio.name,
            "total_value": metrics["total_value"],
            "total_return": metrics["total_return_percent"],
            "holdings_count": len(portfolio.holdings)
        })
    
    return result


@router.post("/{portfolio_id}/holdings")
async def add_holding(
    portfolio_id: int,
    holding: schemas.HoldingBase,
    db: Session = Depends(get_db)
):
    """Add a holding to a portfolio"""
    portfolio = db.query(models.Portfolio).filter(
        models.Portfolio.id == portfolio_id
    ).first()
    
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    
    db_holding = models.Holding(
        portfolio_id=portfolio_id,
        symbol=holding.symbol,
        name=holding.name,
        quantity=holding.quantity,
        purchase_price=holding.purchase_price,
        current_price=holding.current_price,
        asset_type=holding.asset_type,
        purchase_date=datetime.utcnow()
    )
    
    db.add(db_holding)
    
    # Update portfolio total value
    portfolio.total_value += holding.quantity * holding.current_price
    
    db.commit()
    db.refresh(db_holding)
    
    return db_holding


@router.put("/holdings/{holding_id}/price")
async def update_holding_price(
    holding_id: int,
    current_price: float,
    db: Session = Depends(get_db)
):
    """Update current price of a holding"""
    holding = db.query(models.Holding).filter(
        models.Holding.id == holding_id
    ).first()
    
    if not holding:
        raise HTTPException(status_code=404, detail="Holding not found")
    
    old_value = holding.quantity * holding.current_price
    holding.current_price = current_price
    new_value = holding.quantity * current_price
    
    # Update portfolio total
    holding.portfolio.total_value += (new_value - old_value)
    
    db.commit()
    
    return {
        "holding_id": holding_id,
        "new_price": current_price,
        "new_value": new_value,
        "gain_loss": new_value - (holding.quantity * holding.purchase_price)
    }


@router.delete("/holdings/{holding_id}")
async def remove_holding(holding_id: int, db: Session = Depends(get_db)):
    """Remove a holding from portfolio"""
    holding = db.query(models.Holding).filter(
        models.Holding.id == holding_id
    ).first()
    
    if not holding:
        raise HTTPException(status_code=404, detail="Holding not found")
    
    # Update portfolio total
    holding.portfolio.total_value -= holding.quantity * holding.current_price
    
    db.delete(holding)
    db.commit()
    
    return {"message": "Holding removed successfully"}


@router.get("/{portfolio_id}/rebalance")
async def get_rebalance_suggestions(
    portfolio_id: int,
    target_allocation: str = "moderate",
    db: Session = Depends(get_db)
):
    """Get suggestions to rebalance portfolio to target allocation"""
    portfolio = db.query(models.Portfolio).filter(
        models.Portfolio.id == portfolio_id
    ).first()
    
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    
    metrics = calculate_portfolio_metrics(portfolio.holdings)
    current_allocation = metrics["asset_allocation"]
    total_value = metrics["total_value"]
    
    # Target allocations
    targets = {
        "conservative": {"stock": 30, "bond": 50, "cash": 15, "other": 5},
        "moderate": {"stock": 50, "bond": 30, "cash": 10, "other": 10},
        "aggressive": {"stock": 70, "bond": 15, "cash": 5, "other": 10}
    }
    
    target = targets.get(target_allocation, targets["moderate"])
    
    # Calculate differences
    adjustments = []
    for asset_type, target_percent in target.items():
        current_percent = current_allocation.get(asset_type, 0)
        diff = target_percent - current_percent
        
        if abs(diff) > 2:  # Only suggest if >2% difference
            current_value = total_value * current_percent / 100
            target_value = total_value * target_percent / 100
            
            adjustments.append({
                "asset_type": asset_type,
                "current_percent": round(current_percent, 1),
                "target_percent": target_percent,
                "difference_percent": round(diff, 1),
                "current_value": round(current_value, 2),
                "target_value": round(target_value, 2),
                "action": "buy" if diff > 0 else "sell",
                "amount": abs(round(target_value - current_value, 2))
            })
    
    return {
        "portfolio_id": portfolio_id,
        "total_value": total_value,
        "current_allocation": current_allocation,
        "target_allocation": target,
        "adjustments": adjustments,
        "rebalancing_needed": len(adjustments) > 0
    }

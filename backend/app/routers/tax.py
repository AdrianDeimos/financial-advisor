"""
Tax Optimization Router - Tax calculations and optimization strategies
"""
from fastapi import APIRouter
from typing import List, Dict
from app import schemas

router = APIRouter()

# 2024 Federal Tax Brackets
FEDERAL_TAX_BRACKETS = {
    "single": [
        (11600, 0.10),
        (47150, 0.12),
        (100525, 0.22),
        (191950, 0.24),
        (243725, 0.32),
        (609350, 0.35),
        (float('inf'), 0.37)
    ],
    "married_jointly": [
        (23200, 0.10),
        (94300, 0.12),
        (201050, 0.22),
        (383900, 0.24),
        (487450, 0.32),
        (731200, 0.35),
        (float('inf'), 0.37)
    ],
    "married_separately": [
        (11600, 0.10),
        (47150, 0.12),
        (100525, 0.22),
        (191950, 0.24),
        (243725, 0.32),
        (365600, 0.35),
        (float('inf'), 0.37)
    ],
    "head_of_household": [
        (16550, 0.10),
        (63100, 0.12),
        (100500, 0.22),
        (191950, 0.24),
        (243700, 0.32),
        (609350, 0.35),
        (float('inf'), 0.37)
    ]
}

# Standard deductions 2024
STANDARD_DEDUCTIONS = {
    "single": 14600,
    "married_jointly": 29200,
    "married_separately": 14600,
    "head_of_household": 21900
}

# State tax rates (simplified - flat or average effective rate)
STATE_TAX_RATES = {
    "CA": 0.093,
    "NY": 0.085,
    "TX": 0.0,
    "FL": 0.0,
    "WA": 0.0,
    "IL": 0.0495,
    "PA": 0.0307,
    "OH": 0.04,
    "GA": 0.055,
    "NC": 0.0525,
    "NJ": 0.0637,
    "VA": 0.0575,
    "MA": 0.05,
    "AZ": 0.025,
    "CO": 0.044,
    "default": 0.05
}

# Retirement contribution limits 2024
CONTRIBUTION_LIMITS = {
    "401k": 23000,
    "401k_catchup": 7500,  # Age 50+
    "ira": 7000,
    "ira_catchup": 1000,
    "hsa_single": 4150,
    "hsa_family": 8300,
    "hsa_catchup": 1000
}


def calculate_federal_tax(taxable_income: float, filing_status: str) -> float:
    """Calculate federal income tax based on brackets"""
    brackets = FEDERAL_TAX_BRACKETS.get(filing_status, FEDERAL_TAX_BRACKETS["single"])
    
    tax = 0
    prev_limit = 0
    
    for limit, rate in brackets:
        if taxable_income <= prev_limit:
            break
        taxable_in_bracket = min(taxable_income, limit) - prev_limit
        tax += taxable_in_bracket * rate
        prev_limit = limit
    
    return tax


def calculate_state_tax(taxable_income: float, state: str) -> float:
    """Calculate state income tax (simplified)"""
    rate = STATE_TAX_RATES.get(state.upper(), STATE_TAX_RATES["default"])
    return taxable_income * rate


def get_marginal_rate(taxable_income: float, filing_status: str) -> float:
    """Get marginal tax rate for given income"""
    brackets = FEDERAL_TAX_BRACKETS.get(filing_status, FEDERAL_TAX_BRACKETS["single"])
    
    for limit, rate in brackets:
        if taxable_income <= limit:
            return rate
    
    return brackets[-1][1]


def generate_tax_recommendations(
    income: float,
    filing_status: str,
    retirement_contributions: float,
    itemized_deductions: float,
    capital_gains: float,
    capital_losses: float
) -> List[str]:
    """Generate personalized tax optimization recommendations"""
    recommendations = []
    
    standard_deduction = STANDARD_DEDUCTIONS.get(filing_status, STANDARD_DEDUCTIONS["single"])
    
    # 401k optimization
    max_401k = CONTRIBUTION_LIMITS["401k"]
    if retirement_contributions < max_401k:
        potential_savings = (max_401k - retirement_contributions) * get_marginal_rate(income, filing_status)
        recommendations.append(
            f"Maximize your 401(k) contributions. You can contribute ${max_401k - retirement_contributions:,.0f} more, "
            f"potentially saving ${potential_savings:,.0f} in taxes."
        )
    
    # IRA recommendation
    recommendations.append(
        f"Consider a Traditional IRA for additional ${CONTRIBUTION_LIMITS['ira']:,} deduction, "
        "or a Roth IRA for tax-free growth."
    )
    
    # Itemized vs Standard deduction
    if itemized_deductions > standard_deduction:
        recommendations.append(
            f"Your itemized deductions (${itemized_deductions:,.0f}) exceed the standard deduction "
            f"(${standard_deduction:,.0f}). Continue itemizing."
        )
    else:
        recommendations.append(
            f"The standard deduction (${standard_deduction:,.0f}) exceeds your itemized deductions. "
            "Consider bunching deductions in alternating years."
        )
    
    # Tax loss harvesting
    if capital_gains > 0 and capital_losses < capital_gains:
        recommendations.append(
            "Consider tax-loss harvesting: sell losing investments to offset capital gains. "
            f"You have ${capital_gains:,.0f} in gains that could be offset."
        )
    
    # Capital loss carryover
    if capital_losses > capital_gains + 3000:
        recommendations.append(
            f"You can deduct up to $3,000 of excess capital losses against ordinary income. "
            f"Remaining losses (${capital_losses - capital_gains - 3000:,.0f}) can be carried forward."
        )
    
    # HSA recommendation
    if income > 50000:
        recommendations.append(
            f"If eligible, contribute to an HSA (${CONTRIBUTION_LIMITS['hsa_single']:,} single/"
            f"${CONTRIBUTION_LIMITS['hsa_family']:,} family). Triple tax advantage: deductible, "
            "grows tax-free, tax-free withdrawals for medical expenses."
        )
    
    # High income strategies
    marginal_rate = get_marginal_rate(income, filing_status)
    if marginal_rate >= 0.32:
        recommendations.append(
            "At your tax bracket, consider municipal bonds for tax-free interest income."
        )
        recommendations.append(
            "Review opportunities for Qualified Opportunity Zone investments for capital gains deferral."
        )
    
    return recommendations


@router.post("/optimize", response_model=schemas.TaxOptimizationResult)
async def optimize_taxes(request: schemas.TaxOptimizationRequest):
    """
    Calculate current tax liability and provide optimization recommendations
    """
    filing_status = request.filing_status.lower().replace(" ", "_")
    standard_deduction = STANDARD_DEDUCTIONS.get(filing_status, STANDARD_DEDUCTIONS["single"])
    
    # Current tax calculation
    deduction = max(standard_deduction, request.itemized_deductions)
    current_taxable = max(0, request.annual_income - deduction - request.retirement_contributions)
    
    # Add capital gains (simplified - all as income)
    net_capital = max(-3000, request.capital_gains - request.capital_losses)  # Max $3k loss deduction
    current_taxable += max(0, net_capital)
    
    current_federal = calculate_federal_tax(current_taxable, filing_status)
    current_state = calculate_state_tax(current_taxable, request.state)
    current_total = current_federal + current_state
    
    # Optimized calculation (maximize deductions)
    max_401k = CONTRIBUTION_LIMITS["401k"]
    optimized_retirement = max(request.retirement_contributions, max_401k)
    
    # Assume additional HSA contribution
    hsa_contribution = CONTRIBUTION_LIMITS["hsa_single"]
    
    optimized_taxable = max(0, 
        request.annual_income - deduction - optimized_retirement - hsa_contribution
    )
    optimized_taxable += max(0, net_capital)
    
    optimized_federal = calculate_federal_tax(optimized_taxable, filing_status)
    optimized_state = calculate_state_tax(optimized_taxable, request.state)
    optimized_total = optimized_federal + optimized_state
    
    effective_rate = current_total / request.annual_income if request.annual_income > 0 else 0
    marginal_rate = get_marginal_rate(current_taxable, filing_status)
    
    recommendations = generate_tax_recommendations(
        income=request.annual_income,
        filing_status=filing_status,
        retirement_contributions=request.retirement_contributions,
        itemized_deductions=request.itemized_deductions,
        capital_gains=request.capital_gains,
        capital_losses=request.capital_losses
    )
    
    return schemas.TaxOptimizationResult(
        current_tax_liability=round(current_total, 2),
        optimized_tax_liability=round(optimized_total, 2),
        potential_savings=round(current_total - optimized_total, 2),
        recommendations=recommendations,
        effective_tax_rate=round(effective_rate * 100, 2),
        marginal_tax_rate=round(marginal_rate * 100, 2)
    )


@router.get("/brackets/{filing_status}")
async def get_tax_brackets(filing_status: str):
    """Get federal tax brackets for a filing status"""
    status = filing_status.lower().replace(" ", "_")
    brackets = FEDERAL_TAX_BRACKETS.get(status)
    
    if not brackets:
        return {"error": f"Unknown filing status: {filing_status}"}
    
    formatted = []
    prev = 0
    for limit, rate in brackets:
        if limit == float('inf'):
            formatted.append({
                "range": f"${prev:,}+",
                "rate": f"{rate * 100}%"
            })
        else:
            formatted.append({
                "range": f"${prev:,} - ${limit:,}",
                "rate": f"{rate * 100}%"
            })
        prev = limit
    
    return {
        "filing_status": filing_status,
        "brackets": formatted,
        "standard_deduction": STANDARD_DEDUCTIONS.get(status, 0)
    }


@router.get("/contribution-limits")
async def get_contribution_limits():
    """Get retirement account contribution limits"""
    return {
        "401k": {
            "limit": CONTRIBUTION_LIMITS["401k"],
            "catchup_50_plus": CONTRIBUTION_LIMITS["401k_catchup"],
            "total_50_plus": CONTRIBUTION_LIMITS["401k"] + CONTRIBUTION_LIMITS["401k_catchup"]
        },
        "ira": {
            "limit": CONTRIBUTION_LIMITS["ira"],
            "catchup_50_plus": CONTRIBUTION_LIMITS["ira_catchup"],
            "total_50_plus": CONTRIBUTION_LIMITS["ira"] + CONTRIBUTION_LIMITS["ira_catchup"]
        },
        "hsa": {
            "single": CONTRIBUTION_LIMITS["hsa_single"],
            "family": CONTRIBUTION_LIMITS["hsa_family"],
            "catchup_55_plus": CONTRIBUTION_LIMITS["hsa_catchup"]
        }
    }


@router.post("/estimate")
async def estimate_taxes(
    annual_income: float,
    filing_status: str = "single",
    state: str = "CA",
    retirement_contributions: float = 0
):
    """Quick tax estimate"""
    status = filing_status.lower().replace(" ", "_")
    standard_deduction = STANDARD_DEDUCTIONS.get(status, STANDARD_DEDUCTIONS["single"])
    
    taxable = max(0, annual_income - standard_deduction - retirement_contributions)
    
    federal = calculate_federal_tax(taxable, status)
    state_tax = calculate_state_tax(taxable, state)
    
    # FICA taxes
    social_security = min(annual_income, 168600) * 0.062
    medicare = annual_income * 0.0145
    if annual_income > 200000:
        medicare += (annual_income - 200000) * 0.009  # Additional Medicare tax
    
    total = federal + state_tax + social_security + medicare
    
    return {
        "gross_income": annual_income,
        "taxable_income": taxable,
        "federal_tax": round(federal, 2),
        "state_tax": round(state_tax, 2),
        "social_security": round(social_security, 2),
        "medicare": round(medicare, 2),
        "total_tax": round(total, 2),
        "take_home": round(annual_income - total, 2),
        "effective_rate": f"{(total / annual_income * 100):.1f}%" if annual_income > 0 else "0%"
    }

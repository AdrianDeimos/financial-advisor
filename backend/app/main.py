"""
AI Financial Advisor - Main FastAPI Application
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import financial, simulation, prediction, tax, portfolio
from app.database import engine, Base

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AI Financial Advisor",
    description="Intelligent financial planning with investment simulation, retirement prediction, and tax optimization",
    version="1.0.0"
)

# CORS middleware for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(financial.router, prefix="/api/financial", tags=["Financial Analysis"])
app.include_router(simulation.router, prefix="/api/simulation", tags=["Investment Simulation"])
app.include_router(prediction.router, prefix="/api/prediction", tags=["Predictions"])
app.include_router(tax.router, prefix="/api/tax", tags=["Tax Optimization"])
app.include_router(portfolio.router, prefix="/api/portfolio", tags=["Portfolio Management"])

@app.get("/")
async def root():
    return {
        "message": "AI Financial Advisor API",
        "docs": "/docs",
        "version": "1.0.0"
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

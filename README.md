RealTicker – AI-Powered Stock Insights Platform

> Hackathon Technical Assessment | Sorim.Ai

A full-stack web application that displays Top 10 stocks, charts 6-month historical price data, and generates AI-powered investment insights using a HuggingFace LLM.


Architecture Diagram :

┌─────────────────────────────────────────────────────────────────┐
│                        RealTicker System                        │
│                                                                 │
│  ┌──────────────────────┐        ┌────────────────────────── ┐  │
│  │    React Frontend    │◄──────►│   Spring Boot Backend     │  │
│  │   (localhost:3000)   │  HTTP  │    (localhost:8080)       │  │
│  │                      │        │                           │  │
│  │  • Stock Table       │        │  ┌──────────────────────┐ │  │
│  │  • Price Chart       │        │  │   StockController      │  │
│  │  • AI Analysis UI    │        │  │  GET  /api/stocks/top10│  │
│  │  • Loading/Error     │        │  │  GET  /{ticker}/history│  │
│  │    States            │        │  │  POST /{ticker}/analyze│  │
│  └──────────────────────┘        │  └──────────┬───────────┘ │  │
│                                   │             │            |  │
│                                   │  ┌──────────▼───────────┐│  │
│                                   │  │    StockService       │  │ 
│                                   │  └──────────┬───────────┘│  │
│                                   │             │            │  │
│                         ┌─────────┤  ┌──────────▼──────────┐ │  │
│                         │         │  │  MockStockDataService││  │
│  ┌──────────────────┐   │         │  │  (10 stocks + 6mo   │ │  │
│  │  HuggingFace API │◄──┘         │  │   OHLCV history)    │ │  │
│  │  Mistral-7B-     │             │  └─────────────────────┘ │  │
│  │  Instruct-v0.1   │             │                          │  │
│  └──────────────────┘             │  ┌─────────────────────┐ │  │
│                                   │  │  HuggingFaceService   │  │
│                                   │  │  (LLM + fallback      │  │
│                                   │  │   rule-based engine)  │  │
│                                   │  └─────────────────────┘ |  │
│                                   └──────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘

Tech Stack:
 Layer      Technology                          
 Frontend   React 18, Recharts, Axios           
 Backend    Java 17, Spring Boot 3.2, WebFlux   
 LLM        HuggingFace – Mistral-7B-Instruct   
 Build      Maven (backend), npm (frontend)     
 Data       Mock OHLCV data (Alpha Vantage-ready)

LLM Used:
Model: `mistralai/Mistral-7B-Instruct-v0.1`  
Provider: HuggingFace Inference API (free tier)  
Fallback: Rule-based technical analysis (MA crossover, volatility) kicks in automatically if the API key is missing or the API is unavailable.

Prompt Strategy: The backend sends the 6-month daily closing prices alongside stock metadata and asks the model to return structured output (`TREND`, `RISK`, `ACTION`, `REASON`, `ANALYSIS`). The response is parsed by field prefix extraction.

Setup Steps:
Prerequisites
- Java 17+
- Maven 3.8+
- Node.js 18+ and npm

1. Clone the Repository
git clone https://github.com/<your-username>/realticker.git
cd realticker

2. Configure API Keys
Edit backend/src/main/resources/application.properties:
properties
Get free key at https://huggingface.co/settings/tokens
huggingface.api.key=YOUR_HUGGINGFACE_API_KEY_HERE

3. Start the Backend
cd backend
mvn spring-boot:run
Backend starts at http://localhost:8080

4. Start the Frontend
cd ../frontend
npm install
npm start


Frontend opens at http://localhost:3000

API Reference:
GET /api/stocks/top10
Returns current data for the top 10 stocks.

Response:
json
{
  "success": true,
  "count": 10,
  "data": [
    {
      "ticker": "AAPL",
      "companyName": "Apple Inc.",
      "currentPrice": 189.30,
      "dailyChangePercent": 1.25,
      "volume": 78000000,
      "marketCap": 2950000000000,
      "sector": "Technology"
    }
  ],
  "timestamp": 1703001234567
}

GET /api/stocks/{ticker}/history :
Returns 6 months of daily OHLCV data.

POST /api/stocks/{ticker}/analyze :
Triggers LLM analysis. No request body needed.

Response:
json
{
  "success": true,
  "ticker": "NVDA",
  "data": {
    "ticker": "NVDA",
    "trend": "Upward",
    "riskLevel": "Medium",
    "suggestedAction": "Long-term investment",
    "reasoning": "NVDA has shown strong momentum with a 41% gain...",
    "fullAnalysis": "NVIDIA Corporation has moved 41.2% over the past 6 months...",
    "disclaimer": "This is AI-generated analysis and not financial advice...",
    "analysisTimestamp": 1703001234567
  }
}

GET /api/stocks/health :
Health check endpoint.

Features :
  Top 10 Table — sortable by ticker, price, change %, volume, market cap
  Interactive Chart— 6-month area chart with gradient fill, reference line
  AI Analysis — triggered on demand per stock, shows trend / risk / action / full reasoning
  Fallback Engine — works offline without any API keys
  Disclaimer — always shown with AI analysis
  Auto-refresh — market data refreshes every 60 seconds



Project Structure :
realticker/
├── backend/
│   ├── pom.xml
│   └── src/main/java/com/realticker/
│       ├── RealTickerApplication.java
│       ├── config/
│       │   ├── CorsConfig.java
│       │   └── WebClientConfig.java
│       ├── controller/
│       │   └── StockController.java
│       ├── model/
│       │   ├── Stock.java
│       │   ├── PricePoint.java
│       │   └── StockAnalysis.java
│       └── service/
│           ├── StockService.java
│           ├── MockStockDataService.java
│           └── HuggingFaceService.java
└── frontend/
    ├── package.json
    └── src/
        ├── App.js
        ├── index.js
        └── services/
            └── stockApi.js

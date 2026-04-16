import React, { useState, useEffect, useCallback } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Area, AreaChart
} from 'recharts';
import { stockApi } from './services/stockApi';

/* ─────────────────────────────────────────────────────────────
   UTILITY HELPERS
───────────────────────────────────────────────────────────── */
const fmt = {
  price: (n) => n?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  pct: (n) => `${n >= 0 ? '+' : ''}${n?.toFixed(2)}%`,
  vol: (n) => {
    if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
    if (n >= 1e6) return `${(n / 1e6).toFixed(0)}M`;
    return n?.toLocaleString();
  },
  mcap: (n) => {
    if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
    if (n >= 1e9) return `$${(n / 1e9).toFixed(0)}B`;
    return `$${n?.toLocaleString()}`;
  },
  date: (s) => {
    if (!s) return '';
    const d = new Date(s);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  },
};

/* ─────────────────────────────────────────────────────────────
   STYLES (inline for zero-dep approach)
───────────────────────────────────────────────────────────── */
const S = {
  app: {
    minHeight: '100vh',
    background: '#060a0f',
    color: '#e0e6ed',
    fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
    fontSize: 13,
  },
  header: {
    background: 'linear-gradient(135deg, #060a0f 0%, #0d1520 100%)',
    borderBottom: '1px solid #1a2840',
    padding: '16px 32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'sticky',
    top: 0,
    zIndex: 100,
    backdropFilter: 'blur(10px)',
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  logoText: {
    fontSize: 22,
    fontWeight: 700,
    letterSpacing: 3,
    color: '#00d4ff',
    fontFamily: "'IBM Plex Mono', monospace",
  },
  logoSub: { fontSize: 10, color: '#4a6080', letterSpacing: 2 },
  liveBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    background: '#0a2010',
    border: '1px solid #00ff8820',
    borderRadius: 4,
    padding: '4px 12px',
    fontSize: 10,
    color: '#00ff88',
    letterSpacing: 2,
  },
  dot: {
    width: 6, height: 6, borderRadius: '50%', background: '#00ff88',
    animation: 'pulse 2s infinite',
  },
  main: { padding: '24px 32px', maxWidth: 1440, margin: '0 auto' },
  sectionTitle: {
    fontSize: 10,
    letterSpacing: 4,
    color: '#4a6080',
    textTransform: 'uppercase',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottom: '1px solid #1a2840',
  },
  statsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 16,
    marginBottom: 28,
  },
  statCard: {
    background: '#0a1520',
    border: '1px solid #1a2840',
    borderRadius: 6,
    padding: '14px 18px',
  },
  statLabel: { fontSize: 9, color: '#4a6080', letterSpacing: 3, textTransform: 'uppercase' },
  statValue: { fontSize: 20, fontWeight: 700, color: '#00d4ff', marginTop: 4 },
  statSub: { fontSize: 10, color: '#2a4060', marginTop: 2 },
  table: { width: '100%', borderCollapse: 'collapse', marginBottom: 28 },
  thead: { borderBottom: '2px solid #1a2840' },
  th: {
    padding: '8px 14px',
    fontSize: 9,
    letterSpacing: 3,
    color: '#4a6080',
    textAlign: 'left',
    textTransform: 'uppercase',
    userSelect: 'none',
  },
  tr: {
    borderBottom: '1px solid #0f1e30',
    cursor: 'pointer',
    transition: 'background 0.15s',
  },
  td: { padding: '12px 14px', fontSize: 12 },
  tickerCell: { color: '#00d4ff', fontWeight: 700, letterSpacing: 1 },
  nameCell: { color: '#8aa0b8', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  up: { color: '#00ff88' },
  down: { color: '#ff4466' },
  panel: {
    background: '#0a1520',
    border: '1px solid #1a2840',
    borderRadius: 8,
    marginBottom: 24,
    overflow: 'hidden',
  },
  panelHeader: {
    padding: '14px 20px',
    borderBottom: '1px solid #1a2840',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    background: '#0d1a2a',
  },
  panelTitle: { fontSize: 11, letterSpacing: 3, color: '#6a90b8', textTransform: 'uppercase' },
  panelBody: { padding: 20 },
  btn: {
    background: 'transparent',
    border: '1px solid #1a3050',
    color: '#6a90b8',
    padding: '6px 14px',
    borderRadius: 4,
    cursor: 'pointer',
    fontSize: 10,
    letterSpacing: 2,
    fontFamily: 'inherit',
    transition: 'all 0.2s',
  },
  btnPrimary: {
    background: '#003a6a',
    border: '1px solid #0070cc',
    color: '#00d4ff',
    padding: '8px 20px',
    borderRadius: 4,
    cursor: 'pointer',
    fontSize: 10,
    letterSpacing: 2,
    fontFamily: 'inherit',
    transition: 'all 0.2s',
    fontWeight: 700,
  },
  badge: (color) => ({
    display: 'inline-block',
    padding: '2px 10px',
    borderRadius: 3,
    fontSize: 9,
    letterSpacing: 2,
    fontWeight: 700,
    textTransform: 'uppercase',
    border: `1px solid ${color}40`,
    color: color,
    background: `${color}15`,
  }),
  analysisGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 16,
    marginBottom: 20,
  },
  metricCard: {
    background: '#060f1a',
    border: '1px solid #1a2840',
    borderRadius: 6,
    padding: '14px 16px',
    textAlign: 'center',
  },
  disclaimer: {
    background: '#1a0a00',
    border: '1px solid #ff660020',
    borderRadius: 4,
    padding: '10px 14px',
    fontSize: 10,
    color: '#ff9944',
    marginTop: 16,
    letterSpacing: 0.5,
  },
  loading: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 60,
    gap: 16,
    color: '#4a6080',
  },
  spinner: {
    width: 32, height: 32,
    border: '2px solid #1a2840',
    borderTopColor: '#00d4ff',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  error: {
    background: '#1a0008',
    border: '1px solid #ff004420',
    borderRadius: 6,
    padding: 24,
    color: '#ff4466',
    textAlign: 'center',
  },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    color: '#4a6080',
    fontSize: 18,
    cursor: 'pointer',
    padding: 0,
    lineHeight: 1,
  },
  sectorTag: {
    fontSize: 9,
    color: '#4a6080',
    background: '#0a1a2a',
    border: '1px solid #1a3050',
    borderRadius: 3,
    padding: '2px 8px',
    letterSpacing: 1,
  },
  trendArrow: { fontSize: 14, marginRight: 6 },
};

/* ─────────────────────────────────────────────────────────────
   SUB-COMPONENTS
───────────────────────────────────────────────────────────── */
function LoadingSpinner({ message = 'LOADING...' }) {
  return (
    <div style={S.loading}>
      <div style={S.spinner} />
      <span style={{ fontSize: 10, letterSpacing: 3 }}>{message}</span>
    </div>
  );
}

function ErrorMessage({ msg }) {
  return (
    <div style={S.error}>
      <div style={{ fontSize: 10, letterSpacing: 3, marginBottom: 8 }}>⚠ ERROR</div>
      <div>{msg}</div>
    </div>
  );
}

function RiskBadge({ level }) {
  const colors = { Low: '#00ff88', Medium: '#ffaa00', High: '#ff4466' };
  return <span style={S.badge(colors[level] || '#6a90b8')}>{level}</span>;
}

function TrendBadge({ trend }) {
  const map = {
    Upward: { color: '#00ff88', icon: '▲' },
    Downward: { color: '#ff4466', icon: '▼' },
    Sideways: { color: '#ffaa00', icon: '◆' },
  };
  const t = map[trend] || map.Sideways;
  return (
    <span style={S.badge(t.color)}>
      {t.icon} {trend}
    </span>
  );
}

function ActionBadge({ action }) {
  const colors = {
    'Long-term investment': '#00ff88',
    'Short-term watch': '#ffaa00',
    'Avoid': '#ff4466',
  };
  const color = colors[action] || '#6a90b8';
  return <span style={S.badge(color)}>{action}</span>;
}

/* ─────────────────────────────────────────────────────────────
   CHART TOOLTIP
───────────────────────────────────────────────────────────── */
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const val = payload[0]?.value;
  return (
    <div style={{
      background: '#0a1520', border: '1px solid #1a2840',
      borderRadius: 4, padding: '8px 12px', fontSize: 11,
    }}>
      <div style={{ color: '#4a6080', fontSize: 9, letterSpacing: 2 }}>{label}</div>
      <div style={{ color: '#00d4ff', fontWeight: 700 }}>${fmt.price(val)}</div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   STOCK DETAIL PANEL
───────────────────────────────────────────────────────────── */
function StockDetail({ stock, onClose }) {
  const [history, setHistory] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [histLoading, setHistLoading] = useState(true);
  const [anaLoading, setAnaLoading] = useState(false);
  const [histError, setHistError] = useState(null);
  const [anaError, setAnaError] = useState(null);
  const [analyzeTriggered, setAnalyzeTriggered] = useState(false);

  useEffect(() => {
    setHistLoading(true);
    setHistError(null);
    setHistory(null);
    setAnalysis(null);
    setAnalyzeTriggered(false);

    stockApi.getHistory(stock.ticker)
      .then(res => setHistory(res.data))
      .catch(e => setHistError(e.message))
      .finally(() => setHistLoading(false));
  }, [stock.ticker]);

  const handleAnalyze = useCallback(async () => {
    setAnaLoading(true);
    setAnaError(null);
    setAnalyzeTriggered(true);
    try {
      const res = await stockApi.analyzeStock(stock.ticker);
      setAnalysis(res.data);
    } catch (e) {
      setAnaError(e.message);
    } finally {
      setAnaLoading(false);
    }
  }, [stock.ticker]);

  // Prepare chart data - sample every 3rd point for readability
  const chartData = history
    ? history.filter((_, i) => i % 3 === 0 || i === history.length - 1).map(p => ({
        date: fmt.date(p.date),
        price: p.close,
        high: p.high,
        low: p.low,
        volume: p.volume,
      }))
    : [];

  const firstPrice = history?.[0]?.close;
  const lastPrice = history?.[history.length - 1]?.close;
  const totalReturn = firstPrice ? ((lastPrice - firstPrice) / firstPrice) * 100 : 0;
  const isPositive = stock.dailyChangePercent >= 0;
  const lineColor = totalReturn >= 0 ? '#00ff88' : '#ff4466';

  return (
    <div style={S.panel}>
      <div style={S.panelHeader}>
        <div>
          <span style={{ color: '#00d4ff', fontWeight: 700, fontSize: 16, letterSpacing: 2 }}>
            {stock.ticker}
          </span>
          <span style={{ color: '#4a6080', margin: '0 10px' }}>|</span>
          <span style={{ color: '#8aa0b8' }}>{stock.companyName}</span>
          {stock.sector && (
            <span style={{ ...S.sectorTag, marginLeft: 10 }}>{stock.sector}</span>
          )}
        </div>
        <button style={S.closeBtn} onClick={onClose} title="Close">✕</button>
      </div>

      <div style={S.panelBody}>
        {/* Price Summary */}
        <div style={{ display: 'flex', gap: 24, marginBottom: 20, flexWrap: 'wrap' }}>
          <div>
            <div style={S.statLabel}>Current Price</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#e0e6ed' }}>
              ${fmt.price(stock.currentPrice)}
            </div>
          </div>
          <div>
            <div style={S.statLabel}>Daily Change</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: isPositive ? '#00ff88' : '#ff4466' }}>
              {fmt.pct(stock.dailyChangePercent)}
            </div>
          </div>
          <div>
            <div style={S.statLabel}>6M Return</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: totalReturn >= 0 ? '#00ff88' : '#ff4466' }}>
              {fmt.pct(totalReturn)}
            </div>
          </div>
          <div>
            <div style={S.statLabel}>Volume</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#8aa0b8' }}>
              {fmt.vol(stock.volume)}
            </div>
          </div>
          <div>
            <div style={S.statLabel}>Market Cap</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#8aa0b8' }}>
              {fmt.mcap(stock.marketCap)}
            </div>
          </div>
        </div>

        {/* Price Chart */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ ...S.sectionTitle }}>6-MONTH PRICE HISTORY</div>
          {histLoading && <LoadingSpinner message="LOADING CHART..." />}
          {histError && <ErrorMessage msg={histError} />}
          {!histLoading && !histError && chartData.length > 0 && (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={lineColor} stopOpacity={0.15} />
                    <stop offset="95%" stopColor={lineColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#0f1e30" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#4a6080', fontSize: 9, fontFamily: 'inherit' }}
                  axisLine={{ stroke: '#1a2840' }}
                  tickLine={false}
                  interval={Math.floor(chartData.length / 6)}
                />
                <YAxis
                  tick={{ fill: '#4a6080', fontSize: 9, fontFamily: 'inherit' }}
                  axisLine={{ stroke: '#1a2840' }}
                  tickLine={false}
                  tickFormatter={(v) => `$${v}`}
                  domain={['auto', 'auto']}
                  width={60}
                />
                <Tooltip content={<ChartTooltip />} />
                <ReferenceLine y={firstPrice} stroke="#4a6080" strokeDasharray="4 4" />
                <Area
                  type="monotone"
                  dataKey="price"
                  stroke={lineColor}
                  strokeWidth={2}
                  fill="url(#priceGradient)"
                  dot={false}
                  activeDot={{ r: 4, fill: lineColor, stroke: '#060a0f', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* AI Analysis */}
        <div style={{ borderTop: '1px solid #1a2840', paddingTop: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div style={S.sectionTitle}>AI INVESTMENT ANALYSIS</div>
            {!analyzeTriggered && (
              <button style={S.btnPrimary} onClick={handleAnalyze}>
                ⚡ ANALYZE WITH AI
              </button>
            )}
          </div>

          {!analyzeTriggered && (
            <div style={{ color: '#2a4060', fontSize: 11, textAlign: 'center', padding: '20px 0' }}>
              Click "ANALYZE WITH AI" to generate LLM-powered investment insights
            </div>
          )}

          {anaLoading && <LoadingSpinner message="AI ANALYZING..." />}
          {anaError && <ErrorMessage msg={anaError} />}

          {analysis && !anaLoading && (
            <div>
              {/* Key Metrics Grid */}
              <div style={S.analysisGrid}>
                <div style={S.metricCard}>
                  <div style={{ ...S.statLabel, marginBottom: 8 }}>Trend</div>
                  <TrendBadge trend={analysis.trend} />
                </div>
                <div style={S.metricCard}>
                  <div style={{ ...S.statLabel, marginBottom: 8 }}>Risk Level</div>
                  <RiskBadge level={analysis.riskLevel} />
                </div>
                <div style={S.metricCard}>
                  <div style={{ ...S.statLabel, marginBottom: 8 }}>Suggested Action</div>
                  <ActionBadge action={analysis.suggestedAction} />
                </div>
              </div>

              {/* Analysis Text */}
              <div style={{
                background: '#060f1a',
                border: '1px solid #1a2840',
                borderRadius: 6,
                padding: 16,
                marginBottom: 12,
              }}>
                <div style={{ ...S.statLabel, marginBottom: 8 }}>FULL ANALYSIS</div>
                <div style={{ color: '#8aa0b8', lineHeight: 1.8, fontSize: 12 }}>
                  {analysis.fullAnalysis}
                </div>
              </div>

              <div style={{
                background: '#060f1a',
                border: '1px solid #1a2840',
                borderRadius: 6,
                padding: 16,
                marginBottom: 12,
              }}>
                <div style={{ ...S.statLabel, marginBottom: 8 }}>REASONING</div>
                <div style={{ color: '#8aa0b8', lineHeight: 1.8, fontSize: 12 }}>
                  {analysis.reasoning}
                </div>
              </div>

              <div style={S.disclaimer}>
                ⚠ {analysis.disclaimer}
              </div>

              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#2a4060', fontSize: 9, letterSpacing: 2 }}>
                  ANALYSIS GENERATED VIA HUGGINGFACE LLM
                </span>
                <button style={{ ...S.btn, fontSize: 9 }} onClick={handleAnalyze}>
                  ↻ RE-ANALYZE
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   MAIN APP
───────────────────────────────────────────────────────────── */
export default function App() {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedStock, setSelectedStock] = useState(null);
  const [sortField, setSortField] = useState('marketCap');
  const [sortDir, setSortDir] = useState('desc');
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchStocks = useCallback(async () => {
    try {
      setError(null);
      const res = await stockApi.getTop10();
      setStocks(res.data);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (e) {
      setError(`Failed to load stocks: ${e.message}. Make sure the Spring Boot backend is running on port 8080.`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStocks();
    const interval = setInterval(fetchStocks, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [fetchStocks]);

  const handleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('desc'); }
  };

  const sorted = [...stocks].sort((a, b) => {
    const mul = sortDir === 'asc' ? 1 : -1;
    const av = a[sortField], bv = b[sortField];
    return typeof av === 'number' ? (av - bv) * mul : String(av).localeCompare(String(bv)) * mul;
  });

  // Market overview stats
  const gainers = stocks.filter(s => s.dailyChangePercent > 0).length;
  const losers = stocks.filter(s => s.dailyChangePercent < 0).length;
  const avgChange = stocks.length ? stocks.reduce((a, s) => a + s.dailyChangePercent, 0) / stocks.length : 0;
  const totalMcap = stocks.reduce((a, s) => a + (s.marketCap || 0), 0);

  const thStyle = (field) => ({
    ...S.th,
    color: sortField === field ? '#00d4ff' : '#4a6080',
    cursor: 'pointer',
  });

  const sortIcon = (field) => sortField === field ? (sortDir === 'asc' ? ' ↑' : ' ↓') : '';

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #060a0f; }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
        @keyframes spin { to { transform: rotate(360deg); } }
        tr:hover { background: #0d1a2a !important; }
        button:hover { opacity: 0.85; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #060a0f; }
        ::-webkit-scrollbar-thumb { background: #1a2840; border-radius: 3px; }
      `}</style>

      <div style={S.app}>
        {/* HEADER */}
        <header style={S.header}>
          <div style={S.logo}>
            <div>
              <div style={S.logoText}>REAL<span style={{ color: '#e0e6ed' }}>TICKER</span></div>
              <div style={S.logoSub}>AI-POWERED STOCK INSIGHTS</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {lastUpdated && (
              <span style={{ fontSize: 9, color: '#2a4060', letterSpacing: 2 }}>
                UPDATED {lastUpdated}
              </span>
            )}
            <div style={S.liveBadge}>
              <div style={S.dot} />
              LIVE
            </div>
            <button style={S.btn} onClick={fetchStocks}>↻ REFRESH</button>
          </div>
        </header>

        <main style={S.main}>
          {/* MARKET OVERVIEW */}
          {!loading && stocks.length > 0 && (
            <div style={S.statsRow}>
              <div style={S.statCard}>
                <div style={S.statLabel}>Tracking</div>
                <div style={S.statValue}>{stocks.length}</div>
                <div style={S.statSub}>TOP STOCKS</div>
              </div>
              <div style={S.statCard}>
                <div style={S.statLabel}>Avg Daily Change</div>
                <div style={{ ...S.statValue, color: avgChange >= 0 ? '#00ff88' : '#ff4466' }}>
                  {fmt.pct(avgChange)}
                </div>
                <div style={S.statSub}>ACROSS ALL STOCKS</div>
              </div>
              <div style={S.statCard}>
                <div style={S.statLabel}>Market Movers</div>
                <div style={{ ...S.statValue, fontSize: 14, display: 'flex', gap: 10, marginTop: 8 }}>
                  <span style={{ color: '#00ff88' }}>▲ {gainers}</span>
                  <span style={{ color: '#ff4466' }}>▼ {losers}</span>
                </div>
                <div style={S.statSub}>GAINERS / LOSERS</div>
              </div>
              <div style={S.statCard}>
                <div style={S.statLabel}>Total Market Cap</div>
                <div style={S.statValue}>{fmt.mcap(totalMcap)}</div>
                <div style={S.statSub}>COMBINED VALUE</div>
              </div>
            </div>
          )}

          {/* STOCKS TABLE */}
          <div style={S.panel}>
            <div style={S.panelHeader}>
              <span style={S.panelTitle}>TOP 10 STOCKS</span>
              <span style={{ fontSize: 9, color: '#2a4060', letterSpacing: 2 }}>
                CLICK ROW TO INSPECT · CLICK HEADER TO SORT
              </span>
            </div>

            {loading && <LoadingSpinner message="FETCHING MARKET DATA..." />}
            {error && <div style={{ padding: 20 }}><ErrorMessage msg={error} /></div>}

            {!loading && !error && (
              <div style={{ overflowX: 'auto' }}>
                <table style={S.table}>
                  <thead style={S.thead}>
                    <tr>
                      <th style={S.th}>#</th>
                      <th style={thStyle('ticker')} onClick={() => handleSort('ticker')}>
                        TICKER{sortIcon('ticker')}
                      </th>
                      <th style={thStyle('companyName')} onClick={() => handleSort('companyName')}>
                        COMPANY{sortIcon('companyName')}
                      </th>
                      <th style={{ ...thStyle('currentPrice'), textAlign: 'right' }} onClick={() => handleSort('currentPrice')}>
                        PRICE{sortIcon('currentPrice')}
                      </th>
                      <th style={{ ...thStyle('dailyChangePercent'), textAlign: 'right' }} onClick={() => handleSort('dailyChangePercent')}>
                        CHANGE %{sortIcon('dailyChangePercent')}
                      </th>
                      <th style={{ ...thStyle('volume'), textAlign: 'right' }} onClick={() => handleSort('volume')}>
                        VOLUME{sortIcon('volume')}
                      </th>
                      <th style={{ ...thStyle('marketCap'), textAlign: 'right' }} onClick={() => handleSort('marketCap')}>
                        MARKET CAP{sortIcon('marketCap')}
                      </th>
                      <th style={S.th}>SECTOR</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map((stock, idx) => {
                      const isSelected = selectedStock?.ticker === stock.ticker;
                      const isUp = stock.dailyChangePercent >= 0;
                      return (
                        <tr
                          key={stock.ticker}
                          style={{
                            ...S.tr,
                            background: isSelected ? '#0d1a2a' : 'transparent',
                            borderLeft: isSelected ? '2px solid #00d4ff' : '2px solid transparent',
                          }}
                          onClick={() => setSelectedStock(isSelected ? null : stock)}
                        >
                          <td style={{ ...S.td, color: '#2a4060', fontSize: 10 }}>{idx + 1}</td>
                          <td style={{ ...S.td, ...S.tickerCell }}>{stock.ticker}</td>
                          <td style={{ ...S.td, ...S.nameCell }}>{stock.companyName}</td>
                          <td style={{ ...S.td, textAlign: 'right', color: '#e0e6ed', fontWeight: 600 }}>
                            ${fmt.price(stock.currentPrice)}
                          </td>
                          <td style={{ ...S.td, textAlign: 'right', color: isUp ? '#00ff88' : '#ff4466', fontWeight: 700 }}>
                            {isUp ? '▲' : '▼'} {Math.abs(stock.dailyChangePercent).toFixed(2)}%
                          </td>
                          <td style={{ ...S.td, textAlign: 'right', color: '#6a8090' }}>
                            {fmt.vol(stock.volume)}
                          </td>
                          <td style={{ ...S.td, textAlign: 'right', color: '#6a8090' }}>
                            {fmt.mcap(stock.marketCap)}
                          </td>
                          <td style={S.td}>
                            <span style={S.sectorTag}>{stock.sector || '—'}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* STOCK DETAIL PANEL */}
          {selectedStock && (
            <StockDetail
              stock={selectedStock}
              onClose={() => setSelectedStock(null)}
            />
          )}

          {/* FOOTER */}
          <div style={{ textAlign: 'center', color: '#1a2840', fontSize: 9, letterSpacing: 3, paddingBottom: 20 }}>
            REALTICKER · AI-POWERED STOCK INSIGHTS · SORIM HACKATHON ASSESSMENT
          </div>
        </main>
      </div>
    </>
  );
}
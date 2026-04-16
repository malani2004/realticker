import axios from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

export const stockApi = {
  /** Fetch Top 10 stocks */
  getTop10: async () => {
    const res = await api.get('/stocks/top10');
    return res.data;
  },

  /** Fetch 6-month historical data for a ticker */
  getHistory: async (ticker) => {
    const res = await api.get(`/stocks/${ticker}/history`);
    return res.data;
  },

  /** Trigger AI analysis for a ticker */
  analyzeStock: async (ticker) => {
    const res = await api.post(`/stocks/${ticker}/analyze`);
    return res.data;
  },
};

export default api;
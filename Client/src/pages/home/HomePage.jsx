// pages/HomePage.jsx
import { useState, useEffect, useCallback } from 'react';
import Navbar from '../../components/HomePage/Navbar';
import HeroSection from '../../components/HomePage/HeroSection';
import CurrencyTicker from '../../components/HomePage/CurrencyTicker';
import MarketRatesSection from '../../components/HomePage/MarketRatesSection';
import ShopsSection from '../../components/HomePage/ShopsSection';
import Footer from '../../components/HomePage/Footer';
import HomePageSkeleton from '../../components/HomePage/HomePageSkeleton';
import { publicAPI } from '../../services/publicApi';

const REFRESH_INTERVAL = 60 * 1000; // refresh live prices every 60s

const HomePage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastFetch, setLastFetch] = useState(null);

  const fetchData = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      const res = await publicAPI.getHomePage();
      setData(res.data);
      setLastFetch(new Date());
      setError(null);
    } catch (err) {
      console.error('Failed to fetch home page data:', err);
      setError(err.response?.data?.message || 'Failed to load market data. Please try again.');
    } finally {
      if (isInitial) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(true);
    const interval = setInterval(() => fetchData(false), REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading) return <HomePageSkeleton />;

  if (error && !data) {
    return (
      <div className="bg-[#0a0804] min-h-screen flex flex-col items-center justify-center px-6">
        <Navbar />
        <div className="text-center mt-20">
          <p className="text-5xl mb-6">⚠️</p>
          <h2
            className="text-2xl font-bold text-white mb-3"
            style={{ fontFamily: '"Playfair Display", serif' }}
          >
            Connection Error
          </h2>
          <p className="text-[#6b6040] mb-6 max-w-md">{error}</p>
          <button
            onClick={() => fetchData(true)}
            className="px-6 py-3 rounded-lg font-semibold text-[#0a0804] transition-all duration-200 hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)' }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0a0804] min-h-screen">
      {/* Google Font import */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&display=swap');
      `}</style>

      <Navbar />

      {/* Hero */}
      <div id="hero">
        <HeroSection
          marketPrices={data?.marketPrices}
          lastUpdated={data?.marketPrices?.lastUpdated}
        />
      </div>

      {/* Currency ticker */}
      <div id="currencies">
        <CurrencyTicker currencies={data?.marketPrices?.currencies} />
      </div>

      {/* Market rates breakdown */}
      <div id="rates">
        <MarketRatesSection marketPrices={data?.marketPrices} />
      </div>

      {/* Shops */}
      <div id="shops">
        <ShopsSection shops={data?.shops || []} currencies={data?.marketPrices?.currencies} />
      </div>

      {/* Stale data warning */}
      {error && data && (
        <div className="fixed bottom-4 right-4 z-50 px-4 py-3 rounded-lg border border-yellow-500/30 text-yellow-400 text-xs max-w-xs"
          style={{ background: 'rgba(20,15,5,0.95)' }}>
          ⚠ Could not refresh prices. Showing last cached data.
        </div>
      )}

      <Footer />
    </div>
  );
};

export default HomePage;
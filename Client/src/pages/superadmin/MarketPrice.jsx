import { useState, useEffect } from 'react';
import { FiDollarSign, FiTrendingUp, FiRefreshCw } from 'react-icons/fi';
import superAdminService from '../../services/superAdminService';

const MarketPrice = () => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [prices, setPrices] = useState(null);
  const [goldDifference, setGoldDifference] = useState('');
  const [silverDifference, setSilverDifference] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchPrices();
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchPrices, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchPrices = async () => {
    try {
      setRefreshing(true);
      const response = await superAdminService.getAllPrices();
      setPrices(response);
      setError('');
    } catch (error) {
      setError('Failed to load prices');
    } finally {
      setRefreshing(false);
    }
  };

  const handleUpdateGold = async () => {
    if (!goldDifference) {
      setError('Please enter a difference value');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      await superAdminService.updateGoldPrice(parseInt(goldDifference));
      setSuccess('Gold price updated successfully!');
      setGoldDifference('');
      fetchPrices();
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to update gold price');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateSilver = async () => {
    if (!silverDifference) {
      setError('Please enter a difference value');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      await superAdminService.updateSilverPrice(parseInt(silverDifference));
      setSuccess('Silver price updated successfully!');
      setSilverDifference('');
      fetchPrices();
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to update silver price');
    } finally {
      setLoading(false);
    }
  };

  if (!prices) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Market Price Management</h2>
          <p className="text-gray-500 mt-1">Configure gold and silver prices with local market difference</p>
        </div>
        <button 
          onClick={fetchPrices}
          className="bg-gray-100 text-gray-600 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
        >
          <FiRefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh Prices'}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded-lg">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gold Price Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
              <FiDollarSign className="text-amber-600" size={20} />
            </div>
            <h3 className="text-xl font-bold text-gray-800">Gold Price</h3>
          </div>

          <div className="space-y-4">
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg p-4">
              <p className="text-sm text-gray-600">Live Market Price</p>
              <p className="text-2xl font-bold text-gray-800">
                ${prices.live?.gold?.priceUSD?.toFixed(2)} <span className="text-sm font-normal">/ounce</span>
              </p>
              <p className="text-lg text-gray-700 mt-1">
                {prices.live?.gold?.pricePerTolaPKR?.toLocaleString()} <span className="text-sm font-normal">PKR/Tola</span>
              </p>
              <p className="text-xs text-gray-500 mt-2">
                Last updated: {new Date(prices.live?.lastUpdated).toLocaleString()}
              </p>
            </div>

            {prices.adjusted?.gold && (
              <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                <p className="text-sm text-gray-600">Current Adjusted Price</p>
                <p className="text-2xl font-bold text-green-600">
                  {prices.adjusted.gold.pricePerTolaPKR?.toLocaleString()} <span className="text-sm font-normal">PKR/Tola</span>
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Difference: <span className="font-medium text-green-600">+{prices.adjusted.gold.difference} PKR</span>
                </p>
              </div>
            )}

            <div className="border-t border-gray-200 pt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Add Local Market Difference (PKR)
              </label>
              <div className="flex gap-3">
                <input
                  type="number"
                  value={goldDifference}
                  onChange={(e) => setGoldDifference(e.target.value)}
                  placeholder="Enter difference amount"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  onClick={handleUpdateGold}
                  disabled={loading}
                  className="bg-amber-500 text-white px-6 py-2 rounded-lg hover:bg-amber-600 transition-colors disabled:opacity-50"
                >
                  Update Price
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Example: +500 will add 500 PKR to the base price per Tola
              </p>
            </div>
          </div>
        </div>

        {/* Silver Price Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
              <FiTrendingUp className="text-gray-600" size={20} />
            </div>
            <h3 className="text-xl font-bold text-gray-800">Silver Price</h3>
          </div>

          <div className="space-y-4">
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4">
              <p className="text-sm text-gray-600">Live Market Price</p>
              <p className="text-2xl font-bold text-gray-800">
                ${prices.live?.silver?.priceUSD?.toFixed(2)} <span className="text-sm font-normal">/ounce</span>
              </p>
              <p className="text-lg text-gray-700 mt-1">
                {prices.live?.silver?.pricePerTolaPKR?.toLocaleString()} <span className="text-sm font-normal">PKR/Tola</span>
              </p>
            </div>

            {prices.adjusted?.silver && (
              <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                <p className="text-sm text-gray-600">Current Adjusted Price</p>
                <p className="text-2xl font-bold text-green-600">
                  {prices.adjusted.silver.pricePerTolaPKR?.toLocaleString()} <span className="text-sm font-normal">PKR/Tola</span>
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Difference: <span className="font-medium text-green-600">+{prices.adjusted.silver.difference} PKR</span>
                </p>
              </div>
            )}

            <div className="border-t border-gray-200 pt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Add Local Market Difference (PKR)
              </label>
              <div className="flex gap-3">
                <input
                  type="number"
                  value={silverDifference}
                  onChange={(e) => setSilverDifference(e.target.value)}
                  placeholder="Enter difference amount"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  onClick={handleUpdateSilver}
                  disabled={loading}
                  className="bg-amber-500 text-white px-6 py-2 rounded-lg hover:bg-amber-600 transition-colors disabled:opacity-50"
                >
                  Update Price
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Example: +300 will add 300 PKR to the base price per Tola
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Live Update Info */}
      <div className="mt-6 bg-blue-50 rounded-xl p-4 border border-blue-200">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <p className="text-sm text-blue-800">
            <span className="font-semibold">Live Updates:</span> Prices are fetched from global markets in real-time. 
            Use the difference fields to add local market adjustments.
          </p>
        </div>
      </div>
    </div>
  );
};

export default MarketPrice;
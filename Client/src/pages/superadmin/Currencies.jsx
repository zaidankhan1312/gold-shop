import { useState, useEffect } from 'react';
import { FiDollarSign, FiFlag, FiGlobe, FiRefreshCw } from 'react-icons/fi';
import superAdminService from '../../services/superAdminService';

const Currencies = () => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [prices, setPrices] = useState(null);
  const [differences, setDifferences] = useState({
    USD: '',
    SAR: '',
    AED: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchCurrencies();
    const interval = setInterval(fetchCurrencies, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchCurrencies = async () => {
    try {
      setRefreshing(true);
      const response = await superAdminService.getAllPrices();
      setPrices(response);
    } catch (error) {
      setError('Failed to load currency rates');
    } finally {
      setRefreshing(false);
    }
  };

  const handleUpdateCurrency = async (currency, difference) => {
    if (!difference) {
      setError(`Please enter a difference value for ${currency}`);
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      await superAdminService.updateCurrency(currency, parseInt(difference));
      setSuccess(`${currency} rate updated successfully!`);
      setDifferences({ ...differences, [currency]: '' });
      fetchCurrencies();
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError(error.response?.data?.message || `Failed to update ${currency} rate`);
    } finally {
      setLoading(false);
    }
  };

  const currencies = [
    { code: 'USD', name: 'US Dollar', icon: <FiDollarSign size={24} />, color: 'green', symbol: '$' },
    { code: 'SAR', name: 'Saudi Riyal', icon: <FiFlag size={24} />, color: 'blue', symbol: '﷼' },
    { code: 'AED', name: 'UAE Dirham', icon: <FiGlobe size={24} />, color: 'purple', symbol: 'د.إ' },
  ];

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
          <h2 className="text-2xl font-bold text-gray-800">Currency Rates</h2>
          <p className="text-gray-500 mt-1">Manage USD, SAR, AED exchange rates with local market difference</p>
        </div>
        <button 
          onClick={fetchCurrencies}
          className="bg-gray-100 text-gray-600 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
        >
          <FiRefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh Rates'}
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {currencies.map((currency) => (
          <div key={currency.code} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-12 h-12 bg-${currency.color}-100 rounded-full flex items-center justify-center`}>
                {currency.icon}
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">{currency.name}</h3>
                <p className="text-sm text-gray-500">{currency.code}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4">
                <p className="text-sm text-gray-600">Live Market Rate</p>
                <p className="text-2xl font-bold text-gray-800">
                  1 {currency.code} = {prices.live?.currencies?.[currency.code]?.rate?.toFixed(2)} PKR
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  Live from exchange rate API
                </p>
              </div>

              {prices.adjusted?.currencies?.[currency.code] && (
                <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                  <p className="text-sm text-gray-600">Current Adjusted Rate</p>
                  <p className="text-2xl font-bold text-green-600">
                    1 {currency.code} = {prices.adjusted.currencies[currency.code].rate} PKR
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    Difference: <span className="font-medium text-green-600">+{prices.adjusted.currencies[currency.code].difference} PKR</span>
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
                    value={differences[currency.code]}
                    onChange={(e) => setDifferences({ ...differences, [currency.code]: e.target.value })}
                    placeholder="Enter difference amount"
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    onClick={() => handleUpdateCurrency(currency.code, differences[currency.code])}
                    disabled={loading}
                    className="bg-amber-500 text-white px-6 py-2 rounded-lg hover:bg-amber-600 transition-colors disabled:opacity-50"
                  >
                    Update
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Positive value increases rate, negative decreases rate
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Info Box */}
      <div className="mt-6 bg-blue-50 rounded-xl p-4 border border-blue-200">
        <p className="text-sm text-blue-800">
          💡 <span className="font-semibold">Note:</span> These rates affect customer-facing prices. 
          Adding a positive difference will increase the rate shown to customers. Rates auto-refresh every 30 seconds.
        </p>
      </div>
    </div>
  );
};

export default Currencies;
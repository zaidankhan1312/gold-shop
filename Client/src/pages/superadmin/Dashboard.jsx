import { useEffect, useState } from 'react';
import { FiUsers, FiUserCheck, FiTrendingUp, FiDollarSign } from 'react-icons/fi';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import StatCard from '../../components/common/StatCard';
import superAdminService from '../../services/superAdminService';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [prices, setPrices] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [analyticsResponse, pricesResponse] = await Promise.all([
        superAdminService.getAnalytics(),
        superAdminService.getAllPrices()
      ]);
      setStats(analyticsResponse);
      setPrices(pricesResponse);
    } catch (error) {
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  // Prepare chart data from real price history
  const chartData = stats?.priceHistory?.slice(0, 7).reverse().map(item => ({
    date: new Date(item.updatedAt).toLocaleDateString(),
    price: item.adjustedPricePKR,
    difference: item.difference,
  })) || [];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg">
        {error}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Dashboard Overview</h2>
        <p className="text-gray-500 mt-1">Welcome to your gold shop management dashboard</p>
      </div>

      {/* Live Prices Bar */}
      {prices && (
        <div className="bg-gradient-to-r from-amber-500 to-orange-500 rounded-xl p-4 mb-6 text-white">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm opacity-90">Live Gold Price</p>
              <p className="text-2xl font-bold">${prices.live?.gold?.priceUSD?.toFixed(2)}/oz</p>
              <p className="text-sm mt-1">{prices.live?.gold?.pricePerTolaPKR?.toFixed(0)} PKR/Tola</p>
            </div>
            <div>
              <p className="text-sm opacity-90">Live Silver Price</p>
              <p className="text-2xl font-bold">${prices.live?.silver?.priceUSD?.toFixed(2)}/oz</p>
              <p className="text-sm mt-1">{prices.live?.silver?.pricePerTolaPKR?.toFixed(0)} PKR/Tola</p>
            </div>
            <div className="text-right">
              <p className="text-sm opacity-90">Last Updated</p>
              <p className="text-sm">{new Date(prices.live?.lastUpdated).toLocaleTimeString()}</p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <StatCard 
          title="Total Admins" 
          value={stats?.users?.totalAdmins || 0} 
          icon={<FiUsers size={24} />}
          color="blue"
        />
        <StatCard 
          title="Active Admins" 
          value={stats?.users?.activeAdmins || 0} 
          icon={<FiUserCheck size={24} />}
          color="green"
        />
        <StatCard 
          title="Total Customers" 
          value={stats?.users?.totalCustomers || 0} 
          icon={<FiTrendingUp size={24} />}
          color="purple"
        />
        <StatCard 
          title="Inactive Admins" 
          value={stats?.users?.inactiveAdmins || 0} 
          icon={<FiDollarSign size={24} />}
          color="amber"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Price Trend Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Gold Price Trend (PKR/Tola)</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="price" stroke="#d97706" strokeWidth={2} name="Gold Price" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-400">
              No price history available
            </div>
          )}
        </div>

        {/* Difference Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Price Adjustments (PKR)</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="difference" fill="#d97706" name="Difference Added" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-400">
              No adjustment history available
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="mt-6 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Recent Price Updates</h3>
        <div className="space-y-4">
          {stats?.priceHistory?.slice(0, 10).map((item, index) => (
            <div key={index} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    Gold price updated: +{item.difference} PKR
                  </p>
                  <p className="text-xs text-gray-500">
                    New price: {item.adjustedPricePKR.toLocaleString()} PKR/Tola
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">
                  By: {item.lastUpdatedBy?.name || 'System'}
                </p>
                <p className="text-xs text-gray-400">
                  {new Date(item.updatedAt).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
          
          {(!stats?.priceHistory || stats.priceHistory.length === 0) && (
            <p className="text-center text-gray-500 py-8">No price updates yet</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
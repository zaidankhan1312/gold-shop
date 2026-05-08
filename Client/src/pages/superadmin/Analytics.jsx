import { useEffect, useState } from 'react';
import { FiUsers, FiShoppingBag, FiDollarSign, FiRefreshCw } from 'react-icons/fi';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import StatCard from '../../components/common/StatCard';
import superAdminService from '../../services/superAdminService';

const Analytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setRefreshing(true);
      const response = await superAdminService.getAnalytics();
      setAnalytics(response);
      setError('');
    } catch (error) {
      setError('Failed to load analytics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const priceHistoryData = analytics?.priceHistory?.slice(0, 10).map(item => ({
    date: new Date(item.updatedAt).toLocaleDateString(),
    difference: item.difference,
    price: item.adjustedPricePKR,
  })) || [];

  const userDistribution = [
    { name: 'Admins', value: analytics?.users?.totalAdmins || 0, color: '#d97706' },
    { name: 'Customers', value: analytics?.users?.totalCustomers || 0, color: '#fbbf24' },
  ];

  if (loading) {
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
          <h2 className="text-2xl font-bold text-gray-800">System Analytics</h2>
          <p className="text-gray-500 mt-1">View detailed system reports and statistics</p>
        </div>
        <button 
          onClick={fetchAnalytics}
          className="bg-gray-100 text-gray-600 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
        >
          <FiRefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <StatCard 
          title="Total Admins" 
          value={analytics?.users?.totalAdmins || 0} 
          icon={<FiUsers size={24} />}
          color="blue"
        />
        <StatCard 
          title="Active Admins" 
          value={analytics?.users?.activeAdmins || 0} 
          icon={<FiUsers size={24} />}
          color="green"
        />
        <StatCard 
          title="Inactive Admins" 
          value={analytics?.users?.inactiveAdmins || 0} 
          icon={<FiUsers size={24} />}
          color="red"
        />
        <StatCard 
          title="Total Customers" 
          value={analytics?.users?.totalCustomers || 0} 
          icon={<FiShoppingBag size={24} />}
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Distribution Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">User Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={userDistribution}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {userDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Price Updates Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Price Adjustment History</h3>
          {priceHistoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={priceHistoryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="difference" fill="#d97706" name="Difference Added (PKR)" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-400">
              No price adjustment history
            </div>
          )}
        </div>
      </div>

      {/* Recent Price Updates */}
      <div className="mt-6 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Recent Price Updates History</h3>
        <div className="space-y-4">
          {analytics?.priceHistory?.map((item, index) => (
            <div key={index} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    Price updated: +{item.difference} PKR
                  </p>
                  <p className="text-xs text-gray-500">
                    New price: {item.adjustedPricePKR?.toLocaleString()} PKR/Tola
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
          
          {(!analytics?.priceHistory || analytics.priceHistory.length === 0) && (
            <p className="text-center text-gray-500 py-8">No price updates yet</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Analytics;
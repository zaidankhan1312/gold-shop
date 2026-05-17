// components/HomePage/ShopsSection.jsx
import { useState, useMemo } from 'react';
import ShopCard from './ShopCard';

const ShopsSection = ({ shops, currencies }) => {
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('all');

  const cities = useMemo(() => {
    const set = new Set(shops.map((s) => s.city).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [shops]);

  const filtered = useMemo(() => {
    return shops.filter((s) => {
      const matchSearch =
        !search ||
        s.shopName?.toLowerCase().includes(search.toLowerCase()) ||
        s.city?.toLowerCase().includes(search.toLowerCase()) ||
        s.address?.toLowerCase().includes(search.toLowerCase());
      const matchCity = cityFilter === 'all' || s.city === cityFilter;
      return matchSearch && matchCity;
    });
  }, [shops, search, cityFilter]);

  return (
    <section className="bg-[#0a0804] py-20 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Section header */}
        <div className="flex items-center gap-4 mb-10">
          <div className="flex-1 h-px bg-linear-to-r from-transparent to-[#c9a84c]/30" />
          <div className="text-center">
            <p className="text-[#c9a84c] text-xs tracking-[0.4em] uppercase font-medium mb-1">Live Rates</p>
            <h2
              className="text-3xl sm:text-4xl font-black tracking-tight text-white"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              Featured Shops
            </h2>
          </div>
          <div className="flex-1 h-px bg-linear-to-l from-transparent to-[#c9a84c]/30" />
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          {/* Search */}
          <div className="relative flex-1">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b6040]"
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search shops or cities..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm text-white placeholder-[#4a3e20] outline-none transition-all duration-200"
              style={{
                background: 'rgba(201,168,76,0.05)',
                border: '1px solid rgba(201,168,76,0.15)',
              }}
              onFocus={(e) => (e.target.style.borderColor = 'rgba(201,168,76,0.4)')}
              onBlur={(e) => (e.target.style.borderColor = 'rgba(201,168,76,0.15)')}
            />
          </div>

          {/* City filter */}
          <div className="flex gap-2 flex-wrap sm:flex-nowrap">
            {cities.map((city) => (
              <button
                key={city}
                onClick={() => setCityFilter(city)}
                className="px-4 py-2.5 rounded-lg text-sm font-medium capitalize transition-all duration-200 whitespace-nowrap"
                style={
                  cityFilter === city
                    ? {
                        background: 'rgba(201,168,76,0.2)',
                        border: '1px solid rgba(201,168,76,0.5)',
                        color: '#c9a84c',
                      }
                    : {
                        background: 'rgba(201,168,76,0.04)',
                        border: '1px solid rgba(201,168,76,0.1)',
                        color: '#6b6040',
                      }
                }
              >
                {city === 'all' ? 'All Cities' : city}
              </button>
            ))}
          </div>
        </div>

        {/* Count */}
        <p className="text-[#4a3e20] text-sm mb-6">
          Showing <span className="text-[#c9a84c] font-semibold">{filtered.length}</span> shop{filtered.length !== 1 ? 's' : ''}
          {cityFilter !== 'all' && ` in ${cityFilter}`}
        </p>

        {/* Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((shop, i) => (
              <ShopCard key={shop.id} shop={shop} currencies={currencies} index={i} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 border border-[#c9a84c]/10 rounded-xl"
            style={{ background: 'rgba(201,168,76,0.02)' }}>
            <p className="text-5xl mb-4">🔍</p>
            <p className="text-[#6b6040] text-lg">No shops found for your search.</p>
            <button
              onClick={() => { setSearch(''); setCityFilter('all'); }}
              className="mt-4 text-[#c9a84c] text-sm underline underline-offset-4"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default ShopsSection;
// components/HomePage/HomePageSkeleton.jsx

const Shimmer = ({ className }) => (
  <div
    className={`rounded animate-pulse ${className}`}
    style={{ background: 'linear-gradient(90deg, #1a1208 25%, #261a0a 50%, #1a1208 75%)', backgroundSize: '200% 100%' }}
  />
);

const HomePageSkeleton = () => (
  <div className="bg-[#0a0804] min-h-screen">
    {/* Hero skeleton */}
    <div className="min-h-screen flex flex-col justify-center px-6 pt-32 pb-20 max-w-7xl mx-auto">
      <Shimmer className="h-4 w-48 mb-12" />
      <Shimmer className="h-20 w-3/4 mb-4" />
      <Shimmer className="h-6 w-1/2 mb-12" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Shimmer key={i} className="h-24 rounded-lg" />
        ))}
      </div>
    </div>
    {/* Rates skeleton */}
    <div className="py-20 px-6 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {[...Array(3)].map((_, i) => (
          <Shimmer key={i} className="h-64 rounded-xl" />
        ))}
      </div>
    </div>
  </div>
);

export default HomePageSkeleton;
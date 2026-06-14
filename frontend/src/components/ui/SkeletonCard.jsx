/**
 * components/ui/SkeletonCard.jsx
 * Loading placeholder that matches SoftwareCard dimensions.
 */

const SkeletonCard = () => (
  <div className="flex-shrink-0 w-64 p-5 bg-white rounded-2xl border border-gray-100 shadow-card animate-pulse">
    <div className="flex items-start justify-between mb-3">
      <div className="w-12 h-12 rounded-xl bg-gray-100" />
      <div className="w-4 h-4 rounded-full bg-gray-100" />
    </div>
    <div className="h-4 bg-gray-100 rounded-full w-3/4 mb-2" />
    <div className="h-3 bg-gray-100 rounded-full w-full mb-1" />
    <div className="h-3 bg-gray-100 rounded-full w-2/3 mb-4" />
    <div className="flex gap-2 mb-3">
      <div className="h-5 bg-gray-100 rounded-full w-20" />
      <div className="h-5 bg-gray-100 rounded-full w-14" />
    </div>
    <div className="h-3 bg-gray-100 rounded-full w-28" />
  </div>
);

export default SkeletonCard;

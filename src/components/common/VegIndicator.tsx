import React from 'react';

interface VegIndicatorProps {
  isVeg: boolean;
  showLabel?: boolean;
}

export const VegIndicator: React.FC<VegIndicatorProps> = ({ isVeg, showLabel = false }) => {
  return (
    <span
      className="inline-flex items-center gap-1.5 shrink-0"
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
    >
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center w-4 h-4 rounded-[3px] border ${
          isVeg ? 'border-emerald-700' : 'border-[#701C2C]'
        }`}
      >
        <span
          className={`w-2 h-2 rounded-full ${isVeg ? 'bg-emerald-700' : 'bg-[#701C2C]'}`}
        />
      </span>
      {showLabel && (
        <span
          className={`text-xs font-medium ${isVeg ? 'text-emerald-800' : 'text-[#701C2C]'}`}
        >
          {isVeg ? 'Veg' : 'Non-Veg'}
        </span>
      )}
    </span>
  );
};

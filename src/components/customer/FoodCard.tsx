import React, { useState } from 'react';
import { Minus, Plus, Star } from 'lucide-react';
import type { FoodItem } from '../../types/dawat';
import { formatINR } from '../../lib/pricing';
import { SafeImage } from '../common/SafeImage';
import { VegIndicator } from '../common/VegIndicator';

interface FoodCardProps {
  item: FoodItem;
  onOpenDetails: (item: FoodItem) => void;
  onQuickAdd: (item: FoodItem, qty: number) => void;
}

export const FoodCard: React.FC<FoodCardProps> = ({
  item,
  onOpenDetails,
  onQuickAdd,
}) => {
  const [qty, setQty] = useState(1);
  const effectivePrice =
    typeof item.discountPrice === 'number' && item.discountPrice > 0
      ? item.discountPrice
      : item.price;
  const hasDiscount = effectivePrice < item.price;

  return (
    <article className="group bg-white rounded-xl border border-[#E7DCCB] overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Image area — clickable to open food details */}
      <button
        type="button"
        onClick={() => onOpenDetails(item)}
        aria-label={`View details for ${item.name}`}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5ECE0] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D6A84B]"
      >
        <SafeImage
          src={item.imageUrl}
          alt={item.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {!item.isAvailable && (
          <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
            <span className="text-xs font-semibold tracking-wide text-white bg-[#242424]/90 px-3 py-1 rounded">
              Currently Unavailable
            </span>
          </div>
        )}
      </button>

      {/* Content */}
      <div className="p-2.5 sm:p-5 flex flex-col flex-1">
        {/* Quiet unboxed metadata line */}
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-[#6B6258] mb-1.5 sm:mb-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <VegIndicator isVeg={item.isVeg} />
            <span className="truncate">{item.categoryName}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="whitespace-nowrap hidden sm:inline">{item.prepTimeMins} min</span>
          </div>
          <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[#242424] font-medium tabular-nums shrink-0">
            <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-[#D6A84B] text-[#D6A84B]" aria-hidden="true" />
            {item.rating.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetails(item)}
          className="text-left cursor-pointer focus-visible:outline-none focus-visible:underline mb-2.5 sm:mb-0"
        >
          <h3 className="font-display text-sm sm:text-lg font-semibold text-[#242424] leading-snug line-clamp-2 sm:line-clamp-1 group-hover:text-[#701C2C] transition-colors">
            {item.name}
          </h3>
        </button>

        <p className="mt-1 sm:mt-1.5 text-xs sm:text-sm text-[#6B6258] leading-relaxed line-clamp-2 hidden sm:block flex-1">
          {item.description}
        </p>

        {/* Price & Action Footer */}
        <div className="mt-auto pt-2.5 sm:pt-3.5 border-t border-[#F0E6D8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
          <div className="flex items-baseline gap-1.5 sm:gap-2 tabular-nums">
            <span className="text-sm sm:text-base font-bold text-[#242424]">
              {formatINR(effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="text-[11px] sm:text-xs text-[#8A7F73] line-through">
                {formatINR(item.price)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 shrink-0">
            {item.isAvailable && (
              <div
                className="inline-flex items-center border border-[#E7DCCB] rounded-lg bg-[#FFF9F0]"
                aria-label={`Quantity for ${item.name}`}
              >
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label={`Decrease quantity for ${item.name}`}
                  className="w-6 h-7 sm:w-7 sm:h-8 flex items-center justify-center text-[#443C36] hover:text-[#701C2C] cursor-pointer"
                >
                  <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </button>
                <span className="w-5 sm:w-6 text-center text-[11px] sm:text-xs font-semibold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(20, q + 1))}
                  aria-label={`Increase quantity for ${item.name}`}
                  className="w-6 h-7 sm:w-7 sm:h-8 flex items-center justify-center text-[#443C36] hover:text-[#701C2C] cursor-pointer"
                >
                  <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={!item.isAvailable}
              onClick={() => {
                if (item.customizations && item.customizations.length > 0) {
                  onOpenDetails(item);
                } else {
                  onQuickAdd(item, qty);
                  setQty(1);
                }
              }}
              className="flex-1 sm:flex-none px-2 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold bg-[#701C2C] text-[#FFF9F0] hover:bg-[#521320] disabled:bg-[#D8CFC2] disabled:text-[#6B6258] disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {item.isAvailable ? (
                <>
                  <span className="sm:hidden">Add</span>
                  <span className="hidden sm:inline">Add to Cart</span>
                </>
              ) : (
                'Unavailable'
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

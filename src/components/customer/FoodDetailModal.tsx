import React, { useEffect, useState } from 'react';
import { Clock, Flame, Minus, Plus, Star, X } from 'lucide-react';
import type { FoodItem } from '../../types/dawat';
import { formatINR } from '../../lib/pricing';
import { useStore } from '../../context/StoreContext';
import { SafeImage } from '../common/SafeImage';
import { VegIndicator } from '../common/VegIndicator';

interface FoodDetailModalProps {
  item: FoodItem | null;
  onClose: () => void;
}

export const FoodDetailModal: React.FC<FoodDetailModalProps> = ({ item, onClose }) => {
  const { addToCart } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [instructions, setInstructions] = useState('');
  const [selected, setSelected] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!item) return;
    setQuantity(1);
    setInstructions('');
    const defaults: Record<string, string[]> = {};
    for (const grp of item.customizations || []) {
      if (grp.required && grp.options.length > 0) {
        defaults[grp.id] = [grp.options[0].id];
      } else {
        defaults[grp.id] = [];
      }
    }
    setSelected(defaults);
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  const basePrice =
    typeof item.discountPrice === 'number' && item.discountPrice > 0
      ? item.discountPrice
      : item.price;

  const chosenList: { groupTitle: string; optionLabel: string; priceDelta: number }[] = [];
  let customizationTotal = 0;

  for (const grp of item.customizations || []) {
    const ids = selected[grp.id] || [];
    for (const optId of ids) {
      const opt = grp.options.find((o) => o.id === optId);
      if (opt) {
        customizationTotal += opt.priceDelta;
        chosenList.push({
          groupTitle: grp.title,
          optionLabel: opt.label,
          priceDelta: opt.priceDelta,
        });
      }
    }
  }

  const unitTotal = basePrice + customizationTotal;
  const lineTotal = unitTotal * quantity;

  const toggleOption = (groupId: string, optionId: string, multiSelect: boolean) => {
    setSelected((prev) => {
      const current = prev[groupId] || [];
      if (!multiSelect) {
        return { ...prev, [groupId]: [optionId] };
      }
      if (current.includes(optionId)) {
        return { ...prev, [groupId]: current.filter((id) => id !== optionId) };
      }
      return { ...prev, [groupId]: [...current, optionId] };
    });
  };

  const handleAdd = () => {
    const optionSig = chosenList
      .map((c) => c.optionLabel)
      .sort()
      .join('|');
    const cartKey = `${item.id}::${optionSig}::${instructions.trim()}`;
    addToCart({
      cartKey,
      itemId: item.id,
      name: item.name,
      imageUrl: item.imageUrl,
      isVeg: item.isVeg,
      unitPrice: basePrice,
      customizationTotal,
      selectedCustomizations: chosenList,
      specialInstructions: instructions.trim(),
      quantity,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="food-detail-title"
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-soft-rise"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <div className="relative h-60 sm:h-72 bg-[#F5ECE0] shrink-0">
          <SafeImage src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
          <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/50 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dish details"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/95 text-[#242424] flex items-center justify-center hover:bg-white shadow cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B6258] mb-2">
              <VegIndicator isVeg={item.isVeg} showLabel />
              <span aria-hidden="true">·</span>
              <span>{item.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {item.prepTimeMins} mins
              </span>
              {item.spiceLevel !== 'None' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#701C2C]">
                    <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                    {item.spiceLevel}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#242424] font-medium tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[#D6A84B] text-[#D6A84B]" aria-hidden="true" />
                {item.rating.toFixed(1)}
              </span>
            </div>

            <div className="flex items-start justify-between gap-4">
              <h2
                id="food-detail-title"
                className="font-display text-2xl font-bold text-[#242424]"
              >
                {item.name}
              </h2>
              <div className="text-right tabular-nums shrink-0">
                <p className="text-xl font-bold text-[#701C2C]">{formatINR(basePrice)}</p>
                {basePrice < item.price && (
                  <p className="text-xs text-[#8A7F73] line-through">{formatINR(item.price)}</p>
                )}
              </div>
            </div>
            <p className="mt-2 text-sm text-[#574F47] leading-relaxed">{item.description}</p>
          </div>

          {/* Customizations */}
          {(item.customizations || []).map((grp) => (
            <fieldset key={grp.id} className="pt-4 border-t border-[#EFE5D8]">
              <legend className="text-sm font-semibold text-[#242424] flex items-center justify-between w-full mb-2.5">
                <span>{grp.title}</span>
                <span className="text-xs font-normal text-[#6B6258]">
                  {grp.required ? 'Required' : 'Optional'}
                  {grp.multiSelect ? ' · Select multiple' : ''}
                </span>
              </legend>
              <div className="space-y-2">
                {grp.options.map((opt) => {
                  const isChecked = (selected[grp.id] || []).includes(opt.id);
                  return (
                    <label
                      key={opt.id}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border cursor-pointer transition-colors ${
                        isChecked
                          ? 'border-[#701C2C] bg-[#FFF9F0]'
                          : 'border-[#E7DCCB] hover:bg-[#FAF4EA]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-sm text-[#242424]">
                        <input
                          type={grp.multiSelect ? 'checkbox' : 'radio'}
                          name={`grp-${grp.id}`}
                          checked={isChecked}
                          onChange={() => toggleOption(grp.id, opt.id, grp.multiSelect)}
                          className="accent-[#701C2C] w-4 h-4"
                        />
                        {opt.label}
                      </span>
                      <span className="text-xs font-medium text-[#6B6258] tabular-nums">
                        {opt.priceDelta > 0 ? `+${formatINR(opt.priceDelta)}` : 'Included'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}

          {/* Special instructions */}
          <div className="pt-4 border-t border-[#EFE5D8]">
            <label
              htmlFor="dish-special-instructions"
              className="block text-sm font-semibold text-[#242424] mb-1.5"
            >
              Special instructions
            </label>
            <textarea
              id="dish-special-instructions"
              rows={2}
              maxLength={250}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="E.g., less spicy, no onions, extra mint chutney..."
              className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3.5 py-2.5 text-sm text-[#242424] placeholder:text-[#968A7E] focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
            />
          </div>
        </div>

        {/* Sticky footer */}
        <div className="p-4 sm:p-5 border-t border-[#E7DCCB] bg-[#FFF9F0] flex items-center justify-between gap-4">
          <div className="inline-flex items-center border border-[#D8CBB8] rounded-lg bg-white">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-10 h-10 flex items-center justify-center text-[#242424] hover:text-[#701C2C] cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-8 text-center text-sm font-semibold tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              aria-label="Increase quantity"
              className="w-10 h-10 flex items-center justify-center text-[#242424] hover:text-[#701C2C] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={!item.isAvailable}
            onClick={handleAdd}
            className="flex-1 py-3 px-6 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] disabled:bg-[#CFC6BA] disabled:cursor-not-allowed transition-colors tabular-nums cursor-pointer"
          >
            {item.isAvailable
              ? `Add to Cart · ${formatINR(lineTotal)}`
              : 'Currently Unavailable'}
          </button>
        </div>
      </div>
    </div>
  );
};

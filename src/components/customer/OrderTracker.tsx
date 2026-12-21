import React from 'react';
import { Check, ChefHat, Clock, PackageCheck, Truck, XCircle } from 'lucide-react';
import { ORDER_FLOW, ORDER_STATUS_META } from '../../lib/pricing';
import type { OrderStatus } from '../../types/dawat';

interface OrderTrackerProps {
  status: OrderStatus;
  cancellationReason?: string;
}

const STEP_ICONS: Record<Exclude<OrderStatus, 'cancelled'>, React.FC<{ className?: string }>> = {
  placed: Clock,
  confirmed: Check,
  preparing: ChefHat,
  ready: Truck,
  completed: PackageCheck,
};

export const OrderTracker: React.FC<OrderTrackerProps> = ({ status, cancellationReason }) => {
  if (status === 'cancelled') {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
        <XCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-rose-900">Order Cancelled</p>
          {cancellationReason && (
            <p className="text-xs text-rose-800 mt-0.5">{cancellationReason}</p>
          )}
        </div>
      </div>
    );
  }

  const currentIdx = ORDER_FLOW.indexOf(status);

  return (
    <div className="w-full" aria-label="Order progress tracker">
      <div className="grid grid-cols-5 gap-2">
        {ORDER_FLOW.map((step, idx) => {
          const Icon = STEP_ICONS[step as Exclude<OrderStatus, 'cancelled'>];
          const done = idx <= currentIdx;
          const active = idx === currentIdx;
          return (
            <div key={step} className="flex flex-col items-center text-center relative">
              {idx > 0 && (
                <div
                  aria-hidden="true"
                  className={`hidden sm:block absolute top-4 -left-1/2 w-full h-0.5 ${
                    done ? 'bg-[#701C2C]' : 'bg-[#E7DCCB]'
                  }`}
                />
              )}
              <div
                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
                  active
                    ? 'bg-[#701C2C] border-[#701C2C] text-[#FFF9F0] ring-4 ring-[#D6A84B]/30'
                    : done
                    ? 'bg-[#701C2C] border-[#701C2C] text-[#FFF9F0]'
                    : 'bg-white border-[#D8CBB8] text-[#8A7F73]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span
                className={`mt-2 text-[11px] leading-tight font-medium ${
                  done ? 'text-[#242424]' : 'text-[#8A7F73]'
                }`}
              >
                {ORDER_STATUS_META[step].shortLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

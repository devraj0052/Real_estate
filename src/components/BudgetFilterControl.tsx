import { RotateCcw } from 'lucide-react';
import {
  BUDGET_PRESETS,
  formatINR,
  parseBudgetInput,
  validateBudgetRange,
} from '../utils/marketplace';

interface BudgetFilterControlProps {
  minPriceINR: number | null;
  maxPriceINR: number | null;
  noFixedBudget: boolean;
  dark?: boolean;
  compact?: boolean;
  onChange: (next: {
    minPriceINR: number | null;
    maxPriceINR: number | null;
    noFixedBudget: boolean;
  }) => void;
}

export function BudgetFilterControl({
  minPriceINR,
  maxPriceINR,
  noFixedBudget,
  dark = false,
  compact = false,
  onChange,
}: BudgetFilterControlProps) {
  const validation = validateBudgetRange(minPriceINR, maxPriceINR, noFixedBudget);
  const labelCls = dark
    ? 'block text-[11px] font-medium tracking-wider uppercase text-white/65 mb-1.5'
    : 'block text-xs font-medium text-[#111814] mb-1';
  const inputCls = dark
    ? 'w-full h-11 px-3 rounded-lg bg-[#1A2D22] border border-white/15 text-sm text-white placeholder:text-white/45 font-mono tabular-nums focus:outline-none focus:border-[#B5CE4B]'
    : 'w-full h-10 px-3 rounded-lg bg-[#F8F7F4] border border-black/15 text-sm text-[#111814] placeholder:text-[#525E57]/60 font-mono tabular-nums focus:outline-none focus:border-[#14281D]';

  const hasBudget = noFixedBudget || minPriceINR !== null || maxPriceINR !== null;

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label htmlFor={compact ? 'hero-min-budget' : 'filter-min-budget'} className={labelCls}>
            Min Budget (₹)
          </label>
          <input
            id={compact ? 'hero-min-budget' : 'filter-min-budget'}
            type="number"
            min={0}
            step={50000}
            disabled={noFixedBudget}
            value={noFixedBudget || minPriceINR === null ? '' : String(minPriceINR)}
            onChange={(e) =>
              onChange({
                minPriceINR: parseBudgetInput(e.target.value),
                maxPriceINR,
                noFixedBudget: false,
              })
            }
            placeholder={noFixedBudget ? 'Flexible' : 'e.g. 500000'}
            className={`${inputCls} disabled:opacity-50`}
          />
          {!compact && minPriceINR !== null && !noFixedBudget && (
            <p className="text-[11px] text-[#525E57] mt-1 tabular-nums">{formatINR(minPriceINR)}</p>
          )}
        </div>

        <div>
          <label htmlFor={compact ? 'hero-max-budget' : 'filter-max-budget'} className={labelCls}>
            Max Budget (₹)
          </label>
          <input
            id={compact ? 'hero-max-budget' : 'filter-max-budget'}
            type="number"
            min={0}
            step={50000}
            disabled={noFixedBudget}
            value={noFixedBudget || maxPriceINR === null ? '' : String(maxPriceINR)}
            onChange={(e) =>
              onChange({
                minPriceINR,
                maxPriceINR: parseBudgetInput(e.target.value),
                noFixedBudget: false,
              })
            }
            placeholder={noFixedBudget ? 'No Limit' : 'e.g. 50000000'}
            className={`${inputCls} disabled:opacity-50`}
          />
          {!compact && maxPriceINR !== null && !noFixedBudget && (
            <p className="text-[11px] text-[#525E57] mt-1 tabular-nums">{formatINR(maxPriceINR)}</p>
          )}
        </div>
      </div>

      {!validation.valid && validation.error && (
        <p
          role="alert"
          className={`text-xs font-medium ${dark ? 'text-red-300' : 'text-[#DC2626]'}`}
        >
          {validation.error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <label
          className={`inline-flex items-center gap-2 text-xs cursor-pointer ${
            dark ? 'text-white/85' : 'text-[#111814]'
          }`}
        >
          <input
            type="checkbox"
            checked={noFixedBudget}
            onChange={(e) =>
              onChange({
                minPriceINR: e.target.checked ? null : minPriceINR,
                maxPriceINR: e.target.checked ? null : maxPriceINR,
                noFixedBudget: e.target.checked,
              })
            }
            className="w-4 h-4 accent-[#B5CE4B] rounded"
          />
          <span>No Fixed Budget</span>
        </label>

        {hasBudget && (
          <button
            type="button"
            onClick={() =>
              onChange({ minPriceINR: null, maxPriceINR: null, noFixedBudget: false })
            }
            className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
              dark ? 'text-[#B5CE4B] hover:text-white' : 'text-[#14281D] hover:underline'
            }`}
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Clear Budget</span>
          </button>
        )}
      </div>

      {!compact && (
        <div className="pt-1">
          <p className="text-[11px] font-medium text-[#525E57] mb-1.5">
            Optional Quick Ranges
          </p>
          <div className="flex flex-wrap gap-1.5">
            {BUDGET_PRESETS.map((preset) => {
              const isSelected =
                !noFixedBudget &&
                minPriceINR === preset.minINR &&
                maxPriceINR === preset.maxINR;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    onChange({
                      minPriceINR: preset.minINR,
                      maxPriceINR: preset.maxINR,
                      noFixedBudget: false,
                    })
                  }
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#14281D] text-white border-[#14281D]'
                      : 'bg-[#F8F7F4] text-[#111814] border-black/10 hover:bg-[#EFECE6]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

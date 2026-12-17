import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { CityItem, StateItem } from '../types/nestiva';
import { normalizeLocationKey } from '../data/indiaLocations';

interface LocationSelectorProps {
  states: StateItem[];
  cities: CityItem[];
  stateValue: string;
  cityValue: string;
  allowAllIndia?: boolean;
  allowCustomEntry?: boolean;
  dark?: boolean;
  idPrefix?: string;
  onChange: (next: { state: string; city: string }) => void;
  onAddCustomLocation?: (stateName: string, cityName: string) => void;
}

export function LocationSelector({
  states,
  cities,
  stateValue,
  cityValue,
  allowAllIndia = true,
  allowCustomEntry = true,
  dark = false,
  idPrefix = 'loc',
  onChange,
  onAddCustomLocation,
}: LocationSelectorProps) {
  const [customOpen, setCustomOpen] = useState(false);
  const [customStateInput, setCustomStateInput] = useState('');
  const [customCityInput, setCustomCityInput] = useState('');
  const [customError, setCustomError] = useState<string | null>(null);

  const activeStates = useMemo(
    () => states.filter((s) => s.isActive),
    [states],
  );

  const availableCities = useMemo(() => {
    if (!stateValue || stateValue === 'All India') {
      const seen = new Set<string>();
      const list: CityItem[] = [];
      for (const c of cities) {
        if (!c.isActive) continue;
        const k = normalizeLocationKey(c.name);
        if (!seen.has(k)) {
          seen.add(k);
          list.push(c);
        }
      }
      return list.sort((a, b) => a.name.localeCompare(b.name, 'en-IN'));
    }
    const targetNorm = normalizeLocationKey(stateValue);
    return cities
      .filter((c) => c.isActive && normalizeLocationKey(c.stateName) === targetNorm)
      .sort((a, b) => a.name.localeCompare(b.name, 'en-IN'));
  }, [cities, stateValue]);

  const labelCls = dark
    ? 'block text-[11px] font-medium tracking-wider uppercase text-white/65 mb-1.5'
    : 'block text-xs font-medium text-[#111814] mb-1';

  const selectCls = dark
    ? 'w-full h-11 px-3 rounded-lg bg-[#1A2D22] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B5CE4B]'
    : 'w-full h-10 px-3 rounded-lg bg-[#F8F7F4] border border-black/15 text-sm text-[#111814] focus:outline-none focus:border-[#14281D]';

  const handleApplyCustom = () => {
    const targetState = (
      customStateInput.trim() ||
      (stateValue !== 'All India' ? stateValue : '')
    )
      .replace(/\s+/g, ' ')
      .trim();
    const targetCity = customCityInput.replace(/\s+/g, ' ').trim();

    if (targetState.length < 2) {
      setCustomError('Enter or select a valid Indian State / UT (2+ characters).');
      return;
    }
    if (targetCity.length < 2) {
      setCustomError('Enter a valid City or Town name (2+ characters).');
      return;
    }

    const existingStateMatch = activeStates.find(
      (s) => normalizeLocationKey(s.name) === normalizeLocationKey(targetState),
    );
    const resolvedState = existingStateMatch ? existingStateMatch.name : targetState;

    const existingCityMatch = cities.find(
      (c) =>
        normalizeLocationKey(c.stateName) === normalizeLocationKey(resolvedState) &&
        normalizeLocationKey(c.name) === normalizeLocationKey(targetCity),
    );
    const resolvedCity = existingCityMatch ? existingCityMatch.name : targetCity;

    setCustomError(null);
    onAddCustomLocation?.(resolvedState, resolvedCity);
    onChange({ state: resolvedState, city: resolvedCity });
    setCustomStateInput('');
    setCustomCityInput('');
    setCustomOpen(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${idPrefix}-state`} className={labelCls}>
            State / Union Territory
          </label>
          <select
            id={`${idPrefix}-state`}
            value={stateValue}
            onChange={(e) => {
              const nextState = e.target.value;
              onChange({
                state: nextState,
                city: allowAllIndia ? 'All Cities' : '',
              });
            }}
            className={selectCls}
          >
            {allowAllIndia && <option value="All India">All India</option>}
            <optgroup label="Indian States">
              {activeStates
                .filter((s) => s.type === 'state')
                .map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
            </optgroup>
            <optgroup label="Union Territories">
              {activeStates
                .filter((s) => s.type === 'union_territory')
                .map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
            </optgroup>
            {stateValue &&
              stateValue !== 'All India' &&
              !activeStates.some(
                (s) => normalizeLocationKey(s.name) === normalizeLocationKey(stateValue),
              ) && <option value={stateValue}>{stateValue}</option>}
          </select>
        </div>

        <div>
          <label htmlFor={`${idPrefix}-city`} className={labelCls}>
            City
          </label>
          <select
            id={`${idPrefix}-city`}
            value={cityValue}
            onChange={(e) => {
              const nextCity = e.target.value;
              if (nextCity === '__custom__') {
                setCustomOpen(true);
                return;
              }
              onChange({ state: stateValue, city: nextCity });
            }}
            className={selectCls}
          >
            {allowAllIndia && <option value="All Cities">All Cities</option>}
            {!allowAllIndia && <option value="">Select City</option>}
            {availableCities.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
            {cityValue &&
              cityValue !== 'All Cities' &&
              !availableCities.some(
                (c) => normalizeLocationKey(c.name) === normalizeLocationKey(cityValue),
              ) && <option value={cityValue}>{cityValue}</option>}
            {allowCustomEntry && <option value="__custom__">+ Enter Custom State / City...</option>}
          </select>
        </div>
      </div>

      {allowCustomEntry && (
        <div>
          <button
            type="button"
            onClick={() => setCustomOpen((p) => !p)}
            className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
              dark ? 'text-[#B5CE4B] hover:text-white' : 'text-[#14281D] hover:underline'
            }`}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{customOpen ? 'Close custom location' : 'City or State not listed? Enter manually'}</span>
          </button>

          {customOpen && (
            <div
              className={`mt-2 p-3 rounded-lg border space-y-2.5 ${
                dark
                  ? 'bg-[#14281D] border-white/15 text-white'
                  : 'bg-[#F8F7F4] border-black/15 text-[#111814]'
              }`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={customStateInput}
                  onChange={(e) => setCustomStateInput(e.target.value)}
                  placeholder={
                    stateValue && stateValue !== 'All India'
                      ? `State (${stateValue})`
                      : 'Custom State / UT'
                  }
                  className={selectCls}
                />
                <input
                  type="text"
                  value={customCityInput}
                  onChange={(e) => setCustomCityInput(e.target.value)}
                  placeholder="Custom City / Town"
                  className={selectCls}
                />
              </div>
              {customError && (
                <p role="alert" className="text-xs text-[#DC2626] font-medium">
                  {customError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleApplyCustom}
                  className="px-3 py-1.5 rounded-lg bg-[#B5CE4B] text-[#111E16] text-xs font-semibold cursor-pointer"
                >
                  Apply Location
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

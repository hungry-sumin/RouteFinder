import { Search } from 'lucide-react';
import {
  REGION_OPTIONS,
  TERRAIN_LABELS,
  type SpotFilterState,
  type TerrainType,
} from '../../types';

interface SpotFilterBarProps {
  filter: SpotFilterState;
  onChange: (next: SpotFilterState) => void;
}

const TERRAIN_OPTIONS: Array<{ value: TerrainType | 'all'; label: string }> = [
  { value: 'all', label: '전체 지형' },
  { value: 'natural', label: TERRAIN_LABELS.natural },
  { value: 'indoor_bouldering', label: TERRAIN_LABELS.indoor_bouldering },
  { value: 'lead', label: TERRAIN_LABELS.lead },
  { value: 'mixed', label: TERRAIN_LABELS.mixed },
];

export function SpotFilterBar({ filter, onChange }: SpotFilterBarProps) {
  return (
    <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={filter.searchQuery}
          onChange={(e) =>
            onChange({ ...filter, searchQuery: e.target.value })
          }
          placeholder="등반지명, 주소, 키워드 검색..."
          className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
        />
      </div>

      <select
        value={filter.region}
        onChange={(e) => onChange({ ...filter, region: e.target.value })}
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-teal-600 focus:outline-none"
        aria-label="지역 선택"
      >
        {REGION_OPTIONS.map((region) => (
          <option key={region} value={region}>
            {region === '전체' ? '전체 지역' : region}
          </option>
        ))}
      </select>

      <select
        value={filter.terrainType}
        onChange={(e) =>
          onChange({
            ...filter,
            terrainType: e.target.value as TerrainType | 'all',
          })
        }
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-teal-600 focus:outline-none"
        aria-label="지형 선택"
      >
        {TERRAIN_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <input
        type="text"
        value={filter.difficultyKeyword}
        onChange={(e) =>
          onChange({ ...filter, difficultyKeyword: e.target.value })
        }
        placeholder="난이도 (예: V4, 5.10a)"
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
      />
    </div>
  );
}

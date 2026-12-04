import { MapPin, Navigation, ParkingCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TERRAIN_LABELS, type ClimbingSpotRow } from '../../types';

interface SpotSummaryCardProps {
  spot: ClimbingSpotRow;
  showMapLink?: boolean;
}

export function SpotSummaryCard({
  spot,
  showMapLink = false,
}: SpotSummaryCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
            {TERRAIN_LABELS[spot.terrain_type]}
          </span>
          <h3 className="mt-1.5 text-base font-bold text-slate-900">
            #{spot.name}
          </h3>
        </div>
        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
          {spot.grade_min} ~ {spot.grade_max}
        </span>
      </div>

      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-teal-700" />
        <span>
          [{spot.region}] {spot.address}
        </span>
      </p>

      <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
        {spot.description}
      </p>

      {spot.parking_info && (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
          <ParkingCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>{spot.parking_info}</span>
        </p>
      )}

      {spot.difficulty_tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {spot.difficulty_tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {showMapLink && (
        <div className="mt-3 border-t border-slate-100 pt-3">
          <Link
            to={`/?spot=${encodeURIComponent(spot.name)}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 hover:underline"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>지도에서 위치 바로가기</span>
          </Link>
        </div>
      )}
    </div>
  );
}

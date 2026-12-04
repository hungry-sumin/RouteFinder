import { MapPin, Navigation, ParkingCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TERRAIN_LABELS, type ClimbingSpot } from '../../types';

export function SpotSummaryCard({
  spot,
  showDetailLink = false,
  showMapLink = false,
}: {
  spot: ClimbingSpot;
  showDetailLink?: boolean;
  showMapLink?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
            {TERRAIN_LABELS[spot.terrainType]}
          </span>
          <h3 className="mt-1.5 text-base font-bold text-slate-900">
            #{spot.name}
          </h3>
        </div>
        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
          {spot.gradeMin} ~ {spot.gradeMax}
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

      {spot.parkingInfo && (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
          <ParkingCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>{spot.parkingInfo}</span>
        </p>
      )}

      {spot.difficultyTags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {spot.difficultyTags.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {(showDetailLink || showMapLink) && (
        <div className="mt-3 flex items-center gap-4 border-t border-slate-100 pt-3">
          {showDetailLink && (
            <Link
              to={`/spots/${spot.id}`}
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              상세 페이지 보기
            </Link>
          )}
          {showMapLink && (
            <Link
              to={`/?spot=${encodeURIComponent(spot.name)}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
            >
              <Navigation className="h-3.5 w-3.5" />
              <span>지도 바로가기</span>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

import { parseMessageSegments } from '../../utils/tagParser';
import type { ClimbingSpotRow } from '../../types';

interface TagMessageTextProps {
  content: string;
  spots: ClimbingSpotRow[];
  onSelectSpot: (spot: ClimbingSpotRow) => void;
}

export function TagMessageText({
  content,
  spots,
  onSelectSpot,
}: TagMessageTextProps) {
  const segments = parseMessageSegments(content);

  return (
    <span className="whitespace-pre-wrap break-words">
      {segments.map((segment, index) => {
        if (segment.type === 'text') {
          return <span key={index}>{segment.value}</span>;
        }

        const matchedSpot = spots.find(
          (spot) =>
            spot.name.replace(/\s+/g, '').toLowerCase() ===
            (segment.spotName ?? '').toLowerCase(),
        );

        if (!matchedSpot) {
          return (
            <span key={index} className="font-medium text-teal-700">
              {segment.value}
            </span>
          );
        }

        return (
          <button
            key={index}
            type="button"
            onClick={() => onSelectSpot(matchedSpot)}
            className="mx-0.5 inline-flex items-center rounded-md bg-teal-100 px-1.5 py-0.5 text-xs font-semibold text-teal-800 hover:bg-teal-200"
          >
            {segment.value}
          </button>
        );
      })}
    </span>
  );
}

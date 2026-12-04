import type { ClimbingSpot } from '../../types';
import { parseMessageSegments } from '../../utils/tagParser';

export function TagMessageText({
  content,
  spots,
  onSelectSpot,
}: {
  content: string;
  spots: ClimbingSpot[];
  onSelectSpot: (spot: ClimbingSpot) => void;
}) {
  const segments = parseMessageSegments(content);

  return (
    <span className="whitespace-pre-wrap break-words">
      {segments.map((segment, idx) => {
        if (segment.type === 'text') {
          return <span key={idx}>{segment.value}</span>;
        }
        const matched = spots.find(
          (s) =>
            s.name.replace(/\s+/g, '').toLowerCase() ===
            (segment.spotName ?? '').toLowerCase(),
        );
        if (!matched) {
          return (
            <span key={idx} className="font-medium text-teal-700">
              {segment.value}
            </span>
          );
        }
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectSpot(matched)}
            className="mx-0.5 inline-flex items-center rounded-md bg-teal-100 px-1.5 py-0.5 text-xs font-semibold text-teal-800 hover:bg-teal-200"
          >
            {segment.value}
          </button>
        );
      })}
    </span>
  );
}

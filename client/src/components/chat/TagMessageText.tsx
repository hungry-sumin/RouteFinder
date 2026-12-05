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
            <span key={idx} className="font-semibold underline decoration-dotted">
              {segment.value}
            </span>
          );
        }
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectSpot(matched)}
            className="mx-0.5 inline-flex items-center rounded-full border border-[var(--rf-border)] bg-[var(--rf-header-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--rf-accent)] hover:opacity-90"
          >
            {segment.value}
          </button>
        );
      })}
    </span>
  );
}

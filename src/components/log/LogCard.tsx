import { Calendar, CheckCircle2, CircleDashed, MapPin } from 'lucide-react';
import type { ClimbingLogRow } from '../../types';

interface LogCardProps {
  log: ClimbingLogRow;
}

export function LogCard({ log }: LogCardProps) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-800">
              {log.grade}
            </span>
            <h3 className="text-base font-bold text-slate-900">
              {log.route_name}
            </h3>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 text-teal-700" />
            <span>{log.spot_name}</span>
            <span>·</span>
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span>{log.climbed_at}</span>
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
            log.is_completed
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-amber-50 text-amber-700'
          }`}
        >
          {log.is_completed ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              완등
            </>
          ) : (
            <>
              <CircleDashed className="h-3.5 w-3.5" />
              프로젝트
            </>
          )}
        </span>
      </div>

      {log.memo && (
        <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">
          {log.memo}
        </p>
      )}
    </article>
  );
}

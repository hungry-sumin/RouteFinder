import type { ClimbingLog } from '../types';

export interface GradeStatEntry {
  grade: string;
  completedCount: number;
  totalCount: number;
}

export interface ClimbingSummaryStats {
  totalLogs: number;
  completedLogs: number;
  highestGrade: string;
  tierLabel: string;
  gradeDistribution: GradeStatEntry[];
}

function gradeRank(grade: string): number {
  const normalized = grade.trim().toUpperCase();
  const vMatch = normalized.match(/^V(\d+)$/);
  if (vMatch) {
    return 100 + Number(vMatch[1]) * 10;
  }
  const ydsMatch = normalized.match(/^5\.(\d+)([A-D])?$/);
  if (ydsMatch) {
    const base = Number(ydsMatch[1]) * 10;
    const suffixMap: Record<string, number> = { A: 1, B: 2, C: 3, D: 4 };
    const suffix = ydsMatch[2] ? (suffixMap[ydsMatch[2]] ?? 0) : 0;
    return base + suffix;
  }
  return 0;
}

export function computeClimbingStats(
  logs: ClimbingLog[],
): ClimbingSummaryStats {
  const completed = logs.filter((l) => l.isCompleted);
  let highestGrade = '-';
  let bestRank = -1;

  for (const log of completed) {
    const rank = gradeRank(log.grade);
    if (rank > bestRank) {
      bestRank = rank;
      highestGrade = log.grade;
    } else if (bestRank <= 0 && highestGrade === '-') {
      highestGrade = log.grade;
    }
  }

  let tierLabel = '입문 클라이머';
  if (completed.length >= 10 || bestRank >= 150 || (bestRank >= 110 && bestRank < 100)) {
    tierLabel = '상급 클라이머';
  } else if (completed.length >= 3 || bestRank >= 120 || (bestRank >= 100 && bestRank < 100)) {
    tierLabel = '중급 클라이머';
  }

  const byGrade = new Map<string, GradeStatEntry>();
  for (const log of logs) {
    const key = log.grade.trim() || '기타';
    const current = byGrade.get(key) ?? {
      grade: key,
      completedCount: 0,
      totalCount: 0,
    };
    current.totalCount += 1;
    if (log.isCompleted) current.completedCount += 1;
    byGrade.set(key, current);
  }

  const gradeDistribution = Array.from(byGrade.values()).sort(
    (a, b) => gradeRank(b.grade) - gradeRank(a.grade),
  );

  return {
    totalLogs: logs.length,
    completedLogs: completed.length,
    highestGrade,
    tierLabel,
    gradeDistribution,
  };
}

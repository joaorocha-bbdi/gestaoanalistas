import type { TrainingPeriod } from './types'

/** Período de treinamento que cobre o dia (o mais recente, se houver mais de um). */
export function trainingOn(periods: TrainingPeriod[] | undefined, userId: string, day: string): TrainingPeriod | null {
  return (periods ?? [])
    .filter((p) => p.user_id === userId && p.start_date <= day && day <= p.end_date)
    .sort((a, b) => b.end_date.localeCompare(a.end_date))[0] ?? null
}

/** Situação do período em relação a hoje. */
export function trainingState(p: Pick<TrainingPeriod, 'start_date' | 'end_date'>, today: string): 'futuro' | 'em_curso' | 'encerrado' {
  if (today < p.start_date) return 'futuro'
  if (today > p.end_date) return 'encerrado'
  return 'em_curso'
}

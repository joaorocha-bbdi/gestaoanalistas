import { describe, expect, it } from 'vitest'
import { trainingOn, trainingState } from './training'
import type { TrainingPeriod } from './types'

const p = (o: Partial<TrainingPeriod>): TrainingPeriod => ({
  id: 'x', user_id: 'u1', start_date: '2026-11-01', end_date: '2026-11-30', note: null, created_at: '', ...o,
})

describe('treinamento', () => {
  it('acha o período que cobre o dia, inclusive nas pontas', () => {
    const ps = [p({})]
    expect(trainingOn(ps, 'u1', '2026-11-01')?.id).toBe('x')
    expect(trainingOn(ps, 'u1', '2026-11-30')?.id).toBe('x')
    expect(trainingOn(ps, 'u1', '2026-12-01')).toBeNull()
    expect(trainingOn(ps, 'u2', '2026-11-10')).toBeNull()
  })
  it('com períodos sobrepostos, fica o que termina depois', () => {
    const ps = [p({ id: 'a', end_date: '2026-11-15' }), p({ id: 'b', end_date: '2026-12-15' })]
    expect(trainingOn(ps, 'u1', '2026-11-10')?.id).toBe('b')
  })
  it('situação em relação a hoje', () => {
    expect(trainingState(p({}), '2026-10-31')).toBe('futuro')
    expect(trainingState(p({}), '2026-11-15')).toBe('em_curso')
    expect(trainingState(p({}), '2026-12-01')).toBe('encerrado')
  })
})

import { useAuth } from '@/auth/AuthProvider'
import { ErrorNote, PageHeader, Section, Skeleton } from '@/components/ui'
import { FilterBar, useFilters } from '@/features/metrics/Filters'
import { MetricStrip } from '@/features/metrics/MetricStrip'
import { ActivityBreakdown, EfficiencyTrend } from '@/features/metrics/Breakdowns'
import { TrainingNotice } from '@/features/training/Training'
import { useFacts, useSettings } from '@/data/queries'
import { computeMetrics, streak } from '@/lib/metrics'
import { coveringRange, sliceFacts } from '@/lib/perf'
import { addDays, fmtDay, todayISO } from '@/lib/dates'

export default function Performance() {
  const { profile } = useAuth()
  return <PerformanceView userId={profile?.id} title="Meu desempenho" />
}

/** Também usada pelo gestor no detalhe do analista. */
export function PerformanceView({ userId, title, embedded }: { userId?: string; title: string; embedded?: boolean }) {
  const settings = useSettings()
  const [f, actions] = useFilters('30d')
  const today = todayISO()
  // Uma busca só: período escolhido + janela fixa de 12 semanas (sequência e tendência).
  const historyRange = { from: addDays(today, -84), to: today }
  const range = coveringRange([{ from: f.from, to: f.to }, historyRange])
  // Métricas principais sem o período de treinamento; o treinamento aparece à parte.
  // As duas leituras usam a mesma busca (o recorte é feito no navegador).
  const all = useFacts({ ...range, userId })
  const trainingAll = useFacts({ ...range, userId, training: 'somente' })
  const trainingFacts = sliceFacts(trainingAll.data, f.from, f.to).filter((x) => !f.templateId || x.template_id === f.templateId)
  const facts = {
    data: all.isLoading ? undefined : sliceFacts(all.data, f.from, f.to).filter((x) => !f.templateId || x.template_id === f.templateId),
    isLoading: all.isLoading, error: all.error,
  }
  const history = { data: all.isLoading ? undefined : sliceFacts(all.data, historyRange.from, historyRange.to), isLoading: all.isLoading }
  const weights = settings.pesos_eficiencia

  const m = computeMetrics(facts.data ?? [], weights)
  const s = streak(history.data ?? [], today)

  return (
    <>
      {embedded ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{title}</h2>
          <FilterBar state={f} actions={actions} showUser={false} />
        </div>
      ) : (
        <PageHeader title={title} meta={`${fmtDay(f.from)} – ${fmtDay(f.to)}`}>
          <FilterBar state={f} actions={actions} showUser={false} />
        </PageHeader>
      )}
      {!embedded && <TrainingNotice userId={userId} />}
      <ErrorNote error={facts.error} />
      {facts.isLoading ? <Skeleton className="h-24" /> : <MetricStrip m={m} streak={s} />}

      {trainingFacts.length > 0 && (
        <Section title="Período de treinamento" meta="não conta nas métricas da equipe" className="mt-10">
          <p className="mb-4 text-sm text-muted">
            {trainingFacts.length} {trainingFacts.length === 1 ? 'atividade' : 'atividades'} no período escolhido {trainingFacts.length === 1 ? 'caiu' : 'caíram'} em dias de treinamento.
            Elas ficam fora dos números acima e aparecem só aqui.
          </p>
          <MetricStrip m={computeMetrics(trainingFacts, weights)} streak={streak(trainingFacts, today)} />
        </Section>
      )}

      <Section title="Eficiência por semana" meta="últimas 12 semanas" className="mt-10">
        {history.isLoading ? <Skeleton className="h-44" /> : <EfficiencyTrend facts={history.data ?? []} weights={weights} by="semana" />}
      </Section>

      <Section title="Por atividade" meta="menor conclusão primeiro">
        <ActivityBreakdown facts={facts.data ?? []} weights={weights} onPick={(id) => actions.setTemplate(id)} />
      </Section>
    </>
  )
}

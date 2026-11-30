import { useState } from 'react'
import { GraduationCap, Square, Trash2 } from 'lucide-react'
import { Button, cx, ErrorNote, FormField, Input, Skeleton } from '@/components/ui'
import { useToast } from '@/components/ui/toast'
import { useAddTraining, useDeleteTraining, useEndTraining, useTraining } from '@/data/queries'
import { addDays, fmtDay, todayISO } from '@/lib/dates'
import { errorMessage } from '@/lib/status'
import { trainingOn, trainingState } from '@/lib/training'
import type { Profile, TrainingPeriod } from '@/lib/types'

const HINT = 'As atividades seguem normais e o analista registra tudo, mas as do período ficam fora das métricas da equipe. O desempenho do treinamento aparece à parte.'

/** Selo "Em treinamento até dd/mm" (nada se a pessoa não estiver em treinamento no dia). */
export function TrainingBadge({ periods, userId, day = todayISO(), className }: {
  periods: TrainingPeriod[] | undefined; userId: string; day?: string; className?: string
}) {
  const p = trainingOn(periods, userId, day)
  if (!p) return null
  return (
    <span className={cx('inline-flex items-center gap-1 rounded border border-line bg-surface px-1.5 py-0.5 text-xs font-medium text-ink', className)}
      title={p.note ?? undefined}>
      <GraduationCap className="size-3.5" aria-hidden /> Em treinamento até {fmtDay(p.end_date)}
    </span>
  )
}

/** Aviso para o próprio analista, no topo das telas dele. */
export function TrainingNotice({ userId }: { userId: string | undefined }) {
  const q = useTraining({ userId, enabled: !!userId })
  const p = userId ? trainingOn(q.data, userId, todayISO()) : null
  if (!p) return null
  return (
    <div className="mb-6 flex items-start gap-3 rounded-lg border border-line bg-surface p-4">
      <GraduationCap className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="text-sm">
        <p className="font-semibold">Você está em período de treinamento até {fmtDay(p.end_date)}.</p>
        <p className="text-muted">Faça as atividades normalmente: elas ficam registradas, mas não contam nas métricas da equipe enquanto durar o treinamento.{p.note ? ` ${p.note}` : ''}</p>
      </div>
    </div>
  )
}

/** Na edição do usuário: criar, encerrar e remover períodos de treinamento. */
export function TrainingEditor({ profile, busy }: { profile: Profile; busy: boolean }) {
  const toast = useToast()
  const today = todayISO()
  const list = useTraining({ userId: profile.id })
  const add = useAddTraining()
  const end = useEndTraining()
  const del = useDeleteTraining()
  const [start, setStart] = useState(today)
  const [until, setUntil] = useState(addDays(today, 29))
  const [note, setNote] = useState('')
  const pending = add.isPending || end.isPending || del.isPending
  const error = add.error ?? end.error ?? del.error
  const invalid = !start || !until || until < start

  async function create() {
    try { await add.mutateAsync({ userId: profile.id, start, end: until, note: note.trim() }) } catch { return }
    toast(`${profile.full_name} em treinamento de ${fmtDay(start)} a ${fmtDay(until)}.`)
    setNote('')
  }

  async function finish(p: TrainingPeriod) {
    // Encerrar hoje: o treinamento vale até ontem; se começou hoje, o período é removido.
    const last = addDays(today, -1)
    try {
      if (last < p.start_date) await del.mutateAsync(p.id)
      else await end.mutateAsync({ id: p.id, end: last })
    } catch { return }
    toast(`Treinamento de ${profile.full_name} encerrado. A partir de hoje, tudo conta nas métricas.`)
  }

  async function remove(p: TrainingPeriod) {
    try { await del.mutateAsync(p.id) } catch { return }
    toast('Período removido. As atividades desses dias voltam a contar nas métricas.')
  }

  return (
    <div className="space-y-3 border-t border-line pt-4">
      <div>
        <p className="text-sm font-medium">Modo treinamento</p>
        <p className="text-sm text-muted">{HINT}</p>
      </div>
      <ErrorNote error={error ? errorMessage(error) : null} />
      <div className="flex flex-wrap items-end gap-2">
        <FormField label="Início" className="w-40">
          <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </FormField>
        <FormField label="Fim" className="w-40" error={until && start && until < start ? 'Antes do início' : undefined}>
          <Input type="date" value={until} min={start} onChange={(e) => setUntil(e.target.value)} />
        </FormField>
        <FormField label="Observação (opcional)" className="min-w-48 flex-1">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: integração na categoria" />
        </FormField>
        <Button icon={<GraduationCap className="size-4" />} loading={add.isPending} disabled={busy || pending || invalid}
          onClick={() => void create()}>Colocar em treinamento</Button>
      </div>
      {list.isLoading ? <Skeleton className="h-10" /> : (list.data ?? []).length > 0 && (
        <ul className="divide-y divide-line rounded border border-line">
          {(list.data ?? []).map((p) => {
            const state = trainingState(p, today)
            return (
              <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="min-w-0">
                  <span className="font-medium tnum">{fmtDay(p.start_date)} a {fmtDay(p.end_date)}</span>
                  <span className="ml-2 text-muted">{state === 'em_curso' ? 'em curso' : state === 'futuro' ? 'agendado' : 'encerrado'}</span>
                  {p.note && <span className="block truncate text-muted">{p.note}</span>}
                </span>
                <span className="flex shrink-0 gap-1">
                  {state === 'em_curso' && (
                    <Button size="sm" variant="ghost" icon={<Square className="size-4" />} disabled={busy || pending}
                      onClick={() => void finish(p)}>Encerrar hoje</Button>
                  )}
                  <Button size="sm" variant="ghost" icon={<Trash2 className="size-4" />} disabled={busy || pending}
                    onClick={() => void remove(p)}>Remover</Button>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

-- =====================================================================
-- Rotina · modo treinamento por analista
--
-- 1. user_training: o gestor define um período (início e fim) em que o
--    analista está em treinamento. As atividades seguem normais (ele pratica
--    e registra tudo), mas as de data de referência dentro do período não
--    entram nas métricas da equipe.
-- 2. v_task_facts ganha a coluna `training` (a tarefa cai num período de
--    treinamento do analista). A view não filtra: a tela separa o que é
--    treinamento, para o desempenho do treinamento ser visto à parte.
--    Removido o período, as tarefas voltam a contar.
-- =====================================================================

create table if not exists public.user_training (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  start_date  date not null,
  end_date    date not null,
  note        text,
  created_by  uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now(),
  check (end_date >= start_date)
);
create index if not exists user_training_user on public.user_training (user_id, start_date, end_date);
comment on table public.user_training is 'Períodos de treinamento por analista: as tarefas do período ficam fora das métricas da equipe.';

alter table public.user_training enable row level security;
create policy training_select on public.user_training for select to authenticated
  using ((select public.is_admin()) or (user_id = (select auth.uid()) and (select public.is_active_user())));
create policy training_write on public.user_training for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
revoke all on public.user_training from anon;
grant select, insert, update, delete on public.user_training to authenticated;

create trigger a_audit after insert or update or delete on public.user_training
  for each row execute function public.audit_trigger();

-- Métricas: mesma view da 20261113001900 + coluna `training` no final.
create or replace view public.v_task_facts with (security_invoker = true) as
select
  t.id, t.user_id, p.full_name, t.template_id,
  t.template_snapshot ->> 'code'      as template_code,
  t.template_snapshot ->> 'name'      as template_name,
  t.template_snapshot ->> 'frequency' as frequency,
  t.period_key, t.ref_date, t.due_at, t.curve, t.weight,
  t.status, t.review_status, t.needs_rework, t.submitted_at, t.completed_at,
  (t.status <> 'pausada' and (t.due_at <= now() or t.status in ('concluida_prazo', 'concluida_atraso'))) as expected,
  t.status in ('concluida_prazo', 'concluida_atraso')                         as completed,
  t.status = 'concluida_prazo'                                                 as on_time,
  jsonb_array_length(coalesce(t.template_snapshot -> 'gates', '[]'::jsonb)) > 0 as has_gates,
  (select count(*) from task_submissions s where s.task_id = t.id)::int                      as submission_count,
  (select count(*) from task_submissions s where s.task_id = t.id and not s.gate_passed)::int as gate_block_count,
  exists (select 1 from reviews r where r.task_id = t.id)                              as reviewed,
  exists (select 1 from reviews r where r.task_id = t.id and r.status = 'contestada')  as contested,
  abs(hashtext(t.id::text)) % 100                                                      as sample_bucket,
  jsonb_array_length(coalesce(t.template_snapshot -> 'instructions', '[]'::jsonb))::int as steps_total,
  (select count(*) from task_steps s where s.task_id = t.id)::int                      as steps_done,
  coalesce((t.template_snapshot ->> 'sort_order')::int, 0)                             as sort_order,
  coalesce((t.template_snapshot ->> 'sequential')::boolean, false)                     as sequential,
  exists (select 1 from user_training tr
          where tr.user_id = t.user_id and t.ref_date between tr.start_date and tr.end_date) as training
from task_instances t
join profiles p on p.id = t.user_id
where p.active
  and not exists (select 1 from holidays h where h.day = t.ref_date)
  and not (t.template_snapshot ->> 'frequency' = 'diaria'
           and exists (select 1 from user_days_off d where d.user_id = t.user_id and d.day = t.ref_date));

grant select on public.v_task_facts to authenticated;

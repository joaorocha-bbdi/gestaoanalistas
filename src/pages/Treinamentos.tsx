import { ExternalLink, FileText } from 'lucide-react'
import { PageHeader } from '@/components/ui'

/** Materiais de treinamento por categoria. Os PDFs ficam em public/treinamentos. */
const TRAININGS = [
  { name: 'Baterias', file: 'baterias-guia-completo.pdf', description: 'Baterias para notebook: identificação, compatibilidade e cuidados.' },
  { name: 'Telas', file: 'telas-guia-completo.pdf', description: 'Telas para notebook: tamanhos, conectores e compatibilidade.' },
  { name: 'Fontes', file: 'fontes-guia-completo.pdf', description: 'Fontes para notebook: potência, tensão e tipos de conector.' },
  { name: 'Teclados', file: 'teclados-guia-completo.pdf', description: 'Teclados para notebook: layouts, modelos e compatibilidade.' },
  { name: 'Memórias e SSDs', file: 'memorias-e-ssds-guia-completo.pdf', description: 'Memórias e SSDs: padrões, capacidades e compatibilidade.' },
] as const

const urlOf = (file: string) => `${import.meta.env.BASE_URL}treinamentos/${file}`

export default function Treinamentos() {
  return (
    <>
      <PageHeader title="Treinamentos" meta="Material de treinamento por categoria. Cada link abre o PDF numa nova aba." />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {TRAININGS.map((t) => (
          <li key={t.file} className="flex flex-col rounded-lg border border-line bg-surface p-5">
            <div className="flex items-center gap-2">
              <FileText className="size-5 shrink-0 text-muted" aria-hidden />
              <h2 className="text-xl font-semibold leading-6">{t.name}</h2>
            </div>
            <p className="mt-2 flex-1 text-base text-muted">{t.description}</p>
            <a href={urlOf(t.file)} target="_blank" rel="noreferrer" aria-label={`Abrir treinamento de ${t.name}`}
              className="mt-4 inline-flex items-center gap-2 self-start rounded bg-signal px-3 py-2 text-sm font-semibold text-signal-ink hover:brightness-95">
              Abrir treinamento <ExternalLink className="size-4" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}

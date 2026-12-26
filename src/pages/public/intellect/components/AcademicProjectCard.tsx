// src/pages/public/intellect/components/AcademicProjectCard.tsx
import { GlassLens } from '@/components/public/GlassLens'
import type { AcademicProject } from '@/types'

interface AcademicProjectCardProps {
  project: AcademicProject
}

/** One paper on the shelf: a ruled glass sheet with a folded corner, the title written on its lines. */
export function AcademicProjectCard({ project }: AcademicProjectCardProps) {
  const { title, year, course, description, technologies, project_url } = project
  const meta = [course, year].filter(Boolean).join(' · ')
  return (
    <article className="intellect-glass intellect-sheet">
      <GlassLens />
      <svg className="intellect-sheet__fold" viewBox="0 0 46 46" aria-hidden="true">
        <path d="M0 0L46 46H12Q0 46 0 34Z" />
      </svg>
      <p className="intellect-sheet__meta">{meta}</p>
      <div className="intellect-sheet__ruled">
        <h3 className="intellect-sheet__title">{title}</h3>
        {description && <p className="intellect-sheet__desc">{description}</p>}
      </div>
      {technologies && technologies.length > 0 && (
        <div className="intellect-chip-row">
          {technologies.map((tech) => (
            <span key={tech} className="intellect-chip">
              {tech}
            </span>
          ))}
        </div>
      )}
      {project_url && (
        <a
          href={project_url}
          target="_blank"
          rel="noopener noreferrer"
          className="intellect-sheet__link"
          aria-label={`View project: ${title}`}
        >
          View project
        </a>
      )}
    </article>
  )
}

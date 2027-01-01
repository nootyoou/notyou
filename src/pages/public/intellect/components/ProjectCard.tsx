// src/pages/public/intellect/components/ProjectCard.tsx
import { useState } from 'react'
import { GlassLens } from '@/components/public/GlassLens'
import { getOrgInitials } from '@/lib/initials'
import { ImageOrInitials } from './ImageOrInitials'
import { IntellectDetailModal } from './IntellectDetailModal'
import type { ProjectWithTech } from '@/types'
interface ProjectCardProps {
  project: ProjectWithTech
  /** Takes up its place in the grid but is not shown yet. */
  concealed?: boolean
}
export function ProjectCard({ project, concealed = false }: ProjectCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const links: { label: string; url: string }[] = []
  if (project.live_demo_url) links.push({ label: 'Open project', url: project.live_demo_url })
  const githubUrl = project.show_github ? project.github_url : null
  if (githubUrl) links.push({ label: 'GitHub', url: githubUrl })
  if (project.blog_url) links.push({ label: 'Write-up', url: project.blog_url })
  return (
    <article className="intellect-glass intellect-project-card" style={concealed ? { visibility: 'hidden' } : undefined}>
      <GlassLens />
      <button
        type="button"
        className="intellect-project-card__cover"
        onClick={() => setIsModalOpen(true)}
        aria-label={`View ${project.title} details`}
      >
        <ImageOrInitials
          src={project.image_url}
          alt={project.title}
          initials={getOrgInitials(project.title)}
          className="intellect-project-card__img"
        />
      </button>
      <div className="intellect-project-card__body">
        <div className="intellect-project-card__heading">
          <h3 className="intellect-project-card__title">{project.title}</h3>
          {project.year && <span className="intellect-project-card__year">{project.year}</span>}
        </div>
        {(project.category || project.is_featured) && (
          <div className="intellect-project-card__labels">
            {project.category && <span className="intellect-tag">{project.category}</span>}
            {project.is_featured && <span className="intellect-badge">Featured</span>}
          </div>
        )}
        <div className="intellect-project-card__links">
          {project.live_demo_url && (
            <a href={project.live_demo_url} target="_blank" rel="noopener noreferrer" className="intellect-link">
              Open project
            </a>
          )}
          {githubUrl && (
            <a href={githubUrl} target="_blank" rel="noopener noreferrer" className="intellect-link">
              GitHub
            </a>
          )}
          {project.blog_url && (
            <a href={project.blog_url} target="_blank" rel="noopener noreferrer" className="intellect-link">
              Write-up
            </a>
          )}
        </div>
      </div>
      {isModalOpen && (
        <IntellectDetailModal
          title={project.title}
          subtitle={project.category || undefined}
          meta={project.year ? String(project.year) : undefined}
          imageUrl={project.image_url}
          imageAlt={project.title}
          imageInitials={getOrgInitials(project.title)}
          description={project.short_description || undefined}
          tags={project.technologies}
          links={links}
          onClose={() => setIsModalOpen(false)}
        />
      )}
    </article>
  )
}
// src/pages/public/intellect/sections/AcademicProjectsSection.tsx
import { AcademicProjectCard } from '../components/AcademicProjectCard'
import { PinnedRow } from '../components/PinnedRow'
import type { AcademicProject } from '@/types'

interface AcademicProjectsSectionProps {
  projects: AcademicProject[]
}

/** Academic work as a row of papers that travels left to right while scrolling down. */
export function AcademicProjectsSection({ projects }: AcademicProjectsSectionProps) {
  if (projects.length === 0) return null
  return (
    <PinnedRow title="Academic Projects" order={1} direction="right">
      {projects.map((project) => (
        <AcademicProjectCard key={project.id} project={project} />
      ))}
    </PinnedRow>
  )
}

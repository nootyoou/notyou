// src/components/admin/modals/ExperienceModal.tsx
import { useEffect, useState } from 'react'
import { Modal } from '@/components/admin/Modal'
import { FormInput } from '@/components/admin/FormInput'
import { MonthField } from '@/components/admin/MonthField'
import { computeDuration } from '@/lib/monthDate'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { ToggleSwitch } from '@/components/common/ToggleSwitch'
import { Button } from '@/components/common/Button'
import type { Experience } from '@/types'
interface ExperienceModalProps {
  isOpen: boolean
  onClose: () => void
  initialData: Experience | null
  onCreate: (payload: Partial<Experience>) => Promise<unknown>
  onUpdate: (id: string, payload: Partial<Experience>) => Promise<unknown>
}
const emptyForm = {
  company: '',
  position: '',
  start_date: '',
  end_date: '',
  duration: '',
  location: '',
  description: '',
  institution_details: '',
  logo_url: '',
  image_url: '',
  position_order: '0',
  is_visible: true,
}
export function ExperienceModal({ isOpen, onClose, initialData, onCreate, onUpdate }: ExperienceModalProps) {
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  // duration follows the dates until the admin types their own; clearing it returns to auto
  const [durationAuto, setDurationAuto] = useState(true)
  const setDates = (patch: Partial<typeof emptyForm>) =>
    setForm((f) => {
      const next = { ...f, ...patch }
      return durationAuto ? { ...next, duration: computeDuration(next.start_date, next.end_date) } : next
    })
  useEffect(() => {
    if (!isOpen) return
    if (initialData) {
      setForm({
        company: initialData.company,
        position: initialData.position,
        start_date: initialData.start_date || '',
        end_date: initialData.end_date || '',
        duration: initialData.duration || '',
        location: initialData.location || '',
        description: initialData.description || '',
        institution_details: initialData.institution_details || '',
        logo_url: initialData.logo_url || '',
        image_url: initialData.image_url || '',
        position_order: initialData.position_order?.toString() || '0',
        is_visible: initialData.is_visible,
      })
      const auto = computeDuration(initialData.start_date, initialData.end_date)
      setDurationAuto(!initialData.duration || initialData.duration === auto)
    } else {
      setForm(emptyForm)
      setDurationAuto(true)
    }
    setErrors({})
    setSubmitError(null)
  }, [isOpen, initialData])
  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.company.trim()) next.company = 'Company is required.'
    if (!form.position.trim()) next.position = 'Position is required.'
    setErrors(next)
    return Object.keys(next).length === 0
  }
  const handleSubmit = async () => {
    if (!validate()) return
    setSaving(true)
    setSubmitError(null)
    try {
      const payload: Partial<Experience> = {
        company: form.company.trim(),
        position: form.position.trim(),
        start_date: form.start_date.trim() || null,
        end_date: form.end_date.trim() || null,
        duration: form.duration.trim() || null,
        location: form.location.trim() || null,
        description: form.description.trim() || null,
        institution_details: form.institution_details.trim() || null,
        logo_url: form.logo_url.trim() || null,
        image_url: form.image_url.trim() || null,
        position_order: Number(form.position_order) || 0,
        is_visible: form.is_visible,
      }
      if (initialData) {
        await onUpdate(initialData.id, payload)
      } else {
        await onCreate(payload)
      }
      onClose()
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Could not save. Try again.')
    } finally {
      setSaving(false)
    }
  }
  return (
    <Modal
      isOpen={isOpen}
      title={initialData ? 'Edit experience' : 'Add experience'}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={saving}>
            Save
          </Button>
        </>
      }
    >
      {submitError && <div className="modal-error">{submitError}</div>}
      <div className="form-row">
        <FormInput
          label="Company"
          name="company"
          required
          value={form.company}
          onChange={(v) => setForm((f) => ({ ...f, company: v }))}
          error={errors.company}
        />
        <FormInput
          label="Position"
          name="position"
          required
          value={form.position}
          onChange={(v) => setForm((f) => ({ ...f, position: v }))}
          error={errors.position}
        />
      </div>
      <div className="form-row">
        <MonthField label="Start date" name="start_date" value={form.start_date} onChange={(v) => setDates({ start_date: v })} />
        <MonthField
          label="End date"
          name="end_date"
          allowPresent
          value={form.end_date}
          onChange={(v) => setDates({ end_date: v })}
        />
      </div>
      <div className="form-row">
        <FormInput
          label="Duration"
          name="duration"
          placeholder={durationAuto ? 'Calculated from the dates' : 'e.g. 6 months'}
          value={form.duration}
          onChange={(v) => {
            if (v.trim()) {
              setDurationAuto(false)
              setForm((f) => ({ ...f, duration: v }))
            } else {
              setDurationAuto(true)
              setForm((f) => ({ ...f, duration: computeDuration(f.start_date, f.end_date) }))
            }
          }}
        />
        <FormInput
          label="Location"
          name="location"
          value={form.location}
          onChange={(v) => setForm((f) => ({ ...f, location: v }))}
        />
      </div>
      <FormInput
        label="Description"
        name="description"
        type="textarea"
        value={form.description}
        onChange={(v) => setForm((f) => ({ ...f, description: v }))}
      />
      <FormInput
        label="Institution details"
        name="institution_details"
        type="textarea"
        value={form.institution_details}
        onChange={(v) => setForm((f) => ({ ...f, institution_details: v }))}
      />
      <ImageUpload
        label="Company logo"
        section="identity"
        currentImage={form.logo_url || null}
        onUpload={(url) => setForm((f) => ({ ...f, logo_url: url }))}
        frame={{ aspect: 3 / 2, where: 'Experience card' }}
      />
      <ImageUpload
        label="Company photo"
        section="identity"
        currentImage={form.image_url || null}
        onUpload={(url) => setForm((f) => ({ ...f, image_url: url }))}
        frame={{ aspect: 1, round: true, where: 'Experience card badge' }}
      />
      <FormInput
        label="Sort order"
        name="position_order"
        type="number"
        value={form.position_order}
        onChange={(v) => setForm((f) => ({ ...f, position_order: v }))}
      />
      <ToggleSwitch
        checked={form.is_visible}
        onChange={(v) => setForm((f) => ({ ...f, is_visible: v }))}
        label="Visible on site"
      />
    </Modal>
  )
}
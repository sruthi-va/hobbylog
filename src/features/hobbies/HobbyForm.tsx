
import { X } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { CreateHobbyInput, Hobby, HobbyIcon } from '../../types/hobby'
import HobbyIconView from './HobbyIconView'
import './HobbyForm.css'

interface HobbyFormProps {
  onSubmit: (hobby: CreateHobbyInput) => void | Promise<void>
  onCancel: () => void
  initialHobby?: Hobby
}

const hobbyColors = [
  '#8B7CF6', '#3B82F6', '#06B6D4', '#10B981',
  '#84CC16', '#EAB308', '#F97316', '#EF4444',
  '#EC4899', '#A855F7', '#64748B', '#78716C',
]

const hobbyIcons: HobbyIcon[] = [
  'book-open', 'code', 'gamepad-2', 'headphones',
  'camera', 'dumbbell', 'palette', 'pencil',
  'music', 'languages', 'leaf', 'heart',
]

function HobbyForm({
  onSubmit,
  onCancel,
  initialHobby,
}: HobbyFormProps) {
  const [name, setName] = useState(initialHobby?.name ?? '')
  const [description, setDescription] = useState(initialHobby?.description ?? '')
  const [color, setColor] = useState(initialHobby?.color ?? hobbyColors[0])
  const [icon, setIcon] = useState<HobbyIcon>(initialHobby?.icon ?? 'heart')
  const [isSaving, setIsSaving] = useState(false)

  const isEditing = Boolean(initialHobby)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!name.trim() || isSaving) return

    setIsSaving(true)

    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        color,
        icon,
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="hobby-modal-overlay">
      <div className="hobby-modal">
        <div className="hobby-modal-header">
          <div>
            <h2>{isEditing ? 'Edit hobby' : 'Create a hobby'}</h2>
            <p>
              {isEditing
                ? 'Update the details of your hobby.'
                : 'Add a new interest to your collection.'}
            </p>
          </div>

          <button
            type="button"
            className="hobby-modal-close"
            onClick={onCancel}
            aria-label="Close form"
            disabled={isSaving}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="hobby-form-field">
            <label htmlFor="hobby-name">Hobby name</label>
            <input
              id="hobby-name"
              type="text"
              placeholder="e.g. Programming"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={50}
              required
              autoFocus
            />
          </div>

          <div className="hobby-form-field">
            <label htmlFor="hobby-description">
              Description <span>(Optional)</span>
            </label>
            <textarea
              id="hobby-description"
              placeholder="What do you enjoy about this hobby?"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={200}
              rows={3}
            />
          </div>

          <div className="hobby-form-field">
            <label>Choose a color</label>
            <div className="hobby-color-options">
              {hobbyColors.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`hobby-color-option ${
                    color === option ? 'selected' : ''
                  }`}
                  style={{ backgroundColor: option }}
                  onClick={() => setColor(option)}
                  aria-label={`Select color ${option}`}
                  aria-pressed={color === option}
                />
              ))}
            </div>
          </div>

          <div className="hobby-form-field">
            <label>Choose an icon</label>
            <div className="hobby-icon-options">
              {hobbyIcons.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`hobby-icon-option ${
                    icon === option ? 'selected' : ''
                  }`}
                  onClick={() => setIcon(option)}
                  aria-label={`Select ${option} icon`}
                  aria-pressed={icon === option}
                >
                  <HobbyIconView icon={option} size={21} />
                </button>
              ))}
            </div>
          </div>

          <div className="hobby-form-actions">
            <button
              type="button"
              className="hobby-cancel-button"
              onClick={onCancel}
              disabled={isSaving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="hobby-create-button"
              disabled={isSaving}
            >
              {isSaving
                ? 'Saving...'
                : isEditing
                  ? 'Save changes'
                  : 'Create hobby'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default HobbyForm

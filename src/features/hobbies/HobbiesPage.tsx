
import { useEffect, useState } from 'react'
import {
  Search,
  SlidersHorizontal,
  Heart,
  Plus,
  Pencil,
  Archive,
  ArchiveRestore,
} from 'lucide-react'
import HobbyForm from './HobbyForm'
import HobbyIconView from './HobbyIconView'
import {
  createHobby,
  getActiveHobbies,
  getArchivedHobbies,
  updateHobby,
  archiveHobby,
  restoreHobby,
} from './hobbyService'
import type { Hobby, CreateHobbyInput } from '../../types/hobby'
import './HobbiesPage.css'

type HobbyView = 'active' | 'archived'

function HobbiesPage() {
  const [hobbies, setHobbies] = useState<Hobby[]>([])
  const [archivedHobbies, setArchivedHobbies] = useState<Hobby[]>([])
  const [view, setView] = useState<HobbyView>('active')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingHobby, setEditingHobby] = useState<Hobby | null>(null)
  const [error, setError] = useState('')

  const displayedHobbies = view === 'active' ? hobbies : archivedHobbies

  async function loadHobbies() {
    try {
      setError('')

      const [active, archived] = await Promise.all([
        getActiveHobbies(),
        getArchivedHobbies(),
      ])

      setHobbies(active)
      setArchivedHobbies(archived)
    } catch (error) {
      console.error('Failed to load hobbies:', error)
      setError('Could not load your hobbies.')
    }
  }

  useEffect(() => {
    loadHobbies()
  }, [])

  async function handleCreateHobby(input: CreateHobbyInput) {
    try {
      setError('')
      const newHobby = await createHobby(input)

      setHobbies((current) => [newHobby, ...current])
      setIsFormOpen(false)
    } catch (error) {
      console.error('Failed to create hobby:', error)
      setError('Could not save your hobby. Please try again.')
    }
  }

  async function handleUpdateHobby(input: CreateHobbyInput) {
    if (!editingHobby) return

    try {
      setError('')
      await updateHobby(editingHobby.id, input)

      setHobbies((current) =>
        current.map((hobby) =>
          hobby.id === editingHobby.id
            ? { ...hobby, ...input }
            : hobby
        )
      )

      setEditingHobby(null)
    } catch (error) {
      console.error('Failed to update hobby:', error)
      setError('Could not update your hobby. Please try again.')
    }
  }

  async function handleArchiveHobby(hobby: Hobby) {
    const confirmed = window.confirm(
      `Archive "${hobby.name}"? It will disappear from your active hobbies, but its data will be kept.`
    )

    if (!confirmed) return

    try {
      setError('')
      await archiveHobby(hobby.id)

      setHobbies((current) =>
        current.filter((item) => item.id !== hobby.id)
      )

      setArchivedHobbies((current) => [
        { ...hobby, archived: true },
        ...current,
      ])
    } catch (error) {
      console.error('Failed to archive hobby:', error)
      setError('Could not archive your hobby. Please try again.')
    }
  }

  async function handleRestoreHobby(hobby: Hobby) {
    try {
      setError('')
      await restoreHobby(hobby.id)

      setArchivedHobbies((current) =>
        current.filter((item) => item.id !== hobby.id)
      )

      setHobbies((current) => [
        { ...hobby, archived: false },
        ...current,
      ])
    } catch (error) {
      console.error('Failed to restore hobby:', error)
      setError('Could not restore your hobby. Please try again.')
    }
  }

  function closeForm() {
    setIsFormOpen(false)
    setEditingHobby(null)
  }

  return (
    <div className="hobbies-page">
      <header className="hobbies-header">
        <div>
          <h1>Hobbies</h1>
          <p>Manage the things you love spending time on.</p>
        </div>

        {view === 'active' && (
          <button
            className="add-hobby-button"
            onClick={() => {
              setEditingHobby(null)
              setIsFormOpen(true)
            }}
          >
            <Plus size={18} />
            Add Hobby
          </button>
        )}
      </header>

      <div className="hobby-view-tabs">
        <button
          className={view === 'active' ? 'selected' : ''}
          onClick={() => setView('active')}
        >
          Active ({hobbies.length})
        </button>

        <button
          className={view === 'archived' ? 'selected' : ''}
          onClick={() => setView('archived')}
        >
          Archived ({archivedHobbies.length})
        </button>
      </div>

      <div className="hobbies-toolbar">
        <div className="hobby-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search hobbies..."
            disabled
          />
        </div>

        <button
          className="hobby-filter-button"
          disabled
          aria-label="Filter hobbies"
        >
          <SlidersHorizontal size={18} />
          <span>Filter</span>
        </button>
      </div>

      {error && <p className="hobby-error">{error}</p>}

      {displayedHobbies.length === 0 ? (
        <div className="hobbies-empty-state">
          <div className="empty-state-icon">
            {view === 'active' ? <Heart size={26} /> : <Archive size={26} />}
          </div>

          <h2>
            {view === 'active' ? 'No hobbies yet' : 'No archived hobbies'}
          </h2>

          <p>
            {view === 'active'
              ? 'Your hobbies will appear here once you add them.'
              : 'Hobbies you archive will appear here. You can restore them at any time.'}
          </p>

          {view === 'active' && (
            <button
              className="add-hobby-button empty-state-button"
              onClick={() => setIsFormOpen(true)}
            >
              <Plus size={17} />
              Add your first hobby
            </button>
          )}
        </div>
      ) : (
        <div className="hobbies-grid">
          {displayedHobbies.map((hobby) => (
            <div className="hobby-card" key={hobby.id}>
              {view === 'active' ? (
                <>
                  <button
                    className="hobby-edit-button"
                    onClick={() => setEditingHobby(hobby)}
                    aria-label={`Edit ${hobby.name}`}
                    title="Edit hobby"
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    className="hobby-archive-button"
                    onClick={() => handleArchiveHobby(hobby)}
                    aria-label={`Archive ${hobby.name}`}
                    title="Archive hobby"
                  >
                    <Archive size={15} />
                  </button>
                </>
              ) : (
                <button
                  className="hobby-restore-button"
                  onClick={() => handleRestoreHobby(hobby)}
                  aria-label={`Restore ${hobby.name}`}
                  title="Restore hobby"
                >
                  <ArchiveRestore size={16} />
                </button>
              )}

              <div
                className="hobby-card-icon"
                style={{ backgroundColor: hobby.color }}
              >
                <HobbyIconView icon={hobby.icon} />
              </div>

              <h2>{hobby.name}</h2>

              {hobby.description && <p>{hobby.description}</p>}
            </div>
          ))}
        </div>
      )}

      {isFormOpen && (
        <HobbyForm
          onSubmit={handleCreateHobby}
          onCancel={closeForm}
        />
      )}

      {editingHobby && (
        <HobbyForm
          key={editingHobby.id}
          initialHobby={editingHobby}
          onSubmit={handleUpdateHobby}
          onCancel={closeForm}
        />
      )}
    </div>
  )
}

export default HobbiesPage

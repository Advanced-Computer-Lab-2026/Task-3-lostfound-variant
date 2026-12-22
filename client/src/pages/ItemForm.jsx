import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'

const defaults = { title: '', description: '', category: 'other', status: 'lost', location: '' }

export default function ItemForm() {
  const { id } = useParams()
  // Switching between an edit and a new report starts with fresh form state.
  return <ItemEditor key={id || 'new'} id={id} />
}

function ItemEditor({ id }) {
  const nav = useNavigate()
  const [form, setForm] = useState(id ? null : defaults)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    api.get(`/items/${id}`, { signal: controller.signal })
      .then(({ data }) => {
        // Only copy editable fields. The server identifies the reporter.
        const { title, status, category, location, description } = data.item
        setForm({ title, status, category, location: location ?? '', description: description ?? '' })
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err.response?.data?.message || 'Could not load the item.')
        }
      })
    return () => controller.abort()
  }, [id])

  function onChange(e) {
    const { name, value } = e.target
    setForm(current => ({ ...current, [name]: value }))
  }

  async function onSubmit(e) {
    e.preventDefault()
    if (saving) return
    setError('')
    setSaving(true)
    try {
      if (id) await api.patch(`/items/${id}`, form)
      else await api.post('/items', form)
      nav('/items')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save the item.')
      setSaving(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto card">
      <h1 className="text-xl font-semibold mb-4">{id ? 'Edit' : 'Report'} Item</h1>
      {!form && !error && <p role="status">Loading item…</p>}
      {error && <p role="alert" className="text-red-600 text-sm mb-3">{error}</p>}
      {form && (
        <form onSubmit={onSubmit} className="space-y-3">
          <input className="input" name="title" aria-label="Title" placeholder="Title"
            value={form.title} onChange={onChange} required />
          <select className="input" name="status" aria-label="Status" value={form.status} onChange={onChange}>
            <option value="lost">Lost</option>
            <option value="found">Found</option>
            <option value="claimed">Claimed</option>
          </select>
          <select className="input" name="category" aria-label="Category" value={form.category} onChange={onChange}>
            <option value="electronics">Electronics</option>
            <option value="clothing">Clothing</option>
            <option value="documents">Documents</option>
            <option value="accessories">Accessories</option>
            <option value="other">Other</option>
          </select>
          <input className="input" name="location" aria-label="Location" placeholder="Location (optional)"
            value={form.location} onChange={onChange} />
          <textarea className="input" name="description" aria-label="Description" placeholder="Description (optional)"
            value={form.description} onChange={onChange} />
          <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </form>
      )}
    </div>
  )
}

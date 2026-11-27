'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Plus, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { stockColorClass } from '@/lib/stock'
import { SkeletonList } from '@/components/Skeleton'
import { useLiveRefresh } from '@/lib/useLiveRefresh'
import type { LocationStock } from '@/lib/types'

export default function LocationsPage() {
  const supabase = createClient()
  const [locations, setLocations] = useState<LocationStock[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    load()
  }, [])

  // `silent` = background refresh from a live update: no skeleton or error banner.
  async function load(silent = false) {
    if (!silent) {
      setLoading(true)
      setLoadError(null)
    }
    try {
      const { data, error } = await supabase.from('location_stock').select('*').order('name')
      if (error) throw error
      setLocations((data as LocationStock[]) ?? [])
    } catch (err) {
      if (!silent) setLoadError(err instanceof Error ? err.message : 'Failed to load locations.')
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useLiveRefresh(['locations', 'deliveries', 'fuel_entries', 'adjustments'], () => load(true))

  async function addLocation(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const { error } = await supabase.from('locations').insert({ name, notes })
    setSaving(false)
    if (error) {
      setError(error.message)
      return
    }
    setName('')
    setNotes('')
    setShowAdd(false)
    load()
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Locations</h1>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg bg-sky-600 text-white px-4 py-2 text-sm font-medium"
        >
          {showAdd ? <X size={16} strokeWidth={1.75} /> : <Plus size={16} strokeWidth={1.75} />}
          {showAdd ? 'Cancel' : 'Add location'}
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={addLocation}
          className="rounded-2xl border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3"
        >
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Location name"
            className="w-full rounded-lg border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
          />
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes (optional)"
            rows={2}
            className="w-full rounded-lg border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
          />
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <button
            disabled={saving}
            className="w-full rounded-lg bg-sky-600 text-white py-2 font-medium disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save location'}
          </button>
        </form>
      )}

      {loading ? (
        <SkeletonList rows={4} />
      ) : loadError ? (
        <div className="rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-4 space-y-2">
          <p className="text-sm text-red-600 dark:text-red-400">{loadError}</p>
          <button onClick={() => load()} className="text-sm font-medium text-sky-600 dark:text-sky-400">
            Retry
          </button>
        </div>
      ) : locations.length === 0 ? (
        <p className="text-sm text-gray-400 dark:text-gray-500">No locations yet.</p>
      ) : (
        <div className="rounded-2xl border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 divide-y divide-gray-100 dark:divide-neutral-800 overflow-hidden">
          {locations.map((l) => (
            <Link
              key={l.location_id}
              href={`/locations/${l.location_id}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors"
            >
              <div>
                <p className="font-medium">{l.name}</p>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  {l.total_delivered.toLocaleString()} L in · {l.total_dispensed.toLocaleString()} L out
                </p>
              </div>
              <span className={`font-medium ${stockColorClass(l.current_stock, l.low_stock_threshold)}`}>
                {l.current_stock.toLocaleString()} L
              </span>
            </Link>
          ))}
        </div>
      )}
    </main>
  )
}

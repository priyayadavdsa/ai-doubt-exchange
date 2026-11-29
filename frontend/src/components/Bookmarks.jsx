
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabase'

const styles = {
  page: {
    width: '100%',
    maxWidth: '1100px',
    margin: '0 auto',
    padding: '10px 5px 40px',
    boxSizing: 'border-box',
  },
  heading: {
    fontSize: '26px',
    fontWeight: '700',
    marginBottom: '8px',
    color: '#1f2937',
  },
  subtitle: {
    color: '#6b7280',
    fontSize: '14px',
    marginBottom: '24px',
  },
  searchInput: {
    width: '100%',
    padding: '12px 14px',
    border: '1px solid #d1d5db',
    borderRadius: '9px',
    fontSize: '14px',
    boxSizing: 'border-box',
    outline: 'none',
  },
  filterSelect: {
    width: '100%',
    padding: '12px 14px',
    border: '1px solid #d1d5db',
    borderRadius: '9px',
    fontSize: '14px',
    background: '#fff',
    boxSizing: 'border-box',
    outline: 'none',
  },
  filterRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '12px',
    marginBottom: '22px',
  },
  card: {
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '15px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
  },
  title: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: '10px',
    overflowWrap: 'anywhere',
  },
  description: {
    color: '#4b5563',
    fontSize: '14px',
    lineHeight: '1.6',
    marginBottom: '14px',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
  },
  categoryRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    marginBottom: '14px',
  },
  category: {
    background: '#eef2ff',
    color: '#4338ca',
    padding: '6px 10px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
  },
  date: {
    fontSize: '12px',
    color: '#9ca3af',
    marginBottom: '14px',
  },
  buttonRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
  },
  openButton: {
    border: 'none',
    background: '#4f46e5',
    color: '#fff',
    padding: '10px 16px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '13px',
  },
  removeButton: {
    border: '1px solid #ef4444',
    background: '#fff',
    color: '#dc2626',
    padding: '10px 16px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '13px',
  },
  message: {
    padding: '12px 14px',
    background: '#ecfdf5',
    color: '#047857',
    borderRadius: '8px',
    marginBottom: '16px',
    fontSize: '14px',
  },
  error: {
    padding: '12px 14px',
    background: '#fef2f2',
    color: '#b91c1c',
    borderRadius: '8px',
    marginBottom: '16px',
    fontSize: '14px',
  },
  empty: {
    textAlign: 'center',
    padding: '45px 20px',
    background: '#f9fafb',
    border: '1px dashed #d1d5db',
    borderRadius: '12px',
    color: '#6b7280',
  },
  emptyTitle: {
    fontSize: '19px',
    fontWeight: '700',
    color: '#374151',
    marginBottom: '8px',
  },
  clearButton: {
    border: 'none',
    background: 'transparent',
    color: '#4f46e5',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '13px',
    padding: '8px 0',
  },
}

function Bookmarks({ onOpenDoubt }) {
  const [bookmarks, setBookmarks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [removingId, setRemovingId] = useState(null)

  const [searchText, setSearchText] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('All')
  const [selectedTopic, setSelectedTopic] = useState('All')

  const fetchBookmarks = async () => {
    setLoading(true)
    setError('')
    setMessage('')

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError) throw authError

      if (!user) {
        setBookmarks([])
        setError('Please log in to view your saved doubts.')
        return
      }

      const { data, error: fetchError } = await supabase
        .from('bookmarks')
        .select(`
          id,
          doubt_id,
          created_at,
          doubt:doubts (
            id,
            title,
            description,
            subject,
            topic,
            created_at,
            user_id
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError

      const validBookmarks = (data || []).filter((item) => {
        const doubt = Array.isArray(item.doubt)
          ? item.doubt[0]
          : item.doubt

        return Boolean(doubt)
      })

      setBookmarks(validBookmarks)
    } catch (err) {
      console.error('Error fetching bookmarks:', err)
      setError(err.message || 'Unable to load your saved doubts.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBookmarks()
  }, [])

  const getDoubt = (bookmark) => {
    if (Array.isArray(bookmark.doubt)) {
      return bookmark.doubt[0]
    }

    return bookmark.doubt
  }

  const subjects = useMemo(() => {
    const values = bookmarks
      .map((bookmark) => getDoubt(bookmark)?.subject)
      .filter(Boolean)

    return [...new Set(values)].sort((a, b) => a.localeCompare(b))
  }, [bookmarks])

  const topics = useMemo(() => {
    const values = bookmarks
      .map((bookmark) => getDoubt(bookmark)?.topic)
      .filter(Boolean)

    return [...new Set(values)].sort((a, b) => a.localeCompare(b))
  }, [bookmarks])

  const filteredBookmarks = useMemo(() => {
    const search = searchText.trim().toLowerCase()

    return bookmarks.filter((bookmark) => {
      const doubt = getDoubt(bookmark)

      if (!doubt) return false

      const matchesSearch =
        !search ||
        (doubt.title || '').toLowerCase().includes(search) ||
        (doubt.description || '').toLowerCase().includes(search) ||
        (doubt.subject || '').toLowerCase().includes(search) ||
        (doubt.topic || '').toLowerCase().includes(search)

      const matchesSubject =
        selectedSubject === 'All' ||
        doubt.subject === selectedSubject

      const matchesTopic =
        selectedTopic === 'All' ||
        doubt.topic === selectedTopic

      return matchesSearch && matchesSubject && matchesTopic
    })
  }, [bookmarks, searchText, selectedSubject, selectedTopic])

  const removeBookmark = async (bookmark) => {
    const doubt = getDoubt(bookmark)

    if (!doubt) return

    const confirmed = window.confirm(
      'Are you sure you want to remove this doubt from your bookmarks?'
    )

    if (!confirmed) return

    setRemovingId(bookmark.id)
    setError('')
    setMessage('')

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError) throw authError
      if (!user) throw new Error('Please log in to remove bookmarks.')

      const { error: deleteError } = await supabase
        .from('bookmarks')
        .delete()
        .eq('id', bookmark.id)
        .eq('user_id', user.id)

      if (deleteError) throw deleteError

      setBookmarks((previous) =>
        previous.filter((item) => item.id !== bookmark.id)
      )

      setMessage('Bookmark removed successfully.')
    } catch (err) {
      console.error('Error removing bookmark:', err)
      setError(err.message || 'Unable to remove bookmark.')
    } finally {
      setRemovingId(null)
    }
  }

  const handleOpenDoubt = (doubt) => {
    if (typeof onOpenDoubt === 'function') {
      onOpenDoubt(doubt)
    } else {
      setError(
        'The Open Doubt action is not connected yet. We will connect it in App.jsx.'
      )
    }
  }

  const clearFilters = () => {
    setSearchText('')
    setSelectedSubject('All')
    setSelectedTopic('All')
  }

  if (loading) {
    return (
      <div style={styles.page}>
        <h2 style={styles.heading}>My Bookmarks</h2>
        <p style={styles.subtitle}>Loading your saved doubts...</p>
      </div>
    )
  }

  return (
    <div style={styles.page}>
      <h2 style={styles.heading}>My Bookmarks</h2>

      <p style={styles.subtitle}>
        All your saved doubts in one place. Find them whenever you need them.
      </p>

      {message && (
        <div style={styles.message}>
          {message}
        </div>
      )}

      {error && (
        <div style={styles.error}>
          {error}
        </div>
      )}

      {bookmarks.length > 0 && (
        <>
          <div style={styles.filterRow}>
            <input
              type="text"
              placeholder="Search by title, subject, or topic..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={styles.searchInput}
            />

            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              style={styles.filterSelect}
            >
              <option value="All">All Subjects</option>

              {subjects.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>

            <select
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              style={styles.filterSelect}
            >
              <option value="All">All Topics</option>

              {topics.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
          </div>

          <p style={{ color: '#6b7280', fontSize: '13px', marginBottom: '16px' }}>
            Showing {filteredBookmarks.length} of {bookmarks.length} saved doubts
          </p>

          {(searchText || selectedSubject !== 'All' || selectedTopic !== 'All') && (
            <button
              type="button"
              style={styles.clearButton}
              onClick={clearFilters}
            >
              Clear search and filters
            </button>
          )}
        </>
      )}

      {bookmarks.length === 0 && !error && (
        <div style={styles.empty}>
          <div style={{ fontSize: '42px', marginBottom: '12px' }}>
            ☆
          </div>

          <div style={styles.emptyTitle}>
            No saved doubts yet!
          </div>

          <p>
            When you find a useful doubt in Explore Doubts, click Save Bookmark.
            It will appear here so you can easily find it later.
          </p>
        </div>
      )}

      {bookmarks.length > 0 && filteredBookmarks.length === 0 && (
        <div style={styles.empty}>
          <div style={styles.emptyTitle}>
            No matching doubts found
          </div>

          <p>
            Try another search term or change your subject and topic filters.
          </p>

          <button
            type="button"
            style={styles.clearButton}
            onClick={clearFilters}
          >
            Clear all filters
          </button>
        </div>
      )}

      {filteredBookmarks.map((bookmark) => {
        const doubt = getDoubt(bookmark)

        if (!doubt) return null

        return (
          <div key={bookmark.id} style={styles.card}>
            <h3 style={styles.title}>
              {doubt.title || 'Untitled Doubt'}
            </h3>

            <div style={styles.categoryRow}>
              <span style={styles.category}>
                Subject: {doubt.subject || 'Not specified'}
              </span>

              <span style={styles.category}>
                Topic: {doubt.topic || 'Not specified'}
              </span>
            </div>

            <p style={styles.description}>
              {doubt.description || 'No description provided.'}
            </p>

            <p style={styles.date}>
              Saved on:{' '}
              {bookmark.created_at
                ? new Date(bookmark.created_at).toLocaleDateString()
                : 'Unknown date'}
            </p>

            <div style={styles.buttonRow}>
              <button
                type="button"
                style={styles.openButton}
                onClick={() => handleOpenDoubt(doubt)}
              >
                Open Doubt and Answers
              </button>

              <button
                type="button"
                style={{
                  ...styles.removeButton,
                  opacity: removingId === bookmark.id ? 0.6 : 1,
                  cursor: removingId === bookmark.id ? 'not-allowed' : 'pointer',
                }}
                onClick={() => removeBookmark(bookmark)}
                disabled={removingId === bookmark.id}
              >
                {removingId === bookmark.id
                  ? 'Removing...'
                  : 'Remove Bookmark'}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default Bookmarks

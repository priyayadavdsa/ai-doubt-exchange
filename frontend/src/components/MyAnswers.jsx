
import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

function MyAnswers({ onViewDiscussion }) {
  const [answers, setAnswers] = useState([])
  const [helpfulCounts, setHelpfulCounts] = useState({})
  const [ratingStats, setRatingStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  const fetchMyAnswers = async () => {
    setLoading(true)
    setError('')

    try {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError

      if (!user) {
        setError('Please log in to view your answers.')
        setAnswers([])
        return
      }

      const { data, error: fetchError } = await supabase
        .from('answers')
        .select(`
          id,
          doubt_id,
          user_id,
          content,
          created_at,
          student_name,
          is_best_answer,
          doubt:doubts (
            id,
            title,
            subject,
            topic
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError

      const answerList = data || []
      setAnswers(answerList)

      const answerIds = answerList.map(answer => answer.id)

      if (answerIds.length === 0) {
        setHelpfulCounts({})
        setRatingStats({})
        return
      }

      // Fetch helpful marks
      const { data: helpfulData, error: helpfulError } = await supabase
        .from('answer_helpful_marks')
        .select('answer_id')
        .in('answer_id', answerIds)

      if (helpfulError) {
        console.error('Helpful marks error:', helpfulError)
      } else {
        const counts = {}

        helpfulData?.forEach(mark => {
          counts[mark.answer_id] = (counts[mark.answer_id] || 0) + 1
        })

        setHelpfulCounts(counts)
      }

      // Fetch ratings
      const { data: ratingsData, error: ratingsError } = await supabase
        .from('answer_ratings')
        .select('answer_id, rating')
        .in('answer_id', answerIds)

      if (ratingsError) {
        console.error('Ratings error:', ratingsError)
      } else {
        const stats = {}

        ratingsData?.forEach(item => {
          if (item.rating === null || item.rating === undefined) return

          if (!stats[item.answer_id]) {
            stats[item.answer_id] = {
              total: 0,
              count: 0,
            }
          }

          stats[item.answer_id].total += Number(item.rating)
          stats[item.answer_id].count += 1
        })

        Object.keys(stats).forEach(id => {
          stats[id].average = (
            stats[id].total / stats[id].count
          ).toFixed(1)
        })

        setRatingStats(stats)
      }
    } catch (err) {
      console.error('My Answers error:', err)
      setError(err.message || 'Unable to load your answers.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMyAnswers()
  }, [])

  const formatDate = (date) => {
    if (!date) return 'Date unavailable'

    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  const handleDeleteAnswer = async (answerId) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this answer? This action cannot be undone.'
    )

    if (!confirmed) return

    setDeletingId(answerId)

    try {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError
      if (!user) throw new Error('Please log in again.')

      const { data, error: deleteError } = await supabase
        .from('answers')
        .delete()
        .eq('id', answerId)
        .eq('user_id', user.id)
        .select()

      if (deleteError) throw deleteError

      if (!data || data.length === 0) {
        throw new Error(
          'Answer could not be deleted. Please check your permissions.'
        )
      }

      setAnswers(previous =>
        previous.filter(answer => answer.id !== answerId)
      )

      setHelpfulCounts(previous => {
        const updated = { ...previous }
        delete updated[answerId]
        return updated
      })

      setRatingStats(previous => {
        const updated = { ...previous }
        delete updated[answerId]
        return updated
      })

      alert('Your answer has been deleted.')
    } catch (err) {
      console.error('Delete answer error:', err)
      alert(err.message || 'Unable to delete this answer.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div style={styles.page}>

      <div style={styles.header}>
        <div>
          <p style={styles.eyebrow}>YOUR CONTRIBUTIONS</p>
          <h1 style={styles.heading}>My Answers</h1>
          <p style={styles.subtitle}>
            Review the knowledge and solutions you have shared with other students.
          </p>
        </div>

        <div style={styles.totalCard}>
          <span style={styles.totalNumber}>
            {answers.length}
          </span>
          <span style={styles.totalLabel}>Answers submitted</span>
        </div>
      </div>

      <div style={styles.sectionHeader}>
        <div>
          <h2 style={styles.sectionTitle}>Your Answer History</h2>
          <p style={styles.sectionSubtitle}>
            All answers submitted from your account.
          </p>
        </div>

        <button
          type="button"
          style={styles.refreshButton}
          onClick={fetchMyAnswers}
          disabled={loading}
        >
          {loading ? 'Loading...' : '↻ Refresh'}
        </button>
      </div>

      {loading && (
        <div style={styles.messageCard}>
          <div style={styles.loadingIcon}>⏳</div>
          <h3>Loading your answers...</h3>
          <p>Please wait while we fetch your answer history.</p>
        </div>
      )}

      {!loading && error && (
        <div style={styles.messageCard}>
          <div style={styles.errorIcon}>!</div>
          <h3>Something went wrong</h3>
          <p>{error}</p>

          <button
            type="button"
            style={styles.retryButton}
            onClick={fetchMyAnswers}
          >
            Try Again
          </button>
        </div>
      )}

      {!loading && !error && answers.length === 0 && (
        <div style={styles.messageCard}>
          <div style={styles.emptyIcon}>✎</div>
          <h3>No answers yet</h3>
          <p>
            You haven't submitted any answers yet.
            Explore doubts and share your knowledge with other students!
          </p>
        </div>
      )}

      {!loading && !error && answers.length > 0 && (
        <div style={styles.answerList}>

          {answers.map((answer, index) => {
            const helpfulCount = helpfulCounts[answer.id] || 0
            const rating = ratingStats[answer.id]

            return (
              <article key={answer.id} style={styles.answerCard}>

                <div style={styles.cardTop}>
                  <div style={styles.answerNumber}>
                    Answer #{answers.length - index}
                  </div>

                  {answer.is_best_answer && (
                    <span style={styles.bestBadge}>
                      ★ Best Answer
                    </span>
                  )}
                </div>

                <div style={styles.doubtSection}>
                  <span style={styles.doubtLabel}>ORIGINAL DOUBT</span>

                  <h3 style={styles.doubtTitle}>
                    {answer.doubt?.title || 'Original doubt unavailable'}
                  </h3>

                  <div style={styles.tags}>
                    {answer.doubt?.subject && (
                      <span style={styles.subjectTag}>
                        {answer.doubt.subject}
                      </span>
                    )}

                    {(answer.doubt?.topic || answer.doubt?.subject) && (
                      <span style={styles.topicTag}>
                        {answer.doubt.topic || answer.doubt.subject}
                      </span>
                    )}
                  </div>
                </div>

                <div style={styles.answerSection}>
                  <span style={styles.answerLabel}>YOUR ANSWER</span>

                  <p style={styles.answerContent}>
                    {answer.content}
                  </p>
                </div>

                <div style={styles.feedbackSection}>
                  <div style={styles.feedbackItem}>
                    <span style={styles.feedbackIcon}>👍</span>
                    <span>
                      <strong>{helpfulCount}</strong> Helpful
                    </span>
                  </div>

                  <div style={styles.feedbackItem}>
                    <span style={styles.feedbackIcon}>⭐</span>
                    {rating ? (
                      <span>
                        <strong>{rating.average}/5</strong>
                        {' '}({rating.count} {rating.count === 1 ? 'rating' : 'ratings'})
                      </span>
                    ) : (
                      <span>No ratings yet</span>
                    )}
                  </div>
                </div>

                <div style={styles.cardFooter}>
                  <span style={styles.date}>
                    <span>◷</span>
                    {' '}Submitted on {formatDate(answer.created_at)}
                  </span>

                  <span style={styles.status}>
                    {answer.is_best_answer
                      ? '✓ Selected as best answer'
                      : 'Answer submitted'}
                  </span>
                </div>

                <div style={styles.actionButtons}>
                  <button
                    type="button"
                    style={styles.discussionButton}
                    onClick={() => {
                      if (onViewDiscussion && answer.doubt_id) {
                        onViewDiscussion(answer.doubt_id)
                      }
                    }}
                    disabled={!answer.doubt_id || !onViewDiscussion}
                  >
                    View Discussion →
                  </button>

                  <button
                    type="button"
                    style={styles.deleteButton}
                    onClick={() => handleDeleteAnswer(answer.id)}
                    disabled={deletingId === answer.id}
                  >
                    {deletingId === answer.id
                      ? 'Deleting...'
                      : 'Delete Answer'}
                  </button>
                </div>

              </article>
            )
          })}

        </div>
      )}

    </div>
  )
}

const styles = {
  page: {
    width: '100%',
    maxWidth: '1100px',
    margin: '0 auto',
    padding: '10px 5px 40px',
    boxSizing: 'border-box',
    color: '#1f2937',
  },

  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '20px',
    flexWrap: 'wrap',
    marginBottom: '35px',
  },

  eyebrow: {
    color: '#6366f1',
    fontSize: '11px',
    fontWeight: '800',
    letterSpacing: '1.5px',
    margin: '0 0 10px',
  },

  heading: {
    fontSize: '30px',
    fontWeight: '800',
    margin: '0 0 9px',
    color: '#1f2937',
  },

  subtitle: {
    color: '#6b7280',
    fontSize: '14px',
    lineHeight: '1.6',
    margin: 0,
    maxWidth: '600px',
  },

  totalCard: {
    background: '#eef2ff',
    border: '1px solid #e0e7ff',
    borderRadius: '14px',
    padding: '17px 24px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    minWidth: '130px',
  },

  totalNumber: {
    fontSize: '28px',
    fontWeight: '800',
    color: '#4f46e5',
  },

  totalLabel: {
    fontSize: '11px',
    color: '#6366f1',
    fontWeight: '600',
  },

  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
    marginBottom: '20px',
  },

  sectionTitle: {
    fontSize: '19px',
    fontWeight: '750',
    margin: '0 0 5px',
  },

  sectionSubtitle: {
    fontSize: '13px',
    color: '#9ca3af',
    margin: 0,
  },

  refreshButton: {
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '9px',
    padding: '9px 15px',
    color: '#4b5563',
    fontWeight: '600',
    cursor: 'pointer',
  },

  answerList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '17px',
  },

  answerCard: {
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '15px',
    padding: '22px',
    boxShadow: '0 3px 12px rgba(0,0,0,0.035)',
  },

  cardTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '10px',
    marginBottom: '20px',
  },

  answerNumber: {
    fontSize: '12px',
    fontWeight: '700',
    color: '#6366f1',
    background: '#eef2ff',
    padding: '6px 11px',
    borderRadius: '20px',
  },

  bestBadge: {
    fontSize: '11px',
    fontWeight: '700',
    color: '#a16207',
    background: '#fef3c7',
    padding: '6px 11px',
    borderRadius: '20px',
  },

  doubtSection: {
    paddingBottom: '17px',
    borderBottom: '1px solid #f1f5f9',
  },

  doubtLabel: {
    fontSize: '10px',
    fontWeight: '800',
    letterSpacing: '1px',
    color: '#9ca3af',
  },

  doubtTitle: {
    fontSize: '17px',
    fontWeight: '700',
    lineHeight: '1.5',
    margin: '8px 0 12px',
    color: '#273449',
  },

  tags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },

  subjectTag: {
    fontSize: '11px',
    padding: '5px 10px',
    borderRadius: '6px',
    color: '#4338ca',
    background: '#eef2ff',
    fontWeight: '600',
  },

  topicTag: {
    fontSize: '11px',
    padding: '5px 10px',
    borderRadius: '6px',
    color: '#047857',
    background: '#ecfdf5',
    fontWeight: '600',
  },

  answerSection: {
    padding: '17px 0',
  },

  answerLabel: {
    fontSize: '10px',
    fontWeight: '800',
    letterSpacing: '1px',
    color: '#9ca3af',
  },

  answerContent: {
    fontSize: '14px',
    lineHeight: '1.8',
    color: '#4b5563',
    margin: '9px 0 0',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
  },

  feedbackSection: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '20px',
    padding: '13px 0',
    borderTop: '1px solid #f1f5f9',
    borderBottom: '1px solid #f1f5f9',
    color: '#6b7280',
    fontSize: '12px',
  },

  feedbackItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
  },

  feedbackIcon: {
    fontSize: '15px',
  },

  cardFooter: {
    paddingTop: '14px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
  },

  date: {
    fontSize: '12px',
    color: '#9ca3af',
  },

  status: {
    fontSize: '11px',
    color: '#059669',
    fontWeight: '700',
  },

  actionButtons: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
    marginTop: '17px',
  },

  discussionButton: {
    background: '#eef2ff',
    color: '#4f46e5',
    border: '1px solid #e0e7ff',
    borderRadius: '8px',
    padding: '10px 15px',
    fontWeight: '700',
    cursor: 'pointer',
  },

  deleteButton: {
    background: '#fff1f2',
    color: '#e11d48',
    border: '1px solid #ffe4e6',
    borderRadius: '8px',
    padding: '10px 15px',
    fontWeight: '700',
    cursor: 'pointer',
  },

  messageCard: {
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '15px',
    padding: '45px 20px',
    textAlign: 'center',
    color: '#6b7280',
  },

  loadingIcon: {
    fontSize: '30px',
    marginBottom: '12px',
  },

  emptyIcon: {
    fontSize: '38px',
    color: '#a5b4fc',
    marginBottom: '12px',
  },

  errorIcon: {
    width: '35px',
    height: '35px',
    borderRadius: '50%',
    background: '#fee2e2',
    color: '#dc2626',
    fontSize: '22px',
    fontWeight: '800',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 12px',
  },

  retryButton: {
    marginTop: '12px',
    background: '#4f46e5',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 18px',
    fontWeight: '600',
    cursor: 'pointer',
  },
}

export default MyAnswers

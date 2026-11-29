
import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const styles = {
  page: {
    width: '100%',
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '10px 5px 40px',
    color: '#1f2937',
  },
  heading: {
    marginBottom: '25px',
  },
  eyebrow: {
    color: '#6366f1',
    fontSize: '12px',
    fontWeight: '800',
    letterSpacing: '1.5px',
    marginBottom: '8px',
  },
  title: {
    fontSize: '30px',
    fontWeight: '800',
    margin: '0 0 8px',
  },
  subtitle: {
    color: '#6b7280',
    fontSize: '14px',
    margin: 0,
  },
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '15px',
    marginBottom: '28px',
  },
  summaryCard: {
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '16px',
    padding: '20px',
    boxShadow: '0 3px 12px rgba(0,0,0,0.03)',
  },
  summaryLabel: {
    color: '#6b7280',
    fontSize: '13px',
    fontWeight: '600',
  },
  summaryValue: {
    display: 'block',
    fontSize: '28px',
    fontWeight: '800',
    marginTop: '10px',
    color: '#111827',
  },
  tabs: {
    display: 'flex',
    gap: '8px',
    background: '#f1f2f8',
    padding: '5px',
    borderRadius: '12px',
    width: 'fit-content',
    marginBottom: '25px',
  },
  tab: {
    padding: '10px 18px',
    border: 'none',
    borderRadius: '9px',
    cursor: 'pointer',
    fontWeight: '700',
    fontSize: '13px',
  },
  podium: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '12px',
    alignItems: 'end',
    marginBottom: '32px',
  },
  podiumCard: {
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '16px',
    padding: '18px 10px',
    textAlign: 'center',
    minWidth: 0,
  },
  avatar: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    background: '#eef2ff',
    color: '#4f46e5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '800',
    fontSize: '19px',
    margin: '0 auto 10px',
  },
  podiumName: {
    fontSize: '13px',
    fontWeight: '800',
    overflowWrap: 'anywhere',
    margin: '8px 0',
  },
  podiumPoints: {
    color: '#6366f1',
    fontWeight: '800',
    fontSize: '16px',
  },
  sectionTitle: {
    fontSize: '19px',
    fontWeight: '800',
    marginBottom: '15px',
  },
  tableCard: {
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '16px',
    overflow: 'hidden',
  },
  tableScroll: {
    width: '100%',
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    minWidth: '650px',
    borderCollapse: 'collapse',
    textAlign: 'left',
  },
  th: {
    padding: '15px 14px',
    background: '#f9fafb',
    color: '#6b7280',
    fontSize: '12px',
    fontWeight: '800',
    whiteSpace: 'nowrap',
  },
  td: {
    padding: '15px 14px',
    borderTop: '1px solid #f0f1f4',
    fontSize: '13px',
    whiteSpace: 'nowrap',
  },
  studentName: {
    fontWeight: '700',
    color: '#1f2937',
  },
  message: {
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '14px',
    padding: '35px 20px',
    textAlign: 'center',
    color: '#6b7280',
  },
}

function Leaderboard() {
  const [period, setPeriod] = useState('all_time')
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [myUserId, setMyUserId] = useState(null)

  useEffect(() => {
    let isMounted = true

    const fetchLeaderboard = async () => {
      setLoading(true)
      setError('')

      try {
        const { data: { user }, error: userError } =
          await supabase.auth.getUser()

        if (userError) throw userError

        if (!user) {
          throw new Error('Please log in to view the leaderboard.')
        }

        const { data, error: leaderboardError } =
          await supabase.rpc('get_leaderboard', {
            p_period: period,
          })

        if (leaderboardError) throw leaderboardError

        if (isMounted) {
          setMyUserId(user.id)
          setStudents(data || [])
        }
      } catch (err) {
        console.error('Leaderboard error:', err.message)

        if (isMounted) {
          setError(err.message || 'Unable to load leaderboard.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchLeaderboard()

    return () => {
      isMounted = false
    }
  }, [period])

  const myPosition = students.find(
    student => student.user_id === myUserId
  )

  const topThree = students.slice(0, 3)

  const podiumOrder = [
    topThree[1],
    topThree[0],
    topThree[2],
  ].filter(Boolean)

  const podiumColors = {
    1: '#fef3c7',
    2: '#f3f4f6',
    3: '#ffedd5',
  }

  const formatPoints = (points) =>
    Number(points || 0).toLocaleString('en-IN')

  return (
    <div style={styles.page}>

      <div style={styles.heading}>
        <p style={styles.eyebrow}>LEARNING COMMUNITY</p>
        <h1 style={styles.title}>Leaderboard 🏆</h1>
        <p style={styles.subtitle}>
          Celebrate your progress and see how you rank among fellow students.
        </p>
      </div>

      <div style={styles.summaryGrid}>

        <div style={styles.summaryCard}>
          <span style={styles.summaryLabel}>Your Rank</span>
          <strong style={styles.summaryValue}>
            {loading ? '...' : myPosition ? `#${myPosition.student_rank}` : '—'}
          </strong>
          <small style={{ color: '#9ca3af' }}>
            Your current position
          </small>
        </div>

        <div style={styles.summaryCard}>
          <span style={styles.summaryLabel}>Your Points</span>
          <strong style={styles.summaryValue}>
            {loading ? '...' : formatPoints(myPosition?.points)}
          </strong>
          <small style={{ color: '#9ca3af' }}>
            Points in this ranking
          </small>
        </div>

        <div style={styles.summaryCard}>
          <span style={styles.summaryLabel}>Your Answers</span>
          <strong style={styles.summaryValue}>
            {loading ? '...' : formatPoints(myPosition?.answers_contributed)}
          </strong>
          <small style={{ color: '#9ca3af' }}>
            Answers contributed
          </small>
        </div>

        <div style={styles.summaryCard}>
          <span style={styles.summaryLabel}>Your Best Answers</span>
          <strong style={styles.summaryValue}>
            {loading ? '...' : formatPoints(myPosition?.best_answers)}
          </strong>
          <small style={{ color: '#9ca3af' }}>
            Answers selected as best
          </small>
        </div>

      </div>

      <div style={styles.tabs}>

        <button
          type="button"
          onClick={() => setPeriod('weekly')}
          style={{
            ...styles.tab,
            background: period === 'weekly' ? '#fff' : 'transparent',
            color: period === 'weekly' ? '#4f46e5' : '#6b7280',
            boxShadow: period === 'weekly'
              ? '0 2px 6px rgba(0,0,0,0.08)'
              : 'none',
          }}
        >
          Weekly
        </button>

        <button
          type="button"
          onClick={() => setPeriod('all_time')}
          style={{
            ...styles.tab,
            background: period === 'all_time' ? '#fff' : 'transparent',
            color: period === 'all_time' ? '#4f46e5' : '#6b7280',
            boxShadow: period === 'all_time'
              ? '0 2px 6px rgba(0,0,0,0.08)'
              : 'none',
          }}
        >
          All Time
        </button>

      </div>

      {loading && (
        <div style={styles.message}>
          Loading leaderboard...
        </div>
      )}

      {!loading && error && (
        <div style={styles.message}>
          <p style={{ color: '#dc2626', fontWeight: '700' }}>
            {error}
          </p>
          <button
            type="button"
            onClick={() => setPeriod(current =>
              current === 'weekly' ? 'all_time' : 'weekly'
            )}
            style={{
              border: 'none',
              background: '#4f46e5',
              color: '#fff',
              padding: '10px 18px',
              borderRadius: '9px',
              cursor: 'pointer',
              fontWeight: '700',
            }}
          >
            Try Again
          </button>
        </div>
      )}

      {!loading && !error && (
        <>

          <h2 style={styles.sectionTitle}>
            🏆 Top 3 Students
          </h2>

          {topThree.length === 0 ? (
            <div style={styles.message}>
              No students have earned points yet.
            </div>
          ) : (
            <div style={styles.podium}>

              {podiumOrder.map(student => (
                <div
                  key={student.user_id}
                  style={{
                    ...styles.podiumCard,
                    background: podiumColors[student.student_rank] || '#fff',
                    borderColor: student.user_id === myUserId
                      ? '#6366f1'
                      : '#e5e7eb',
                    transform: student.student_rank === 1
                      ? 'translateY(-10px)'
                      : 'none',
                  }}
                >
                  <div style={{ fontSize: '25px' }}>
                    {student.student_rank === 1 ? '🥇' :
                      student.student_rank === 2 ? '🥈' : '🥉'}
                  </div>

                  <div style={styles.avatar}>
                    {student.full_name?.charAt(0).toUpperCase() || 'S'}
                  </div>

                  <div style={styles.podiumName}>
                    {student.full_name}
                    {student.user_id === myUserId && ' (You)'}
                  </div>

                  <div style={styles.podiumPoints}>
                    {formatPoints(student.points)} pts
                  </div>

                  <small style={{ color: '#6b7280' }}>
                    Rank #{student.student_rank}
                  </small>
                </div>
              ))}

            </div>
          )}

          <h2 style={styles.sectionTitle}>
            Student Rankings
          </h2>

          {students.length === 0 ? (
            <div style={styles.message}>
              No students found in this leaderboard yet.
            </div>
          ) : (
            <div style={styles.tableCard}>
              <div style={styles.tableScroll}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>RANK</th>
                      <th style={styles.th}>STUDENT</th>
                      <th style={styles.th}>TOTAL POINTS</th>
                      <th style={styles.th}>ANSWERS</th>
                      <th style={styles.th}>BEST ANSWERS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {students.map(student => (
                      <tr
                        key={student.user_id}
                        style={{
                          background: student.user_id === myUserId
                            ? '#eef2ff'
                            : '#fff',
                        }}
                      >
                        <td style={styles.td}>
                          <strong>#{student.student_rank}</strong>
                        </td>

                        <td style={styles.td}>
                          <span style={styles.studentName}>
                            {student.full_name}
                          </span>
                          {student.user_id === myUserId && (
                            <span style={{
                              marginLeft: '7px',
                              color: '#4f46e5',
                              fontSize: '11px',
                              fontWeight: '800',
                            }}>
                              YOU
                            </span>
                          )}
                        </td>

                        <td style={{
                          ...styles.td,
                          color: '#4f46e5',
                          fontWeight: '800',
                        }}>
                          {formatPoints(student.points)}
                        </td>

                        <td style={styles.td}>
                          {formatPoints(student.answers_contributed)}
                        </td>

                        <td style={styles.td}>
                          {formatPoints(student.best_answers)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <p style={{
            marginTop: '15px',
            color: '#9ca3af',
            fontSize: '12px',
            textAlign: 'center',
          }}>
            {period === 'weekly'
              ? 'Weekly points are calculated from Monday through the current week.'
              : 'All-time rankings include students’ lifetime points.'}
          </p>

        </>
      )}

    </div>
  )
}

export default Leaderboard

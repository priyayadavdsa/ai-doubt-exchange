
import { useState, useEffect } from 'react'
import { supabase } from './supabase'
import { getMyPoints, getMyStreak } from './points'
import Auth from './auth/Auth'
import AskDoubt from './components/AskDoubt'
import ExploreDoubts from './components/ExploreDoubts'
import MyAnswers from './components/MyAnswers'
import Bookmarks from './components/Bookmarks'
import AILearningAssistant from './components/AILearningAssistant'
import Leaderboard from './components/Leaderboard'
import './App.css'

function App() {
  const [session, setSession] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [activeTab, setActiveTab] = useState('Home')
  const [search, setSearch] = useState('')

  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [showNotifications, setShowNotifications] = useState(false)
  const [loadingNotifications, setLoadingNotifications] = useState(false)

  const [notificationDoubtId, setNotificationDoubtId] = useState(null)
  const [answerDiscussionDoubtId, setAnswerDiscussionDoubtId] = useState(null)

  const [dashboardStats, setDashboardStats] = useState({
    totalDoubts: 0,
    solvedDoubts: 0,
    activeStudents: 0,
    myContributions: 0,
  })

  const [recentDoubts, setRecentDoubts] = useState([])
  const [dashboardAnswers, setDashboardAnswers] = useState([])
  const [loadingDashboard, setLoadingDashboard] = useState(false)

  const [profileStats, setProfileStats] = useState({
    doubts: 0,
    answers: 0,
  })

  const [myPoints, setMyPoints] = useState(0)

  const [myStreak, setMyStreak] = useState({
    current_streak: 0,
    longest_streak: 0,
    total_streak_rewards: 0,
  })

  const [loadingStats, setLoadingStats] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editedName, setEditedName] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  // Authentication
  useEffect(() => {
    const getInitialSession = async () => {
      const { data, error } = await supabase.auth.getSession()

      if (error) {
        console.error('Session error:', error.message)
      }

      setSession(data?.session ?? null)
      setCheckingAuth(false)
    }

    getInitialSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  const user = session?.user

  // Fetch notifications
  useEffect(() => {
    if (!user?.id) {
      setNotifications([])
      setUnreadCount(0)
      return
    }

    let isMounted = true

    const fetchNotifications = async () => {
      setLoadingNotifications(true)

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('recipient_id', user.id)
        .order('created_at', { ascending: false })
        .limit(30)

      if (error) {
        console.error('Notifications error:', error.message)
      } else if (isMounted) {
        const notificationList = data || []

        setNotifications(notificationList)
        setUnreadCount(
          notificationList.filter(item => !item.is_read).length
        )
      }

      if (isMounted) {
        setLoadingNotifications(false)
      }
    }

    fetchNotifications()

    const channel = supabase
      .channel(`notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${user.id}`,
        },
        () => {
          fetchNotifications()
        }
      )
      .subscribe()

    return () => {
      isMounted = false
      supabase.removeChannel(channel)
    }
  }, [user?.id])

  // Mark one notification as read
  const markNotificationAsRead = async (notificationId) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('recipient_id', user.id)

    if (error) {
      console.error('Mark notification read error:', error.message)
      alert('Unable to update notification. Please try again.')
      return
    }

    setNotifications(previous =>
      previous.map(item =>
        item.id === notificationId
          ? { ...item, is_read: true }
          : item
      )
    )

    setUnreadCount(previous => Math.max(0, previous - 1))
  }

  // Mark all notifications as read
  const markAllNotificationsAsRead = async () => {
    if (!user?.id || unreadCount === 0) return

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('recipient_id', user.id)
      .eq('is_read', false)

    if (error) {
      console.error('Mark all notifications error:', error.message)
      alert('Unable to update notifications. Please try again.')
      return
    }

    setNotifications(previous =>
      previous.map(item => ({ ...item, is_read: true }))
    )

    setUnreadCount(0)
  }

  // Handle notification click
  const handleNotificationClick = (notification) => {
    if (!notification.is_read) {
      markNotificationAsRead(notification.id)
    }

    setShowNotifications(false)

    if (
      notification.doubt_id &&
      ['new_doubt', 'answer'].includes(notification.type)
    ) {
      setNotificationDoubtId(notification.doubt_id)
      setActiveTab('Explore Doubts')
    }
  }

  // Open a saved doubt from Bookmarks in Explore Doubts
  const handleOpenBookmarkedDoubt = (doubt) => {
    if (!doubt?.id) return

    setAnswerDiscussionDoubtId(doubt.id)
    setActiveTab('Explore Doubts')
  }

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user?.id || activeTab !== 'Home') return

      setLoadingDashboard(true)

      try {
        const [doubtsResult, answersResult] = await Promise.all([
          supabase
            .from('doubts')
            .select('id, title, description, subject, topic, created_at, user_id')
            .order('created_at', { ascending: false }),

          supabase
            .from('answers')
            .select('id, doubt_id, user_id'),
        ])

        if (doubtsResult.error) {
          console.error('Dashboard doubts error:', doubtsResult.error.message)
        }

        if (answersResult.error) {
          console.error('Dashboard answers error:', answersResult.error.message)
        }

        const allDoubts = doubtsResult.data || []
        const allAnswers = answersResult.data || []

        setRecentDoubts(allDoubts)
        setDashboardAnswers(allAnswers)

        const studentIds = new Set([
          ...allDoubts.map(doubt => doubt.user_id),
          ...allAnswers.map(answer => answer.user_id),
        ])

        const solvedDoubtIds = new Set(
          allAnswers.map(answer => answer.doubt_id)
        )

        const myDoubts = allDoubts.filter(
          doubt => doubt.user_id === user.id
        ).length

        const myAnswers = allAnswers.filter(
          answer => answer.user_id === user.id
        ).length

        setDashboardStats({
          totalDoubts: doubtsResult.error ? 0 : allDoubts.length,
          solvedDoubts: answersResult.error ? 0 : solvedDoubtIds.size,
          activeStudents:
            doubtsResult.error || answersResult.error
              ? 0
              : studentIds.size,
          myContributions:
            doubtsResult.error || answersResult.error
              ? 0
              : myDoubts + myAnswers,
        })
      } catch (error) {
        console.error('Dashboard error:', error.message)
      } finally {
        setLoadingDashboard(false)
      }
    }

    fetchDashboardData()
  }, [user?.id, activeTab])

  // Fetch learning statistics when My Progress opens
  useEffect(() => {
    const fetchProgressStats = async () => {
      if (!user?.id || activeTab !== 'My Progress') return

      setLoadingStats(true)

      try {
        const [doubtsResult, answersResult] = await Promise.all([
          supabase
            .from('doubts')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id),

          supabase
            .from('answers')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id),
        ])

        if (doubtsResult.error) {
          console.error('Doubts count error:', doubtsResult.error.message)
        }

        if (answersResult.error) {
          console.error('Answers count error:', answersResult.error.message)
        }

        setProfileStats({
          doubts: doubtsResult.count ?? 0,
          answers: answersResult.count ?? 0,
        })

        const [points, streak] = await Promise.all([
          getMyPoints(),
          getMyStreak(),
        ])

        setMyPoints(points ?? 0)

        setMyStreak({
          current_streak: streak?.current_streak || 0,
          longest_streak: streak?.longest_streak || 0,
          total_streak_rewards: streak?.total_streak_rewards || 0,
        })
      } catch (error) {
        console.error('Progress fetching error:', error.message)
      } finally {
        setLoadingStats(false)
      }
    }

    fetchProgressStats()
  }, [user?.id, activeTab])

  // Update edited name
  useEffect(() => {
    setEditedName(user?.user_metadata?.full_name || '')
  }, [user?.user_metadata?.full_name])

  if (checkingAuth) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        Loading...
      </div>
    )
  }

  if (!session) {
    return <Auth />
  }

  const fullName = user.user_metadata?.full_name || user.email
  const avatarLetter = fullName?.charAt(0).toUpperCase() || 'S'

  const studentId = user.id
    ? `STU-${user.id.replace(/-/g, '').slice(0, 12).toUpperCase()}`
    : 'ID unavailable'

  const filteredDoubts = recentDoubts.filter(doubt => {
    const searchText = search.trim().toLowerCase()

    if (!searchText) return true

    const doubtText = [
      doubt.title,
      doubt.description,
      doubt.subject,
      doubt.topic || '',
    ].join(' ').toLowerCase()

    return doubtText.includes(searchText)
  })

  const displayedDoubts = search.trim()
    ? filteredDoubts
    : filteredDoubts.slice(0, 5)

  const getAnswerCount = (doubtId) => {
    return dashboardAnswers.filter(
      answer => answer.doubt_id === doubtId
    ).length
  }

  // Logout
  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut()

    if (error) {
      alert(error.message)
    }
  }

  // Copy Student ID
  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(studentId)
      alert('Student ID copied successfully!')
    } catch (error) {
      alert('Unable to copy ID. Please copy it manually: ' + studentId)
    }
  }

  // Update profile
  const handleSaveProfile = async () => {
    const trimmedName = editedName.trim()

    if (!trimmedName) {
      alert('Please enter your name.')
      return
    }

    setSavingProfile(true)

    const { error } = await supabase.auth.updateUser({
      data: {
        ...user.user_metadata,
        full_name: trimmedName,
      },
    })

    setSavingProfile(false)

    if (error) {
      alert(error.message)
      return
    }

    setIsEditing(false)
    alert('Profile updated successfully!')
  }

  // Streak calculations
  const daysUntilReward = 7 - (myStreak.current_streak % 7)

  const rewardCompleted =
    myStreak.current_streak > 0 &&
    myStreak.current_streak % 7 === 0

  const streakProgress =
    (myStreak.current_streak % 7) / 7 * 100

  const completedDays = rewardCompleted
    ? 7
    : myStreak.current_streak % 7

  return (
    <div className="app">

      {/* Desktop Sidebar */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">✦</div>
          <span>
            AI Doubt <span className="brand-highlight">Exchange</span>
          </span>
        </div>

        <p className="menu-label">MENU</p>

        {['Home', 'Explore Doubts', 'Ask a Doubt', 'My Answers', 'Bookmarks'].map(item => (
          <button
            key={item}
            className={`nav-item ${activeTab === item ? 'active' : ''}`}
            onClick={() => setActiveTab(item)}
          >
            {item === 'Home' ? '⌂' :
              item === 'Explore Doubts' ? '⌕' :
                item === 'Ask a Doubt' ? '+' :
                  item === 'My Answers' ? '✎' : '♡'}
            <span>{item}</span>
          </button>
        ))}

        <p className="menu-label learning-label">LEARNING</p>

        {['AI Learning Assistant', 'Leaderboard', 'My Progress'].map(item => (
          <button
            key={item}
            className={`nav-item ${activeTab === item ? 'active' : ''}`}
            onClick={() => setActiveTab(item)}
          >
            <span>✧</span>
            <span>{item}</span>
          </button>
        ))}

        <div className="sidebar-bottom">

          <div className="help-card">
            <div className="help-icon">✦</div>
            <strong>Need help learning?</strong>
            <p>Ask our AI assistant anytime.</p>
            <button onClick={() => setActiveTab('AI Learning Assistant')}>
              Try AI Assistant →
            </button>
          </div>

          <div className="profile">

            <button
              type="button"
              className="avatar"
              onClick={() => setActiveTab('My Profile')}
              title="Open My Profile"
            >
              {avatarLetter}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('My Profile')}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                minWidth: 0,
              }}
            >
              <strong>{fullName}</strong>
              <small>View Profile</small>
            </button>

            <button
              type="button"
              className="logout-btn"
              onClick={handleLogout}
            >
              ↪ Logout
            </button>

          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main">

        <header className="topbar">

          <div>
            <strong>{activeTab}</strong>
          </div>

          <div className="top-actions">

            <input
              className="search"
              placeholder="Search doubts..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            {/* Notification bell */}
            <div style={{ position: 'relative' }}>

              <button
                type="button"
                className="notification"
                onClick={() => setShowNotifications(previous => !previous)}
                title="Notifications"
                style={{ position: 'relative' }}
              >
                ♧

                {unreadCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-6px',
                      right: '-6px',
                      minWidth: '19px',
                      height: '19px',
                      padding: '0 5px',
                      borderRadius: '20px',
                      background: '#ef4444',
                      color: '#fff',
                      fontSize: '11px',
                      fontWeight: '700',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '2px solid white',
                    }}
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div
                  style={{
                    position: 'absolute',
                    top: '48px',
                    right: 0,
                    width: '340px',
                    maxWidth: '85vw',
                    background: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '14px',
                    boxShadow: '0 12px 35px rgba(0,0,0,0.13)',
                    zIndex: 1000,
                    overflow: 'hidden',
                    color: '#1f2937',
                  }}
                >

                  <div
                    style={{
                      padding: '15px 16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderBottom: '1px solid #eee',
                    }}
                  >
                    <strong>Notifications</strong>

                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsAsRead}
                        style={{
                          border: 'none',
                          background: 'none',
                          color: '#6366f1',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: '600',
                        }}
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  <div style={{ maxHeight: '360px', overflowY: 'auto' }}>

                    {loadingNotifications && notifications.length === 0 && (
                      <p style={{ padding: '22px', textAlign: 'center' }}>
                        Loading notifications...
                      </p>
                    )}

                    {!loadingNotifications && notifications.length === 0 && (
                      <div
                        style={{
                          padding: '30px 18px',
                          textAlign: 'center',
                          color: '#6b7280',
                        }}
                      >
                        <div style={{ fontSize: '28px', marginBottom: '8px' }}>
                          ♧
                        </div>
                        <strong style={{ display: 'block', color: '#374151' }}>
                          No notifications yet
                        </strong>
                        <small>New activity on your doubts will appear here.</small>
                      </div>
                    )}

                    {notifications.map(notification => (
                      <button
                        type="button"
                        key={notification.id}
                        onClick={() => handleNotificationClick(notification)}
                        style={{
                          width: '100%',
                          display: 'block',
                          textAlign: 'left',
                          padding: '14px 16px',
                          border: 'none',
                          borderBottom: '1px solid #f1f1f1',
                          cursor: 'pointer',
                          background: notification.is_read ? '#fff' : '#f5f7ff',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '10px',
                          }}
                        >
                          <span style={{ fontSize: '19px' }}>
                            {notification.type === 'answer'
                              ? '✎'
                              : notification.type === 'new_doubt'
                                ? '❓'
                                : '🔔'}
                          </span>

                          <span style={{ flex: 1 }}>
                            <span
                              style={{
                                display: 'block',
                                fontSize: '13px',
                                lineHeight: '1.5',
                                color: '#374151',
                              }}
                            >
                              {notification.message}
                            </span>

                            <small
                              style={{
                                display: 'block',
                                marginTop: '5px',
                                color: '#9ca3af',
                                fontSize: '11px',
                              }}
                            >
                              {new Date(notification.created_at).toLocaleString()}
                            </small>
                          </span>

                          {!notification.is_read && (
                            <span
                              style={{
                                width: '8px',
                                height: '8px',
                                borderRadius: '50%',
                                background: '#6366f1',
                                flexShrink: 0,
                                marginTop: '5px',
                              }}
                            />
                          )}
                        </div>
                      </button>
                    ))}

                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="avatar"
              onClick={() => setActiveTab('My Profile')}
              title="My Profile"
            >
              {avatarLetter}
            </button>

          </div>
        </header>

        <section className="content">

          {activeTab === 'Ask a Doubt' && (
            <AskDoubt />
          )}

          {activeTab === 'Explore Doubts' && (
            <ExploreDoubts
              notificationDoubtId={notificationDoubtId}
              onNotificationDoubtOpened={() => setNotificationDoubtId(null)}
              answerDiscussionDoubtId={answerDiscussionDoubtId}
              onAnswerDiscussionOpened={() => setAnswerDiscussionDoubtId(null)}
            />
          )}

          {/* AI LEARNING ASSISTANT */}
          {activeTab === 'AI Learning Assistant' && (
            <AILearningAssistant />
          )}

          {/* LEADERBOARD PAGE */}
          {activeTab === 'Leaderboard' && (
            <Leaderboard />
          )}

          {/* MY ANSWERS PAGE */}
          {activeTab === 'My Answers' && (
            <MyAnswers
              onViewDiscussion={(doubtId) => {
                setAnswerDiscussionDoubtId(doubtId)
                setActiveTab('Explore Doubts')
              }}
            />
          )}

          {/* BOOKMARKS PAGE */}
          {activeTab === 'Bookmarks' && (
            <Bookmarks
              onOpenDoubt={handleOpenBookmarkedDoubt}
            />
          )}

          {/* MY PROFILE PAGE */}
          {activeTab === 'My Profile' && (
            <div className="my-profile-page">

              <div className="profile-heading">
                <div>
                  <p className="eyebrow">YOUR ACCOUNT</p>
                  <h1>My Profile</h1>
                  <p>Manage your personal information and account details.</p>
                </div>

                <span className="profile-status">✦ Student Account</span>
              </div>

              <div className="profile-main-card">

                <div className="profile-user-section">

                  <div className="profile-large-avatar">
                    {avatarLetter}
                  </div>

                  <div className="profile-user-details">
                    <h2>{fullName}</h2>
                    <p>{user.email}</p>
                    <span>✦ Active Student</span>
                  </div>

                  <button
                    className="profile-edit-btn"
                    onClick={() => {
                      setEditedName(user.user_metadata?.full_name || '')
                      setIsEditing(!isEditing)
                    }}
                  >
                    {isEditing ? 'Cancel' : '✎ Edit Profile'}
                  </button>

                </div>

                {isEditing && (
                  <div className="profile-edit-form">

                    <label htmlFor="profileName">Full Name</label>

                    <input
                      id="profileName"
                      type="text"
                      value={editedName}
                      onChange={e => setEditedName(e.target.value)}
                      placeholder="Enter your full name"
                    />

                    <button
                      className="profile-save-btn"
                      onClick={handleSaveProfile}
                      disabled={savingProfile}
                    >
                      {savingProfile ? 'Saving...' : 'Save Changes'}
                    </button>

                  </div>
                )}

                <div className="profile-information">

                  <div>
                    <span>Full Name</span>
                    <strong>{fullName}</strong>
                  </div>

                  <div>
                    <span>Email Address</span>
                    <strong>{user.email}</strong>
                  </div>

                  <div>
                    <span>Account Type</span>
                    <strong>Student</strong>
                  </div>

                </div>

              </div>

              <div className="student-id-card">

                <div className="student-id-heading">

                  <div>
                    <span className="id-icon">🪪</span>
                    <div>
                      <h2>Your Student ID</h2>
                      <p>Your unique identification number on AI Doubt Exchange.</p>
                    </div>
                  </div>

                  <span className="verified-label">✓ Unique ID</span>

                </div>

                <div className="student-id-display">
                  <strong>{studentId}</strong>

                  <button onClick={handleCopyId}>
                    ▢ Copy ID
                  </button>
                </div>

                <p className="id-note">
                  Share this ID when you need to identify yourself in the learning community.
                  Your ID remains the same even if you change your name.
                </p>

              </div>

            </div>
          )}

          {/* MY PROGRESS PAGE */}
          {activeTab === 'My Progress' && (
            <div className="my-profile-page">

              <div className="profile-heading">
                <div>
                  <p className="eyebrow">YOUR LEARNING JOURNEY</p>
                  <h1>My Progress</h1>
                  <p>
                    Track your contributions, achievements and learning consistency.
                  </p>
                </div>

                <span className="profile-status">✦ Your Achievements</span>
              </div>

              {loadingStats ? (
                <div className="weekly-goal-card">
                  <p>Loading your learning progress...</p>
                </div>
              ) : (
                <div className="profile-stats-section">

                  <div className="profile-section-title">
                    <div>
                      <span className="learning-overview-label">
                        YOUR PERFORMANCE
                      </span>
                      <h2>My Learning Overview</h2>
                      <p>
                        See how much you have contributed to the learning community.
                      </p>
                    </div>
                  </div>

                  <div className="profile-stats-grid">

                    <div className="profile-stat-card">
                      <div className="profile-stat-icon">❓</div>
                      <span>Doubts Posted</span>
                      <strong>{profileStats.doubts}</strong>
                      <small>Questions you have asked</small>
                    </div>

                    <div className="profile-stat-card">
                      <div className="profile-stat-icon">✎</div>
                      <span>Answers Given</span>
                      <strong>{profileStats.answers}</strong>
                      <small>Knowledge you have shared</small>
                    </div>

                    <div className="profile-stat-card">
                      <div className="profile-stat-icon">🏆</div>
                      <span>Points Earned</span>
                      <strong>{myPoints}</strong>
                      <small>Your total contribution points</small>
                    </div>

                    <div className="profile-stat-card">
                      <div className="profile-stat-icon">⭐</div>
                      <span>Helpful Ratings</span>
                      <strong>Coming soon</strong>
                      <small>Feedback from students</small>
                    </div>

                  </div>

                  <div className="streak-summary-grid">

                    <div className="streak-summary-card">

                      <div className="streak-card-top">
                        <div className="streak-icon">🔥</div>
                        <span className="streak-tag">KEEP GOING</span>
                      </div>

                      <p>Current Learning Streak</p>

                      <div className="streak-number">
                        {myStreak.current_streak}
                        <span>days</span>
                      </div>

                      <div className="streak-card-bottom">
                        <span>🏅 Longest streak</span>
                        <strong>
                          {myStreak.longest_streak} days
                        </strong>
                      </div>

                    </div>

                    <div className="streak-summary-card reward-summary-card">

                      <div className="streak-card-top">
                        <div className="streak-icon">🎯</div>
                        <span className="streak-tag reward-tag">
                          MILESTONE REWARD
                        </span>
                      </div>

                      <p>Next Streak Reward</p>

                      <div className="streak-number reward-number">
                        +10
                        <span>points</span>
                      </div>

                      <div className="streak-card-bottom">
                        <span>
                          {rewardCompleted ? '✓ Reward earned' : 'Days remaining'}
                        </span>

                        <strong>
                          {rewardCompleted
                            ? 'Next milestone: 7 days'
                            : `${daysUntilReward} days`}
                        </strong>
                      </div>

                      <small className="streak-rewards-count">
                        {myStreak.total_streak_rewards} streak rewards completed
                      </small>

                    </div>

                  </div>

                  <div className="weekly-goal-card">

                    <div className="weekly-goal-header">

                      <div>
                        <span className="learning-overview-label">
                          STAY CONSISTENT
                        </span>

                        <h3>🔥 Your 7-Day Learning Goal</h3>

                        <p>
                          Build a daily learning habit and earn bonus points.
                        </p>
                      </div>

                      <div className="weekly-goal-count">
                        {completedDays}
                        <span>/ 7 days</span>
                      </div>

                    </div>

                    <div className="weekly-days">

                      {['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'].map((day, index) => {
                        const isCompleted = index < completedDays

                        return (
                          <div
                            className={`weekly-day ${isCompleted ? 'completed' : ''}`}
                            key={day}
                          >
                            <div className="weekly-day-circle">
                              {isCompleted ? '✓' : index + 1}
                            </div>

                            <span>{day}</span>
                          </div>
                        )
                      })}

                    </div>

                    <div className="weekly-progress-track">
                      <div
                        className="weekly-progress-fill"
                        style={{
                          width: `${rewardCompleted ? 100 : streakProgress}%`,
                        }}
                      />
                    </div>

                    <div className="weekly-goal-footer">

                      <p>
                        {rewardCompleted
                          ? '🎉 Congratulations! You completed your 7-day streak.'
                          : `You need ${daysUntilReward} more consecutive active days to reach your next reward.`}
                      </p>

                      <div className="weekly-reward">
                        <span>Next milestone</span>
                        <strong>+10 Points</strong>
                      </div>

                    </div>

                  </div>

                </div>
              )}

              <div className="profile-footer-note">
                <span>✦</span>
                Keep learning, keep sharing, and grow together!
              </div>

            </div>
          )}

          {/* HOME DASHBOARD */}
          {activeTab === 'Home' && (
            <>

              <div className="welcome">
                <div>
                  <p className="eyebrow">YOUR LEARNING COMMUNITY</p>
                  <h1>
                    Learn together. <span>Grow together.</span>
                  </h1>
                  <p className="welcome-text">
                    Ask questions, share knowledge, and understand concepts
                    better with fellow students and AI.
                  </p>
                </div>

                <div className="welcome-art">✦<span>?</span></div>
              </div>

              <div className="stats">

                <div className="stat-card">
                  <span>Questions asked</span>
                  <strong>
                    {loadingDashboard ? '...' : dashboardStats.totalDoubts}
                  </strong>
                  <small>Total questions from students</small>
                </div>

                <div className="stat-card">
                  <span>Doubts with answers</span>
                  <strong>
                    {loadingDashboard ? '...' : dashboardStats.solvedDoubts}
                  </strong>
                  <small>Questions that received answers</small>
                </div>

                <div className="stat-card">
                  <span>Active students</span>
                  <strong>
                    {loadingDashboard ? '...' : dashboardStats.activeStudents}
                  </strong>
                  <small>Students who have participated</small>
                </div>

                <div className="stat-card">
                  <span>Your contributions</span>
                  <strong>
                    {loadingDashboard ? '...' : dashboardStats.myContributions}
                  </strong>
                  <small>Your doubts and answers</small>
                </div>

              </div>

              <div className="section-heading">
                <div>
                  <h2>Explore doubts</h2>
                  <p>Discover questions and help other students learn.</p>
                </div>

                <button
                  className="primary-btn"
                  onClick={() => setActiveTab('Ask a Doubt')}
                >
                  ＋ Ask a doubt
                </button>
              </div>

              <div className="filters">
                {['All subjects', 'Mathematics', 'Computer Science', 'Artificial Intelligence'].map((item, i) => (
                  <button
                    key={item}
                    className={i === 0 ? 'filter active-filter' : 'filter'}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="doubt-list">

                {loadingDashboard && (
                  <p>Loading recent doubts...</p>
                )}

                {!loadingDashboard && displayedDoubts.map((doubt, i) => (
                  <article className="doubt-card" key={doubt.id}>

                    <div className={`subject-icon ${['purple', 'blue', 'green'][i % 3]}`}>
                      {['∑', '⌘', '✧'][i % 3]}
                    </div>

                    <div className="doubt-info">
                      <span className="subject">{doubt.subject}</span>

                      <h3>{doubt.title}</h3>

                      <p>
                        Asked by {doubt.user_id === user.id ? fullName : 'Student'}
                        {' · '}
                        {doubt.created_at
                          ? new Date(doubt.created_at).toLocaleDateString()
                          : 'Recently'}
                      </p>

                      <span className="tag">
                        {doubt.topic || doubt.subject}
                      </span>
                    </div>

                    <div className="answer-count">
                      <strong>{getAnswerCount(doubt.id)}</strong>
                      <span>Answers</span>
                    </div>

                    <button
                      className="view-btn"
                      onClick={() => {
                        setAnswerDiscussionDoubtId(doubt.id)
                        setActiveTab('Explore Doubts')
                      }}
                    >
                      View doubt →
                    </button>

                  </article>
                ))}

                {!loadingDashboard && filteredDoubts.length === 0 && (
                  <p>
                    {recentDoubts.length === 0
                      ? 'No doubts have been posted yet. Be the first to ask a doubt!'
                      : 'No matching doubts found.'}
                  </p>
                )}

              </div>

              <div className="bottom-banner">
                <div>
                  <span>✦ AI POWERED LEARNING</span>
                  <h2>Stuck on a concept?</h2>
                  <p>
                    Get an AI explanation and compare it with student answers.
                  </p>
                </div>

                <button onClick={() => setActiveTab('AI Learning Assistant')}>
                  Explore AI Assistant →
                </button>
              </div>

            </>
          )}

          {/* Upcoming sections */}
          {![
            'Home',
            'Explore Doubts',
            'Ask a Doubt',
            'My Profile',
            'My Progress',
            'AI Learning Assistant',
            'Leaderboard',
            'My Answers',
            'Bookmarks',
          ].includes(activeTab) && (
            <div>
              <h2>{activeTab}</h2>
              <p>This section will be developed in the upcoming steps.</p>

              <button
                className="primary-btn"
                onClick={() => setActiveTab('Home')}
              >
                Back to Home
              </button>
            </div>
          )}

        </section>
      </main>
    </div>
  )
}

export default App

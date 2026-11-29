
import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { askAI } from '../ai'
import { awardPoints } from '../points'
import StarRating from './StarRating'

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
    color: '#172554',
    marginBottom: '8px',
  },
  subtitle: {
    color: '#64748b',
    fontSize: '14px',
    marginBottom: '28px',
  },
  card: {
    background: '#fff',
    border: '1px solid #e5eaf3',
    borderRadius: '14px',
    padding: '22px',
    marginBottom: '16px',
    boxShadow: '0 4px 15px rgba(15,23,42,.04)',
  },
  primaryButton: {
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    borderRadius: '9px',
    padding: '12px 22px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  secondaryButton: {
    background: '#eff6ff',
    color: '#2563eb',
    border: '1px solid #bfdbfe',
    borderRadius: '9px',
    padding: '10px 16px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  dangerButton: {
    background: '#fef2f2',
    color: '#dc2626',
    border: '1px solid #fecaca',
    borderRadius: '9px',
    padding: '10px 16px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  input: {
    width: '100%',
    padding: '13px',
    border: '1px solid #cbd5e1',
    borderRadius: '9px',
    fontSize: '14px',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
  },
  textarea: {
    width: '100%',
    minHeight: '150px',
    padding: '16px',
    border: '1px solid #cbd5e1',
    borderRadius: '10px',
    fontSize: '14px',
    fontFamily: 'inherit',
    lineHeight: '1.6',
    resize: 'vertical',
    boxSizing: 'border-box',
    background: '#fff',
  },
}

function ExploreDoubts({
  notificationDoubtId,
  onNotificationDoubtOpened,
  answerDiscussionDoubtId,
  onAnswerDiscussionOpened,
}) {
  const [doubts, setDoubts] = useState([])
  const [selectedDoubt, setSelectedDoubt] = useState(null)
  const [answers, setAnswers] = useState([])
  const [answerText, setAnswerText] = useState('')

  // Doubt follow-ups
  const [followups, setFollowups] = useState([])
  const [followupText, setFollowupText] = useState('')
  const [followupsLoading, setFollowupsLoading] = useState(false)
  const [followupSubmitting, setFollowupSubmitting] = useState(false)
  const [followupMessage, setFollowupMessage] = useState('')
  const [followupError, setFollowupError] = useState('')

  const [loading, setLoading] = useState(true)
  const [answersLoading, setAnswersLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [currentUserId, setCurrentUserId] = useState(null)

  // Bookmarks
  const [savedDoubtIds, setSavedDoubtIds] = useState([])
  const [bookmarkLoading, setBookmarkLoading] = useState({})
  const [bookmarkError, setBookmarkError] = useState('')

  // Ratings
  const [ratings, setRatings] = useState({})
  const [ratingDrafts, setRatingDrafts] = useState({})
  const [ratingLoading, setRatingLoading] = useState({})
  const [ratingMessages, setRatingMessages] = useState({})

  // Helpful marks
  const [helpfulMarks, setHelpfulMarks] = useState({})
  const [helpfulLoading, setHelpfulLoading] = useState({})

  // Best answer
  const [bestAnswerLoading, setBestAnswerLoading] = useState(false)

  // AI explanation
  const [aiAnswer, setAiAnswer] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')

  // AI comparison
  const [comparison, setComparison] = useState('')
  const [comparisonLoading, setComparisonLoading] = useState(false)
  const [comparisonError, setComparisonError] = useState('')

  // Edit doubt
  const [editingDoubt, setEditingDoubt] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editSubject, setEditSubject] = useState('')
  const [editTopic, setEditTopic] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [deletingDoubt, setDeletingDoubt] = useState(false)

  // Get logged-in user
  useEffect(() => {
    const getCurrentUser = async () => {
      try {
        const { data, error } = await supabase.auth.getUser()

        if (error) throw error

        setCurrentUserId(data.user?.id || null)
      } catch (err) {
        console.error('Unable to get current user:', err)
        setCurrentUserId(null)
      }
    }

    getCurrentUser()
  }, [])

  // Fetch bookmarks belonging to the logged-in user
  const fetchBookmarks = async (userId) => {
    if (!userId) {
      setSavedDoubtIds([])
      return
    }

    try {
      const { data, error } = await supabase
        .from('bookmarks')
        .select('doubt_id')
        .eq('user_id', userId)

      if (error) throw error

      setSavedDoubtIds(
        (data || []).map(bookmark => bookmark.doubt_id)
      )
    } catch (err) {
      console.error('Error fetching bookmarks:', err)
      setBookmarkError(
        err.message || 'Unable to load your bookmarks.'
      )
    }
  }

  // Load bookmarks after getting the logged-in user
  useEffect(() => {
    if (currentUserId) {
      fetchBookmarks(currentUserId)
    } else {
      setSavedDoubtIds([])
    }
  }, [currentUserId])

  // Save or remove a bookmark
  const toggleBookmark = async (doubt, event) => {
    if (event) {
      event.stopPropagation()
    }

    if (!currentUserId) {
      setBookmarkError('Please log in to save doubts.')
      return
    }

    if (bookmarkLoading[doubt.id]) return

    setBookmarkLoading(prev => ({
      ...prev,
      [doubt.id]: true,
    }))

    setBookmarkError('')

    const alreadySaved = savedDoubtIds.includes(doubt.id)

    try {
      if (alreadySaved) {
        const { error } = await supabase
          .from('bookmarks')
          .delete()
          .eq('user_id', currentUserId)
          .eq('doubt_id', doubt.id)

        if (error) throw error

        setSavedDoubtIds(prev =>
          prev.filter(id => id !== doubt.id)
        )
      } else {
        const { error } = await supabase
          .from('bookmarks')
          .insert({
            user_id: currentUserId,
            doubt_id: doubt.id,
          })

        if (error) {
          // Handle an existing bookmark without creating a duplicate.
          if (error.code === '23505') {
            await fetchBookmarks(currentUserId)
          } else {
            throw error
          }
        } else {
          setSavedDoubtIds(prev =>
            prev.includes(doubt.id)
              ? prev
              : [...prev, doubt.id]
          )
        }
      }
    } catch (err) {
      console.error('Error updating bookmark:', err)

      setBookmarkError(
        err.message || 'Unable to update bookmark. Please try again.'
      )
    } finally {
      setBookmarkLoading(prev => ({
        ...prev,
        [doubt.id]: false,
      }))
    }
  }

  // Fetch doubts
  const fetchDoubts = async () => {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('doubts')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error

      setDoubts(data || [])
    } catch (err) {
      console.error('Error fetching doubts:', err)

      setError(
        err.message || 'Unable to load doubts. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Fetch doubts automatically when the page opens
  useEffect(() => {
    fetchDoubts()
  }, [])

  // Clear AI comparison
  const clearComparison = () => {
    setComparison('')
    setComparisonError('')
    setComparisonLoading(false)
  }

  // Send activity notification to the doubt owner
  // Notification failures do not interrupt the main activity
  const sendActivityNotification = async ({
    doubt,
    type,
    message,
    actorId,
  }) => {
    if (!doubt || !actorId) return

    // Do not notify users about their own activity
    if (doubt.user_id === actorId) return

    try {
      const { error } = await supabase.rpc('create_notification', {
        p_recipient_id: doubt.user_id,
        p_doubt_id: doubt.id,
        p_type: type,
        p_message: message,
      })

      if (error) {
        console.error(
          'Notification could not be created:',
          error.message
        )
      }
    } catch (err) {
      console.error('Notification error:', err.message)
    }
  }

  // Fetch follow-ups for the selected doubt
  const fetchFollowups = async (doubtId) => {
    if (!doubtId) return

    setFollowupsLoading(true)
    setFollowupError('')

    try {
      const { data, error } = await supabase
        .from('doubt_followups')
        .select('*')
        .eq('doubt_id', doubtId)
        .order('created_at', { ascending: true })

      if (error) throw error

      setFollowups(data || [])
    } catch (err) {
      console.error('Error fetching follow-ups:', err)

      setFollowupError(
        err.message || 'Unable to load follow-ups.'
      )
    } finally {
      setFollowupsLoading(false)
    }
  }

  // Submit a follow-up question or clarification
  // Follow-ups do not create notifications
  const submitFollowup = async (e) => {
    e.preventDefault()

    if (!selectedDoubt) return

    if (!followupText.trim()) {
      setFollowupError('Please write your follow-up before submitting.')
      return
    }

    if (!currentUserId) {
      setFollowupError('Please log in to post a follow-up.')
      return
    }

    setFollowupSubmitting(true)
    setFollowupError('')
    setFollowupMessage('')

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please log in first.')

      const studentName =
        user.user_metadata?.full_name ||
        user.email ||
        'Student'

      const { error } = await supabase
        .from('doubt_followups')
        .insert([{
          doubt_id: selectedDoubt.id,
          user_id: user.id,
          student_name: studentName,
          content: followupText.trim(),
        }])

      if (error) throw error

      setFollowupText('')

      await fetchFollowups(selectedDoubt.id)

      setFollowupMessage(
        selectedDoubt.user_id === user.id
          ? 'Your clarification has been posted successfully!'
          : 'Your follow-up question has been posted successfully!'
      )
    } catch (err) {
      console.error('Error submitting follow-up:', err)

      setFollowupError(
        err.message || 'Unable to submit your follow-up.'
      )
    } finally {
      setFollowupSubmitting(false)
    }
  }

  // Fetch ratings
  const fetchRatings = async (answerList) => {
    if (!answerList?.length) {
      setRatings({})
      setRatingDrafts({})
      return
    }

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError

      const loggedInUserId = userData?.user?.id || currentUserId
      const answerIds = answerList.map(answer => answer.id)

      const { data, error } = await supabase
        .from('answer_ratings')
        .select('*')
        .in('answer_id', answerIds)

      if (error) throw error

      const ratingsByAnswer = {}
      const draftsByAnswer = {}

      answerList.forEach(answer => {
        const answerRatings = (data || []).filter(
          rating => rating.answer_id === answer.id
        )

        const total = answerRatings.reduce(
          (sum, rating) => sum + rating.rating,
          0
        )

        const myRating = answerRatings.find(
          rating => rating.user_id === loggedInUserId
        ) || null

        ratingsByAnswer[answer.id] = {
          average: answerRatings.length
            ? total / answerRatings.length
            : 0,
          count: answerRatings.length,
          myRating,
        }

        draftsByAnswer[answer.id] = {
          rating: myRating?.rating || 0,
          clarity: myRating?.clarity || 0,
          accuracy: myRating?.accuracy || 0,
          feedback: myRating?.feedback || '',
        }
      })

      setRatings(ratingsByAnswer)
      setRatingDrafts(draftsByAnswer)
    } catch (err) {
      console.error('Unable to fetch ratings:', err)
    }
  }

  // Fetch helpful marks
  const fetchHelpfulMarks = async (answerList) => {
    if (!answerList?.length) {
      setHelpfulMarks({})
      return
    }

    try {
      const answerIds = answerList.map(answer => answer.id)

      const { data, error } = await supabase
        .from('answer_helpful_marks')
        .select('answer_id, user_id')
        .in('answer_id', answerIds)

      if (error) throw error

      const result = {}

      answerList.forEach(answer => {
        const marks = (data || []).filter(
          mark => mark.answer_id === answer.id
        )

        result[answer.id] = {
          count: marks.length,
          markedByMe: marks.some(
            mark => mark.user_id === currentUserId
          ),
        }
      })

      setHelpfulMarks(result)
    } catch (err) {
      console.error('Unable to fetch helpful marks:', err)
    }
  }

  // Open a doubt
  const openDoubt = async (doubt) => {
    setSelectedDoubt(doubt)
    setAnswers([])
    setAnswerText('')
    setMessage('')
    setError('')
    setAiAnswer('')
    setAiError('')
    clearComparison()
    setEditingDoubt(false)
    setAnswersLoading(true)
    setRatings({})
    setRatingDrafts({})
    setRatingMessages({})
    setHelpfulMarks({})

    // Reset follow-up state
    setFollowups([])
    setFollowupText('')
    setFollowupMessage('')
    setFollowupError('')

    try {
      // Load answers
      const { data, error } = await supabase
        .from('answers')
        .select('*')
        .eq('doubt_id', doubt.id)
        .order('created_at', { ascending: true })

      if (error) throw error

      const answerList = data || []
      setAnswers(answerList)

      // Load ratings and helpful marks without blocking the page
      await Promise.all([
        fetchRatings(answerList),
        fetchHelpfulMarks(answerList),
      ])
    } catch (err) {
      console.error('Error opening doubt:', err)

      setError(
        err.message || 'Unable to load answers. Please try again.'
      )
    } finally {
      setAnswersLoading(false)
    }

    // Load follow-ups separately
    await fetchFollowups(doubt.id)
  }

  // Automatically open a doubt when a notification is clicked
  useEffect(() => {
    if (!notificationDoubtId || doubts.length === 0) return

    const doubtToOpen = doubts.find(
      doubt => doubt.id === notificationDoubtId
    )

    if (!doubtToOpen) return

    const openFromNotification = async () => {
      await openDoubt(doubtToOpen)

      if (onNotificationDoubtOpened) {
        onNotificationDoubtOpened()
      }
    }

    openFromNotification()
  }, [notificationDoubtId, doubts])

  // Automatically open a doubt when requested from My Answers
  useEffect(() => {
    if (!answerDiscussionDoubtId || doubts.length === 0) return

    const doubtToOpen = doubts.find(
      doubt => doubt.id === answerDiscussionDoubtId
    )

    if (!doubtToOpen) return

    const openFromMyAnswers = async () => {
      await openDoubt(doubtToOpen)

      if (onAnswerDiscussionOpened) {
        onAnswerDiscussionOpened()
      }
    }

    openFromMyAnswers()
  }, [answerDiscussionDoubtId, doubts])

  // Update rating draft
  const updateRatingDraft = (answerId, field, value) => {
    setRatingDrafts(prev => ({
      ...prev,
      [answerId]: {
        ...(prev[answerId] || {
          rating: 0,
          clarity: 0,
          accuracy: 0,
          feedback: '',
        }),
        [field]: value,
      },
    }))

    setRatingMessages(prev => ({
      ...prev,
      [answerId]: '',
    }))
  }

  // Submit rating
  const submitRating = async (answer) => {
    const draft = ratingDrafts[answer.id]

    if (!draft?.rating || !draft?.clarity || !draft?.accuracy) {
      setRatingMessages(prev => ({
        ...prev,
        [answer.id]: 'Please select all three ratings before submitting.',
      }))
      return
    }

    if (answer.user_id === currentUserId) {
      setRatingMessages(prev => ({
        ...prev,
        [answer.id]: 'You cannot rate your own answer.',
      }))
      return
    }

    setRatingLoading(prev => ({ ...prev, [answer.id]: true }))

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError

      const user = userData.user

      if (!user) throw new Error('Please log in first.')

      const { error } = await supabase
        .from('answer_ratings')
        .upsert(
          {
            answer_id: answer.id,
            user_id: user.id,
            rating: draft.rating,
            clarity: draft.clarity,
            accuracy: draft.accuracy,
            feedback: draft.feedback.trim() || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'answer_id,user_id' }
        )

      if (error) throw error

      await fetchRatings(answers)

      setRatingMessages(prev => ({
        ...prev,
        [answer.id]: 'Your rating has been saved successfully!',
      }))
    } catch (err) {
      console.error('Error saving rating:', err)

      setRatingMessages(prev => ({
        ...prev,
        [answer.id]: err.message || 'Unable to save rating.',
      }))
    } finally {
      setRatingLoading(prev => ({ ...prev, [answer.id]: false }))
    }
  }

  // Mark or unmark an answer as helpful
  const toggleHelpful = async (answer) => {
    if (!currentUserId) {
      setError('Please log in to mark an answer helpful.')
      return
    }

    if (answer.user_id === currentUserId) {
      setError('You cannot mark your own answer as helpful.')
      return
    }

    setHelpfulLoading(prev => ({ ...prev, [answer.id]: true }))
    setError('')
    setMessage('')

    try {
      const existing = helpfulMarks[answer.id]?.markedByMe

      if (existing) {
        const { error } = await supabase
          .from('answer_helpful_marks')
          .delete()
          .eq('answer_id', answer.id)
          .eq('user_id', currentUserId)

        if (error) throw error

        setMessage('Your helpful mark has been removed.')
      } else {
        const { error } = await supabase
          .from('answer_helpful_marks')
          .insert({
            answer_id: answer.id,
            user_id: currentUserId,
          })

        if (error) throw error

        setMessage('You marked this answer as helpful!')
      }

      await fetchHelpfulMarks(answers)
    } catch (err) {
      console.error('Error updating helpful mark:', err)
      setError(err.message || 'Unable to update helpful mark.')
    } finally {
      setHelpfulLoading(prev => ({ ...prev, [answer.id]: false }))
    }
  }

  // Select best answer
  const selectBestAnswer = async (answer) => {
    if (!selectedDoubt || selectedDoubt.user_id !== currentUserId) {
      setError('Only the person who posted the doubt can select the best answer.')
      return
    }

    if (answer.user_id === currentUserId) {
      setError('You cannot select your own answer as the best answer.')
      return
    }

    if (answer.is_best_answer) {
      setMessage('This answer is already selected as the best answer.')
      return
    }

    const confirmed = window.confirm(
      'Select this as the best answer? The previous best answer, if any, will be replaced.'
    )

    if (!confirmed) return

    setBestAnswerLoading(true)
    setError('')
    setMessage('')

    try {
      const { error } = await supabase.rpc('set_best_answer', {
        p_answer_id: answer.id,
      })

      if (error) throw error

      const { data, error: fetchError } = await supabase
        .from('answers')
        .select('*')
        .eq('doubt_id', selectedDoubt.id)
        .order('created_at', { ascending: true })

      if (fetchError) throw fetchError

      setAnswers(data || [])
      await fetchRatings(data || [])
      await fetchHelpfulMarks(data || [])

      setMessage('Best answer selected successfully! The student earned 15 points.')
    } catch (err) {
      console.error('Error selecting best answer:', err)
      setError(err.message || 'Unable to select best answer.')
    } finally {
      setBestAnswerLoading(false)
    }
  }

  // Generate AI explanation
  const generateAIAnswer = async () => {
    if (!selectedDoubt) return

    setAiLoading(true)
    setAiError('')
    setAiAnswer('')
    clearComparison()

    const prompt = `
You are a helpful academic tutor on an educational platform.

Explain the following student's doubt in simple, beginner-friendly language.

Subject: ${selectedDoubt.subject}
Topic: ${selectedDoubt.topic || 'Not specified'}
Question: ${selectedDoubt.title}

Description:
${selectedDoubt.description}

Please:
1. Explain the main concept clearly.
2. Give a step-by-step solution where applicable.
3. Include a simple example if useful.
4. Use easy language suitable for a student.
5. If the question is unclear, mention what needs clarification.
6. Do not invent facts.
`

    try {
      const result = await askAI(prompt)
      setAiAnswer(result)
    } catch (err) {
      console.error('AI explanation error:', err)
      setAiError(err.message || 'Unable to generate an AI explanation.')
    } finally {
      setAiLoading(false)
    }
  }

  // Compare AI explanation with student answers
  const compareAnswers = async () => {
    if (!aiAnswer || answers.length === 0) return

    setComparisonLoading(true)
    setComparisonError('')
    setComparison('')

    const studentAnswers = answers
      .map((answer, index) =>
        `Student Answer ${index + 1}:\n${answer.content}`
      )
      .join('\n\n')

    const prompt = `
You are an academic answer evaluator.

Compare the AI explanation with the student answers.

Question: ${selectedDoubt.title}
Subject: ${selectedDoubt.subject}

AI Explanation:
${aiAnswer}

Student Answers:
${studentAnswers}

Prepare a report with:
1. SIMILARITIES
2. DIFFERENCES
3. MISSING POINTS
4. POSSIBLE MISTAKES
5. CLARITY AND COMPLETENESS
6. WHAT TO LEARN

Use simple beginner-friendly language.
Be fair to both answers. Do not automatically assume AI is correct.
`

    try {
      const result = await askAI(prompt)
      setComparison(result)
    } catch (err) {
      console.error('AI comparison error:', err)
      setComparisonError(err.message || 'Unable to compare answers.')
    } finally {
      setComparisonLoading(false)
    }
  }

  // Start editing
  const startEditing = () => {
    setEditTitle(selectedDoubt.title || '')
    setEditDescription(selectedDoubt.description || '')
    setEditSubject(selectedDoubt.subject || '')
    setEditTopic(selectedDoubt.topic || '')
    setEditingDoubt(true)
    setMessage('')
    setError('')
  }

  // Save edited doubt
  const saveEditedDoubt = async (e) => {
    e.preventDefault()

    if (!editTitle.trim() || !editDescription.trim() || !editSubject.trim()) {
      setError('Please fill in the title, description and subject.')
      return
    }

    setSavingEdit(true)
    setError('')
    setMessage('')

    try {
      const { data, error } = await supabase
        .from('doubts')
        .update({
          title: editTitle.trim(),
          description: editDescription.trim(),
          subject: editSubject.trim(),
          topic: editTopic.trim() || null,
        })
        .eq('id', selectedDoubt.id)
        .eq('user_id', currentUserId)
        .select()
        .single()

      if (error) throw error

      setSelectedDoubt(data)
      setDoubts(prev =>
        prev.map(doubt => doubt.id === data.id ? data : doubt)
      )

      setAiAnswer('')
      setAiError('')
      clearComparison()
      setEditingDoubt(false)
      setMessage('Your doubt has been updated successfully!')
    } catch (err) {
      console.error('Error updating doubt:', err)
      setError(err.message || 'Unable to update doubt.')
    } finally {
      setSavingEdit(false)
    }
  }

  // Delete doubt
  const deleteDoubt = async (doubt) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this doubt? This action cannot be undone.'
    )

    if (!confirmed) return

    setDeletingDoubt(true)
    setError('')
    setMessage('')

    try {
      const { error } = await supabase
        .from('doubts')
        .delete()
        .eq('id', doubt.id)
        .eq('user_id', currentUserId)

      if (error) throw error

      setDoubts(prev => prev.filter(item => item.id !== doubt.id))

      // Remove the deleted doubt from local bookmark state.
      setSavedDoubtIds(prev =>
        prev.filter(id => id !== doubt.id)
      )

      if (selectedDoubt?.id === doubt.id) {
        setSelectedDoubt(null)
        setAnswers([])
        setAiAnswer('')
        setAiError('')
        clearComparison()
        setEditingDoubt(false)
        setRatings({})
        setRatingDrafts({})
        setHelpfulMarks({})
        setFollowups([])
        setFollowupText('')
        setFollowupMessage('')
        setFollowupError('')
      }

      setMessage('Your doubt has been deleted successfully!')
    } catch (err) {
      console.error('Error deleting doubt:', err)
      setError(err.message || 'Unable to delete doubt.')
    } finally {
      setDeletingDoubt(false)
    }
  }

  // Submit student answer and award 5 points
  const submitAnswer = async (e) => {
    e.preventDefault()

    if (!answerText.trim()) {
      setError('Please write an answer before submitting.')
      return
    }

    if (!selectedDoubt) return

    if (!currentUserId) {
      setError('Please log in to submit an answer.')
      return
    }

    setSubmitting(true)
    setMessage('')
    setError('')

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please log in first.')

      const studentName =
        user.user_metadata?.full_name ||
        user.email ||
        'Student'

      const { data: newAnswer, error } = await supabase
        .from('answers')
        .insert([{
          doubt_id: selectedDoubt.id,
          user_id: user.id,
          content: answerText.trim(),
          student_name: studentName,
        }])
        .select('id')
        .single()

      if (error) throw error

      // Notify the doubt owner. Notification errors do not undo the answer.
      await sendActivityNotification({
        doubt: selectedDoubt,
        type: 'answer',
        message: `${studentName} answered your doubt: "${selectedDoubt.title}"`,
        actorId: user.id,
      })

      // Award points separately so a points error does not hide a saved answer.
      let pointsAwarded = 0

      try {
        pointsAwarded = await awardPoints(
          'answer_submitted',
          newAnswer.id
        )
      } catch (pointsError) {
        console.error('Unable to award answer points:', pointsError)
      }

      // Refresh the answer list
      const { data, error: fetchError } = await supabase
        .from('answers')
        .select('*')
        .eq('doubt_id', selectedDoubt.id)
        .order('created_at', { ascending: true })

      if (fetchError) throw fetchError

      const answerList = data || []
      setAnswers(answerList)

      await Promise.all([
        fetchRatings(answerList),
        fetchHelpfulMarks(answerList),
      ])

      setAnswerText('')
      clearComparison()

      setMessage(
        pointsAwarded > 0
          ? 'Your answer has been submitted successfully! You earned 5 points!'
          : 'Your answer has been submitted successfully!'
      )
    } catch (err) {
      console.error('Error submitting answer:', err)
      setError(err.message || 'Unable to submit your answer. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div style={styles.page}>
        <p style={{ color: '#64748b' }}>Loading doubts...</p>
      </div>
    )
  }

  if (error && !selectedDoubt && doubts.length === 0) {
    return (
      <div style={styles.page}>
        <h2 style={styles.heading}>Explore Doubts</h2>
        <p role="alert" style={{ color: '#dc2626' }}>
          Error: {error}
        </p>
        <button style={styles.primaryButton} onClick={fetchDoubts}>
          Try Again
        </button>
      </div>
    )
  }

  return (
    <div style={styles.page}>
      {selectedDoubt ? (
        <>
          <button
            style={{ ...styles.secondaryButton, marginBottom: '22px' }}
            onClick={() => {
              setSelectedDoubt(null)
              setAnswers([])
              setAiAnswer('')
              setAiError('')
              clearComparison()
              setMessage('')
              setError('')
              setEditingDoubt(false)
              setRatings({})
              setRatingDrafts({})
              setHelpfulMarks({})
              setFollowups([])
              setFollowupText('')
              setFollowupMessage('')
              setFollowupError('')
            }}
          >
            ← Back to Explore Doubts
          </button>

          <div style={styles.card}>
            {editingDoubt ? (
              <form onSubmit={saveEditedDoubt}>
                <h2 style={{ color: '#172554', marginTop: 0 }}>
                  Edit Your Doubt
                </h2>

                <label>Title</label>
                <input
                  style={{ ...styles.input, margin: '8px 0 18px' }}
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  required
                />

                <label>Subject</label>
                <input
                  style={{ ...styles.input, margin: '8px 0 18px' }}
                  value={editSubject}
                  onChange={e => setEditSubject(e.target.value)}
                  required
                />

                <label>Topic</label>
                <input
                  style={{ ...styles.input, margin: '8px 0 18px' }}
                  value={editTopic}
                  onChange={e => setEditTopic(e.target.value)}
                />

                <label>Description</label>
                <textarea
                  style={{ ...styles.textarea, marginTop: '8px' }}
                  value={editDescription}
                  onChange={e => setEditDescription(e.target.value)}
                  required
                />

                <div style={{
                  display: 'flex',
                  gap: '10px',
                  justifyContent: 'flex-end',
                  marginTop: '18px',
                }}>
                  <button
                    type="button"
                    style={styles.secondaryButton}
                    onClick={() => {
                      setEditingDoubt(false)
                      setError('')
                    }}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    style={styles.primaryButton}
                    disabled={savingEdit}
                  >
                    {savingEdit ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <span style={{
                  display: 'inline-block',
                  background: '#eff6ff',
                  color: '#2563eb',
                  padding: '6px 12px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: '600',
                  marginBottom: '14px',
                }}>
                  {selectedDoubt.subject}
                </span>

                <h2 style={{
                  color: '#172554',
                  fontSize: '23px',
                  margin: '0 0 12px',
                }}>
                  {selectedDoubt.title}
                </h2>

                <p style={{ color: '#64748b', fontSize: '13px' }}>
                  {selectedDoubt.topic || 'General topic'} ·{' '}
                  {new Date(selectedDoubt.created_at).toLocaleDateString()}
                </p>

                <div style={{
                  background: '#f8fafc',
                  padding: '18px',
                  borderRadius: '10px',
                  marginTop: '18px',
                  color: '#334155',
                  lineHeight: '1.7',
                  fontSize: '14px',
                  whiteSpace: 'pre-wrap',
                }}>
                  {selectedDoubt.description}
                </div>

                {/* Bookmark button on the individual doubt page */}
                <div style={{ marginTop: '18px' }}>
                  <button
                    type="button"
                    style={{
                      ...styles.secondaryButton,
                      background: savedDoubtIds.includes(selectedDoubt.id)
                        ? '#fef3c7'
                        : '#eff6ff',
                      color: savedDoubtIds.includes(selectedDoubt.id)
                        ? '#92400e'
                        : '#2563eb',
                      borderColor: savedDoubtIds.includes(selectedDoubt.id)
                        ? '#fcd34d'
                        : '#bfdbfe',
                    }}
                    onClick={() => toggleBookmark(selectedDoubt)}
                    disabled={
                      !currentUserId ||
                      !!bookmarkLoading[selectedDoubt.id]
                    }
                  >
                    {bookmarkLoading[selectedDoubt.id]
                      ? 'Updating...'
                      : savedDoubtIds.includes(selectedDoubt.id)
                        ? '★ Remove Bookmark'
                        : '☆ Save Bookmark'}
                  </button>

                  {!currentUserId && (
                    <p style={{
                      color: '#dc2626',
                      fontSize: '12px',
                      marginTop: '7px',
                    }}>
                      Please log in to save this doubt.
                    </p>
                  )}

                  {bookmarkError && (
                    <p role="alert" style={{
                      color: '#dc2626',
                      fontSize: '12px',
                      marginTop: '8px',
                    }}>
                      {bookmarkError}
                    </p>
                  )}
                </div>

                {/* AI explanation */}
                <div style={{
                  marginTop: '20px',
                  padding: '18px',
                  background: 'linear-gradient(110deg,#eff6ff,#f8fbff)',
                  border: '1px solid #bfdbfe',
                  borderRadius: '12px',
                }}>
                  <strong style={{ color: '#1e40af', fontSize: '15px' }}>
                    ✦ Need help understanding this doubt?
                  </strong>

                  <p style={{
                    color: '#64748b',
                    fontSize: '13px',
                    lineHeight: '1.6',
                  }}>
                    Get an independent, step-by-step explanation from your AI tutor.
                  </p>

                  <button
                    type="button"
                    onClick={generateAIAnswer}
                    disabled={aiLoading}
                    style={styles.primaryButton}
                  >
                    {aiLoading ? 'Generating explanation...' : '✦ Explain with AI'}
                  </button>
                </div>

                {aiLoading && (
                  <p style={{ color: '#1d4ed8', marginTop: '15px' }}>
                    Your AI tutor is preparing an explanation. Please wait...
                  </p>
                )}

                {aiError && (
                  <p role="alert" style={{ color: '#dc2626' }}>
                    {aiError}
                  </p>
                )}

                {aiAnswer && (
                  <div style={{
                    marginTop: '20px',
                    background: '#fff',
                    border: '1px solid #bfdbfe',
                    borderRadius: '13px',
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      padding: '17px 20px',
                      background: '#eff6ff',
                      borderBottom: '1px solid #dbeafe',
                    }}>
                      <strong style={{ color: '#172554' }}>
                        ✦ AI Generated Explanation
                      </strong>
                      <p style={{ color: '#64748b', fontSize: '11px' }}>
                        Powered by Gemini AI
                      </p>
                    </div>

                    <div style={{
                      padding: '22px',
                      color: '#334155',
                      fontSize: '14px',
                      lineHeight: '1.9',
                      whiteSpace: 'pre-wrap',
                      overflowWrap: 'anywhere',
                    }}>
                      {aiAnswer}
                    </div>

                    <div style={{ padding: '13px 20px' }}>
                      <span style={{ color: '#64748b', fontSize: '11px' }}>
                        AI-generated content may need verification.
                      </span>
                      <button
                        type="button"
                        style={{
                          ...styles.secondaryButton,
                          marginLeft: '12px',
                        }}
                        onClick={generateAIAnswer}
                        disabled={aiLoading}
                      >
                        Generate Again
                      </button>
                    </div>
                  </div>
                )}

                {selectedDoubt.user_id === currentUserId && (
                  <div style={{
                    display: 'flex',
                    gap: '10px',
                    marginTop: '20px',
                    flexWrap: 'wrap',
                  }}>
                    <button
                      style={styles.secondaryButton}
                      onClick={startEditing}
                    >
                      ✎ Edit Doubt
                    </button>

                    <button
                      style={styles.dangerButton}
                      onClick={() => deleteDoubt(selectedDoubt)}
                      disabled={deletingDoubt}
                    >
                      {deletingDoubt ? 'Deleting...' : 'Delete Doubt'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {message && (
            <p role="status" style={{
              color: '#15803d',
              background: '#f0fdf4',
              padding: '12px',
              borderRadius: '8px',
              fontSize: '13px',
            }}>
              ✓ {message}
            </p>
          )}

          {error && (
            <p role="alert" style={{
              color: '#dc2626',
              background: '#fef2f2',
              padding: '12px',
              borderRadius: '8px',
              fontSize: '13px',
            }}>
              {error}
            </p>
          )}

          {/* Doubt follow-up discussion */}
          <div style={{ ...styles.card, marginTop: '24px' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}>
              <div>
                <h2 style={{
                  color: '#172554',
                  fontSize: '21px',
                  margin: '0 0 6px',
                }}>
                  Follow-up Questions & Clarifications
                </h2>

                <p style={{
                  color: '#64748b',
                  fontSize: '13px',
                  margin: 0,
                }}>
                  Continue the discussion and help everyone understand this doubt.
                </p>
              </div>

              <span style={{
                background: '#eff6ff',
                color: '#2563eb',
                borderRadius: '20px',
                padding: '6px 12px',
                fontSize: '13px',
                fontWeight: '700',
              }}>
                {followups.length} follow-ups
              </span>
            </div>

            <div style={{
              marginTop: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '13px',
            }}>
              {followupsLoading ? (
                <p style={{ color: '#64748b', fontSize: '14px' }}>
                  Loading follow-ups...
                </p>
              ) : followupError && followups.length === 0 ? (
                <div style={{
                  padding: '15px',
                  background: '#fef2f2',
                  borderRadius: '9px',
                  color: '#dc2626',
                  fontSize: '13px',
                }}>
                  {followupError}
                </div>
              ) : followups.length === 0 ? (
                <div style={{
                  textAlign: 'center',
                  padding: '24px 15px',
                  background: '#f8fafc',
                  borderRadius: '11px',
                  border: '1px dashed #cbd5e1',
                }}>
                  <div style={{ fontSize: '28px' }}>💬</div>
                  <h3 style={{
                    color: '#334155',
                    fontSize: '15px',
                    margin: '10px 0 5px',
                  }}>
                    No follow-ups yet
                  </h3>
                  <p style={{
                    color: '#64748b',
                    fontSize: '13px',
                    margin: 0,
                  }}>
                    Start a discussion or ask for clarification.
                  </p>
                </div>
              ) : (
                followups.map(followup => {
                  const isOwnerClarification =
                    followup.user_id === selectedDoubt.user_id

                  return (
                    <div
                      key={followup.id}
                      style={{
                        padding: '16px',
                        borderRadius: '11px',
                        background: isOwnerClarification
                          ? '#f0fdf4'
                          : '#f8fafc',
                        border: isOwnerClarification
                          ? '1px solid #bbf7d0'
                          : '1px solid #e2e8f0',
                      }}
                    >
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        flexWrap: 'wrap',
                        marginBottom: '10px',
                      }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '9px',
                        }}>
                          <div style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '50%',
                            background: isOwnerClarification
                              ? '#dcfce7'
                              : '#dbeafe',
                            color: isOwnerClarification
                              ? '#15803d'
                              : '#2563eb',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: '700',
                          }}>
                            {(followup.student_name || 'S')
                              .charAt(0).toUpperCase()}
                          </div>

                          <div>
                            <strong style={{
                              color: '#334155',
                              fontSize: '13px',
                            }}>
                              {followup.student_name || 'Student'}
                            </strong>

                            <p style={{
                              color: '#94a3b8',
                              fontSize: '11px',
                              margin: '3px 0 0',
                            }}>
                              {new Date(followup.created_at)
                                .toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <span style={{
                          background: isOwnerClarification
                            ? '#dcfce7'
                            : '#dbeafe',
                          color: isOwnerClarification
                            ? '#15803d'
                            : '#1d4ed8',
                          borderRadius: '20px',
                          padding: '5px 9px',
                          fontSize: '11px',
                          fontWeight: '700',
                        }}>
                          {isOwnerClarification
                            ? 'Doubt Owner · Clarification'
                            : 'Student · Follow-up'}
                        </span>
                      </div>

                      <p style={{
                        color: '#475569',
                        fontSize: '14px',
                        lineHeight: '1.7',
                        whiteSpace: 'pre-wrap',
                        overflowWrap: 'anywhere',
                        margin: 0,
                      }}>
                        {followup.content}
                      </p>
                    </div>
                  )
                })
              )}
            </div>

            {followupError && followups.length > 0 && (
              <p role="alert" style={{
                color: '#dc2626',
                background: '#fef2f2',
                padding: '11px',
                borderRadius: '8px',
                fontSize: '13px',
                marginTop: '15px',
              }}>
                {followupError}
              </p>
            )}

            {followupMessage && (
              <p role="status" style={{
                color: '#15803d',
                background: '#f0fdf4',
                padding: '11px',
                borderRadius: '8px',
                fontSize: '13px',
                marginTop: '15px',
              }}>
                ✓ {followupMessage}
              </p>
            )}

            <form onSubmit={submitFollowup} style={{ marginTop: '22px' }}>
              <label style={{
                display: 'block',
                color: '#334155',
                fontWeight: '600',
                fontSize: '14px',
                marginBottom: '9px',
              }}>
                {selectedDoubt.user_id === currentUserId
                  ? 'Add a clarification'
                  : 'Ask a follow-up question'}
              </label>

              <textarea
                style={{
                  ...styles.textarea,
                  minHeight: '105px',
                }}
                value={followupText}
                onChange={e => {
                  setFollowupText(e.target.value)
                  setFollowupError('')
                  setFollowupMessage('')
                }}
                placeholder={
                  selectedDoubt.user_id === currentUserId
                    ? 'Clarify your question or add more information...'
                    : 'Ask a related question or request more clarification...'
                }
                maxLength={3000}
                required
                disabled={!currentUserId || followupSubmitting}
              />

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
                marginTop: '12px',
              }}>
                <span style={{
                  color: '#94a3b8',
                  fontSize: '12px',
                }}>
                  {followupText.length}/3000 characters
                </span>

                <button
                  type="submit"
                  style={styles.primaryButton}
                  disabled={
                    !currentUserId ||
                    followupSubmitting ||
                    !followupText.trim()
                  }
                >
                  {followupSubmitting
                    ? 'Posting...'
                    : selectedDoubt.user_id === currentUserId
                      ? 'Post Clarification'
                      : 'Post Follow-up'}
                </button>
              </div>

              {!currentUserId && (
                <p style={{
                  color: '#dc2626',
                  fontSize: '13px',
                  marginTop: '10px',
                }}>
                  Please log in to participate in this discussion.
                </p>
              )}
            </form>
          </div>

          {/* Student answers */}
          <div style={{ marginTop: '30px' }}>
            <h2 style={{ color: '#172554', fontSize: '21px' }}>
              Student Answers
              <span style={{
                marginLeft: '10px',
                background: '#dbeafe',
                color: '#1d4ed8',
                borderRadius: '20px',
                padding: '4px 11px',
                fontSize: '13px',
              }}>
                {answers.length}
              </span>
            </h2>

            {answersLoading ? (
              <p style={{ color: '#64748b' }}>Loading answers...</p>
            ) : answers.length === 0 ? (
              <div style={{ ...styles.card, textAlign: 'center' }}>
                <div style={{ fontSize: '30px' }}>💬</div>
                <h3 style={{ color: '#334155' }}>No answers yet</h3>
                <p style={{ color: '#64748b', fontSize: '14px' }}>
                  Be the first student to help solve this doubt!
                </p>
              </div>
            ) : (
              answers.map(answer => {
                const authorName = answer.student_name || 'Previous Student'
                const initial = authorName.charAt(0).toUpperCase()

                const studentId = answer.user_id
                  ? `STU-${answer.user_id.replace(/-/g, '').slice(0, 12).toUpperCase()}`
                  : 'ID unavailable'

                const answerRating = ratings[answer.id]
                const draft = ratingDrafts[answer.id] || {
                  rating: 0,
                  clarity: 0,
                  accuracy: 0,
                  feedback: '',
                }

                const helpful = helpfulMarks[answer.id] || {
                  count: 0,
                  markedByMe: false,
                }

                const isOwnAnswer = answer.user_id === currentUserId
                const isDoubtOwner =
                  selectedDoubt.user_id === currentUserId

                return (
                  <div key={answer.id} style={styles.card}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      marginBottom: '14px',
                    }}>
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: '#dbeafe',
                        color: '#2563eb',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '700',
                        flexShrink: 0,
                      }}>
                        {initial}
                      </div>

                      <div>
                        <strong style={{ color: '#334155', fontSize: '14px' }}>
                          {authorName}
                        </strong>

                        <p style={{
                          margin: '4px 0 0',
                          color: '#2563eb',
                          fontSize: '12px',
                          fontWeight: '600',
                        }}>
                          Student ID: {studentId}
                        </p>

                        <p style={{
                          margin: '4px 0 0',
                          color: '#94a3b8',
                          fontSize: '12px',
                        }}>
                          Student Answer ·{' '}
                          {new Date(answer.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {answer.is_best_answer && (
                      <div style={{
                        display: 'inline-block',
                        marginBottom: '12px',
                        padding: '7px 12px',
                        background: '#fef3c7',
                        color: '#92400e',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: '700',
                      }}>
                        🏆 Best Answer · +15 points
                      </div>
                    )}

                    <p style={{
                      color: '#475569',
                      lineHeight: '1.7',
                      fontSize: '14px',
                      whiteSpace: 'pre-wrap',
                      margin: 0,
                    }}>
                      {answer.content}
                    </p>

                    {/* Helpful and best answer actions */}
                    <div style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '10px',
                      marginTop: '16px',
                    }}>
                      {!isOwnAnswer && currentUserId && (
                        <button
                          type="button"
                          style={{
                            ...styles.secondaryButton,
                            background: helpful.markedByMe ? '#dcfce7' : '#eff6ff',
                            color: helpful.markedByMe ? '#15803d' : '#2563eb',
                          }}
                          onClick={() => toggleHelpful(answer)}
                          disabled={!!helpfulLoading[answer.id]}
                        >
                          {helpfulLoading[answer.id]
                            ? 'Updating...'
                            : helpful.markedByMe
                              ? '✓ Helpful'
                              : '👍 Helpful'}
                          {' '}({helpful.count})
                        </button>
                      )}

                      {isDoubtOwner && !isOwnAnswer && (
                        <button
                          type="button"
                          style={{
                            ...styles.primaryButton,
                            background: answer.is_best_answer
                              ? '#15803d'
                              : '#7c3aed',
                          }}
                          onClick={() => selectBestAnswer(answer)}
                          disabled={bestAnswerLoading}
                        >
                          {bestAnswerLoading
                            ? 'Saving...'
                            : answer.is_best_answer
                              ? '✓ Best Answer'
                              : '🏆 Select Best Answer'}
                        </button>
                      )}
                    </div>

                    {/* Average rating */}
                    <div style={{
                      marginTop: '18px',
                      padding: '13px',
                      background: '#fffbeb',
                      border: '1px solid #fde68a',
                      borderRadius: '9px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      flexWrap: 'wrap',
                    }}>
                      <span style={{
                        color: '#92400e',
                        fontSize: '13px',
                        fontWeight: '600',
                      }}>
                        Average rating:
                      </span>

                      <span style={{
                        color: '#d97706',
                        fontSize: '17px',
                        fontWeight: '700',
                      }}>
                        {answerRating?.count
                          ? answerRating.average.toFixed(1)
                          : '—'} ★
                      </span>

                      <span style={{
                        color: '#92400e',
                        fontSize: '12px',
                      }}>
                        ({answerRating?.count || 0} ratings)
                      </span>
                    </div>

                    {/* Rating form */}
                    {!isOwnAnswer && currentUserId && (
                      <div style={{
                        marginTop: '18px',
                        padding: '18px',
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '11px',
                      }}>
                        <h3 style={{
                          color: '#172554',
                          fontSize: '16px',
                          margin: '0 0 15px',
                        }}>
                          {answerRating?.myRating
                            ? 'Update Your Rating'
                            : 'Was This Answer Helpful?'}
                        </h3>

                        {[
                          ['rating', 'Overall Rating'],
                          ['clarity', 'Clarity'],
                          ['accuracy', 'Accuracy'],
                        ].map(([field, label]) => (
                          <div key={field} style={{ marginBottom: '15px' }}>
                            <p style={{
                              color: '#334155',
                              fontSize: '13px',
                              fontWeight: '600',
                              marginBottom: '7px',
                            }}>
                              {label}
                            </p>

                            <StarRating
                              value={draft[field]}
                              onChange={value =>
                                updateRatingDraft(answer.id, field, value)
                              }
                              disabled={!!ratingLoading[answer.id]}
                            />
                          </div>
                        ))}

                        <label style={{
                          display: 'block',
                          color: '#334155',
                          fontSize: '13px',
                          fontWeight: '600',
                          marginBottom: '7px',
                        }}>
                          Written Feedback (Optional)
                        </label>

                        <textarea
                          style={{
                            ...styles.textarea,
                            minHeight: '85px',
                          }}
                          placeholder="Share what you liked or what could be improved..."
                          value={draft.feedback}
                          onChange={e =>
                            updateRatingDraft(
                              answer.id,
                              'feedback',
                              e.target.value
                            )
                          }
                          disabled={!!ratingLoading[answer.id]}
                        />

                        <div style={{
                          display: 'flex',
                          justifyContent: 'flex-end',
                          marginTop: '13px',
                        }}>
                          <button
                            type="button"
                            style={styles.primaryButton}
                            onClick={() => submitRating(answer)}
                            disabled={!!ratingLoading[answer.id]}
                          >
                            {ratingLoading[answer.id]
                              ? 'Saving Rating...'
                              : answerRating?.myRating
                                ? 'Update Rating'
                                : 'Submit Rating'}
                          </button>
                        </div>

                        {ratingMessages[answer.id] && (
                          <p role="status" style={{
                            marginTop: '12px',
                            color: ratingMessages[answer.id].includes('successfully')
                              ? '#15803d'
                              : '#dc2626',
                            fontSize: '13px',
                          }}>
                            {ratingMessages[answer.id]}
                          </p>
                        )}
                      </div>
                    )}

                    {isOwnAnswer && (
                      <p style={{
                        marginTop: '15px',
                        color: '#64748b',
                        fontSize: '12px',
                      }}>
                        You cannot rate or mark your own answer as helpful.
                      </p>
                    )}
                  </div>
                )
              })
            )}
          </div>

          {/* AI comparison */}
          {aiAnswer && answers.length > 0 && (
            <div style={{
              ...styles.card,
              marginTop: '24px',
              border: '1px solid #c4b5fd',
              background: '#faf8ff',
            }}>
              <h2 style={{
                color: '#5b21b6',
                fontSize: '20px',
                marginTop: 0,
              }}>
                ✦ AI vs Student Answer Comparison
              </h2>

              <p style={{
                color: '#64748b',
                fontSize: '14px',
                lineHeight: '1.7',
              }}>
                Let AI compare its explanation with student answers.
                Discover similarities, differences and missing concepts.
              </p>

              <button
                type="button"
                onClick={compareAnswers}
                disabled={comparisonLoading}
                style={{
                  ...styles.primaryButton,
                  background: '#7c3aed',
                }}
              >
                {comparisonLoading
                  ? 'Comparing Answers...'
                  : '✦ Compare AI and Student Answers'}
              </button>

              {comparisonLoading && (
                <p style={{ color: '#6d28d9', fontSize: '13px' }}>
                  AI is comparing both explanations. Please wait...
                </p>
              )}

              {comparisonError && (
                <p role="alert" style={{ color: '#dc2626' }}>
                  {comparisonError}
                </p>
              )}

              {comparison && (
                <div style={{
                  marginTop: '20px',
                  padding: '20px',
                  background: '#fff',
                  border: '1px solid #ddd6fe',
                  borderRadius: '10px',
                  color: '#334155',
                  fontSize: '14px',
                  lineHeight: '1.9',
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                }}>
                  <h3 style={{ color: '#5b21b6', marginTop: 0 }}>
                    Comparison Report
                  </h3>
                  {comparison}
                </div>
              )}
            </div>
          )}

          {/* Submit answer */}
          <div style={{ ...styles.card, marginTop: '30px' }}>
            <h2 style={{
              color: '#172554',
              fontSize: '21px',
              marginTop: 0,
            }}>
              Share Your Knowledge
            </h2>

            <p style={{
              color: '#64748b',
              fontSize: '14px',
              marginBottom: '20px',
            }}>
              Explain the solution clearly and help another student understand.
              Earn 5 points when you submit an answer.
            </p>

            <form onSubmit={submitAnswer}>
              <textarea
                style={styles.textarea}
                value={answerText}
                onChange={e => {
                  setAnswerText(e.target.value)
                  setError('')
                  setMessage('')
                }}
                placeholder="Write your answer here. Explain step by step..."
                required
                disabled={submitting}
              />

              <div style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginTop: '16px',
              }}>
                <button
                  type="submit"
                  disabled={submitting || !answerText.trim() || !currentUserId}
                  style={{
                    ...styles.primaryButton,
                    opacity: submitting ? 0.65 : 1,
                    minWidth: '155px',
                  }}
                >
                  {submitting ? 'Submitting...' : '➤ Submit Answer'}
                </button>
              </div>

              {!currentUserId && (
                <p style={{
                  color: '#dc2626',
                  fontSize: '13px',
                  marginTop: '10px',
                }}>
                  Please log in to submit an answer.
                </p>
              )}
            </form>
          </div>
        </>
      ) : (
        <>
          <h2 style={styles.heading}>Explore Doubts</h2>

          <p style={styles.subtitle}>
            Discover questions, share your knowledge and learn together.
          </p>

          {bookmarkError && (
            <p role="alert" style={{
              color: '#dc2626',
              background: '#fef2f2',
              padding: '10px',
              borderRadius: '8px',
              fontSize: '13px',
            }}>
              {bookmarkError}
            </p>
          )}

          {doubts.length === 0 ? (
            <div style={{
              ...styles.card,
              textAlign: 'center',
              padding: '40px 20px',
              background: '#f8fafc',
              border: '1px dashed #cbd5e1',
            }}>
              <div style={{ fontSize: '42px', marginBottom: '12px' }}>
                💡
              </div>

              <h3 style={{
                color: '#172554',
                fontSize: '19px',
                marginBottom: '8px',
              }}>
                No doubts available right now
              </h3>

              <p style={{
                color: '#64748b',
                fontSize: '14px',
                lineHeight: '1.6',
                maxWidth: '400px',
                margin: '0 auto',
              }}>
                Be the first to start a discussion! Post your doubt
                and help build a collaborative learning community.
              </p>
            </div>
          ) : (
            doubts.map(doubt => {
              const isBookmarked = savedDoubtIds.includes(doubt.id)

              return (
                <div
                  key={doubt.id}
                  onClick={() => openDoubt(doubt)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      openDoubt(doubt)
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  style={{
                    ...styles.card,
                    display: 'flex',
                    gap: '16px',
                    alignItems: 'flex-start',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{
                    minWidth: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    background: '#eff6ff',
                    color: '#2563eb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '22px',
                    fontWeight: '700',
                  }}>
                    ?
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{
                      color: '#2563eb',
                      fontSize: '12px',
                      fontWeight: '600',
                    }}>
                      {doubt.subject}
                    </span>

                    <h3 style={{
                      color: '#172554',
                      fontSize: '17px',
                      margin: '8px 0',
                    }}>
                      {doubt.title}
                    </h3>

                    <p style={{
                      color: '#94a3b8',
                      fontSize: '12px',
                      margin: '0 0 10px',
                    }}>
                      {doubt.topic || 'General topic'} ·{' '}
                      {new Date(doubt.created_at).toLocaleDateString()}
                    </p>

                    <p style={{
                      color: '#64748b',
                      fontSize: '13px',
                      lineHeight: '1.6',
                      margin: 0,
                    }}>
                      {doubt.description}
                    </p>

                    <span style={{
                      display: 'inline-block',
                      color: '#2563eb',
                      fontSize: '13px',
                      fontWeight: '600',
                      marginTop: '14px',
                    }}>
                      View doubt and answer →
                    </span>

                    {/* Bookmark action */}
                    <div style={{
                      display: 'flex',
                      gap: '9px',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      marginTop: '14px',
                    }}>
                      <button
                        type="button"
                        style={{
                          ...styles.secondaryButton,
                          padding: '7px 12px',
                          fontSize: '12px',
                          background: isBookmarked ? '#fef3c7' : '#eff6ff',
                          color: isBookmarked ? '#92400e' : '#2563eb',
                          borderColor: isBookmarked ? '#fcd34d' : '#bfdbfe',
                        }}
                        onClick={e => toggleBookmark(doubt, e)}
                        disabled={
                          !currentUserId ||
                          !!bookmarkLoading[doubt.id]
                        }
                      >
                        {bookmarkLoading[doubt.id]
                          ? 'Updating...'
                          : isBookmarked
                            ? '★ Saved · Remove'
                            : '☆ Save Bookmark'}
                      </button>

                      {!currentUserId && (
                        <span style={{
                          color: '#dc2626',
                          fontSize: '11px',
                        }}>
                          Log in to bookmark
                        </span>
                      )}
                    </div>

                    {doubt.user_id === currentUserId && (
                      <div style={{
                        display: 'flex',
                        gap: '9px',
                        marginTop: '14px',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                      }}>
                        <span style={{
                          fontSize: '12px',
                          color: '#15803d',
                          fontWeight: '600',
                        }}>
                          Your doubt
                        </span>

                        <button
                          type="button"
                          style={{
                            ...styles.secondaryButton,
                            padding: '6px 12px',
                            fontSize: '12px',
                          }}
                          onClick={e => {
                            e.stopPropagation()
                            openDoubt(doubt)
                          }}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          style={{
                            ...styles.dangerButton,
                            padding: '6px 12px',
                            fontSize: '12px',
                          }}
                          onClick={e => {
                            e.stopPropagation()
                            deleteDoubt(doubt)
                          }}
                          disabled={deletingDoubt}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </>
      )}
    </div>
  )
}

export default ExploreDoubts

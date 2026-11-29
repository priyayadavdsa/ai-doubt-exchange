
import { useState } from 'react'
import { supabase } from '../supabase'
import { awardPoints } from '../points'

function AskDoubt() {
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [topic, setTopic] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (loading) return

    // Prevent empty spaces from being submitted.
    if (!title.trim() || !subject || !description.trim()) {
      setMessage('Please fill in all required fields.')
      setMessageType('error')
      return
    }

    setLoading(true)
    setMessage('')
    setMessageType('')

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please log in before posting a doubt.')

      const { data, error } = await supabase
        .from('doubts')
        .insert([
          {
            user_id: user.id,
            title: title.trim(),
            subject,
            topic: topic.trim(),
            description: description.trim(),
          },
        ])
        .select('id')
        .single()

      if (error) throw error

      // Notify all other registered students.
      try {
        const { error: notificationError } = await supabase.rpc(
          'notify_all_students_about_doubt',
          {
            p_doubt_id: data.id,
          }
        )

        if (notificationError) {
          console.error('Doubt notification error:', notificationError)
        }
      } catch (notificationError) {
        console.error('Doubt notification error:', notificationError)
      }

      // Award points separately so a points error
      // does not make a successfully posted doubt look unsuccessful.
      let pointsAwarded = 0

      try {
        pointsAwarded = await awardPoints('doubt_posted', data.id)
      } catch (pointsError) {
        console.error('Points awarding error:', pointsError)
      }

      setMessage(
        pointsAwarded > 0
          ? 'Your doubt has been posted successfully! You earned 2 points!'
          : 'Your doubt has been posted successfully!'
      )
      setMessageType('success')

      setTitle('')
      setSubject('')
      setTopic('')
      setDescription('')

    } catch (error) {
      console.error('Error posting doubt:', error)

      setMessage(
        error.message || 'Unable to post your doubt. Please try again.'
      )
      setMessageType('error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="ask-doubt-container">
      <h2>Ask a Doubt</h2>
      <p>Share your question with the learning community.</p>

      <form onSubmit={handleSubmit}>
        <label>Doubt Title</label>
        <input
          type="text"
          placeholder="Enter your question title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          disabled={loading}
        />

        <label>Subject</label>
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          required
          disabled={loading}
        >
          <option value="">Select a subject</option>
          <option value="Mathematics">Mathematics</option>
          <option value="Computer Science">Computer Science</option>
          <option value="Artificial Intelligence">Artificial Intelligence</option>
          <option value="Physics">Physics</option>
          <option value="Other">Other</option>
        </select>

        <label>Topic (optional)</label>
        <input
          type="text"
          placeholder="e.g. Calculus, Python, Machine Learning"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          disabled={loading}
        />

        <label>Explain your doubt</label>
        <textarea
          placeholder="Describe what you are struggling to understand..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows="5"
          required
          disabled={loading}
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Posting your doubt...' : 'Post Doubt'}
        </button>

        {message && (
          <p
            role="status"
            aria-live="polite"
            className={`form-message ${messageType}`}
          >
            {message}
          </p>
        )}
      </form>
    </div>
  )
}

export default AskDoubt

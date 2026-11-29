
import { supabase } from './supabase'

// Award points and automatically track learning activity.
export async function awardPoints(activityType, referenceId) {
  try {
    const { data, error } = await supabase.rpc(
      'award_student_points',
      {
        p_activity_type: activityType,
        p_reference_id: String(referenceId),
      }
    )

    if (error) {
      console.error('Points error:', error.message)
    }

    // Update the learning streak when a student posts a doubt
    // or submits an answer.
    if (
      activityType === 'doubt_posted' ||
      activityType === 'answer_submitted'
    ) {
      const { error: streakError } = await supabase.rpc(
        'update_learning_streak'
      )

      if (streakError) {
        console.error('Streak update error:', streakError.message)
      }
    }

    if (error) return 0

    return data || 0
  } catch (error) {
    console.error('Unexpected points error:', error)
    return 0
  }
}

// Get the current student's total points.
export async function getMyPoints() {
  const { data: { user }, error: userError } =
    await supabase.auth.getUser()

  if (userError || !user) {
    return 0
  }

  const { data, error } = await supabase
    .from('student_points')
    .select('total_points')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) {
    console.error('Fetch points error:', error.message)
    return 0
  }

  return data?.total_points || 0
}

// Get the current student's learning streak.
export async function getMyStreak() {
  const { data: { user }, error: userError } =
    await supabase.auth.getUser()

  if (userError || !user) {
    return null
  }

  const { data, error } = await supabase
    .from('student_learning_streaks')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) {
    console.error('Fetch streak error:', error.message)
    return null
  }

  return data
}

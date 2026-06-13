import 'server-only'
import { getSupabase } from './supabase'

export interface PollOption {
  id: string
  text: string
}

export interface Comment {
  id: string
  content: string
  user_id: string
  created_at: string
  username: string
}

export interface PostData {
  id: string
  content: string | null
  image_url: string | null
  created_at: string
  profile: {
    username: string
    avatar_url: string | null
  }
  reactions: { emoji: string; count: number }[]
  comment_count: number
  comments: Comment[]
  poll: {
    question: string
    options: PollOption[]
  } | null
}

export async function fetchPost(id: string): Promise<PostData | null> {
  const { data: post, error: postError } = await getSupabase()
    .from('posts')
    .select('id, content, image_url, created_at, user_id')
    .eq('id', id)
    .single()

  if (postError) { console.error('fetchPost: posts query failed', postError); return null }
  if (!post) return null

  const { data: profile, error: profileError } = await getSupabase()
    .from('profiles')
    .select('username, avatar_url')
    .eq('id', post.user_id)
    .single()

  if (profileError) console.error('fetchPost: profiles query failed', profileError)

  const [reactionsResult, commentRowsResult, pollResult] = await Promise.all([
    getSupabase().from('reactions').select('type').eq('post_id', id),
    getSupabase().from('comments').select('id, content, user_id, created_at').eq('post_id', id).is('parent_id', null),
    getSupabase().from('polls').select('id, question').eq('post_id', id).maybeSingle(),
  ])
  const commentRows = commentRowsResult.data ?? []
  const commentCount = commentRows.length

  // fetch commenter profiles
  const commenterIds = [...new Set(commentRows.map((c) => c.user_id))]
  const { data: commenterProfiles } = commenterIds.length
    ? await getSupabase().from('profiles').select('id, username').in('id', commenterIds)
    : { data: [] }
  const usernameById: Record<string, string> = {}
  for (const p of commenterProfiles ?? []) usernameById[p.id] = p.username

  const comments: Comment[] = commentRows.map((c) => ({
    id: c.id,
    content: c.content,
    user_id: c.user_id,
    created_at: c.created_at,
    username: usernameById[c.user_id] ?? 'unknown',
  }))

  // aggregate reactions
  const buckets: Record<string, number> = {}
  for (const r of reactionsResult.data ?? []) {
    buckets[r.type] = (buckets[r.type] ?? 0) + 1
  }
  const reactions = Object.entries(buckets)
    .map(([emoji, count]) => ({ emoji, count }))
    .sort((a, b) => b.count - a.count)

  // poll options
  let poll: PostData['poll'] = null
  if (pollResult.data) {
    const { data: options } = await getSupabase()
      .from('poll_options')
      .select('id, option_text')
      .eq('poll_id', pollResult.data.id)
      .order('id')
    poll = {
      question: pollResult.data.question,
      options: (options ?? []).map((o) => ({
        id: o.id,
        text: o.option_text,
      })),
    }
  }

  return {
    id: post.id,
    content: post.content,
    image_url: post.image_url,
    created_at: post.created_at,
    profile: {
      username: profile?.username ?? 'unknown',
      avatar_url: profile?.avatar_url ?? null,
    },
    reactions,
    comment_count: commentCount,
    comments,
    poll,
  }
}

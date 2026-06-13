import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { fetchPost } from '@/lib/fetchPost'

export const revalidate = 60

type Props = { params: Promise<{ id: string }> }

// ─── OG meta ─────────────────────────────────────────────────────────────────

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const post = await fetchPost(id)
  if (!post) return { title: 'Shift' }

  const title = `${post.profile.username}'s post on Shift`
  const description = post.content?.slice(0, 200) ?? 'Check out this post on Shift.'
  const image = post.image_url || post.profile.avatar_url

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: 'Shift',
      images: image ? [{ url: image }] : [],
    },
    twitter: {
      card: post.image_url ? 'summary_large_image' : 'summary',
      title,
      description,
      images: image ? [image] : [],
    },
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const secs = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (secs < 60) return 'just now'
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`
  if (secs < 86400 * 7) return `${Math.floor(secs / 86400)}d ago`
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function isVideo(url: string): boolean {
  return /\.(mp4|mov|webm|m4v)(\?|$)/i.test(url)
}

const REACTION_EMOJI: Record<string, string> = {
  hype: '🔥',
  chefs_kiss: '👌',
  cheers: '🥂',
  knife: '🔪',
}

function reactionEmoji(type: string): string {
  return REACTION_EMOJI[type] ?? type
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function PostPage({ params }: Props) {
  const { id } = await params
  const post = await fetchPost(id)
  if (!post) notFound()

  const initial = (post.profile.username?.[0] ?? '?').toUpperCase()

  return (
    <main className="min-h-screen bg-[#0a0a0a] flex flex-col items-center pt-12 pb-10 px-4">
      <article className="w-full max-w-[600px] flex flex-col gap-5">

        {/* Author row */}
        <div className="flex items-center gap-3">
          {post.profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.profile.avatar_url}
              alt={post.profile.username}
              className="w-10 h-10 rounded-full object-cover shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center shrink-0">
              <span className="text-white/60 text-sm font-semibold">{initial}</span>
            </div>
          )}
          <div>
            <p className="text-white font-semibold text-[15px] leading-none">
              {post.profile.username}
            </p>
            <p className="text-white/40 text-xs mt-1">{timeAgo(post.created_at)}</p>
          </div>
        </div>

        {/* Content */}
        {post.content && (
          <p className="text-white/90 text-[15px] leading-[1.6] whitespace-pre-wrap">
            {post.content}
          </p>
        )}

        {/* Media */}
        {post.image_url && (
          <div className="rounded-2xl overflow-hidden bg-white/5">
            {isVideo(post.image_url) ? (
              <video
                src={post.image_url}
                controls
                playsInline
                className="w-full max-h-[420px] object-contain"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={post.image_url}
                alt="Post media"
                className="w-full max-h-[420px] object-cover"
              />
            )}
          </div>
        )}

        {/* Poll */}
        {post.poll && (
          <div className="bg-white/5 border border-white/8 rounded-2xl p-4 flex flex-col gap-3">
            <p className="text-white font-medium text-[15px]">{post.poll.question}</p>
            <ul className="flex flex-col gap-2">
              {post.poll.options.map((option) => (
                <li
                  key={option.id}
                  className="text-white/70 text-sm border border-white/10 rounded-xl px-3 py-2.5"
                >
                  {option.text}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Reactions + comment count */}
        {(post.reactions.length > 0 || post.comment_count > 0) && (
          <div className="flex flex-wrap items-center gap-2">
            {post.reactions.map(({ emoji, count }) => (
              <span
                key={emoji}
                className="flex items-center gap-1.5 bg-white/6 border border-white/8 rounded-full px-3 py-1.5 text-sm"
              >
                <span>{reactionEmoji(emoji)}</span>
                <span className="text-white/60">{count}</span>
              </span>
            ))}
            {post.comment_count > 0 && (
              <span className="text-white/40 text-sm ml-1">
                💬 {post.comment_count.toLocaleString()}
              </span>
            )}
          </div>
        )}

        {/* Comments */}
        {post.comments.length > 0 && (
          <div className="flex flex-col gap-4">
            {post.comments.map((comment) => (
              <div key={comment.id}>
                <span className="text-white/60 text-sm font-medium">{comment.username}</span>
                <p className="text-white/80 text-sm leading-[1.5] mt-0.5">{comment.content}</p>
              </div>
            ))}
          </div>
        )}

        {/* Divider */}
        <div className="h-px bg-white/8" />

        {/* CTA */}
        <a
          href="https://shiftsocial.app"
          className="block w-full text-center bg-[#E0175A] text-white font-medium rounded-full py-4 text-[15px] active:scale-[0.98] transition-all"
        >
          Join Shift to reply
        </a>

      </article>
    </main>
  )
}

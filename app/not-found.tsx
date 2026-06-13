import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center px-4 text-center">
      <p className="text-white/30 text-sm uppercase tracking-widest mb-3">404</p>
      <h1 className="text-white font-semibold text-xl mb-2">Post not found</h1>
      <p className="text-white/50 text-sm mb-8">This post may have been deleted or never existed.</p>
      <Link
        href="https://shiftsocial.app"
        className="bg-white text-[#0a0a0a] font-semibold rounded-xl px-6 py-3 text-sm hover:bg-white/90 transition-colors"
      >
        Open Shift
      </Link>
    </main>
  )
}

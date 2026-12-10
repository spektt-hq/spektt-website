import { createFileRoute } from '@tanstack/react-router'
import { getDictionary } from '@/dictionaries/getDictionary'
import { type Locale } from '@/dictionaries/locales'
import { pageHead } from '@/lib/pageHead'
import DeepLinkFallback from '@/components/deep-link-fallback'

// A collab invite link (app: incoming-features/spektt-collabs.md, "Invite link") — the page someone
// WITHOUT the app sees. With the app, the Universal / App Link opens its claim screen instead. The code
// is a single-use secret: it is never shown, never in the title, and the page is kept out of search.
export const Route = createFileRoute('/$locale/i/$code')({
  loader: async ({ params }) => {
    const dict = await getDictionary(params.locale as Locale)
    return { title: dict.fallback.collabInviteTitle, message: dict.fallback.collabInviteMessage }
  },
  head: ({ params }) => {
    const head = pageHead({
      title: 'Collab invite — Spektt',
      description: 'You have been invited to collaborate on a post on Spektt — the global platform for creatives.',
      locale: params.locale as Locale,
      path: `/i/${params.code}`,
    })
    return { ...head, meta: [...head.meta, { name: 'robots', content: 'noindex, nofollow' }] }
  },
  component: CollabInviteFallback,
})

function CollabInviteFallback() {
  const { title, message } = Route.useLoaderData()
  return <DeepLinkFallback title={title} message={message} />
}

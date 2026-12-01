import { redirect } from 'next/navigation'
import { Workspace } from '@/components/workspace'
import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'
import { getWorkspaceData, seedDemoWorkspaceIfEmpty } from '@/lib/workspace-data'
import type { User } from '@/payload-types'

export default async function AppPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const { role } = await searchParams
  let user: User | null = null

  if (role === 'trainer' || role === 'trainee') {
    await seedDemoWorkspaceIfEmpty()
    const email = role === 'trainer' ? 'trainer@demo.com' : 'trainee@demo.com'
    const payload = await getPayloadClient()
    const found = await payload.find({
      collection: 'users',
      where: { email: { equals: email } },
      limit: 1,
      overrideAccess: true,
    })

    const matchedUser = found.docs.at(0)
    if (matchedUser) {
      user = { ...matchedUser, collection: 'users' } as unknown as User
      const data = await getWorkspaceData(user)
      return (
        <>
          <Workspace user={user} data={data} />
          <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full border border-[#17204f]/15 bg-white/95 px-3 py-1.5 text-xs font-bold shadow-lg backdrop-blur">
            <span className="text-[#737b95]">Demo View:</span>
            <a
              href="/app?role=trainer"
              className={`rounded-full px-2.5 py-1 transition ${
                role === 'trainer' ? 'bg-[#17204f] text-white' : 'text-[#17204f] hover:bg-[#f1f3f7]'
              }`}
            >
              Trainer
            </a>
            <a
              href="/app?role=trainee"
              className={`rounded-full px-2.5 py-1 transition ${
                role === 'trainee' ? 'bg-[#17204f] text-white' : 'text-[#17204f] hover:bg-[#f1f3f7]'
              }`}
            >
              Trainee
            </a>
            <a href="/" className="ml-1 text-[#d77880] hover:underline">
              Exit
            </a>
          </div>
        </>
      )
    }
  }

  user = await appAuth.currentUser()
  if (!user || user.status !== 'active') redirect('/')

  const data = await getWorkspaceData(user)
  return <Workspace user={user} data={data} />
}

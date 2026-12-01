import { redirect } from 'next/navigation'
import { AuthScreen } from '@/components/auth-screen'
import { appAuth } from '@/lib/app-auth'

export default async function HomePage() {
  const user = await appAuth.currentUser()
  if (user) redirect('/app')
  return <AuthScreen />
}

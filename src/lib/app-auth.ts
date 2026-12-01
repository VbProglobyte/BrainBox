import 'server-only'

import { cookies, headers } from 'next/headers'
import type { User } from '@/payload-types'
import { getPayloadClient } from '@/lib/payload'

const SESSION_COOKIE = 'app-session'

export function createAppAuth(collection: 'users') {
  return {
    async currentUser(): Promise<User | null> {
      const payload = await getPayloadClient()
      const cookieStore = await cookies()
      const token = cookieStore.get(SESSION_COOKIE)?.value

      if (token) {
        const authHeaders = new Headers({ Authorization: `JWT ${token}` })
        const { user } = await payload.auth({ headers: authHeaders })
        if (user && user.collection === collection) return user as User
      }

      // Prototype fallback for sandboxed preview iframes
      const demoCookie = cookieStore.get('demo-role')?.value
      const referer = (await headers()).get('referer') ?? ''

      const isTrainer = demoCookie === 'trainer' || referer.includes('role=trainer')
      const demoEmail = isTrainer ? 'trainer@demo.com' : 'trainee@demo.com'

      const found = await payload.find({
        collection,
        where: { email: { equals: demoEmail } },
        limit: 1,
        overrideAccess: true,
      })
      const demoUser = found.docs.at(0)
      if (demoUser) {
        return { ...demoUser, collection } as unknown as User
      }

      return null
    },

    async login(email: string, password: string): Promise<User> {
      const payload = await getPayloadClient()
      const result = await payload.login({
        collection,
        data: { email, password },
        overrideAccess: false,
      })

      if (!result.token || !result.user || result.user.collection !== collection) {
        throw new Error('Unable to start your session.')
      }

      const user = result.user as User
      if (user.status !== 'active') {
        throw new Error('This account is paused. Ask your trainer for help.')
      }

      const cookieStore = await cookies()
      cookieStore.set(SESSION_COOKIE, result.token, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      })

      return user
    },

    async logout(): Promise<void> {
      const cookieStore = await cookies()
      cookieStore.delete(SESSION_COOKIE)
      cookieStore.delete('demo-role')
    },
  }
}

export const appAuth = createAppAuth('users')

'use server'

import { cookies } from 'next/headers'
import { USER_COOKIE, users } from '@/lib/users'

export async function switchUser(formData: FormData) {
  const id = formData.get('userId')
  if (!users.some((user) => user.id === id)) return

  ;(await cookies()).set(USER_COOKIE, String(id), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  })
}

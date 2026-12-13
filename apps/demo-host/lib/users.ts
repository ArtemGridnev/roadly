import { cookies } from 'next/headers'

export interface User {
  id: string
  name: string
  email: string
}

export const USER_COOKIE = 'acme_user'

export const users: User[] = [
  { id: 'alice', name: 'Alice Johnson', email: 'alice@example.com' },
  { id: 'bob', name: 'Bob Smith', email: 'bob@example.com' },
  { id: 'carol', name: 'Carol Davis', email: 'carol@example.com' },
]

export async function getCurrentUser(): Promise<User> {
  const id = (await cookies()).get(USER_COOKIE)?.value
  return users.find((user) => user.id === id) ?? users[0]!
}

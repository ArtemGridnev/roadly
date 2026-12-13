import type { User } from '@/lib/users'

export function UserChip({ user }: { user: User }) {
  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .join('')

  return (
    <div className="user-chip">
      <span className="avatar" aria-hidden="true">{initials}</span>
      <span>
        <strong>{user.name}</strong>
        <small>{user.email}</small>
      </span>
    </div>
  )
}

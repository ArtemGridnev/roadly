import { switchUser } from '@/app/actions'
import { users, type User } from '@/lib/users'

export function UserSwitcher({ currentUser }: { currentUser: User }) {
  return (
    <form action={switchUser} className="switcher" aria-label="Switch user">
      {users.map((user) => (
        <button
          key={user.id}
          name="userId"
          value={user.id}
          aria-pressed={user.id === currentUser.id}
        >
          {user.name.split(' ')[0]}
        </button>
      ))}
    </form>
  )
}

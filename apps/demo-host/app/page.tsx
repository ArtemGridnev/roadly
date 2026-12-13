import { DemoIntro } from '@/components/DemoIntro'
import { RoadlyWidget } from '@/components/RoadlyWidget'
import { UserChip } from '@/components/UserChip'
import { getCurrentUser } from '@/lib/users'

export default async function HomePage() {
  const user = await getCurrentUser()

  return (
    <>
      <header className="header">
        <span className="logo">Acme Notes</span>
        <UserChip user={user} />
      </header>
      <main className="main">
        <DemoIntro currentUser={user} />
      </main>
      <RoadlyWidget key={user.id} />
    </>
  )
}

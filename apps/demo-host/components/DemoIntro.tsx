import type { User } from '@/lib/users'
import { UserSwitcher } from './UserSwitcher'

export function DemoIntro({ currentUser }: { currentUser: User }) {
  const dashboardUrl = process.env.DEMO_DASHBOARD_URL
  const email = process.env.DEMO_DASHBOARD_EMAIL
  const password = process.env.DEMO_DASHBOARD_PASSWORD
  const showDashboard = dashboardUrl && email && password

  return (
    <section className="intro" aria-labelledby="intro-title">
      <span className="intro-tag">Roadly demo</span>
      <h1 id="intro-title">Acme Notes is a pretend app</h1>
      <p>It shows how a company embeds the Roadly feedback widget for its own users.</p>
      <ol>
        <li>
          Open <strong>Feedback</strong> in the bottom right corner and send a request or vote.
        </li>
        <li>
          <span>Switch user to give feedback as someone else:</span>
          <UserSwitcher currentUser={currentUser} />
        </li>
        {showDashboard && (
          <li>
            <span>
              See it all in the{' '}
              <a href={dashboardUrl} target="_blank" rel="noopener noreferrer">
                Roadly dashboard ↗
              </a>
            </span>
            <dl>
              <dt>Email</dt>
              <dd><code>{email}</code></dd>
              <dt>Password</dt>
              <dd><code>{password}</code></dd>
            </dl>
          </li>
        )}
      </ol>
    </section>
  )
}

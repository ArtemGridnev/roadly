import { signRoadlyToken } from '@/lib/roadly-token'
import { getCurrentUser } from '@/lib/users'

export async function GET() {
  const secret = process.env.ROADLY_HOST_SECRET
  if (!secret) {
    return new Response('ROADLY_HOST_SECRET is not set', { status: 500 })
  }

  const token = await signRoadlyToken(await getCurrentUser(), secret)
  return new Response(token, {
    headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' },
  })
}

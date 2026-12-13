import { SignJWT } from 'jose'
import type { User } from './users'

export function signRoadlyToken(user: User, secret: string): Promise<string> {
  return new SignJWT({ user_id: user.id, name: user.name, email: user.email })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(new TextEncoder().encode(secret))
}

import { decodeProtectedHeader, jwtVerify } from 'jose'
import { describe, expect, it } from 'vitest'
import { signRoadlyToken } from './roadly-token'

const secret = 'test-secret'
const alice = { id: 'alice', name: 'Alice Johnson', email: 'alice@example.com' }

describe('signRoadlyToken', () => {
  it('signs the claims the Roadly API reads, with HS256 and a short expiry', async () => {
    const token = await signRoadlyToken(alice, secret)
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret))

    expect(decodeProtectedHeader(token).alg).toBe('HS256')
    expect(payload).toMatchObject({ user_id: 'alice', name: 'Alice Johnson', email: 'alice@example.com' })
    expect(payload.exp! - Date.now() / 1000).toBeLessThanOrEqual(5 * 60)
  })
})

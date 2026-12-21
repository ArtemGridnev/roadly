import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Request } from 'express';

@Injectable()
export class LoginThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: Request): Promise<string> {
    const body = req.body as { email?: string } | undefined;
    const email = String(body?.email ?? '').toLowerCase();

    return Promise.resolve(`${req.ip}:${email}`);
  }
}

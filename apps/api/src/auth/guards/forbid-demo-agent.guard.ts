import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedRequest } from '../types/auth-context';

@Injectable()
export class ForbidDemoAgentGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const agent = request.user
      ? await this.prisma.agent.findUnique({
          where: { id: request.user.sub },
          select: { isDemo: true },
        })
      : null;

    if (!agent) {
      throw new UnauthorizedException();
    }

    if (agent.isDemo) {
      throw new ForbiddenException('Not available in the demo');
    }

    return true;
  }
}

import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { Public } from './decorators/public.decorator';
import { AgentLoginDto } from './dto/agent-login.dto';
import type { Request, Response } from 'express';
import {
  clearAccessCookie,
  clearRefreshCookie,
  getCookie,
  REFRESH_COOKIE_NAME,
  setAccessCookie,
  setRefreshCookie,
} from './utils/authCookie';
import { AgentLoginResponseDto } from './dto/agent-login-response.dto';
import { TokenRefreshResponseDto } from './dto/token-refresh-response.dto';
import { RefreshTokenAuthGuard } from './guards/refresh-token-auth.guard';
import { ForbidDemoAgentGuard } from './guards/forbid-demo-agent.guard';
import { CreateAgentDto } from '../agents/dto/create-agent.dto';
import { AgentResponseDto } from '../agents/dto/agent-response.dto';
import { UpdateCurrentAgentDto } from '../agents/dto/update-current-agent.dto';
import { CurrentAgent } from './decorators/current-agent.decorator';
import { AccessTokenPayload } from './dto/access-token-payload.dto';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { LoginThrottlerGuard } from './guards/login-throttler.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @UseGuards(LoginThrottlerGuard, LocalAuthGuard)
  @Post('login')
  async login(
    @Res({ passthrough: true }) res: Response,
    @Req() req: Request & { user: AgentResponseDto },
    @Body() _loginDto: AgentLoginDto,
  ): Promise<AgentLoginResponseDto> {
    const { accessToken, refreshToken, agent } = await this.authService.login(
      req.user,
    );

    setAccessCookie(res, accessToken);
    setRefreshCookie(res, refreshToken);

    return new AgentLoginResponseDto('Login successfully', agent);
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { ttl: 3_600_000, limit: 10 } })
  @Post('signup')
  async signup(
    @Res({ passthrough: true }) res: Response,
    @Body() createAgentDto: CreateAgentDto,
  ): Promise<AgentLoginResponseDto> {
    const { accessToken, refreshToken, agent } =
      await this.authService.signup(createAgentDto);

    setAccessCookie(res, accessToken);
    setRefreshCookie(res, refreshToken);

    return new AgentLoginResponseDto('Signup successfully', agent);
  }

  @Get('me')
  me(@CurrentAgent() agent: AccessTokenPayload): Promise<AgentResponseDto> {
    return this.authService.getCurrentAgent(agent.sub);
  }

  @UseGuards(ForbidDemoAgentGuard)
  @Patch('me')
  updateMe(
    @CurrentAgent() agent: AccessTokenPayload,
    @Body() updateCurrentAgentDto: UpdateCurrentAgentDto,
  ): Promise<AgentResponseDto> {
    return this.authService.updateCurrentAgent(
      agent.sub,
      updateCurrentAgentDto,
    );
  }

  @Public()
  @UseGuards(RefreshTokenAuthGuard)
  @Post('refresh')
  async refresh(
    @Res({ passthrough: true }) res: Response,
    @Req() req: Request,
  ): Promise<TokenRefreshResponseDto> {
    const refreshToken = getCookie(req, REFRESH_COOKIE_NAME)!;
    const {
      accessToken,
      refreshToken: newRefreshToken,
      agent,
    } = await this.authService.rotateRefreshToken(refreshToken);

    setAccessCookie(res, accessToken);
    setRefreshCookie(res, newRefreshToken);

    return new TokenRefreshResponseDto('Token refresh successfully', agent);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Res({ passthrough: true }) res: Response,
    @Req() req: Request,
  ): Promise<void> {
    const refreshToken = getCookie(req, REFRESH_COOKIE_NAME);

    if (refreshToken) {
      await this.authService.logout(refreshToken);
    }

    clearAccessCookie(res);
    clearRefreshCookie(res);
  }
}

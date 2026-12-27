import { z } from 'zod';
import { EMAIL_MAX, PASSWORD_MAX, PASSWORD_MIN } from './limits';
import type { Agent } from '../types/agent';

export const agentLoginSchema = z.object({
  email: z.string().email().max(EMAIL_MAX),
  password: z.string().min(PASSWORD_MIN).max(PASSWORD_MAX),
});

export type AgentLoginInput = z.infer<typeof agentLoginSchema>;

export interface AgentLoginResponse {
  message: string;
  agent: Agent;
}

export interface TokenRefreshResponse {
  message: string;
  agent: Agent;
}

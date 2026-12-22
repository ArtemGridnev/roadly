import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class AgentLoginDto {
  @IsEmail()
  @MaxLength(254)
  readonly email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  readonly password!: string;
}

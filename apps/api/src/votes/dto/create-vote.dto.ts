import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateVoteDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  readonly contactId!: string;
}

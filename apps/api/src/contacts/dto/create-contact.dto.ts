import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { CutToLength } from '../decorators/cut-to-length.decorator';

export class CreateContactDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  readonly externalId!: string;

  @IsString()
  @IsNotEmpty()
  @CutToLength(100)
  @MaxLength(100)
  readonly name!: string;

  @IsEmail()
  @MaxLength(254)
  readonly email!: string;
}

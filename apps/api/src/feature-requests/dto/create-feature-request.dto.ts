import { RequestStatus } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateFeatureRequestDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  readonly title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  readonly description!: string;

  @IsOptional()
  @IsEnum(RequestStatus)
  readonly status?: RequestStatus;
}

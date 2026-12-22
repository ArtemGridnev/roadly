import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateWidgetFeatureRequestDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  readonly title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  readonly description!: string;
}

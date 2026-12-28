import { Transform } from 'class-transformer';

export const CutToLength = (max: number) =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? Array.from(value).slice(0, max).join('')
      : value,
  );

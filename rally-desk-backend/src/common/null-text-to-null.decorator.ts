import { Transform } from 'class-transformer';

export function NullTextToNull() {
  return Transform(({ value }) => (
    typeof value === 'string' && value.trim().toLowerCase() === 'null' ? null : value
  ), { toClassOnly: true });
}

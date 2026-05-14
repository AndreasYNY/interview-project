import { registerEnumType } from '@nestjs/graphql';

export enum AttemptStatus {
  IN_PROGRESS = 'in_progress',
  SUBMITTED = 'submitted',
  EXPIRED = 'expired',
}

registerEnumType(AttemptStatus, { name: 'AttemptStatus' });

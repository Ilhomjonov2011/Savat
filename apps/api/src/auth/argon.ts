import { Algorithm } from '@node-rs/argon2';

// OWASP tavsiyasi: Argon2id, 19 MiB xotira, 2 iteratsiya
export const ARGON = { algorithm: Algorithm.Argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

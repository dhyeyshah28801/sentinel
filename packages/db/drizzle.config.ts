import type { Config } from 'drizzle-kit';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

// drizzle-kit runs this as CJS so __dirname is already provided
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
dotenv.config({ path: resolve(__dirname, '../../.env') });

export default {
  schema: './src/schema/*.ts',
  out: './src/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/sentinel',
  },
} satisfies Config;

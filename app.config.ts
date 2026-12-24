/**
 * Single source of app settings. Edit .env (see .env.example) rather than this file.
 * Real environment variables take precedence over .env, which is handy in CI.
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseConfig } from './src/lib/config.ts';

const envFile = resolve(process.cwd(), '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

export const appConfig = parseConfig(process.env);

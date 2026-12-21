import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

export const handler = async () => {
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL');

  try {
    const { stdout } = await run(
      process.execPath,
      [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'],
      { cwd: join(__dirname, '..') },
    );
    console.log(stdout);
  } catch (error) {
    const { stdout, stderr } = error as { stdout?: string; stderr?: string };
    console.error(stdout, stderr);
    throw new Error('prisma migrate deploy failed', { cause: error });
  }
};

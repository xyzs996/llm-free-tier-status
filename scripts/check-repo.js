import { checkRepository } from '../src/check.js';

const errors = await checkRepository();
if (errors.length > 0) {
  process.stderr.write(`${errors.map((error) => `- ${error}`).join('\n')}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write('Repository checks passed.\n');
}

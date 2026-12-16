import 'dotenv/config';
import { handler } from './lambda';

handler().catch((error) => {
  console.error(error);
  process.exit(1);
});

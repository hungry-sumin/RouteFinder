import dotenv from 'dotenv';
import { createApp } from './src/app.js';

dotenv.config();

const port = Number(process.env.PORT ?? 4000);
const app = createApp();

app.listen(port, () => {
  console.log(`Routefinder BFF Server listening on port ${port}`);
});

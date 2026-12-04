import { getSupabaseAdmin } from '../src/config/supabase.js';

async function main() {
  const supabase = getSupabaseAdmin();
  const { count, error } = await supabase
    .from('climbing_spots')
    .select('*', { count: 'exact', head: true });

  if (error) {
    console.error('Database connection check failed:', error.message);
    process.exit(1);
  }

  console.log(`Database connection OK. climbing_spots count = ${count ?? 0}`);
}

void main();

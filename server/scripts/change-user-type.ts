import { getSupabaseAdmin } from '../src/config/supabase.js';

async function main() {
  const [, , email, targetRole] = process.argv;
  if (!email || (targetRole !== 'admin' && targetRole !== 'user')) {
    console.error('Usage: npm run change-user-type -- <email> <admin|user>');
    process.exit(1);
  }

  const supabase = getSupabaseAdmin();
  const { data: user, error: findError } = await supabase
    .from('profiles')
    .select('id, email, user_type')
    .eq('email', email)
    .maybeSingle();

  if (findError || !user) {
    console.error('User not found for email:', email);
    process.exit(1);
  }

  const { data, error } = await supabase.rpc('set_user_type', {
    p_target_user_id: user.id,
    p_new_user_type: targetRole,
  });

  if (error) {
    console.error('Failed to change user type:', error.message);
    process.exit(1);
  }

  console.log('Updated user:', data);
}

void main();

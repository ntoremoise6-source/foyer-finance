import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { FoyerApp } from '@/components/FoyerApp';

export default async function HomePage() {
if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  redirect('/login?reason=no-env');
}

const supabase = await createServerSupabaseClient();
const { data: { user } } = await supabase.auth.getUser();
if (!user) redirect('/login?reason=no-user');

const { data: profile } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', user.id)
  .single();

if (!profile) redirect('/login?reason=no-profile');


  if (!profile) redirect('/login');

  const hId = profile.household_id;
  const [household, members, accounts, categories, transactions, bills, goals, settlements] = await Promise.all([
    supabase.from('households').select('*').eq('id', hId).single(),
    supabase.from('profiles').select('*').eq('household_id', hId),
    supabase.from('accounts').select('*').eq('household_id', hId),
    supabase.from('categories').select('*').eq('household_id', hId),
    supabase.from('transactions').select('*').eq('household_id', hId).order('tx_date', { ascending: false }),
    supabase.from('recurring_bills').select('*').eq('household_id', hId).order('due_day', { ascending: true }),
    supabase.from('savings_goals').select('*').eq('household_id', hId).order('created_at', { ascending: true }),
    supabase.from('settlements').select('*').eq('household_id', hId).order('settled_date', { ascending: false }),
  ]);

 if (!household.data) redirect('/login?reason=no-household');

  return (
    <FoyerApp
      initialHousehold={household.data}
      initialMembers={members.data || []}
      initialAccounts={accounts.data || []}
      initialCategories={categories.data || []}
      initialTransactions={transactions.data || []}
      initialBills={bills.data || []}
      initialGoals={goals.data || []}
      initialSettlements={settlements.data || []}
      currentUserId={user.id}
    />
  );
}

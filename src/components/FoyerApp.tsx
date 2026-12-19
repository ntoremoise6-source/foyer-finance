'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard, ArrowLeftRight, PieChart as PieChartIcon, PiggyBank,
  Scale, Plus, Wallet, Settings, LogOut, Search, Trash2, CheckCircle2,
  Clock, AlertCircle, AlertTriangle, CalendarClock, TrendingUp, TrendingDown,
  WalletCards, Landmark, X, Pencil, Copy,
  BarChart3
} from 'lucide-react';
import { ReportsView } from './ReportsView';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { createClient } from '@/lib/supabase/client';
import { formatBIF, formatDateFR, currentMonthKey, todayISO } from '@/lib/format';
import type {
  Household, Member, Account, Category, Transaction,
  RecurringBill, SavingsGoal, Settlement
} from '@/types/finance';

type TabKey = 'dashboard' | 'transactions' | 'budgets' | 'savings' | 'balance' | 'reports';

type Props = {
  initialHousehold: Household;
  initialMembers: Member[];
  initialAccounts: Account[];
  initialCategories: Category[];
  initialTransactions: Transaction[];
  initialBills: RecurringBill[];
  initialGoals: SavingsGoal[];
  initialSettlements: Settlement[];
  currentUserId: string;
};

export function FoyerApp({
  initialHousehold,
  initialMembers,
  initialAccounts,
  initialCategories,
  initialTransactions,
  initialBills,
  initialGoals,
  initialSettlements,
  currentUserId,
}: Props) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const monthKey = currentMonthKey();

  const [tab, setTab] = useState<TabKey>('dashboard');
  const [members, setMembers] = useState<Member[]>(initialMembers);
const [accounts, setAccounts] = useState<Account[]>(initialAccounts);
const [confirmReset, setConfirmReset] = useState(false);
const [resetting, setResetting] = useState(false);

  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [bills, setBills] = useState<RecurringBill[]>(initialBills);
  const [goals, setGoals] = useState<SavingsGoal[]>(initialGoals);
  const [settlements, setSettlements] = useState<Settlement[]>(initialSettlements);

  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'expense' | 'income'>('all');
  const [filterScope, setFilterScope] = useState<'all' | 'shared' | 'personal'>('all');

  // Modals
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txLabel, setTxLabel] = useState('');
  const [txCategoryId, setTxCategoryId] = useState('');
  const [txAccountId, setTxAccountId] = useState(initialAccounts[0]?.id || '');
  const [txMemberId, setTxMemberId] = useState(currentUserId);
  const [txScope, setTxScope] = useState<'shared' | 'personal'>('shared');
  const [txDate, setTxDate] = useState(todayISO());

  const [budgetModalCat, setBudgetModalCat] = useState<Category | null>(null);
  const [budgetLimitInput, setBudgetLimitInput] = useState('');

  const [billModalOpen, setBillModalOpen] = useState(false);
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDay, setBillDay] = useState('25');
  const [billCatId, setBillCatId] = useState(initialCategories.find(c => c.type === 'expense')?.id || '');

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('2027-06');

  const [contribGoal, setContribGoal] = useState<SavingsGoal | null>(null);
  const [contribAmount, setContribAmount] = useState('');

  const [settleModalOpen, setSettleModalOpen] = useState(false);
  const [settleAmount, setSettleAmount] = useState('');
  const [settleNote, setSettleNote] = useState('');

  const [settingsOpen, setSettingsOpen] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const refreshAll = useCallback(async () => {
    const hId = initialHousehold.id;
   const [m, a, c, t, b, g, s] = await Promise.all([
  supabase.from('profiles').select('*').eq('household_id', hId),
  supabase.from('accounts').select('*').eq('household_id', hId),
  supabase.from('categories').select('*').eq('household_id', hId),
  supabase.from('transactions').select('*').eq('household_id', hId).order('tx_date', { ascending: false }),
  supabase.from('recurring_bills').select('*').eq('household_id', hId).order('due_day', { ascending: true }),
  supabase.from('savings_goals').select('*').eq('household_id', hId).order('created_at', { ascending: true }),
  supabase.from('settlements').select('*').eq('household_id', hId).order('settled_date', { ascending: false }),
]);
if (m.data) setMembers(m.data);
if (a.data) setAccounts(a.data);
if (c.data) setCategories(c.data);
if (t.data) setTransactions(t.data);
if (b.data) setBills(b.data);
if (g.data) setGoals(g.data);
if (s.data) setSettlements(s.data);

    if (m.data) setMembers(m.data);
    if (c.data) setCategories(c.data);
    if (t.data) setTransactions(t.data);
    if (b.data) setBills(b.data);
    if (g.data) setGoals(g.data);
    if (s.data) setSettlements(s.data);
  }, [initialHousehold.id, supabase]);

  // Realtime sync between both phones
  useEffect(() => {
    const channel = supabase
      .channel(`household-${initialHousehold.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions', filter: `household_id=eq.${initialHousehold.id}` }, refreshAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories', filter: `household_id=eq.${initialHousehold.id}` }, refreshAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'recurring_bills', filter: `household_id=eq.${initialHousehold.id}` }, refreshAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'savings_goals', filter: `household_id=eq.${initialHousehold.id}` }, refreshAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settlements', filter: `household_id=eq.${initialHousehold.id}` }, refreshAll)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [initialHousehold.id, refreshAll, supabase]);

  const getMember = (id: string) => members.find(m => m.id === id) || members[0];
  const getCategory = (id: string) => categories.find(c => c.id === id) || categories[0];

  const metrics = useMemo(() => {
    const monthTx = transactions.filter(t => t.tx_date.startsWith(monthKey));
    const income = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
    const expenses = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
    const allIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
    const allExpenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
    const initBal = accounts.reduce((s, a) => s + Number(a.initial_balance), 0);
    const totalBalance = initBal + allIncome - allExpenses;

    const spentByCat: Record<string, number> = {};
    monthTx.filter(t => t.type === 'expense').forEach(t => {
      spentByCat[t.category_id] = (spentByCat[t.category_id] || 0) + Number(t.amount);
    });

    const budgetCats = categories.filter(c => c.type === 'expense' && c.slug !== 'savings_cat');
    const totalBudget = budgetCats.reduce((s, c) => s + Number(c.monthly_limit), 0);
    const spentOperating = budgetCats.reduce((s, c) => s + (spentByCat[c.id] || 0), 0);

    return { income, expenses, totalBalance, totalBudget, spentOperating, spentByCat, budgetCats };
  }, [transactions, accounts, categories, monthKey]);

  const coupleBalance = useMemo(() => {
    if (members.length < 2) {
      return { ready: false, netM1: 0, totalShared: 0, fairShare: 0, paidByM1: 0, paidByM2: 0, m1: members[0], m2: members[0], sharedTx: [] as Transaction[] };
    }
    const [m1, m2] = members;
    const sharedTx = transactions.filter(t => t.type === 'expense' && t.scope === 'shared');
    const paidByM1 = sharedTx.filter(t => t.member_id === m1.id).reduce((s, t) => s + Number(t.amount), 0);
    const paidByM2 = sharedTx.filter(t => t.member_id === m2.id).reduce((s, t) => s + Number(t.amount), 0);
    const totalShared = paidByM1 + paidByM2;
    const fairShare = totalShared / 2;
    let netM1 = paidByM1 - fairShare;
    settlements.forEach(st => {
      if (st.from_member_id === m2.id && st.to_member_id === m1.id) netM1 -= Number(st.amount);
      if (st.from_member_id === m1.id && st.to_member_id === m2.id) netM1 += Number(st.amount);
    });
    return { ready: true, m1, m2, paidByM1, paidByM2, totalShared, fairShare, netM1: Math.round(netM1), sharedTx };
  }, [members, transactions, settlements]);

  const chartData = useMemo(() => {
    return categories
      .filter(c => c.type === 'expense' && (metrics.spentByCat[c.id] || 0) > 0)
      .map(c => ({ name: c.name, value: metrics.spentByCat[c.id], color: c.color }))
      .sort((a, b) => b.value - a.value);
  }, [categories, metrics.spentByCat]);

  const pendingBills = bills.filter(b => b.last_paid_month !== monthKey);

  // Actions
  async function handleAddTx(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseInt(txAmount, 10);
    if (!amount || amount <= 0) return;
    const catId = txCategoryId || categories.find(c => c.type === txType)?.id;
    const { error } = await supabase.from('transactions').insert({
      household_id: initialHousehold.id,
      type: txType,
      amount,
      label: txLabel.trim(),
      category_id: catId,
      account_id: txAccountId || accounts[0]?.id,
      member_id: txMemberId || currentUserId,
      scope: txScope,
      tx_date: txDate,
    });
    if (error) return notify(error.message);
    setTxModalOpen(false);
    setTxAmount('');
    setTxLabel('');
    await refreshAll();
    notify(txType === 'expense' ? 'Dépense enregistrée' : 'Revenu enregistré');
  }

  async function handleDeleteTx(id: string) {
    await supabase.from('transactions').delete().eq('id', id);
    await refreshAll();
    notify('Opération supprimée');
  }

  async function handlePayBill(bill: RecurringBill) {
    await supabase.from('recurring_bills').update({ last_paid_month: monthKey }).eq('id', bill.id);
    await supabase.from('transactions').insert({
      household_id: initialHousehold.id,
      type: 'expense',
      amount: bill.amount,
      label: bill.name,
      category_id: bill.category_id,
      account_id: accounts[0]?.id,
      member_id: currentUserId,
      scope: 'shared',
      tx_date: todayISO(),
    });
    await refreshAll();
    notify(`Facture « ${bill.name} » marquée comme payée`);
  }

  async function handleSaveBudget(e: React.FormEvent) {
    e.preventDefault();
    if (!budgetModalCat) return;
    await supabase
      .from('categories')
      .update({ monthly_limit: parseInt(budgetLimitInput, 10) || 0 })
      .eq('id', budgetModalCat.id);
    setBudgetModalCat(null);
    await refreshAll();
    notify('Plafond budgétaire mis à jour');
  }

  async function handleAddBill(e: React.FormEvent) {
    e.preventDefault();
    await supabase.from('recurring_bills').insert({
      household_id: initialHousehold.id,
      name: billName.trim(),
      amount: parseInt(billAmount, 10),
      due_day: parseInt(billDay, 10),
      category_id: billCatId || categories.find(c => c.type === 'expense')?.id,
    });
    setBillModalOpen(false);
    setBillName('');
    setBillAmount('');
    await refreshAll();
    notify('Facture ajoutée');
  }

  async function handleAddGoal(e: React.FormEvent) {
    e.preventDefault();
    const palette = ['#0F766E', '#4F46E5', '#D97706', '#0284C7', '#E11D48'];
    await supabase.from('savings_goals').insert({
      household_id: initialHousehold.id,
      name: goalName.trim(),
      target_amount: parseInt(goalTarget, 10),
      current_amount: 0,
      deadline: goalDeadline,
      color: palette[goals.length % palette.length],
    });
    setGoalModalOpen(false);
    setGoalName('');
    setGoalTarget('');
    await refreshAll();
    notify("Objectif d'épargne créé");
  }

  async function handleContributeGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!contribGoal) return;
    const amount = parseInt(contribAmount, 10);
    if (!amount || amount <= 0) return;
    const savingsCat = categories.find(c => c.slug === 'savings_cat') || categories.find(c => c.type === 'expense');
    await supabase
      .from('savings_goals')
      .update({ current_amount: Number(contribGoal.current_amount) + amount })
      .eq('id', contribGoal.id);
    if (savingsCat) {
      await supabase.from('transactions').insert({
        household_id: initialHousehold.id,
        type: 'expense',
        amount,
        label: `Épargne : ${contribGoal.name}`,
        category_id: savingsCat.id,
        account_id: accounts[0]?.id,
        member_id: currentUserId,
        scope: 'shared',
        tx_date: todayISO(),
      });
    }
    setContribGoal(null);
    setContribAmount('');
    await refreshAll();
    notify(`Versement ajouté à « ${contribGoal.name} »`);
  }

  async function handleSettle(e: React.FormEvent) {
    e.preventDefault();
    if (!coupleBalance.ready) return;
    const amount = parseInt(settleAmount, 10);
    if (!amount || amount <= 0) return;
    const from = coupleBalance.netM1 >= 0 ? coupleBalance.m2.id : coupleBalance.m1.id;
    const to = coupleBalance.netM1 >= 0 ? coupleBalance.m1.id : coupleBalance.m2.id;
    await supabase.from('settlements').insert({
      household_id: initialHousehold.id,
      from_member_id: from,
      to_member_id: to,
      amount,
      note: settleNote.trim() || null,
      settled_date: todayISO(),
    });
    setSettleModalOpen(false);
    setSettleNote('');
    await refreshAll();
    notify('Remboursement enregistré');
  }
async function handleUpdateAccountBalance(accountId: string, rawValue: string) {
  const newBalance = parseInt(rawValue, 10) || 0;
  await supabase
    .from('accounts')
    .update({ initial_balance: newBalance })
    .eq('id', accountId);
  await refreshAll();
  notify('Solde initial mis à jour');
}

async function handleResetAccounting() {
  setResetting(true);
  const hId = initialHousehold.id;
  await Promise.all([
    supabase.from('transactions').delete().eq('household_id', hId),
    supabase.from('settlements').delete().eq('household_id', hId),
    supabase.from('accounts').update({ initial_balance: 0 }).eq('household_id', hId),
    supabase.from('savings_goals').update({ current_amount: 0 }).eq('household_id', hId),
    supabase.from('recurring_bills').update({ last_paid_month: null }).eq('household_id', hId),
  ]);
  await refreshAll();
  setResetting(false);
  setConfirmReset(false);
  setSettingsOpen(false);
  notify('Comptabilité réinitialisée à 0 FBu');
}


  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  const filteredTx = transactions.filter(t => {
    if (filterType !== 'all' && t.type !== filterType) return false;
    if (filterScope !== 'all' && t.scope !== filterScope) return false;
    if (search) {
      const cat = getCategory(t.category_id)?.name.toLowerCase() || '';
      if (!t.label.toLowerCase().includes(search.toLowerCase()) && !cat.includes(search.toLowerCase())) return false;
    }
    return true;
  });

  const navItems: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { key: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
    { key: 'budgets', label: 'Budgets & factures', icon: PieChartIcon },
    { key: 'savings', label: 'Épargne', icon: PiggyBank },
    { key: 'balance', label: 'Balance du couple', icon: Scale },
    { key: 'reports', label: 'Bilans & historique', icon: BarChart3 },

  ];

  const remaining = metrics.totalBalance;
  const usagePct = metrics.totalBudget > 0 ? Math.round((metrics.spentOperating / metrics.totalBudget) * 100) : 0;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-stone-200 sticky top-0 h-screen">
        <div className="p-5 flex items-center gap-3 border-b border-stone-100">
          <div className="w-10 h-10 rounded-xl bg-brand-700 text-white flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-stone-900 truncate">{initialHousehold.name}</div>
            <div className="text-xs text-stone-500">FoyerBIF • Temps réel</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors ${
                  active ? 'bg-brand-50 text-brand-800 font-semibold' : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-stone-100 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              setTxType('expense');
              setTxCategoryId(categories.find(c => c.type === 'expense')?.id || '');
              setTxModalOpen(true);
            }}
            className="w-full py-2.5 px-4 bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle opération</span>
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="w-full flex items-center justify-center gap-2 text-xs font-medium text-stone-500 hover:text-stone-800 py-1.5"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Invitation &amp; compte</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 lg:pb-10">
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-stone-200 px-4 lg:px-8 py-3">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <div>
              <h1 className="text-base sm:text-lg font-bold text-stone-900">
                {navItems.find(n => n.key === tab)?.label}
              </h1>
              <p className="text-xs text-stone-500 flex items-center gap-1.5">
                <span>{monthKey}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="text-brand-700 font-medium">Synchronisé</span>
              </p>
            </div>
            <div className="flex items-center gap-1 lg:hidden">
  <button
    type="button"
    onClick={() => setTab('reports')}
    title="Bilans & historique"
    className={`p-2 rounded-lg transition-colors ${tab === 'reports' ? 'bg-brand-50 text-brand-700' : 'text-stone-500 hover:bg-stone-100'}`}
  >
    <BarChart3 className="w-5 h-5" />
  </button>
  <button
    type="button"
    onClick={() => setSettingsOpen(true)}
    title="Invitation & compte"
    className="p-2 rounded-lg text-stone-500 hover:bg-stone-100"
  >
    <Settings className="w-5 h-5" />
  </button>
  </div>
</div>

        </header>

        <main className="flex-1 px-4 lg:px-8 py-5 max-w-5xl w-full mx-auto space-y-5">
          {tab === 'dashboard' && (
            <div className="space-y-5">
              {/* Alertes */}
              <div className="space-y-2">
                {metrics.budgetCats.map(c => {
                  const spent = metrics.spentByCat[c.id] || 0;
                  const pct = c.monthly_limit > 0 ? Math.round((spent / c.monthly_limit) * 100) : 0;
                  if (pct < 80) return null;
                  const over = pct >= 100;
                  return (
                    <div
                      key={c.id}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs ${
                        over ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}
                    >
                      {over ? <AlertCircle className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                      <span>
                        Budget <strong>{c.name}</strong> {over ? 'dépassé' : 'presque atteint'} ({pct} % — {formatBIF(spent)} / {formatBIF(c.monthly_limit)})
                      </span>
                    </div>
                  );
                })}
                {pendingBills.length > 0 && (
                  <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border bg-white border-stone-200 text-stone-700 text-xs">
                    <CalendarClock className="w-4 h-4 shrink-0 text-brand-700" />
                    <span>{pendingBills.length} facture(s) à payer ce mois-ci ({formatBIF(pendingBills.reduce((s, b) => s + Number(b.amount), 0))})</span>
                  </div>
                )}
              </div>

              {/* KPIs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="card p-4 bg-brand-800 text-white border-brand-800">
                  <div className="flex items-center justify-between text-brand-100 text-xs mb-1">
                    <span>Solde total foyer</span>
                    <Landmark className="w-4 h-4" />
                  </div>
                  <div className="text-2xl font-extrabold tabular-nums">{formatBIF(metrics.totalBalance)}</div>
                  <div className="text-[11px] text-brand-200 mt-1">{accounts.length} comptes actifs</div>
                </div>
                <div className="card p-4">
                  <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
                    <span>Revenus du mois</span>
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-xl font-bold tabular-nums">{formatBIF(metrics.income)}</div>
                </div>
                <div className="card p-4">
                  <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
                    <span>Dépenses du mois</span>
                    <TrendingDown className="w-4 h-4 text-rose-600" />
                  </div>
                  <div className="text-xl font-bold tabular-nums">{formatBIF(metrics.expenses)}</div>
                  <div className="text-[11px] text-stone-500 mt-1">{usagePct} % du budget</div>
                </div>
                <div className="card p-4">
                  <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
                    <span>Reste à dépenser</span>
                    <WalletCards className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className={`text-xl font-bold tabular-nums ${remaining < 0 ? 'text-rose-600' : 'text-stone-900'}`}>
                    {formatBIF(remaining)}
                  </div>
                </div>
              </div>

              {/* Chart + Upcoming */}
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                <div className="card p-5 lg:col-span-3">
                  <h2 className="font-bold text-stone-900 text-sm mb-3">Répartition des dépenses</h2>
                  {chartData.length === 0 ? (
                    <p className="text-xs text-stone-500 py-10 text-center">Ajoute une première dépense pour voir le graphique.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={chartData} dataKey="value" innerRadius={55} outerRadius={85} paddingAngle={2}>
                              {chartData.map(entry => <Cell key={entry.name} fill={entry.color} />)}
                            </Pie>
                            <Tooltip formatter={(v: number) => formatBIF(v)} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="space-y-2 text-xs">
                        {chartData.map(d => (
                          <div key={d.name} className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.color }} />
                              <span className="truncate text-stone-700">{d.name}</span>
                            </div>
                            <span className="font-semibold tabular-nums">{formatBIF(d.value)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-4 lg:col-span-2">
                  <div className="card p-4">
                    <h2 className="font-bold text-stone-900 text-sm mb-2">Équilibre à deux</h2>
                    {!coupleBalance.ready ? (
                      <p className="text-xs text-stone-500">Partage ton code d&apos;invitation dans <strong>Invitation &amp; compte</strong> pour activer la balance à deux.</p>
                    ) : coupleBalance.netM1 === 0 ? (
                      <div className="text-sm font-semibold text-emerald-700">Comptes équilibrés</div>
                    ) : (
                      <div className="text-sm font-semibold text-stone-900">
                        {coupleBalance.netM1 > 0 ? coupleBalance.m2.display_name : coupleBalance.m1.display_name} doit{' '}
                        <span className="text-brand-700 tabular-nums">{formatBIF(Math.abs(coupleBalance.netM1))}</span> à{' '}
                        {coupleBalance.netM1 > 0 ? coupleBalance.m1.display_name : coupleBalance.m2.display_name}
                      </div>
                    )}
                  </div>

                  <div className="card p-4 space-y-2.5">
                    <h2 className="font-bold text-stone-900 text-sm">Factures à venir</h2>
                    {pendingBills.length === 0 ? (
                      <p className="text-xs text-stone-500">Toutes les factures du mois sont payées.</p>
                    ) : pendingBills.slice(0, 3).map(b => (
                      <div key={b.id} className="flex items-center justify-between text-xs gap-2">
                        <div>
                          <div className="font-semibold text-stone-800">{b.name}</div>
                          <div className="text-stone-500">Le {b.due_day} du mois</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handlePayBill(b)}
                          className="px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 font-semibold hover:bg-brand-100"
                        >
                          Payer {formatBIF(b.amount)}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'transactions' && (
            <div className="space-y-4">
              <div className="card p-4 flex flex-wrap gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Rechercher..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl"
                  />
                </div>
                <select value={filterType} onChange={(e) => setFilterType(e.target.value as 'all' | 'expense' | 'income')} className="text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2">
                  <option value="all">Tous types</option>
                  <option value="expense">Dépenses</option>
                  <option value="income">Revenus</option>
                </select>
                <select value={filterScope} onChange={(e) => setFilterScope(e.target.value as 'all' | 'shared' | 'personal')} className="text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2">
                  <option value="all">Commun &amp; perso</option>
                  <option value="shared">Commun</option>
                  <option value="personal">Personnel</option>
                </select>
              </div>
              <div className="card divide-y divide-stone-100">
                {filteredTx.length === 0 ? (
                  <p className="p-8 text-center text-sm text-stone-500">Aucune opération trouvée.</p>
                ) : filteredTx.map(tx => {
                  const cat = getCategory(tx.category_id);
                  const member = getMember(tx.member_id);
                  return (
                    <div key={tx.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-stone-900">{tx.label}</div>
                        <div className="text-xs text-stone-500">
                          {formatDateFR(tx.tx_date)} • {cat?.name} • {member?.display_name} • {tx.scope === 'shared' ? 'Commun' : 'Perso'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-bold tabular-nums ${tx.type === 'income' ? 'text-emerald-600' : 'text-stone-900'}`}>
                          {tx.type === 'income' ? '+' : '−'}{formatBIF(tx.amount)}
                        </span>
                        <button type="button" onClick={() => handleDeleteTx(tx.id)} className="p-1.5 text-stone-400 hover:text-rose-600">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'budgets' && (
            <div className="space-y-5">
              <div className="card p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {metrics.budgetCats.map(c => {
                  const spent = metrics.spentByCat[c.id] || 0;
                  const pct = c.monthly_limit > 0 ? Math.round((spent / c.monthly_limit) * 100) : 0;
                  const barColor = pct >= 100 ? '#E11D48' : pct >= 80 ? '#D97706' : '#0D9488';
                  return (
                    <div key={c.id} className="p-4 rounded-xl border border-stone-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm">{c.name}</span>
                        <button
                          type="button"
                          onClick={() => { setBudgetModalCat(c); setBudgetLimitInput(String(c.monthly_limit)); }}
                          className="p-1 text-stone-400 hover:text-stone-800"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${Math.min(100, pct)}%`, background: barColor }} />
                      </div>
                      <div className="flex justify-between text-xs tabular-nums">
                        <span>{formatBIF(spent)} / {formatBIF(c.monthly_limit)}</span>
                        <span className="font-bold" style={{ color: barColor }}>{pct} %</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-sm">Factures récurrentes</h2>
                  <button type="button" onClick={() => setBillModalOpen(true)} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-brand-50 text-brand-800">
                    + Nouvelle facture
                  </button>
                </div>
                {bills.map(b => {
                  const paid = b.last_paid_month === monthKey;
                  return (
                    <div key={b.id} className="py-2 flex items-center justify-between border-t border-stone-100">
                      <div className="flex items-center gap-2.5">
                        {paid ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Clock className="w-4 h-4 text-amber-600" />}
                        <div>
                          <div className="text-sm font-semibold">{b.name}</div>
                          <div className="text-xs text-stone-500">Échéance le {b.due_day}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold tabular-nums">{formatBIF(b.amount)}</span>
                        {!paid && (
                          <button type="button" onClick={() => handlePayBill(b)} className="text-xs px-3 py-1 rounded-lg bg-brand-700 text-white font-semibold">
                            Payer
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'savings' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button type="button" onClick={() => setGoalModalOpen(true)} className="px-4 py-2 bg-brand-700 text-white text-sm font-semibold rounded-xl">
                  + Nouvel objectif
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {goals.map(g => {
                  const pct = Math.min(100, Math.round((Number(g.current_amount) / Number(g.target_amount)) * 100));
                  return (
                    <div key={g.id} className="card p-5 space-y-3">
                      <div className="flex justify-between">
                        <div>
                          <h3 className="font-bold text-sm">{g.name}</h3>
                          <p className="text-xs text-stone-500">Échéance : {g.deadline}</p>
                        </div>
                        <span className="text-xs font-bold tabular-nums" style={{ color: g.color }}>{pct} %</span>
                      </div>
                      <div className="text-xl font-extrabold tabular-nums">{formatBIF(g.current_amount)}</div>
                      <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: g.color }} />
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-stone-500">Cible : {formatBIF(g.target_amount)}</span>
                        <button type="button" onClick={() => { setContribGoal(g); setContribAmount(''); }} className="px-3 py-1 rounded-lg bg-brand-50 text-brand-800 font-semibold">
                          + Verser
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'balance' && (
            <div className="space-y-4">
              <div className="card p-6 text-center">
                {!coupleBalance.ready ? (
                  <p className="text-sm text-stone-600">Invite ton/ta partenaire avec le code <strong>{initialHousehold.invite_code}</strong>.</p>
                ) : coupleBalance.netM1 === 0 ? (
                  <div className="text-lg font-bold text-emerald-700">Vous êtes parfaitement à jour</div>
                ) : (
                  <>
                    <div className="text-xs uppercase tracking-wider text-stone-400 font-semibold">Solde à équilibrer</div>
                    <div className="text-3xl font-extrabold text-brand-700 tabular-nums mt-1">{formatBIF(Math.abs(coupleBalance.netM1))}</div>
                    <p className="text-sm text-stone-700 mt-1">
                      <strong>{coupleBalance.netM1 > 0 ? coupleBalance.m2.display_name : coupleBalance.m1.display_name}</strong> doit ce montant à{' '}
                      <strong>{coupleBalance.netM1 > 0 ? coupleBalance.m1.display_name : coupleBalance.m2.display_name}</strong>
                    </p>
                    <button
                      type="button"
                      onClick={() => { setSettleAmount(String(Math.abs(coupleBalance.netM1))); setSettleModalOpen(true); }}
                      className="mt-4 px-5 py-2.5 bg-brand-700 text-white text-sm font-semibold rounded-xl"
                    >
                      Enregistrer un remboursement
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
          {tab === 'reports' && (
  <ReportsView transactions={transactions} categories={categories} members={members} />
)}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-stone-200 px-2 h-16 grid grid-cols-5 items-center">
        <button type="button" onClick={() => setTab('dashboard')} className={`flex flex-col items-center text-[10px] ${tab === 'dashboard' ? 'text-brand-700 font-semibold' : 'text-stone-500'}`}>
          <LayoutDashboard className="w-5 h-5" /><span>Accueil</span>
        </button>
        <button type="button" onClick={() => setTab('transactions')} className={`flex flex-col items-center text-[10px] ${tab === 'transactions' ? 'text-brand-700 font-semibold' : 'text-stone-500'}`}>
          <ArrowLeftRight className="w-5 h-5" /><span>Opérations</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setTxType('expense');
            setTxCategoryId(categories.find(c => c.type === 'expense')?.id || '');
            setTxModalOpen(true);
          }}
          className="flex justify-center"
        >
          <span className="w-12 h-12 rounded-2xl bg-brand-700 text-white flex items-center justify-center -mt-4 border-4 border-white shadow-lg">
            <Plus className="w-6 h-6" />
          </span>
        </button>
        <button type="button" onClick={() => setTab('budgets')} className={`flex flex-col items-center text-[10px] ${tab === 'budgets' ? 'text-brand-700 font-semibold' : 'text-stone-500'}`}>
          <PieChartIcon className="w-5 h-5" /><span>Budgets</span>
        </button>
        <button type="button" onClick={() => setTab('balance')} className={`flex flex-col items-center text-[10px] ${tab === 'balance' ? 'text-brand-700 font-semibold' : 'text-stone-500'}`}>
          <Scale className="w-5 h-5" /><span>À deux</span>
        </button>
      </nav>

      {/* Modal Transaction */}
      {txModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form onSubmit={handleAddTx} className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-3.5">
            <div className="flex justify-between items-center">
              <h3 className="font-bold">Nouvelle opération</h3>
              <button type="button" onClick={() => setTxModalOpen(false)}><X className="w-5 h-5 text-stone-400" /></button>
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-xl text-sm font-semibold">
              <button type="button" onClick={() => setTxType('expense')} className={`py-2 rounded-lg ${txType === 'expense' ? 'bg-white text-rose-600 shadow-sm' : 'text-stone-500'}`}>Dépense</button>
              <button type="button" onClick={() => setTxType('income')} className={`py-2 rounded-lg ${txType === 'income' ? 'bg-white text-emerald-600 shadow-sm' : 'text-stone-500'}`}>Revenu</button>
            </div>
            <input type="number" required min="1" placeholder="Montant (FBu)" value={txAmount} onChange={e => setTxAmount(e.target.value)} className="w-full px-3.5 py-3 text-lg font-bold bg-stone-50 border border-stone-200 rounded-xl" />
            <input type="text" required placeholder="Libellé" value={txLabel} onChange={e => setTxLabel(e.target.value)} className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl" />
            <div className="grid grid-cols-2 gap-2">
              <select value={txCategoryId} onChange={e => setTxCategoryId(e.target.value)} className="px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl">
                {categories.filter(c => c.type === txType).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input type="date" value={txDate} onChange={e => setTxDate(e.target.value)} className="px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={txAccountId} onChange={e => setTxAccountId(e.target.value)} className="px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl">
                {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
              <select value={txMemberId} onChange={e => setTxMemberId(e.target.value)} className="px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl">
                {members.map(m => <option key={m.id} value={m.id}>{m.display_name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button type="button" onClick={() => setTxScope('shared')} className={`py-2 rounded-xl border font-semibold ${txScope === 'shared' ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-stone-200'}`}>Commun (50/50)</button>
              <button type="button" onClick={() => setTxScope('personal')} className={`py-2 rounded-xl border font-semibold ${txScope === 'personal' ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-stone-200'}`}>Personnel</button>
            </div>
            <button type="submit" className="w-full py-3 bg-brand-700 text-white font-semibold rounded-xl">Enregistrer</button>
          </form>
        </div>
      )}

      {/* Modal Budget */}
      {budgetModalCat && (
        <div className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4">
          <form onSubmit={handleSaveBudget} className="bg-white w-full max-w-sm rounded-2xl p-5 space-y-3.5">
            <h3 className="font-bold">Plafond : {budgetModalCat.name}</h3>
            <input type="number" min="0" required value={budgetLimitInput} onChange={e => setBudgetLimitInput(e.target.value)} className="w-full px-3 py-2.5 text-lg font-bold bg-stone-50 border border-stone-200 rounded-xl" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setBudgetModalCat(null)} className="flex-1 py-2 border border-stone-200 rounded-xl text-sm">Annuler</button>
              <button type="submit" className="flex-1 py-2 bg-brand-700 text-white rounded-xl text-sm font-semibold">Valider</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Bill */}
      {billModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4">
          <form onSubmit={handleAddBill} className="bg-white w-full max-w-sm rounded-2xl p-5 space-y-3">
            <h3 className="font-bold">Nouvelle facture récurrente</h3>
            <input type="text" required placeholder="Nom" value={billName} onChange={e => setBillName(e.target.value)} className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" required min="1" placeholder="Montant" value={billAmount} onChange={e => setBillAmount(e.target.value)} className="px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl" />
              <input type="number" required min="1" max="31" value={billDay} onChange={e => setBillDay(e.target.value)} className="px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl" />
            </div>
            <select value={billCatId} onChange={e => setBillCatId(e.target.value)} className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl">
              {categories.filter(c => c.type === 'expense').map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <div className="flex gap-2">
              <button type="button" onClick={() => setBillModalOpen(false)} className="flex-1 py-2 border border-stone-200 rounded-xl text-sm">Annuler</button>
              <button type="submit" className="flex-1 py-2 bg-brand-700 text-white rounded-xl text-sm font-semibold">Ajouter</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Goal */}
      {goalModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4">
          <form onSubmit={handleAddGoal} className="bg-white w-full max-w-sm rounded-2xl p-5 space-y-3">
            <h3 className="font-bold">Nouvel objectif d&apos;épargne</h3>
            <input type="text" required placeholder="Nom du projet" value={goalName} onChange={e => setGoalName(e.target.value)} className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl" />
            <input type="number" required min="1000" placeholder="Cible (FBu)" value={goalTarget} onChange={e => setGoalTarget(e.target.value)} className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl" />
            <input type="month" required value={goalDeadline} onChange={e => setGoalDeadline(e.target.value)} className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setGoalModalOpen(false)} className="flex-1 py-2 border border-stone-200 rounded-xl text-sm">Annuler</button>
              <button type="submit" className="flex-1 py-2 bg-brand-700 text-white rounded-xl text-sm font-semibold">Créer</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Contribute */}
      {contribGoal && (
        <div className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4">
          <form onSubmit={handleContributeGoal} className="bg-white w-full max-w-sm rounded-2xl p-5 space-y-3">
            <h3 className="font-bold">Verser : {contribGoal.name}</h3>
            <input type="number" required min="1" placeholder="Montant (FBu)" value={contribAmount} onChange={e => setContribAmount(e.target.value)} className="w-full px-3 py-2.5 text-lg font-bold bg-stone-50 border border-stone-200 rounded-xl" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setContribGoal(null)} className="flex-1 py-2 border border-stone-200 rounded-xl text-sm">Annuler</button>
              <button type="submit" className="flex-1 py-2 bg-brand-700 text-white rounded-xl text-sm font-semibold">Confirmer</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Settle */}
      {settleModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4">
          <form onSubmit={handleSettle} className="bg-white w-full max-w-sm rounded-2xl p-5 space-y-3">
            <h3 className="font-bold">Enregistrer un remboursement</h3>
            <input type="number" required min="1" value={settleAmount} onChange={e => setSettleAmount(e.target.value)} className="w-full px-3 py-2.5 text-lg font-bold bg-stone-50 border border-stone-200 rounded-xl" />
            <input type="text" placeholder="Note (optionnel)" value={settleNote} onChange={e => setSettleNote(e.target.value)} className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setSettleModalOpen(false)} className="flex-1 py-2 border border-stone-200 rounded-xl text-sm">Annuler</button>
              <button type="submit" className="flex-1 py-2 bg-brand-700 text-white rounded-xl text-sm font-semibold">Valider</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Settings */}
      {settingsOpen && (
  <div className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4">
    <div className="bg-white w-full max-w-sm rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
      <div className="flex justify-between items-center">
        <h3 className="font-bold">Invitation &amp; compte</h3>
        <button type="button" onClick={() => { setSettingsOpen(false); setConfirmReset(false); }}>
          <X className="w-5 h-5 text-stone-400" />
        </button>
      </div>

      <div className="p-3.5 rounded-xl bg-brand-50 border border-brand-200 space-y-1.5">
        <div className="text-xs font-semibold text-brand-900">Code d&apos;invitation pour ta femme</div>
        <div className="flex items-center justify-between">
          <span className="font-mono text-lg font-bold tracking-widest text-brand-800">{initialHousehold.invite_code}</span>
          <button
            type="button"
            onClick={() => { navigator.clipboard?.writeText(initialHousehold.invite_code); notify('Code copié'); }}
            className="p-2 rounded-lg bg-white text-brand-700 border border-brand-200"
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-semibold text-stone-700">Soldes initiaux des comptes (FBu)</div>
        {accounts.map(acc => (
          <div key={acc.id} className="flex items-center justify-between gap-2 text-xs">
            <span className="text-stone-600 truncate">{acc.name}</span>
            <input
              type="number"
              defaultValue={acc.initial_balance}
              onBlur={(e) => handleUpdateAccountBalance(acc.id, e.target.value)}
              className="w-28 px-2.5 py-1.5 text-right font-semibold tabular-nums bg-stone-50 border border-stone-200 rounded-lg"
            />
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-stone-100 space-y-2">
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full py-2.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100"
          >
            Repartir de zéro (effacer les opérations)
          </button>
        ) : (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
            <p className="text-xs text-rose-800">
              Toutes les transactions, remboursements et soldes seront remis à <strong>0 FBu</strong>. Continuer ?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 py-1.5 rounded-lg bg-white border border-stone-200 text-xs font-medium"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={handleResetAccounting}
                className="flex-1 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold disabled:opacity-60"
              >
                {resetting ? 'Réinitialisation...' : 'Confirmer'}
              </button>
            </div>
          </div>
        )}
      </div>

      <button type="button" onClick={handleSignOut} className="w-full py-2.5 rounded-xl border border-rose-200 text-rose-600 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-rose-50">
        <LogOut className="w-4 h-4" />
        <span>Se déconnecter</span>
      </button>
    </div>
  </div>
)}


      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

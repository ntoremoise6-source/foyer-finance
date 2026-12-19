export type Member = {
  id: string;
  household_id: string;
  display_name: string;
  color: string;
  bg_color: string;
  role: string;
};

export type Account = {
  id: string;
  household_id: string;
  name: string;
  initial_balance: number;
};

export type Category = {
  id: string;
  household_id: string;
  slug: string;
  name: string;
  monthly_limit: number;
  color: string;
  icon: string;
  type: 'expense' | 'income';
};

export type Transaction = {
  id: string;
  household_id: string;
  type: 'expense' | 'income';
  amount: number;
  label: string;
  category_id: string;
  account_id: string;
  member_id: string;
  scope: 'shared' | 'personal';
  tx_date: string;
};

export type RecurringBill = {
  id: string;
  household_id: string;
  name: string;
  amount: number;
  due_day: number;
  category_id: string;
  last_paid_month: string | null;
};

export type SavingsGoal = {
  id: string;
  household_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string;
  color: string;
};

export type Settlement = {
  id: string;
  household_id: string;
  from_member_id: string;
  to_member_id: string;
  amount: number;
  note: string | null;
  settled_date: string;
};

export type Household = {
  id: string;
  name: string;
  invite_code: string;
  currency: string;
};

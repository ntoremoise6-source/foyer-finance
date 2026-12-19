'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, TrendingUp, TrendingDown, Wallet } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { formatBIF } from '@/lib/format';
import type { Category, Transaction, Member } from '@/types/finance';

type PeriodMode = 'monthly' | 'quarterly' | 'semiannual' | 'annual';

const MONTHS_FR = [
  'Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin',
  'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.',
];

type Props = {
  transactions: Transaction[];
  categories: Category[];
  members: Member[];
};

export function ReportsView({ transactions, categories, members }: Props) {
  const now = new Date();
  const [mode, setMode] = useState<PeriodMode>('monthly');
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth()); // 0-11
  const [quarter, setQuarter] = useState(Math.floor(now.getMonth() / 3)); // 0-3
  const [half, setHalf] = useState(now.getMonth() < 6 ? 0 : 1); // 0-1

  const periodRange = useMemo(() => {
    let startMonth = 0;
    let endMonth = 11;
    let label = `${year}`;

    if (mode === 'monthly') {
      startMonth = month;
      endMonth = month;
      label = `${MONTHS_FR[month]} ${year}`;
    } else if (mode === 'quarterly') {
      startMonth = quarter * 3;
      endMonth = startMonth + 2;
      label = `T${quarter + 1} ${year} (${MONTHS_FR[startMonth]} – ${MONTHS_FR[endMonth]})`;
    } else if (mode === 'semiannual') {
      startMonth = half * 6;
      endMonth = startMonth + 5;
      label = `S${half + 1} ${year} (${MONTHS_FR[startMonth]} – ${MONTHS_FR[endMonth]})`;
    }

    const startKey = `${year}-${String(startMonth + 1).padStart(2, '0')}`;
    const endKey = `${year}-${String(endMonth + 1).padStart(2, '0')}`;
    const monthKeys: { key: string; label: string }[] = [];
    for (let m = startMonth; m <= endMonth; m++) {
      monthKeys.push({
        key: `${year}-${String(m + 1).padStart(2, '0')}`,
        label: MONTHS_FR[m],
      });
    }

    return { startKey, endKey, label, monthKeys };
  }, [mode, year, month, quarter, half]);

  function step(delta: number) {
    if (mode === 'monthly') {
      const next = month + delta;
      if (next < 0) { setMonth(11); setYear(y => y - 1); }
      else if (next > 11) { setMonth(0); setYear(y => y + 1); }
      else setMonth(next);
    } else if (mode === 'quarterly') {
      const next = quarter + delta;
      if (next < 0) { setQuarter(3); setYear(y => y - 1); }
      else if (next > 3) { setQuarter(0); setYear(y => y + 1); }
      else setQuarter(next);
    } else if (mode === 'semiannual') {
      const next = half + delta;
      if (next < 0) { setHalf(1); setYear(y => y - 1); }
      else if (next > 1) { setHalf(0); setYear(y => y + 1); }
      else setHalf(next);
    } else {
      setYear(y => y + delta);
    }
  }

  const periodTx = useMemo(() => {
    return transactions.filter(t => {
      const mk = t.tx_date.slice(0, 7);
      return mk >= periodRange.startKey && mk <= periodRange.endKey;
    });
  }, [transactions, periodRange]);

  const totals = useMemo(() => {
    const income = periodTx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
    const expenses = periodTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
    const net = income - expenses;
    const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;
    return { income, expenses, net, savingsRate };
  }, [periodTx]);

  const monthlySeries = useMemo(() => {
    return periodRange.monthKeys.map(({ key, label }) => {
      const mTx = periodTx.filter(t => t.tx_date.startsWith(key));
      return {
        label,
        Revenus: mTx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0),
        Dépenses: mTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0),
      };
    });
  }, [periodRange, periodTx]);

  const byCategory = useMemo(() => {
    const map: Record<string, number> = {};
    periodTx.filter(t => t.type === 'expense').forEach(t => {
      map[t.category_id] = (map[t.category_id] || 0) + Number(t.amount);
    });
    const total = Object.values(map).reduce((s, v) => s + v, 0) || 1;
    return categories
      .filter(c => c.type === 'expense' && (map[c.id] || 0) > 0)
      .map(c => ({
        id: c.id,
        name: c.name,
        color: c.color,
        amount: map[c.id],
        pct: Math.round((map[c.id] / total) * 100),
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [periodTx, categories]);

  function exportCSV() {
    const catName = (id: string) => categories.find(c => c.id === id)?.name || '';
    const memName = (id: string) => members.find(m => m.id === id)?.display_name || '';
    const header = ['Date', 'Type', 'Libellé', 'Catégorie', 'Membre', 'Portée', 'Montant (FBu)'];
    const rows = periodTx
      .slice()
      .sort((a, b) => a.tx_date.localeCompare(b.tx_date))
      .map(t => [
        t.tx_date,
        t.type === 'income' ? 'Revenu' : 'Dépense',
        `"${t.label.replace(/"/g, '""')}"`,
        `"${catName(t.category_id)}"`,
        `"${memName(t.member_id)}"`,
        t.scope === 'shared' ? 'Commun' : 'Personnel',
        String(t.amount),
      ]);
    const csv = '\uFEFF' + [header.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bilan-foyer-bif-${periodRange.startKey}_${periodRange.endKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Sélecteur de période */}
      <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="grid grid-cols-4 gap-1 p-1 bg-stone-100 rounded-xl text-xs font-semibold">
          {([
            ['monthly', 'Mensuel'],
            ['quarterly', 'Trimestriel'],
            ['semiannual', 'Semestriel'],
            ['annual', 'Annuel'],
          ] as [PeriodMode, string][]).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setMode(k)}
              className={`px-2.5 py-2 rounded-lg transition-colors ${mode === k ? 'bg-white text-brand-800 shadow-sm' : 'text-stone-500 hover:text-stone-800'}`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <div className="flex items-center gap-1.5 bg-stone-50 border border-stone-200 rounded-xl px-2 py-1">
            <button type="button" onClick={() => step(-1)} className="p-1 text-stone-600 hover:bg-stone-200 rounded-lg">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold text-stone-800 min-w-[120px] text-center">{periodRange.label}</span>
            <button type="button" onClick={() => step(1)} className="p-1 text-stone-600 hover:bg-stone-200 rounded-lg">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={exportCSV}
            disabled={periodTx.length === 0}
            className="px-3 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="card p-4">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span>Revenus</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold tabular-nums text-emerald-700">{formatBIF(totals.income)}</div>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span>Dépenses</span>
            <TrendingDown className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-xl font-bold tabular-nums text-stone-900">{formatBIF(totals.expenses)}</div>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span>Solde net / Épargne</span>
            <Wallet className="w-4 h-4 text-brand-700" />
          </div>
          <div className={`text-xl font-bold tabular-nums ${totals.net < 0 ? 'text-rose-600' : 'text-brand-800'}`}>
            {totals.net >= 0 ? '+' : '−'}{formatBIF(Math.abs(totals.net))}
          </div>
          {totals.income > 0 && (
            <div className="text-[11px] text-stone-500 mt-1">Taux d&apos;épargne : {totals.savingsRate} %</div>
          )}
        </div>
      </div>

      {/* Graphique Revenus vs Dépenses */}
      <div className="card p-5">
        <h2 className="font-bold text-stone-900 text-sm mb-4">Revenus vs dépenses</h2>
        {periodTx.length === 0 ? (
          <p className="text-xs text-stone-500 py-10 text-center">Aucune opération sur cette période.</p>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} width={70} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: number) => formatBIF(v)} />
                <Bar dataKey="Revenus" fill="#0D9488" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Dépenses" fill="#E11D48" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Répartition par catégorie */}
      <div className="card p-5 space-y-3">
        <h2 className="font-bold text-stone-900 text-sm">Détail des dépenses par catégorie</h2>
        {byCategory.length === 0 ? (
          <p className="text-xs text-stone-500">Aucune dépense enregistrée sur cette période.</p>
        ) : (
          <div className="space-y-3">
            {byCategory.map(c => (
              <div key={c.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-stone-800">{c.name}</span>
                  <span className="tabular-nums font-bold text-stone-900">
                    {formatBIF(c.amount)} <span className="text-stone-400 font-normal">({c.pct} %)</span>
                  </span>
                </div>
                <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${c.pct}%`, background: c.color }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

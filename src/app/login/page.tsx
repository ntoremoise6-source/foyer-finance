'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Wallet, ArrowRight } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'create' | 'join'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [householdName, setHouseholdName] = useState('Notre Foyer');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const configured = isSupabaseConfigured();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!configured) {
      setError('Configure NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY dans .env.local.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        window.location.href = '/';
        return;
      }

      const { error: signUpErr } = await supabase.auth.signUp({ email, password });
      if (signUpErr) throw signUpErr;

      if (mode === 'create') {
        const { error: rpcErr } = await supabase.rpc('create_household_and_profile', {
          p_household_name: householdName,
          p_display_name: displayName,
        });
        if (rpcErr) throw rpcErr;
      } else {
        const { error: rpcErr } = await supabase.rpc('join_household_with_code', {
          p_invite_code: inviteCode,
          p_display_name: displayName,
        });
        if (rpcErr) throw rpcErr;
      }

      router.push('/');
      router.refresh();
    } catch (err: unknown) {
  const msg =
    err && typeof err === 'object' && 'message' in err
      ? String((err as { message: unknown }).message)
      : 'Une erreur est survenue.';
  setError(msg);
}
finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F6F7F5]">
      <div className="card w-full max-w-md p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand-700 text-white flex items-center justify-center shadow-sm">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-stone-900">FoyerBIF</h1>
            <p className="text-xs text-stone-500">Gestion des finances à deux • BIF</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 bg-stone-100 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={`py-2 rounded-lg transition-colors ${mode === 'signin' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500'}`}
          >
            Connexion
          </button>
          <button
            type="button"
            onClick={() => setMode('create')}
            className={`py-2 rounded-lg transition-colors ${mode === 'create' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500'}`}
          >
            Créer foyer
          </button>
          <button
            type="button"
            onClick={() => setMode('join')}
            className={`py-2 rounded-lg transition-colors ${mode === 'join' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500'}`}
          >
            Rejoindre
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode !== 'signin' && (
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Ton prénom</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ex: Jean"
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600"
              />
            </div>
          )}

          {mode === 'create' && (
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Nom du foyer</label>
              <input
                type="text"
                required
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600"
              />
            </div>
          )}

          {mode === 'join' && (
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Code d&apos;invitation (8 caractères)</label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="Ex: A1B2C3D4"
                className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Mot de passe</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-brand-600"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-brand-700 hover:bg-brand-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <span>
              {loading
                ? 'Chargement...'
                : mode === 'signin'
                ? 'Se connecter'
                : mode === 'create'
                ? 'Créer mon foyer'
                : 'Rejoindre le foyer'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

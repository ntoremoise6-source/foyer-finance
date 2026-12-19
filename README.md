# FoyerBIF — Application PWA de finances à deux (BIF)

Application web installable (Next.js 15 + Tailwind CSS v4 + Supabase Realtime) pour gérer les finances de votre couple en **franc burundais (FBu)** sur vos deux téléphones.

## 1. Configurer Supabase (gratuit)
1. Crée un projet sur [supabase.com](https://supabase.com).
2. Ouvre **SQL Editor → New Query**, colle le contenu de `supabase/schema.sql` et clique sur **Run**.
3. Récupère **Project URL** et **anon public key** dans **Project Settings → API**.

## 2. Lancer en local
```bash
npm install
cp .env.local.example .env.local
# Renseigne NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```
Ouvre `http://localhost:3000`.

## 3. Créer le foyer & inviter ta femme
1. Clique sur **Créer foyer**, choisis ton prénom, ton email et ton mot de passe.
2. Une fois connecté, ouvre **Invitation & compte** et copie le **code à 8 caractères**.
3. Ta femme crée son compte via l'onglet **Rejoindre** avec ce code. Toutes vos opérations se synchronisent désormais en temps réel !

## 4. Déployer sur Vercel & installer sur vos téléphones
1. Pousse le dossier sur GitHub et importe-le sur [vercel.com](https://vercel.com).
2. Ajoute les deux variables d'environnement (`NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY`) et déploie.
3. Sur **Android (Chrome)** : menu `⋮` → *Installer l'application*.
4. Sur **iPhone (Safari)** : bouton *Partager* → *Sur l'écran d'accueil*.

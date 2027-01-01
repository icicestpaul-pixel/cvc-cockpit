# CVC Cockpit

Assistant métier CVC. Premier module : chaudières gaz à condensation Atlantic (Varmax 2 et Varfree Evo), avec la régulation et les accessoires générés automatiquement.

## Démarrage

```bash
bun install
bun run dev        # application web locale : http://127.0.0.1:5173
bun run desktop    # application de bureau Electron (utilise le build dist/)
bun run build      # vérifie les types et produit dist/
```

Pour le mode bureau, lancer `bun run build` avant `bun run desktop`, ou utiliser `bun run desktop:dev` avec le serveur de développement actif.

## Configuration Supabase

L'application fonctionne sans réseau (stockage local du navigateur). Pour enregistrer et rouvrir des projets dans Supabase, créer un fichier `.env` :

```
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<clé publishable ou anon>
```

Ces deux variables sont aussi à renseigner dans les réglages du projet Vercel.

Table utilisée : `public.projects` (id, name, client, answers jsonb, lines jsonb, created_at, updated_at).

## Données techniques

Les références Atlantic viennent des notices et du catalogue Atlantic Systèmes 2026/2027. Chaque produit du catalogue porte sa source. Les données non confirmées sont marquées « à confirmer » dans l'interface.

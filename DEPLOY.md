# Deploy automático

Metrik·Lab está conectado a **Vercel mediante Git Integration**:

- Repo: `github.com/DEADKISS0/metrik-lab`
- Rama de producción: `master`
- `gitProviderOptions.createDeployments` = `enabled`

## Cómo desplegar (sin tocar nada manual)

Solo haz **push** a `master`:

```bash
git add -A
git commit -m "mi cambio"
git push origin master
```

Vercel detecta el push y compila + despliega en producción automáticamente.
URL de producción: `https://metrik-lab.vercel.app`

## Notas

- No hace falta correr `vercel --prod` localmente para cada cambio.
- El build runner usa **npm** (ver `vercel.json` → `installCommand: npm install`), porque `pnpm install` fallaba antes en el runner.
- Para ver el estado del último deploy: dashboard de Vercel →
  `https://vercel.com/rr-aliados0/metrik-lab`.

## SQL / base de datos

Los cambios de esquema en `supabase/*.sql` NO se aplican solos; deben copiarse
manualmente en **Supabase Dashboard → SQL Editor** (las credenciales de la DB no
viven en el repo por seguridad).

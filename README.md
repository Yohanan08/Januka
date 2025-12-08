# Januka - Estudios Bíblicos

Sitio estático con estudios bíblicos (HTML/CSS/JS).

Instrucciones rápidas para poner en GitHub y desplegar en Vercel

1) Inicializar y hacer commit local (ya hecho por el asistente):

   ```powershell
   cd "c:\Users\Batsheva\Downloads\Januka"
   git init
   git add .
   git commit -m "Initial commit - Januka static site"
   ```

2) Subir a GitHub (opciones):

   - Opción A (recomendada si tienes GitHub CLI):

     ```powershell
     gh repo create <usuario>/<repo-name> --public --source=. --remote=origin --push
     ```

   - Opción B (sin `gh`): crea el repo en github.com y luego:

     ```powershell
     git remote add origin https://github.com/<usuario>/<repo-name>.git
     git branch -M main
     git push -u origin main
     ```

3) Desplegar en Vercel:

   - Opción A: Conectar el repo en https://vercel.com (importar proyecto desde GitHub).
   - Opción B (si tienes Vercel CLI):

     ```powershell
     npm i -g vercel
     vercel login
     vercel --prod
     ```

Si quieres, puedo crear el repo en GitHub y empujar los cambios si me das permiso para usar `gh` (si está instalado) o puedo darte los comandos y pasos detallados.

Contacto:

Si quieres que haga los pasos automáticamente, dime si tienes `gh` y/o `vercel` instalados y autenticados en tu máquina.

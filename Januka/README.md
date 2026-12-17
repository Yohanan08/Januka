# Januká, Yeshúa la Torá Viviente

Sitio de los estudios de Januká, con panel privado para subirlos.

## Publicar por primera vez en Vercel

1. Suba estos archivos a su repositorio de GitHub (reemplazan a los anteriores) y espere a que Vercel publique.
2. En Vercel, abra el proyecto y entre a **Storage**. Cree un almacén **Blob**, elija **Private** y conéctelo a este proyecto.
3. En **Settings > Environment Variables**, agregue `PANEL_CLAVE` con una clave suya de 10 caracteres o más. No la escriba en ningún archivo del proyecto.
4. En **Deployments**, abra el último despliegue y elija **Redeploy**.

## Subir un estudio

Abra `su-sitio.vercel.app/panel.html`, escriba su clave y toque **Subir estudio nuevo**.
Se puede traer un Word (.docx), un .txt o un .html, o pegar el texto. Los cambios se ven en la página en unos 5 minutos.

Los hermanos no ven ningún enlace al panel. Aunque alguien encuentre la dirección, no puede cambiar nada sin la clave.

Si cambia `PANEL_CLAVE` y hace Redeploy, se cierran todas las sesiones abiertas.

## Dónde está cada cosa

- `index.html`: portada con el reloj de Yerushaláyim y la lista de estudios
- `estudio.html`: página donde se lee cada estudio
- `panel.html`: panel privado
- `datos/estudios.json`: los 11 estudios originales. Se usan hasta que guarde el primer cambio en el panel; desde ahí, todo se maneja en el panel.
- `api/`: revisa la clave y guarda los estudios

Para verlo en su computador use Live Server en VS Code. El panel solo funciona en Vercel.

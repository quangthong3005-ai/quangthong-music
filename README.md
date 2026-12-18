# Quang Thong · musician one-pager

A single-page portfolio for Quang Thong as a musician: keys, vocals and live shows.

- Plain HTML, CSS and JavaScript. No build step and no dependencies.
- `index.html` is the page, `styles.css` the look, `app.js` the behaviour.
- Photos and the performance video live in `assets/`.
- The **Shows** list and extra **YouTube videos** load live from the same Firebase project as the Dynamites site
  (`shows` and `qtvideos` collections), so adding a show in the admin updates this page too.
- The small piano in the hero plays notes (mouse, touch, or the keys `A W S E D F T G Y H U J K`).

## Change things

Open `app.js` and edit `CONFIG` at the top: contact email and phone, social links, and which shows to list.

## Publish

Hosted with GitHub Pages from the `main` branch (Settings → Pages → Deploy from a branch → `main` / root).

## Admin

`admin.html` lets the site owner edit the page texts, contacts, shows, videos and photos after signing in with Google.
It uses the same Firebase project and security rules as the Dynamites site, so only the owner and people listed in `editors` can save.

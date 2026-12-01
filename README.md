# Klemmen-Trainer 🔌

Lern-Web-App (PWA) zu den Kfz-Klemmenbezeichnungen für die Kfz-Technik-Klasse der LBS Eggenburg.
Karteikarten mit Swipe, Quiz und Nachschlage-Liste. Kein Login, kein Backend, funktioniert offline.

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | Die App (inkl. WhatsApp-Vorschau-Tags) |
| `style.css` | Liquid-Glass-Design, Hell/Dunkel |
| `app.js` | Karteikarten, Quiz, Liste, Speicherung |
| `sw.js` | Service Worker → offline nutzbar |
| `manifest.json` | „Zum Home-Bildschirm“ / App-Icon |
| `icons/` | App-Icons |
| `og-image.png` | Vorschaubild für WhatsApp & Co. |
| `.nojekyll`, `vercel.json` | Hosting-Einstellungen |

---

## Online stellen mit GitHub Pages (gratis, ohne Programmieren)

1. **Konto anlegen:** auf <https://github.com> registrieren (gratis). Merk dir deinen Benutzernamen, z. B. `leopf`.
2. **Neues Repository:** oben rechts **+** → **New repository**
   - Repository name: `klemmen-trainer`
   - **Public** auswählen → **Create repository**
3. **Dateien hochladen:** Auf der neuen Seite auf **„uploading an existing file“** klicken.
   Alle Dateien **und den Ordner `icons`** aus diesem Projekt ins Fenster ziehen → unten **Commit changes**.
   (Die versteckte Datei `.nojekyll` ist optional – wenn sie nicht mitkommt, ist das kein Problem.)
4. **Pages einschalten:** im Repository **Settings** → links **Pages** →
   bei *Source* **Deploy from a branch**, Branch **main**, Ordner **/ (root)** → **Save**.
5. **1–2 Minuten warten**, Seite neu laden. Oben steht dann dein Link:
   `https://DEINNAME.github.io/klemmen-trainer/`
6. **WhatsApp-Vorschau richtig einstellen (wichtig!):**
   Im Repository auf `index.html` klicken → Stift-Symbol ✏️ (Edit) →
   die **3 Stellen** `https://DEIN-NAME.github.io/klemmen-trainer/` durch deinen echten Link ersetzen
   (Tipp: Strg/Cmd + F nach `DEIN-NAME` suchen) → **Commit changes**.
7. **Fertig!** Link in die Klassengruppe posten. 🎉

> **Hinweis:** WhatsApp merkt sich Vorschauen. Wenn das Bild beim ersten Mal fehlt, poste den Link
> einmal mit `?v=2` am Ende, z. B. `https://leopf.github.io/klemmen-trainer/?v=2`.

## Alternative: Vercel

1. Schritte 1–3 von oben machen (Projekt liegt auf GitHub).
2. Auf <https://vercel.com> mit GitHub anmelden → **Add New… → Project** → `klemmen-trainer` **Import**.
3. Framework Preset: **Other**, sonst nichts ändern → **Deploy**.
4. Du bekommst einen Link wie `https://klemmen-trainer.vercel.app` → diesen in `index.html`
   bei den 3 `DEIN-NAME`-Stellen eintragen (siehe Schritt 6 oben).
   Jede Änderung auf GitHub wird automatisch neu veröffentlicht.

---

## Als App auf dem Handy

- **iPhone:** Link in **Safari** öffnen (in WhatsApp: ⋯ → „In Safari öffnen“) → Teilen-Symbol → **Zum Home-Bildschirm**.
- **Android:** In Chrome öffnen → ⋮ → **App installieren** / **Zum Startbildschirm hinzufügen**.

Nach dem ersten Öffnen funktioniert die App auch **ohne Internet**.
Der Lernfortschritt wird nur **auf dem eigenen Handy** gespeichert (localStorage) – niemand sieht ihn.

## Später etwas ändern

1. Datei auf GitHub bearbeiten (✏️).
2. In `sw.js` die Zeile `const VERSION = 'v1';` hochzählen (`'v2'`, `'v3'` …),
   damit alle Handys die neue Version laden.

## Inhalte

Die Klemmen stehen ganz oben in `app.js` in der Liste `CARDS` – dort kannst du Einträge ergänzen oder ändern.

---

<sub>Powered by Leo Polatschek-Fries</sub>

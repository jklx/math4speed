# Tablet-Prüfung der Übungen

Stand: 23. Oktober 2026, lokaler Arbeitsstand einschließlich bereits vorhandener Änderungen.

## Ergebnis

Die Übungen sind grundsätzlich per Touch bedienbar. Einfache Aufgaben sind im Hochformat gut nutzbar, sobald die eigene Tastatur sichtbar ist. Für längere schriftliche Aufgaben, Hauptnenner, Wurzeln und Prozentgleichungen ist die Bedienung wegen des Scrollens deutlich weniger komfortabel. Eine uneingeschränkte Freigabe für iPads lässt sich daraus noch nicht ableiten.

## Prüfumfang und Grenzen

- Alle 15 Kategorien mit Standardeinstellungen gestartet, jeweils eine zufällig erzeugte Aufgabe betrachtet.
- Chromium mit Touch-Emulation, 768 × 1024 und 1024 × 768 CSS-Pixel.
- Zwei Browserkennungen: iPad-Mobile und Macintosh wie im iPad-Desktopmodus; frische Tastatur-Cookies pro Kategorie.
- Pro Kategorie eine Taste angetippt; zusätzlich mehrstellige Eingabe beim Einmaleins, Zähler-/Nennerwechsel bei gemischten Zahlen, wiederholte Zifferneingabe und Kommasetzung bei Division geprüft.
- Screenshots von Einmaleins, Division, Dezimaldivision, Wurzeln und Prozentgleichungen visuell geprüft (Einmaleins, Dezimaldivision und Wurzeln direkt betrachtet).
- Kein echtes iPad und kein Safari/WebKit-Lauf: WebKit ist lokal nicht installiert. Die iPad-Kennungen machen Chromium nicht zu Safari. Verhalten der nativen iPad-Tastatur, Apple Pencil, Safari-Browserleisten, Split View und vollständige Testabgaben sind nicht abgedeckt.

## Befunde

### 1. Hohe Priorität: Tastatur im iPad-Desktopmodus zunächst verborgen

In allen 15 Kategorien war die eigene Tastatur mit Macintosh-Kennung zunächst verborgen, mit iPad-Kennung dagegen sichtbar. Ursache ist die reine User-Agent-Abfrage in `src/Game.jsx:1102–1110`. Viele Eingabefelder sind fokussierbare DIVs und können selbst keine native Bildschirmtastatur öffnen; andere verwenden `inputMode="none"`. Ohne externe Tastatur muss man daher zunächst das kleine Tastatursymbol finden und betätigen.

Dass iPadOS Safari im Desktopmodus eine Mac-Kennung verwendet, ist von WebKit dokumentiert: https://bugs.webkit.org/show_bug.cgi?id=212937 . WebKit empfiehlt Merkmalserkennung für die konkret benötigte Funktion.

Empfehlung: Touch-Eigenschaften berücksichtigen und die Tastatur bei Touch-Nutzung leicht auffindbar anbieten. Eine gespeicherte Entscheidung weiterhin respektieren; Tastaturwechsel mit und ohne externe Tastatur auf einem echten iPad prüfen.

### 2. Hohe Priorität: Rechenfeld und Tastatur erfordern häufiges Scrollen

Die Tastatur steht unter der gesamten Aufgabe im normalen Dokumentfluss. Ihre Höhe beträgt im Test ungefähr 340 px für den Zahlenblock, 420 px für binomische Formeln, 501 px für Prozentgleichungen und 581 px für Wurzeln. Die breitere Ansicht reduziert diese Höhe nicht.

Beispiele aus dem Lauf mit iPad-Mobile-Kennung, Position der Tastaturunterkante vom Dokumentanfang:

| Kategorie | Hochformat, Höhe 1024 px | Querformat, Höhe 768 px |
| --- | ---: | ---: |
| Einmaleins | 776 px | 776 px |
| Gemischte Zahlen | 905 px | 905 px |
| Schriftliche Multiplikation | 1110 px | 1110 px |
| Schriftliche Division | 1260 px | 1260 px |
| Hauptnenner | 1301 px | 1301 px |
| Wurzeln | 1180 px | 1158 px |
| Brüche schriftlich dividieren | 1865 px | 1480 px |

Die Werte hängen von der zufälligen Aufgabe ab. Schon beim einfachen Einmaleins liegt das untere Tastaturende im Querformat knapp unter dem sichtbaren Bereich; bei Division liegen teilweise bereits der Tastaturanfang und die benötigten Felder weit auseinander. Reale Browserleisten verringern den verfügbaren Platz zusätzlich.

Empfehlung: Eine platzsparende Tablet-Anordnung entwickeln, etwa Rechenfeld und kompakte Tastatur nebeneinander bei ausreichender Breite. Für lange Rechnungen müssen aktives Feld und Tastatur gleichzeitig erreichbar bleiben.

### 3. Mittlere Priorität: Division benötigt pro Kästchen einen weiteren Tap

In `src/SchriftlicheDivision.jsx:73–77` wird bei Zifferneingabe nur der Inhalt des aktuellen Kästchens ersetzt. Im Touch-Test ergaben die aufeinanderfolgenden Tasten 7 und 8 deshalb eine 8 im ersten Ergebnisfeld. Der Fokus wechselte nicht weiter. Mit der weit entfernten Tastatur entstehen wiederholte Wege zwischen Kästchen und Zahlenblock.

Empfehlung: Ein nachvollziehbares Weitergehen nach der Zifferneingabe oder sichtbare Navigationstasten anbieten; Korrektur und Kommasetzung dabei berücksichtigen.

### 4. Positiv: Grundlegende Touch-Eingabe und Breitenanpassung funktionieren

- In keiner der 30 gestarteten Beispielaufgaben gab es bei den beiden geprüften Breiten horizontalen Seitenüberlauf.
- Die großen Tasten des Zahlenblocks waren gut erreichbar.
- Einmaleins: 7 und 8 ergaben korrekt den Eingabewert 78.
- Gemischte Zahlen: Eingabe von 78, Wechsel mit / und Eingabe von 9 ergab Zähler 78 und Nenner 9.
- Dezimaldivision: Die Kommataste setzte das Komma hinter die ausgewählte Ergebnisziffer.
- Die Kategorien besitzen passende Sonderzeichen, darunter Minus, Bruchstrich, Klammern, Variable, Hochzeichen und Wurzel.

## Empfohlene Reihenfolge

1. Automatische Tastaturverfügbarkeit für Touch-Geräte verbessern.
2. Aufgabe und Tastatur auf Tablets gemeinsam sichtbar halten.
3. Kästchennavigation bei schriftlicher Division verbessern.
4. Anschließend auf einem echten iPad mit Safari Hoch-/Querformat, externe Tastatur, native Tastatur, Fehlerkorrektur und vollständige Bearbeitung bis zur Abgabe prüfen.

## Lokale Prüfnachweise

- `tmp/tablet-audit.json`: Messwerte der 30 Kategorie-/Browserkennungs-Kombinationen.
- `tmp/tablet-focused.json`: zusätzliche Touch-Eingabeprüfungen.
- `tmp/tablet-*-landscape.png` und `tmp/tablet-*-top.png`: Screenshots.

Der Anwendungscode wurde für diese Prüfung nicht geändert.

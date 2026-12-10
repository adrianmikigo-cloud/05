import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type Language = 'en' | 'pl' | 'de';
export type CountEntity = 'frame' | 'episode' | 'scene' | 'character' | 'world' | 'story';
export const LANGUAGES: { code: Language; label: string; native: string; locale: string }[] = [
  { code: 'en', label: 'English', native: 'English', locale: 'en-GB' },
  { code: 'pl', label: 'Polski', native: 'Polski', locale: 'pl-PL' },
  { code: 'de', label: 'Deutsch', native: 'Deutsch', locale: 'de-DE' },
];
const LANGUAGE_CODES: Language[] = ['en', 'pl', 'de'];
const APP_PATH = 'my-ai-universe';
const LANGUAGE_STORAGE_KEY = 'mau_language_v1';

type Translation = { pl: string; de: string };

// English source phrases are stable keys. Untranslated user-created content
// falls through unchanged; only interface copy and built-in option labels map.
const messages: Record<string, Translation> = {
  'Dashboard': { pl: 'Panel główny', de: 'Übersicht' },
  'Character Studio': { pl: 'Studio postaci', de: 'Charakterstudio' },
  'World Studio': { pl: 'Studio światów', de: 'Weltenstudio' },
  'Style Lab': { pl: 'Laboratorium stylu', de: 'Stilwerkstatt' },
  'Frame Studio': { pl: 'Studio kadrów', de: 'Frame-Studio' },
  'Scene Builder': { pl: 'Kreator scen', de: 'Szenen-Builder' },
  'Story Studio': { pl: 'Studio opowieści', de: 'Story-Studio' },
  'AI Hub': { pl: 'Centrum AI', de: 'KI-Hub' },
  'My Universe': { pl: 'Mój Wszechświat', de: 'Mein Universum' },
  'Projects': { pl: 'Projekty', de: 'Projekte' },
  'Settings': { pl: 'Ustawienia', de: 'Einstellungen' },
  'Color theme': { pl: 'Motyw kolorystyczny', de: 'Farbschema' },
  'Layout': { pl: 'Układ', de: 'Layout' },
  'Log out': { pl: 'Wyloguj', de: 'Abmelden' },
  'Menu': { pl: 'Menu', de: 'Menü' },
  'Close': { pl: 'Zamknij', de: 'Schließen' },
  'English': { pl: 'English', de: 'Englisch' },
  'Polski': { pl: 'Polski', de: 'Polnisch' },
  'Deutsch': { pl: 'Niemiecki', de: 'Deutsch' },
  'Language': { pl: 'Język', de: 'Sprache' },
  'Language version': { pl: 'Wersja językowa', de: 'Sprachversion' },
  'ONE CHARACTER — MULTIPLE WORLDS — UNLIMITED STORIES': { pl: 'JEDNA POSTAĆ — WIELE ŚWIATÓW — NIEOGRANICZONE OPOWIEŚCI', de: 'EINE FIGUR — MEHRERE WELTEN — UNENDLICHE GESCHICHTEN' },
  'Personal AI Character, World & Cinematic Creation Studio': { pl: 'Osobiste studio AI do tworzenia postaci, światów i ujęć filmowych', de: 'Persönliches KI-Studio für Figuren, Welten und filmische Szenen' },

  'Welcome back, {name}': { pl: 'Witaj ponownie, {name}', de: 'Willkommen zurück, {name}' },
  'Characters': { pl: 'Postacie', de: 'Figuren' },
  'Worlds': { pl: 'Światy', de: 'Welten' },
  'Frames': { pl: 'Kadry', de: 'Frames' },
  'Stories': { pl: 'Opowieści', de: 'Geschichten' },
  'Prompts': { pl: 'Prompty', de: 'Prompts' },
  'Quick start': { pl: 'Szybki start', de: 'Schnellstart' },
  'Create a character': { pl: 'Utwórz postać', de: 'Figur erstellen' },
  'Add a location': { pl: 'Dodaj lokację', de: 'Ort hinzufügen' },
  'Build a scene': { pl: 'Zbuduj scenę', de: 'Szene erstellen' },
  'Generate frames': { pl: 'Generuj kadry', de: 'Frames erstellen' },
  'Open AI Hub': { pl: 'Otwórz Centrum AI', de: 'KI-Hub öffnen' },
  'Recent activity': { pl: 'Ostatnia aktywność', de: 'Letzte Aktivitäten' },
  'Nothing yet — your generated frames and stories will appear here.': { pl: 'Na razie pusto — wygenerowane kadry i opowieści pojawią się tutaj.', de: 'Noch nichts vorhanden — generierte Frames und Geschichten erscheinen hier.' },
  'frame': { pl: 'kadr', de: 'Frame' },
  'story': { pl: 'opowieść', de: 'Geschichte' },
  'Untitled scene': { pl: 'Scena bez tytułu', de: 'Szene ohne Titel' },

  '+ Create Character': { pl: '+ Utwórz postać', de: '+ Figur erstellen' },
  'Search characters…': { pl: 'Szukaj postaci…', de: 'Figuren suchen…' },
  'all': { pl: 'Wszystkie', de: 'Alle' },
  'draft': { pl: 'Szkic', de: 'Entwurf' },
  'approved': { pl: 'Zatwierdzona', de: 'Freigegeben' },
  'locked': { pl: 'Zablokowana', de: 'Gesperrt' },
  'archived': { pl: 'Zarchiwizowana', de: 'Archiviert' },
  'favorites': { pl: 'Ulubione', de: 'Favoriten' },
  'No characters yet': { pl: 'Nie ma jeszcze postaci', de: 'Noch keine Figuren vorhanden' },
  'Create your first character and build its Character DNA.': { pl: 'Utwórz pierwszą postać i opracuj jej DNA postaci.', de: 'Erstelle deine erste Figur und entwickle ihre Charakter-DNA.' },
  'Untitled character': { pl: 'Postać bez nazwy', de: 'Unbenannte Figur' },
  'No description yet.': { pl: 'Brak opisu.', de: 'Noch keine Beschreibung.' },
  'favorite': { pl: 'ulubiona', de: 'Favorit' },
  'Duplicate': { pl: 'Duplikuj', de: 'Duplizieren' },
  'Reference Sheet': { pl: 'Arkusz referencyjny', de: 'Referenzbogen' },
  'Create Character': { pl: 'Utwórz postać', de: 'Figur erstellen' },
  'Edit — {name}': { pl: 'Edytuj — {name}', de: 'Bearbeiten — {name}' },
  'Character description': { pl: 'Opis postaci', de: 'Figurenbeschreibung' },
  'Face identity': { pl: 'Tożsamość twarzy', de: 'Gesichtsidentität' },
  'Facial features': { pl: 'Rysy twarzy', de: 'Gesichtszüge' },
  'Hair': { pl: 'Włosy', de: 'Haare' },
  'Eyes': { pl: 'Oczy', de: 'Augen' },
  'Body type': { pl: 'Typ sylwetki', de: 'Körpertyp' },
  'Height / proportions': { pl: 'Wzrost / proporcje', de: 'Größe / Proportionen' },
  'Skin appearance': { pl: 'Wygląd skóry', de: 'Hautbild' },
  'Tattoos': { pl: 'Tatuaże', de: 'Tätowierungen' },
  'Scars': { pl: 'Blizny', de: 'Narben' },
  'Clothing': { pl: 'Ubranie', de: 'Kleidung' },
  'Visual style': { pl: 'Styl wizualny', de: 'Visueller Stil' },
  'Color palette': { pl: 'Paleta kolorów', de: 'Farbpalette' },
  'Negative prompts': { pl: 'Negatywne prompty', de: 'Negative Prompts' },
  'Character DNA': { pl: 'DNA postaci', de: 'Charakter-DNA' },
  'Name': { pl: 'Nazwa', de: 'Name' },
  'Status': { pl: 'Status', de: 'Status' },
  'Tags (comma separated)': { pl: 'Tagi (oddziel przecinkami)', de: 'Schlagwörter (durch Kommas getrennt)' },
  'Reference images': { pl: 'Zdjęcia referencyjne', de: 'Referenzbilder' },
  'Required before you can save the character.': { pl: 'Nazwa jest wymagana, aby zapisać postać.', de: 'Zum Speichern der Figur ist ein Name erforderlich.' },
  'Versions': { pl: 'Wersje', de: 'Versionen' },
  'Snapshot current DNA': { pl: 'Zapisz migawkę DNA', de: 'Aktuelle DNA-Version sichern' },
  'No versions yet.': { pl: 'Brak zapisanych wersji.', de: 'Noch keine Versionen vorhanden.' },
  'Restore': { pl: 'Przywróć', de: 'Wiederherstellen' },
  'Cancel': { pl: 'Anuluj', de: 'Abbrechen' },
  'Save Character': { pl: 'Zapisz postać', de: 'Figur speichern' },
  'Character name is required.': { pl: 'Podaj nazwę postaci.', de: 'Bitte gib der Figur einen Namen.' },
  'Could not save character. Please try again.': { pl: 'Nie udało się zapisać postaci. Spróbuj ponownie.', de: 'Die Figur konnte nicht gespeichert werden. Bitte versuche es erneut.' },
  'Character saved successfully.': { pl: 'Postać została zapisana.', de: 'Figur erfolgreich gespeichert.' },
  'Character duplicated': { pl: 'Postać została zduplikowana', de: 'Figur dupliziert' },
  'Character deleted': { pl: 'Postać została usunięta', de: 'Figur gelöscht' },
  'Character Reference Sheet — {name}': { pl: 'Arkusz referencyjny postaci — {name}', de: 'Figuren-Referenzbogen — {name}' },
  'Generate a turnaround sheet (front / side / back / portrait) with this prompt in any image generator, then upload the result as a reference image.': { pl: 'Wygeneruj arkusz postaci (przód / bok / tył / portret) w dowolnym generatorze obrazów, a następnie dodaj go jako zdjęcie referencyjne.', de: 'Erstelle mit diesem Prompt in einem Bildgenerator einen Charakterbogen (Vorderseite / Seite / Rückseite / Porträt) und lade das Ergebnis anschließend als Referenzbild hoch.' },
  'Negative:': { pl: 'Negatywny prompt:', de: 'Negativ-Prompt:' },
  'Copy Prompt': { pl: 'Kopiuj prompt', de: 'Prompt kopieren' },
  'Prompt copied': { pl: 'Prompt skopiowany', de: 'Prompt kopiert' },
  'Download .txt': { pl: 'Pobierz .txt', de: '.txt herunterladen' },
  'Done': { pl: 'Gotowe', de: 'Fertig' },
  'Search locations…': { pl: 'Szukaj lokacji…', de: 'Orte suchen…' },
  'All': { pl: 'Wszystkie', de: 'Alle' },
  'No locations yet': { pl: 'Nie ma jeszcze lokacji', de: 'Noch keine Orte vorhanden' },
  'Add a real city, a fantasy world or your own location.': { pl: 'Dodaj prawdziwe miasto, świat fantasy lub własną lokację.', de: 'Füge eine echte Stadt, eine Fantasiewelt oder einen eigenen Ort hinzu.' },
  '+ Create Location': { pl: '+ Utwórz lokację', de: '+ Ort erstellen' },
  'Create Location': { pl: 'Utwórz lokację', de: 'Ort erstellen' },
  'Category': { pl: 'Kategoria', de: 'Kategorie' },
  'Description': { pl: 'Opis', de: 'Beschreibung' },
  'Key elements to preserve': { pl: 'Kluczowe elementy do zachowania', de: 'Wichtige Elemente zum Bewahren' },
  'Landmarks, architecture, atmosphere…': { pl: 'Zabytki, architektura, atmosfera…', de: 'Sehenswürdigkeiten, Architektur, Atmosphäre…' },
  'Location photos': { pl: 'Zdjęcia lokacji', de: 'Ortsfotos' },
  'Save Location': { pl: 'Zapisz lokację', de: 'Ort speichern' },
  'Give the location a name.': { pl: 'Nadaj lokacji nazwę.', de: 'Gib dem Ort einen Namen.' },
  'Location deleted': { pl: 'Lokacja została usunięta', de: 'Ort gelöscht' },
  'Locations, cities and worlds — preserve the soul of real places': { pl: 'Lokacje, miasta i światy — zachowaj charakter prawdziwych miejsc', de: 'Orte, Städte und Welten — bewahre den Charakter realer Schauplätze' },
  'Save Style': { pl: 'Zapisz styl', de: 'Stil speichern' },
  'Changing the render style never changes character identity': { pl: 'Zmiana stylu renderowania nie zmienia tożsamości postaci', de: 'Ein anderer Renderstil verändert niemals die Identität der Figur' },
  '+ Custom Style': { pl: '+ Własny styl', de: '+ Eigener Stil' },
  'built-in': { pl: 'wbudowany', de: 'integriert' },
  'Set as default': { pl: 'Ustaw jako domyślny', de: 'Als Standard festlegen' },
  'Default style: {name}': { pl: 'Domyślny styl: {name}', de: 'Standardstil: {name}' },
  'New Style Preset': { pl: 'Nowy preset stylu', de: 'Neues Stil-Preset' },
  'Prompt suffix': { pl: 'Końcowa część promptu', de: 'Prompt-Zusatz' },
  'Negative suffix': { pl: 'Końcowa część negatywnego promptu', de: 'Zusatz für den Negativ-Prompt' },
  'Edit': { pl: 'Edytuj', de: 'Bearbeiten' },

  'Character': { pl: 'Postać', de: 'Figur' },
  'Location / World': { pl: 'Lokacja / świat', de: 'Ort / Welt' },
  '— none —': { pl: '— brak —', de: '— keine —' },
  'Scenario': { pl: 'Scenariusz sceny', de: 'Szenario' },
  'e.g. walking through a rainy neon street': { pl: 'np. spacer po deszczowej, neonowej ulicy', de: 'z. B. Spaziergang durch eine regennasse Neonstraße' },
  'Action': { pl: 'Akcja', de: 'Aktion' },
  'Camera angle': { pl: 'Kąt kamery', de: 'Kamerawinkel' },
  'Camera distance': { pl: 'Odległość kamery', de: 'Kameraabstand' },
  'Lighting': { pl: 'Oświetlenie', de: 'Beleuchtung' },
  'Weather': { pl: 'Pogoda', de: 'Wetter' },
  'Time of day': { pl: 'Pora dnia', de: 'Tageszeit' },
  'Aspect ratio': { pl: 'Proporcje obrazu', de: 'Seitenverhältnis' },
  'Frames to generate': { pl: 'Liczba kadrów do wygenerowania', de: 'Anzahl der zu erstellenden Frames' },
  'Pick the ingredients — the engine writes the prompt': { pl: 'Wybierz składniki — silnik przygotuje prompt', de: 'Wähle die Zutaten — die Engine erstellt den Prompt' },
  'Generate {count} Frame': { pl: 'Generuj {count} kadr', de: '{count} Frame generieren' },
  'Generate {count} Frames': { pl: 'Generuj {count} kadry', de: '{count} Frames generieren' },
  'Prompt preview': { pl: 'Podgląd promptu', de: 'Prompt-Vorschau' },
  'Copy': { pl: 'Kopiuj', de: 'Kopieren' },
  'Copied': { pl: 'Skopiowano', de: 'Kopiert' },
  'Download': { pl: 'Pobierz', de: 'Herunterladen' },
  'Generated frames ({count})': { pl: 'Wygenerowane kadry ({count})', de: 'Generierte Frames ({count})' },
  'No frames yet': { pl: 'Nie ma jeszcze kadrów', de: 'Noch keine Frames vorhanden' },
  'Configure a scene and generate frames.': { pl: 'Skonfiguruj scenę i wygeneruj kadry.', de: 'Konfiguriere eine Szene und erstelle Frames.' },
  'frame #{count}': { pl: 'kadr nr {count}', de: 'Frame Nr. {count}' },
  'Delete': { pl: 'Usuń', de: 'Löschen' },
  'Generated {count} frame prompt — find it in the gallery below and AI Hub.': { pl: 'Utworzono prompt dla {count} kadru — znajdziesz go w galerii poniżej i w Centrum AI.', de: 'Prompt für {count} Frame erstellt — du findest ihn in der Galerie und im KI-Hub.' },
  'Generated {count} frame prompts — find them in the gallery below and AI Hub.': { pl: 'Utworzono prompty dla {count} kadrów — znajdziesz je w galerii poniżej i w Centrum AI.', de: 'Prompts für {count} Frames erstellt — du findest sie in der Galerie und im KI-Hub.' },
  'Build scenes from libraries — no long prompts needed': { pl: 'Buduj sceny z gotowych bibliotek — bez pisania długich promptów', de: 'Erstelle Szenen aus Vorlagen — ohne lange Prompts zu schreiben' },
  'Preset name…': { pl: 'Nazwa presetu…', de: 'Name des Presets…' },
  'Save as preset': { pl: 'Zapisz jako preset', de: 'Als Preset speichern' },
  'Name the preset first.': { pl: 'Najpierw nazwij preset.', de: 'Bitte gib dem Preset zuerst einen Namen.' },
  'Scene preset saved': { pl: 'Preset sceny zapisany', de: 'Szenen-Preset gespeichert' },
  'Assembled prompt': { pl: 'Złożony prompt', de: 'Zusammengesetzter Prompt' },
  'Copy prompt': { pl: 'Kopiuj prompt', de: 'Prompt kopieren' },
  'Export .txt': { pl: 'Eksportuj .txt', de: '.txt exportieren' },
  'Saved presets ({count})': { pl: 'Zapisane presety ({count})', de: 'Gespeicherte Presets ({count})' },
  'No presets yet': { pl: 'Nie ma jeszcze presetów', de: 'Noch keine Presets vorhanden' },
  'Save a scene configuration to reuse it later.': { pl: 'Zapisz konfigurację sceny, aby użyć jej ponownie.', de: 'Speichere die Szenenkonfiguration, um sie später wiederzuverwenden.' },
  'Load': { pl: 'Wczytaj', de: 'Laden' },
  'Preset loaded': { pl: 'Preset wczytany', de: 'Preset geladen' },

  'Stories, episodes, scenes and dialogue': { pl: 'Opowieści, odcinki, sceny i dialogi', de: 'Geschichten, Episoden, Szenen und Dialoge' },
  '+ New Story': { pl: '+ Nowa opowieść', de: '+ Neue Geschichte' },
  'No stories yet': { pl: 'Nie ma jeszcze opowieści', de: 'Noch keine Geschichten vorhanden' },
  'Create a story and break it into episodes and scenes.': { pl: 'Utwórz opowieść i podziel ją na odcinki oraz sceny.', de: 'Erstelle eine Geschichte und teile sie in Episoden und Szenen auf.' },
  'Untitled story': { pl: 'Opowieść bez tytułu', de: 'Geschichte ohne Titel' },
  '{count} episodes': { pl: '{count} odc.', de: '{count} Episoden' },
  '{count} scenes': { pl: '{count} scen', de: '{count} Szenen' },
  'Open': { pl: 'Otwórz', de: 'Öffnen' },
  'Story deleted': { pl: 'Opowieść usunięta', de: 'Geschichte gelöscht' },
  'Story — {name}': { pl: 'Opowieść — {name}', de: 'Geschichte — {name}' },
  'New Story': { pl: 'Nowa opowieść', de: 'Neue Geschichte' },
  'Title': { pl: 'Tytuł', de: 'Titel' },
  'Genre': { pl: 'Gatunek', de: 'Genre' },
  'Logline': { pl: 'Logline', de: 'Kurzinhalt' },
  'Episodes & scenes': { pl: 'Odcinki i sceny', de: 'Episoden & Szenen' },
  '+ Episode': { pl: '+ Odcinek', de: '+ Episode' },
  '+ Scene': { pl: '+ Scena', de: '+ Szene' },
  'Remove': { pl: 'Usuń', de: 'Entfernen' },
  'Scene title': { pl: 'Tytuł sceny', de: 'Szenentitel' },
  'Scene description…': { pl: 'Opis sceny…', de: 'Szenenbeschreibung…' },
  'Dialogue…': { pl: 'Dialog…', de: 'Dialog…' },
  'Remove scene': { pl: 'Usuń scenę', de: 'Szene entfernen' },
  'Export storyboard': { pl: 'Eksportuj storyboard', de: 'Storyboard exportieren' },
  'Storyboard exported': { pl: 'Storyboard wyeksportowany', de: 'Storyboard exportiert' },
  'Save Story': { pl: 'Zapisz opowieść', de: 'Geschichte speichern' },
  'Give the story a title.': { pl: 'Nadaj opowieści tytuł.', de: 'Gib der Geschichte einen Titel.' },
  'Group characters, worlds and stories into productions': { pl: 'Łącz postacie, światy i opowieści w ramach produkcji', de: 'Bündle Figuren, Welten und Geschichten zu Produktionen' },
  'Project name…': { pl: 'Nazwa projektu…', de: 'Projektname…' },
  'Description…': { pl: 'Opis…', de: 'Beschreibung…' },
  'Create': { pl: 'Utwórz', de: 'Erstellen' },
  'Name the project.': { pl: 'Nadaj projektowi nazwę.', de: 'Gib dem Projekt einen Namen.' },
  'Project created': { pl: 'Projekt utworzony', de: 'Projekt erstellt' },
  'No projects yet': { pl: 'Nie ma jeszcze projektów', de: 'Noch keine Projekte vorhanden' },
  'Create your first production project.': { pl: 'Utwórz swój pierwszy projekt produkcyjny.', de: 'Erstelle dein erstes Produktionsprojekt.' },
  '{count} characters': { pl: '{count} postaci', de: '{count} Figuren' },
  '{count} worlds': { pl: '{count} światów', de: '{count} Welten' },
  '{count} stories': { pl: '{count} opowieści', de: '{count} Geschichten' },

  'Prepare prompts for external generators — export packages, never bypass their limits': { pl: 'Przygotuj prompty dla zewnętrznych generatorów — eksportuj pakiety, nie omijając ich ograniczeń', de: 'Bereite Prompts für externe Generatoren vor — exportiere Pakete, ohne deren Beschränkungen zu umgehen' },
  'Target generator': { pl: 'Generator docelowy', de: 'Zielgenerator' },
  'Export Package': { pl: 'Eksportuj pakiet', de: 'Paket exportieren' },
  'Open {name} ↗': { pl: 'Otwórz {name} ↗', de: '{name} öffnen ↗' },
  '{name} prompt': { pl: 'Prompt dla {name}', de: '{name}-Prompt' },
  'History title…': { pl: 'Nazwa w historii…', de: 'Titel für den Verlauf…' },
  'Save to history': { pl: 'Zapisz w historii', de: 'Im Verlauf speichern' },
  'Saved to prompt history': { pl: 'Zapisano w historii promptów', de: 'Im Prompt-Verlauf gespeichert' },
  'Prompt history ({count})': { pl: 'Historia promptów ({count})', de: 'Prompt-Verlauf ({count})' },
  'No prompts saved yet': { pl: 'Nie zapisano jeszcze żadnych promptów', de: 'Noch keine Prompts gespeichert' },
  'Save a formatted prompt to reuse it later.': { pl: 'Zapisz sformatowany prompt, aby użyć go ponownie.', de: 'Speichere einen formatierten Prompt, um ihn später wiederzuverwenden.' },
  'Prompt package exported': { pl: 'Pakiet promptu wyeksportowany', de: 'Prompt-Paket exportiert' },
  'Prompt saved': { pl: 'Prompt zapisany', de: 'Prompt gespeichert' },

  'My Universe — Gallery': { pl: 'Mój Wszechświat — Galeria', de: 'Mein Universum — Galerie' },
  'Everything you created, in one library': { pl: 'Wszystko, co tworzysz, w jednej bibliotece', de: 'Alles, was du erstellst, an einem Ort' },
  '+ Add item': { pl: '+ Dodaj element', de: '+ Element hinzufügen' },
  'Search gallery…': { pl: 'Szukaj w galerii…', de: 'Galerie durchsuchen…' },
  'newest': { pl: 'Najnowsze', de: 'Neueste' },
  'oldest': { pl: 'Najstarsze', de: 'Älteste' },
  'title': { pl: 'Tytuł', de: 'Titel' },
  'Favorites': { pl: 'Ulubione', de: 'Favoriten' },
  'Character References': { pl: 'Referencje postaci', de: 'Figurenreferenzen' },
  'Locations': { pl: 'Lokacje', de: 'Orte' },
  'Generated Images': { pl: 'Wygenerowane obrazy', de: 'Generierte Bilder' },
  'Storyboards': { pl: 'Storyboardy', de: 'Storyboards' },
  'Videos': { pl: 'Filmy', de: 'Videos' },
  'Nothing here yet': { pl: 'Tu jeszcze nic nie ma', de: 'Hier ist noch nichts' },
  'Create characters, worlds, frames or add items manually.': { pl: 'Utwórz postacie, światy, kadry lub dodaj elementy ręcznie.', de: 'Erstelle Figuren, Welten und Frames oder füge Elemente manuell hinzu.' },
  'Add gallery item': { pl: 'Dodaj element do galerii', de: 'Galerieelement hinzufügen' },
  'Kind': { pl: 'Rodzaj', de: 'Typ' },
  'Title required': { pl: 'Tytuł jest wymagany', de: 'Ein Titel ist erforderlich' },
  'Add': { pl: 'Dodaj', de: 'Hinzufügen' },

  'Profile, appearance and your data': { pl: 'Profil, wygląd i Twoje dane', de: 'Profil, Darstellung und deine Daten' },
  'Profile': { pl: 'Profil', de: 'Profil' },
  'Account: {email} · ID:': { pl: 'Konto: {email} · ID:', de: 'Konto: {email} · ID:' },
  'Display name': { pl: 'Nazwa wyświetlana', de: 'Anzeigename' },
  'Save profile': { pl: 'Zapisz profil', de: 'Profil speichern' },
  'Profile updated': { pl: 'Profil zaktualizowany', de: 'Profil aktualisiert' },
  'Change password': { pl: 'Zmień hasło', de: 'Passwort ändern' },
  'Current password': { pl: 'Obecne hasło', de: 'Aktuelles Passwort' },
  'New password': { pl: 'Nowe hasło', de: 'Neues Passwort' },
  'Password changed': { pl: 'Hasło zmienione', de: 'Passwort geändert' },
  'Demo mode: passwords are hashed locally. Production uses Supabase Auth.': { pl: 'Tryb demo: hasła są lokalnie haszowane. W wersji produkcyjnej używany jest Supabase Auth.', de: 'Demomodus: Passwörter werden lokal gehasht. In der Produktion kommt Supabase Auth zum Einsatz.' },
  'Appearance — 8 themes × 8 layouts': { pl: 'Wygląd — 8 motywów × 8 układów', de: 'Darstellung — 8 Designs × 8 Layouts' },
  'Your data': { pl: 'Twoje dane', de: 'Deine Daten' },
  'Data adapter:': { pl: 'Źródło danych:', de: 'Datenquelle:' },
  '(production)': { pl: '(produkcja)', de: '(Produktion)' },
  '(demo — browser storage, per-user isolated)': { pl: '(demo — pamięć przeglądarki, dane odizolowane dla każdego użytkownika)', de: '(Demo — Browser-Speicher, pro Nutzer getrennt)' },
  'Export my data (JSON)': { pl: 'Eksportuj moje dane (JSON)', de: 'Meine Daten exportieren (JSON)' },
  'Log out?': { pl: 'Wylogować?', de: 'Abmelden?' },
  'Import data (paste exported JSON)': { pl: 'Importuj dane (wklej wyeksportowany JSON)', de: 'Daten importieren (exportiertes JSON einfügen)' },
  'Import': { pl: 'Importuj', de: 'Importieren' },
  'Data imported': { pl: 'Dane zaimportowano', de: 'Daten importiert' },
  'Invalid JSON — import failed': { pl: 'Nieprawidłowy JSON — import nie powiódł się', de: 'Ungültiges JSON — Import fehlgeschlagen' },
  'Account:': { pl: 'Konto:', de: 'Konto:' },

  'Login': { pl: 'Logowanie', de: 'Anmelden' },
  'Register': { pl: 'Rejestracja', de: 'Registrieren' },
  'Email': { pl: 'E-mail', de: 'E-Mail' },
  'Password': { pl: 'Hasło', de: 'Passwort' },
  'Your name': { pl: 'Twoje imię', de: 'Dein Name' },
  'you@example.com': { pl: 'ty@example.com', de: 'du@beispiel.de' },
  'Log in': { pl: 'Zaloguj się', de: 'Anmelden' },
  'Create account': { pl: 'Utwórz konto', de: 'Konto erstellen' },
  'Demo mode: accounts are stored in this browser only, fully isolated per user. Production mode uses Supabase Auth + RLS (see README).': { pl: 'Tryb demo: konta są przechowywane tylko w tej przeglądarce i odizolowane od siebie. W produkcji używany jest Supabase Auth + RLS (zobacz README).', de: 'Demomodus: Konten werden nur in diesem Browser gespeichert und sind voneinander getrennt. In der Produktion werden Supabase Auth und RLS verwendet (siehe README).' },
  'Name, valid email and a password of at least 6 characters are required.': { pl: 'Wymagane są: imię, poprawny e-mail i hasło o długości co najmniej 6 znaków.', de: 'Name, gültige E-Mail-Adresse und ein Passwort mit mindestens 6 Zeichen sind erforderlich.' },
  'An account with this email already exists.': { pl: 'Konto z tym adresem e-mail już istnieje.', de: 'Für diese E-Mail-Adresse gibt es bereits ein Konto.' },
  'Invalid email or password.': { pl: 'Nieprawidłowy e-mail lub hasło.', de: 'E-Mail-Adresse oder Passwort ungültig.' },

  'Photorealistic': { pl: 'Fotorealistyczny', de: 'Fotorealistisch' },
  'Cinematic Hollywood': { pl: 'Hollywoodzki styl filmowy', de: 'Hollywood-Kinostil' },
  'Arcane / Fortiche-inspired': { pl: 'Styl inspirowany Arcane / Fortiche', de: 'Von Arcane / Fortiche inspiriert' },
  '3D Animation': { pl: 'Animacja 3D', de: '3D-Animation' },
  'Anime': { pl: 'Anime', de: 'Anime' },
  'Oil Painting': { pl: 'Malarstwo olejne', de: 'Ölgemälde' },
  'Graphic Novel': { pl: 'Powieść graficzna', de: 'Graphic Novel' },
  'Dark Fantasy': { pl: 'Mroczne fantasy', de: 'Dark Fantasy' },
  'Real Cities': { pl: 'Prawdziwe miasta', de: 'Reale Städte' },
  'Fantasy Worlds': { pl: 'Światy fantasy', de: 'Fantasywelten' },
  'Cyberpunk Cities': { pl: 'Miasta cyberpunkowe', de: 'Cyberpunk-Städte' },
  'Historical Locations': { pl: 'Lokacje historyczne', de: 'Historische Orte' },
  'Nature': { pl: 'Przyroda', de: 'Natur' },
  'Architecture': { pl: 'Architektura', de: 'Architektur' },
  'Interior': { pl: 'Wnętrza', de: 'Innenräume' },
  'Sci-Fi': { pl: 'Science fiction', de: 'Science-Fiction' },
  'Post-Apocalyptic': { pl: 'Postapokalipsa', de: 'Postapokalypse' },
  'Close-up': { pl: 'Zbliżenie', de: 'Nahaufnahme' },
  'Extreme Close-up': { pl: 'Ekstremalne zbliżenie', de: 'Extreme Nahaufnahme' },
  'Medium Shot': { pl: 'Plan średni', de: 'Halbnah' },
  'Full Body': { pl: 'Cała sylwetka', de: 'Ganzkörper' },
  'Wide Shot': { pl: 'Plan szeroki', de: 'Totale' },
  'Extreme Wide Shot': { pl: 'Ekstremalnie szeroki plan', de: 'Extreme Totale' },
  'POV': { pl: 'Subiektywna perspektywa', de: 'Ich-Perspektive' },
  'Aerial': { pl: 'Ujęcie z lotu ptaka', de: 'Luftaufnahme' },
  'Low Angle': { pl: 'Ujęcie z dołu', de: 'Untersicht' },
  'Tracking Shot': { pl: 'Ujęcie śledzące', de: 'Kamerafahrt' },
  'Intimate': { pl: 'Bliskie', de: 'Nah' },
  'Near': { pl: 'Blisko', de: 'Nah' },
  'Standard': { pl: 'Standardowe', de: 'Standard' },
  'Far': { pl: 'Daleko', de: 'Weit' },
  'Epic': { pl: 'Epickie', de: 'Episch' },
  'Clear': { pl: 'Bezchmurnie', de: 'Klar' },
  'Rain': { pl: 'Deszcz', de: 'Regen' },
  'Snow': { pl: 'Śnieg', de: 'Schnee' },
  'Fog': { pl: 'Mgła', de: 'Nebel' },
  'Storm': { pl: 'Burza', de: 'Sturm' },
  'Golden Dust': { pl: 'Złoty pył', de: 'Goldener Staub' },
  'Neon Haze': { pl: 'Neonowa mgła', de: 'Neon-Dunst' },
  'Dawn': { pl: 'Świt', de: 'Morgendämmerung' },
  'Morning': { pl: 'Poranek', de: 'Morgen' },
  'Noon': { pl: 'Południe', de: 'Mittag' },
  'Golden Hour': { pl: 'Złota godzina', de: 'Goldene Stunde' },
  'Dusk': { pl: 'Zmierzch', de: 'Abenddämmerung' },
  'Night': { pl: 'Noc', de: 'Nacht' },
  'Midnight': { pl: 'Północ', de: 'Mitternacht' },
  'Natural': { pl: 'Naturalne', de: 'Natürlich' },
  'Neon': { pl: 'Neonowe', de: 'Neon' },
  'Moonlight': { pl: 'Światło księżyca', de: 'Mondlicht' },
  'Candlelight': { pl: 'Światło świec', de: 'Kerzenlicht' },
  'Studio': { pl: 'Studyjne', de: 'Studio' },
  'Dramatic Rim': { pl: 'Dramatyczne światło kontrowe', de: 'Dramatisches Kantenlicht' },
  'Soft Diffused': { pl: 'Miękkie, rozproszone', de: 'Weich und diffus' },
  'Harsh Flash': { pl: 'Ostry błysk', de: 'Harter Blitz' },
  'Black Coat': { pl: 'Czarny płaszcz', de: 'Schwarzer Mantel' },
  'Streetwear': { pl: 'Streetwear', de: 'Streetwear' },
  'Formal Suit': { pl: 'Garnitur formalny', de: 'Eleganter Anzug' },
  'Sci-Fi Armor': { pl: 'Zbroja science fiction', de: 'Sci-Fi-Rüstung' },
  'Fantasy Robe': { pl: 'Szata fantasy', de: 'Fantasy-Robe' },
  'Casual': { pl: 'Codzienny', de: 'Lässig' },
  'Cyberpunk Jacket': { pl: 'Kurtka cyberpunkowa', de: 'Cyberpunk-Jacke' },
  'Vintage 80s': { pl: 'Vintage z lat 80.', de: 'Vintage der 80er' },
  'Uniform': { pl: 'Mundur', de: 'Uniform' },
  'Custom': { pl: 'Własne', de: 'Benutzerdefiniert' },
  'Walking': { pl: 'Spacer', de: 'Gehen' },
  'Standing': { pl: 'Stanie', de: 'Stehen' },
  'Running': { pl: 'Bieg', de: 'Laufen' },
  'Sitting': { pl: 'Siedzenie', de: 'Sitzen' },
  'Looking at Camera': { pl: 'Spojrzenie w kamerę', de: 'Blick in die Kamera' },
  'Fighting Stance': { pl: 'Postawa bojowa', de: 'Kampfhaltung' },
  'Dancing': { pl: 'Taniec', de: 'Tanzen' },
  'Reading': { pl: 'Czytanie', de: 'Lesen' },
  'Driving': { pl: 'Prowadzenie pojazdu', de: 'Fahren' },
  'Hero Pose': { pl: 'Bohaterska poza', de: 'Heldenpose' },
  '16:9': { pl: '16:9 — poziomy', de: '16:9 — Querformat' },
  '9:16': { pl: '9:16 — pionowy', de: '9:16 — Hochformat' },
  '1:1': { pl: '1:1 — kwadrat', de: '1:1 — Quadrat' },
  '4:5': { pl: '4:5 — portretowy', de: '4:5 — Porträt' },
  '2.39:1': { pl: '2,39:1 — kinowy', de: '2,39:1 — Kinoformat' },
  '3:2': { pl: '3:2 — klasyczny', de: '3:2 — klassisch' },
  'Midnight Black': { pl: 'Północna czerń', de: 'Mitternachtsschwarz' },
  'Graphite': { pl: 'Grafit', de: 'Graphit' },
  'Dark Purple': { pl: 'Ciemny fiolet', de: 'Dunkelviolett' },
  'Cyber Neon': { pl: 'Cyberneon', de: 'Cyber-Neon' },
  'Deep Blue': { pl: 'Głęboki błękit', de: 'Tiefblau' },
  'Warm Cinematic': { pl: 'Ciepły filmowy', de: 'Warm und filmisch' },
  'Light Minimal': { pl: 'Jasny minimalizm', de: 'Heller Minimalismus' },
  'Arctic Silver': { pl: 'Arktyczne srebro', de: 'Arktisches Silber' },
  'Minimal Studio': { pl: 'Minimalistyczne studio', de: 'Minimalistisches Studio' },
  'Cinematic Dashboard': { pl: 'Filmowy pulpit', de: 'Filmisches Dashboard' },
  'Creative Workspace': { pl: 'Przestrzeń kreatywna', de: 'Kreativarbeitsplatz' },
  'Professional SaaS': { pl: 'Profesjonalny SaaS', de: 'Professionelles SaaS' },
  'Masonry Gallery': { pl: 'Galeria mozaikowa', de: 'Masonry-Galerie' },
  'Split Screen Studio': { pl: 'Studio z podzielonym ekranem', de: 'Studio mit geteiltem Bildschirm' },
  'Command Center': { pl: 'Centrum dowodzenia', de: 'Kommandozentrale' },
  'Immersive Fullscreen': { pl: 'Pełnoekranowy immersyjny', de: 'Immersiver Vollbildmodus' },
  'Clean single column, generous whitespace': { pl: 'Przejrzysta pojedyncza kolumna i dużo przestrzeni', de: 'Klare Einzelspalte mit großzügigem Weißraum' },
  'Wide hero panels, film-strip feel': { pl: 'Szerokie panele główne w filmowym układzie', de: 'Breite Hero-Panels im Filmstreifen-Look' },
  'Canvas-centric with side toolbars': { pl: 'Obszar roboczy w centrum i boczne paski narzędzi', de: 'Arbeitsfläche im Mittelpunkt mit seitlichen Werkzeugleisten' },
  'Dense tables and structured cards': { pl: 'Gęste tabele i uporządkowane karty', de: 'Kompakte Tabellen und strukturierte Karten' },
  'Pinterest-style image grid': { pl: 'Siatka obrazów w stylu Pinterest', de: 'Bildraster im Pinterest-Stil' },
  'Two-pane editor layout': { pl: 'Edytor z dwoma panelami', de: 'Editor mit zwei Bereichen' },
  'Multi-panel mission control': { pl: 'Wielopanelowe centrum zarządzania', de: 'Mehrteilige Leitstellenansicht' },
  'Edge-to-edge media, minimal chrome': { pl: 'Media od krawędzi do krawędzi, minimum interfejsu', de: 'Medien ohne Rand, reduzierte Bedienelemente' },
  'Google Flow': { pl: 'Google Flow', de: 'Google Flow' },
  'Dreamina': { pl: 'Dreamina', de: 'Dreamina' },
  'Kling': { pl: 'Kling', de: 'Kling' },
  'Runway': { pl: 'Runway', de: 'Runway' },
  'FLUX': { pl: 'FLUX', de: 'FLUX' },
  'Imagen': { pl: 'Imagen', de: 'Imagen' },
  'ComfyUI': { pl: 'ComfyUI', de: 'ComfyUI' },
  'google-flow': { pl: 'Google Flow', de: 'Google Flow' },
  'dreamina': { pl: 'Dreamina', de: 'Dreamina' },
  'kling': { pl: 'Kling', de: 'Kling' },
  'runway': { pl: 'Runway', de: 'Runway' },
  'flux': { pl: 'FLUX', de: 'FLUX' },
  'imagen': { pl: 'Imagen', de: 'Imagen' },
  'comfyui': { pl: 'ComfyUI', de: 'ComfyUI' },

  'Image is too large (max 16 MB before optimization).': { pl: 'Obraz jest za duży (maks. 16 MB przed optymalizacją).', de: 'Das Bild ist zu groß (max. 16 MB vor der Optimierung).' },
  'Only image files are allowed.': { pl: 'Dozwolone są tylko pliki graficzne.', de: 'Nur Bilddateien sind zulässig.' },
  'Could not read image data.': { pl: 'Nie udało się odczytać obrazu.', de: 'Die Bilddaten konnten nicht gelesen werden.' },
  'This image could not be opened.': { pl: 'Nie udało się otworzyć tego obrazu.', de: 'Dieses Bild konnte nicht geöffnet werden.' },
  'This image has invalid dimensions.': { pl: 'Obraz ma nieprawidłowe wymiary.', de: 'Dieses Bild hat ungültige Abmessungen.' },
  'Image optimization is unavailable in this browser.': { pl: 'Optymalizacja obrazów nie jest dostępna w tej przeglądarce.', de: 'Die Bildoptimierung ist in diesem Browser nicht verfügbar.' },
  'Could not optimize this image. Try a smaller file.': { pl: 'Nie udało się zoptymalizować obrazu. Spróbuj użyć mniejszego pliku.', de: 'Das Bild konnte nicht optimiert werden. Versuche es mit einer kleineren Datei.' },
  'Large images are resized and optimized to fit browser storage.': { pl: 'Duże obrazy są zmniejszane i optymalizowane, aby zmieściły się w pamięci przeglądarki.', de: 'Große Bilder werden verkleinert und optimiert, damit sie in den Browserspeicher passen.' },
  'Add image': { pl: 'Dodaj obraz', de: 'Bild hinzufügen' },
  'Remove image': { pl: 'Usuń obraz', de: 'Bild entfernen' },
  'Optimizing': { pl: 'Optymalizacja', de: 'Optimierung' },
  'Browser storage is full. Remove some reference images, then save again.': { pl: 'Pamięć przeglądarki jest pełna. Usuń część zdjęć referencyjnych i spróbuj zapisać ponownie.', de: 'Der Browserspeicher ist voll. Entferne einige Referenzbilder und speichere erneut.' },

  'Flow works best with a clear subject + camera movement. Paste, then add reference images in the Flow UI.': { pl: 'Flow najlepiej działa z jasno określonym tematem i ruchem kamery. Wklej prompt, a zdjęcia referencyjne dodaj w interfejsie Flow.', de: 'Flow funktioniert am besten mit einem klaren Motiv und einer Kamerabewegung. Füge den Prompt ein und ergänze Referenzbilder in Flow.' },
  'Dreamina accepts a single combined prompt. Use its "Reference" upload for character images.': { pl: 'Dreamina przyjmuje jeden połączony prompt. Zdjęcia postaci dodaj przez funkcję „Reference”.', de: 'Dreamina verwendet einen kombinierten Prompt. Lade Figurenbilder über die Funktion „Reference“ hoch.' },
  'Kling separates subject and motion. Keep the subject block stable for character consistency.': { pl: 'Kling rozdziela temat i ruch. Zachowaj niezmienny opis postaci, aby utrzymać jej spójność.', de: 'Kling trennt Motiv und Bewegung. Behalte den Motivblock für eine konsistente Figur unverändert bei.' },
  'Runway Gen models respond well to explicit camera verbs ("dolly in", "orbit").': { pl: 'Modele Runway Gen dobrze reagują na precyzyjne polecenia ruchu kamery, np. „dolly in” lub „orbit”.', de: 'Runway-Gen-Modelle reagieren gut auf konkrete Kamerabewegungen wie „Dolly-in“ oder „Orbit“.' },
  'FLUX (incl. ComfyUI nodes) likes natural-language prompts; negative weight is low — keep it short.': { pl: 'FLUX (również w węzłach ComfyUI) najlepiej reaguje na naturalny język. Negatywny prompt ma mniejszą wagę — zachowaj zwięzłość.', de: 'FLUX (auch als ComfyUI-Nodes) bevorzugt natürlich formulierte Prompts. Negative Gewichtung ist gering — halte sie kurz.' },
  'Imagen uses an "avoid" list instead of a classic negative prompt.': { pl: 'Imagen używa listy „avoid” zamiast klasycznego negatywnego promptu.', de: 'Imagen verwendet eine „Avoid“-Liste statt eines klassischen Negativ-Prompts.' },
  'ComfyUI: paste into separate Positive/Negative nodes. Pair with IP-Adapter / InstantID for face consistency.': { pl: 'ComfyUI: wklej prompt do osobnych węzłów Positive i Negative. Dla spójności twarzy użyj IP-Adaptera lub InstantID.', de: 'ComfyUI: Füge den Prompt in getrennte Positive- und Negative-Nodes ein. Für konsistente Gesichter eignen sich IP-Adapter oder InstantID.' },

  'MY AI UNIVERSE — Character & Cinematic Creation Studio': { pl: 'MY AI UNIVERSE — Studio tworzenia postaci i ujęć filmowych', de: 'MY AI UNIVERSE — Studio für Charaktere und filmische Szenen' },
  'creator': { pl: 'twórco', de: 'Creator' },
  'Tags': { pl: 'Tagi', de: 'Schlagwörter' },
  'e.g. Kael — Neon Courier': { pl: 'np. Kael — neonowy kurier', de: 'z. B. Kael — Neonkurier' },
  'hero, villain, demo': { pl: 'bohater, złoczyńca, demo', de: 'Held, Schurke, Demo' },
  'e.g. Warsaw — Old Town': { pl: 'np. Warszawa — Stare Miasto', de: 'z. B. Warschau — Altstadt' },
  'Version snapshot saved': { pl: 'Migawka wersji została zapisana', de: 'Versionsstand gespeichert' },
  'Version restored': { pl: 'Przywrócono wersję', de: 'Version wiederhergestellt' },
  'Untitled location': { pl: 'Lokacja bez nazwy', de: 'Unbenannter Ort' },
  'No description.': { pl: 'Brak opisu.', de: 'Keine Beschreibung.' },
  'Reference image {number}': { pl: 'Obraz referencyjny {number}', de: 'Referenzbild {number}' },
  'Confirm?': { pl: 'Potwierdzić?', de: 'Bestätigen?' },
  'Generated {frames} and saved prompts to your library.': { pl: 'Wygenerowano {frames} i zapisano prompty w bibliotece.', de: '{frames} erstellt und die Prompts in deiner Bibliothek gespeichert.' },
  'Generate {frames}': { pl: 'Generuj {frames}', de: '{frames} generieren' },
  'frame #{number}': { pl: 'kadr nr {number}', de: 'Frame Nr. {number}' },
  'Episode {number}': { pl: 'Odcinek {number}', de: 'Episode {number}' },
  'Prompt Package': { pl: 'Pakiet promptu', de: 'Prompt-Paket' },
  'Provider: {name}': { pl: 'Dostawca: {name}', de: 'Anbieter: {name}' },
  'Generated: {date}': { pl: 'Wygenerowano: {date}', de: 'Erstellt am: {date}' },
  'Formatted prompt': { pl: 'Sformatowany prompt', de: 'Formatierter Prompt' },
  'Character reference {number} (upload in {name})': { pl: 'Referencja postaci {number} (dodaj w {name})', de: 'Charakterreferenz {number} (in {name} hochladen)' },
  'No reference images attached': { pl: 'Brak załączonych obrazów referencyjnych', de: 'Keine Referenzbilder angehängt' },
  'Location reference {number} (upload in {name})': { pl: 'Referencja lokacji {number} (dodaj w {name})', de: 'Ortsreferenz {number} (in {name} hochladen)' },
  'Notes': { pl: 'Uwagi', de: 'Hinweise' },
  'Account: {email} · ID: {id}': { pl: 'Konto: {email} · ID: {id}', de: 'Konto: {email} · ID: {id}' },
  'Could not process image.': { pl: 'Nie udało się przetworzyć obrazu.', de: 'Das Bild konnte nicht verarbeitet werden.' },
  'Search…': { pl: 'Szukaj…', de: 'Suchen…' },
  'Local (demo)': { pl: 'Lokalnie (demo)', de: 'Lokal (Demo)' },
  'Supabase (production)': { pl: 'Supabase (produkcja)', de: 'Supabase (Produktion)' },
  'Real-world photographic look': { pl: 'Fotograficzny wygląd jak na prawdziwym zdjęciu', de: 'Fotografischer Look wie in der Realität' },
  'Blockbuster movie frame': { pl: 'Kadr z filmu kinowego', de: 'Filmstill eines Blockbusters' },
  'Painterly stylized animation': { pl: 'Stylizowana animacja malarska', de: 'Malerisch stilisierte Animation' },
  'Family-animation 3D': { pl: 'Animacja 3D w stylu familijnym', de: '3D-Animation für Familien' },
  'Japanese animation': { pl: 'Japońska animacja', de: 'Japanische Animation' },
  'Fine-art painting': { pl: 'Malarstwo artystyczne', de: 'Kunstmalerei' },
  'Comic-book ink style': { pl: 'Komiksowy styl rysunku tuszem', de: 'Tuschezeichnungsstil eines Comics' },
  'Gothic dark fantasy': { pl: 'Gotyckie mroczne fantasy', de: 'Gothische Dark Fantasy' },
  'Current password is incorrect.': { pl: 'Obecne hasło jest nieprawidłowe.', de: 'Das aktuelle Passwort ist falsch.' },
  'SupabaseAdapter: configure SUPABASE_URL and SUPABASE_ANON_KEY (see backend/supabase/README). Demo adapter is active.': { pl: 'SupabaseAdapter: skonfiguruj SUPABASE_URL i SUPABASE_ANON_KEY (zobacz backend/supabase/README). Aktywny jest adapter demonstracyjny.', de: 'SupabaseAdapter: SUPABASE_URL und SUPABASE_ANON_KEY konfigurieren (siehe backend/supabase/README). Der Demo-Adapter ist aktiv.' },
};

export function translate(source: string, language: Language, params: Record<string, string | number> = {}): string {
  const translated = language === 'en' ? source : (messages[source]?.[language] || source);
  return translated.replace(/\{(\w+)\}/g, (_match, key: string) => String(params[key] ?? `{${key}}`));
}

export function formatCount(entity: CountEntity, value: number, language: Language): string {
  const english: Record<CountEntity, [string, string]> = {
    frame: ['frame', 'frames'], episode: ['episode', 'episodes'], scene: ['scene', 'scenes'],
    character: ['character', 'characters'], world: ['world', 'worlds'], story: ['story', 'stories'],
  };
  const german: Record<CountEntity, [string, string]> = {
    frame: ['Frame', 'Frames'], episode: ['Episode', 'Episoden'], scene: ['Szene', 'Szenen'],
    character: ['Figur', 'Figuren'], world: ['Welt', 'Welten'], story: ['Geschichte', 'Geschichten'],
  };
  const polish: Record<CountEntity, [string, string, string]> = {
    frame: ['kadr', 'kadry', 'kadrów'], episode: ['odcinek', 'odcinki', 'odcinków'],
    scene: ['scena', 'sceny', 'scen'], character: ['postać', 'postacie', 'postaci'],
    world: ['świat', 'światy', 'światów'], story: ['opowieść', 'opowieści', 'opowieści'],
  };
  let label: string;
  if (language === 'pl') {
    const mod10 = value % 10;
    const mod100 = value % 100;
    const form = value === 1 ? 0 : mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14) ? 1 : 2;
    label = polish[entity][form];
  } else {
    const forms = language === 'de' ? german[entity] : english[entity];
    label = value === 1 ? forms[0] : forms[1];
  }
  return `${value} ${label}`;
}

function isLanguage(value: string | null | undefined): value is Language {
  return !!value && LANGUAGE_CODES.includes(value as Language);
}

function languagePathIndex(segments: string[]): number {
  const appIndex = segments.lastIndexOf(APP_PATH);
  if (appIndex >= 0) return appIndex + 1;
  // Also support the built-in language entrypoints when the app is previewed at /
  // (for example /pl/ on Vite Preview, without the GitHub Pages project path).
  return segments.length === 1 && isLanguage(segments[0]) ? 0 : -1;
}

function languageFromLocation(): Language | null {
  const segments = window.location.pathname.split('/').filter(Boolean);
  const pathIndex = languagePathIndex(segments);
  const pathLanguage = pathIndex >= 0 ? segments[pathIndex] : undefined;
  if (isLanguage(pathLanguage)) return pathLanguage;
  const queryLanguage = new URLSearchParams(window.location.search).get('lang');
  return isLanguage(queryLanguage) ? queryLanguage : null;
}

function initialLanguage(): Language {
  const pathLanguage = languageFromLocation();
  if (pathLanguage) return pathLanguage;
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLanguage(stored)) return stored;
  } catch { /* storage may be disabled; fall through to browser locale */ }
  const browserLanguage = navigator.language.split('-')[0];
  return isLanguage(browserLanguage) ? browserLanguage : 'en';
}

interface I18nContextValue {
  language: Language;
  locale: string;
  setLanguage: (language: Language) => void;
  t: (source: string, params?: Record<string, string | number>) => string;
  count: (entity: CountEntity, value: number) => string;
}
const I18nContext = createContext<I18nContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(initialLanguage);
  const locale = LANGUAGES.find(item => item.code === language)!.locale;

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    try { localStorage.setItem(LANGUAGE_STORAGE_KEY, next); } catch { /* language remains active for this session */ }

    const segments = window.location.pathname.split('/').filter(Boolean);
    const appIndex = segments.lastIndexOf(APP_PATH);
    const pathIndex = languagePathIndex(segments);
    const nextUrl = new URL(window.location.href);
    if (pathIndex >= 0 && isLanguage(segments[pathIndex])) {
      segments[pathIndex] = next;
      nextUrl.pathname = `/${segments.join('/')}/`;
      nextUrl.searchParams.delete('lang');
    } else if (appIndex >= 0) {
      segments.splice(appIndex + 1, 0, next);
      nextUrl.pathname = `/${segments.join('/')}/`;
      nextUrl.searchParams.delete('lang');
    } else {
      nextUrl.searchParams.set('lang', next);
    }
    window.history.pushState({}, '', `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    const syncFromUrl = () => {
      const found = languageFromLocation();
      if (found) setLanguageState(found);
    };
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => ({
    language,
    locale,
    setLanguage,
    t: (source, params) => translate(source, language, params),
    count: (entity, value) => formatCount(entity, value, language),
  }), [language, locale, setLanguage]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used within LanguageProvider.');
  return context;
}

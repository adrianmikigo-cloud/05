# Szablon — pierwszy kontakt (e-mail)

Zasada: zawsze przygotuj **draft** (Gmail: `create_draft`) i pokaż go użytkownikowi
do akceptacji. Wysyłka (`send_draft`) dopiero po zgodzie. Cykl: ta wiadomość +
maks. jeden `email-followup.md` po 5–7 dniach.

---

**Temat:** Strona WWW dla {{nazwa}} — gotowa propozycja

Dzień dobry,

piszę w sprawie {{nazwa}} ({{adres}}). Znalazłem Państwa firmę w katalogach
internetowych — widzę dobre opinie klientów, ale nie udało mi się znaleźć
własnej strony WWW. Dziś klienci szukają warsztatu w Google i jeśli trafiają
tylko na katalogi, często wybierają konkurencję, która taką stronę ma.

Robię gotowe strony dla małych warsztatów: oferta, dane kontaktowe, mapa,
opinie i formularz zgłoszenia — wszystko ładuje się na telefonie w kilka sekund.

Przygotowałem demo dla branży w {{miasto}} — proszę zobaczyć, jak to wygląda:
{{demo_url}}

Jeśli kierunek się spodoba, ułożę stronę pod Państwa warsztat — bez zobowiązań.

Pozdrawiam serdecznie,
{{imie_nadawcy}}
tel. {{telefon_nadawcy}}

---

## Placeholdery

| Placeholder | Skąd |
|---|---|
| `{{nazwa}}`, `{{adres}}`, `{{miasto}}` | rekord leada w `BEZ-STRONY/data/leads.json` |
| `{{demo_url}}` | link do demo branżowego (Vercel), Faza 5 |
| `{{imie_nadawcy}}`, `{{telefon_nadawcy}}` | dane nadawcy oferty |

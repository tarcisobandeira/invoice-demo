# InVoice — Export packing list and commercial invoice

[Português](README.md) · **English**

A web app that builds the export documents of a packaging manufacturer: from the
items ready to ship to a foreign customer, it generates the **Packing List
(Romaneio / Lista de Empaque)** and the **Commercial Invoice (Factura Comercial)**
as PDFs, stores each document under its EXP number and tracks its review.

**Live demo:** https://invoice-demo-six.vercel.app

> **Fictitious data.** This is a demo build: there is no backend, every customer,
> item, invoice, user and company detail is made up, and nothing you change is
> saved. You are already signed in as **Usuário Demo** (ADMIN profile), with access
> to every screen.
>
> The interface is in Portuguese and the PDFs are in Spanish (they go to Latin
> American importers). Screen and button names below are quoted as they appear in
> the app, with a translation.

## Screens

### Home — `/`

Where a new invoice starts.

- **Customer:** a field that searches by company name; once chosen, it shows the
  customer's tax ID and loads their items ("solfats").
- **Period:** **De / Até** (from / to) filters on the issue date.
- **Solfat table**, sorted by packing number (newest first): click a row to pick the
  item; **Selecionar** / **Deselecionar** (select / deselect) pick or drop every
  item in the table.
- Items already used in an EXP are highlighted in **amber**, with the EXP numbers in
  the **Usado em** (used in) column. It is only a warning: they can be used again.
- **Gerar Romaneio** (generate packing list) takes the picked items to the assembly
  screen (`/lista`); **Invoices Gerados** (generated invoices) opens the history
  (`/invoices`).
- The selection is kept while you move between screens (in memory only).

### Invoice assembly — `/lista`

An editable table with the selected items, grouped by consecutive production order
(OP), with totals (m², pallets, rolls and weights) in the footer.

- **USD:** unit price of each row, pre-filled with the suggested price when there is
  one. **Gerar Arquivos** (generate files) is enabled only when every row has a
  price.
- **Ordem Cliente** (customer's purchase order): editable per row.
- **Tamanho Palete** (pallet size) and **M³:** editing a row applies the value to it
  and to the rows below.
- **Pallets:** drag a row onto another to put them on the same pallet (each group
  gets a color); the row's button splits it off again.
- **Excluir** (delete) removes the item from the invoice.
- **Data do Documento** (document date): today by default; can be changed for a
  backdated document.
- Shows a warning listing the items already used in another EXP.
- **Gerar Arquivos** opens **Informações Adicionais** (additional information):
  - EXP number filled in automatically with the next number of the year;
  - payment term (days), transport (road, sea or air), Incoterm (grouped by mode)
    and a discount in USD;
  - choice of one of the customer's registered addresses, which sets the importer's
    address and the port/place of discharge (importer details come from the customer
    record and cannot be edited).
- **Gerar PDF** (or **Salvar edição** — save changes — when editing) saves the
  invoice and downloads both PDFs (packing list and commercial invoice).

### Generated invoices — `/invoices`

History of every document, newest first, with EXP number, creation and last change
(date and user).

- **Review status** per invoice: Sem status (none), Aprovado (approved), Errado
  (wrong) or Refazer (redo); the row color follows the status.
- **Romaneio** and **Fatura** rebuild the PDF from what was saved and open it in a
  new tab.
- **Editar** (edit) reopens the invoice in the assembly screen (`/lista`) exactly as
  it was saved, pallets included; generating again updates the same EXP number.
- **Excel** downloads an `.xlsx` with two tables: one row per item, and the items
  grouped as on the commercial invoice.

### Administration — `/admin` (ADMIN profile)

Reached from the user menu → **Administração**. Three tabs:

- **Novo usuário** (new user, `/admin`): name, login, profile (USUARIO or ADMIN) and
  password with confirmation.
- **Usuários** (users, `/admin/usuarios`): list with profile and status; each user
  can be activated or deactivated (an inactive user cannot sign in). The signed-in
  user cannot deactivate themselves.
- **Empresa** (company, `/admin/config`): data printed on the PDFs and used in the
  modal — the exporter block (one line per field), place of loading, bank details
  and the Incoterm list (code, name and group), with rows to add and remove.

### My account — `/conta`

From the user menu → **Conta**: shows the login and lets you change your name. The
full version also lets you change the password; in the demo that block is hidden.

## Stack

- [Next.js](https://nextjs.org) 16 (App Router) and React 19
- TypeScript
- Tailwind CSS 4
- [@react-pdf/renderer](https://react-pdf.org) for the PDFs
- [SheetJS (xlsx)](https://sheetjs.com) for the Excel export

## Running locally

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. With no configuration, the app starts in demo mode.

For a production build: `npm run build`, then `npm start`.

## Environment variables

Copy `.env.example` to `.env.local` if you need to change anything.

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_DEMO` | on | `false` turns demo mode off and calls the real API |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080` | API base URL, no trailing slash (only with demo mode off) |
| `NEXT_PUBLIC_BASE_PATH` | empty | Sub-path where the app is served (e.g. `/invoice`); empty = root |

## How demo mode works

- **A single entry point to the API.** Every screen calls `apiFetch()`
  (`lib/mock/index.ts`). In demo mode it answers from the JSON files in
  `lib/mock/data/`, with a small simulated network delay; otherwise it calls the
  backend. Screens can't tell the difference: they get a `Response` just like
  `fetch` returns.
- **Dates always current.** The data is generated around a reference date
  (`meta.json`) and every date is shifted to today when it is read, including the
  ones inside each invoice's saved content. EXP numbers are renumbered per year, so
  the demo doesn't age, not even across New Year.
- **Already signed in.** The session starts as the demo user (ADMIN profile), with no
  login screen and nothing written to the browser (`lib/session.ts`).
- **Nothing is saved.** Saving an invoice, changing a status, adding or deactivating
  a user, editing the account or the company: everything returns success without
  storing anything, and a "**Modo demo** — As alterações não são salvas" (demo mode —
  changes are not saved) notice appears in the corner of the screen. Reloading the
  page brings the original data back.

## Regenerating the fictitious data

The JSON files in `lib/mock/data/` are generated by a script with a fixed seed
(running it again produces the same files):

```bash
npm run mock:gerar    # writes lib/mock/data/*.json
npm run mock:checar   # checks that every reference exists (expects 0 inconsistencies)
```

Current volume: 12 South American importers, 22 addresses, 388 solfats,
52 invoices and 6 users.

## Folder structure

```
app/            routes (App Router): /, /lista, /invoices, /admin, /conta, /login
components/     screens and PDFs (fatura/, romaneio/, lista/), demo-mode notice
context/        shared state (item selection, toasts)
hooks/          one function per API call
lib/            rules and utilities (PDFs, Excel, dates, session, endpoints)
lib/mock/       apiFetch, demo mode and the fictitious data (data/)
scripts/        fictitious data generator and checker
types/          entity types (customer, solfat, invoice, user, company)
public/         app icon and the logo used on the PDFs
```

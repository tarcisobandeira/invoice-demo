# InVoice — Romaneio e Fatura de exportação

**Português** · [English](README.en.md)

Aplicação web para montar os documentos de exportação de um fabricante de
embalagens: a partir dos itens prontos para embarque de um cliente estrangeiro,
gera a **Lista de Empaque (Romaneio)** e a **Factura Comercial** em PDF, guarda
cada documento pelo Nº EXP e acompanha a conferência de cada um.

**Demo online:** https://invoice-demo-six.vercel.app

> **Dados fictícios.** Esta é uma versão de demonstração: não há backend, todos os
> clientes, itens, invoices, usuários e dados da empresa são inventados, e nada do
> que você alterar é salvo. Você já entra logado como **Usuário Demo** (perfil
> ADMIN), com acesso a todas as telas.

## Telas

### Início — `/`

Ponto de partida para um novo invoice.

- **Cliente:** campo com busca pela razão social; ao escolher, mostra o documento do cliente
  e carrega os itens dele (solfats).
- **Período:** filtros **De / Até** pela data de emissão.
- **Tabela de solfats**, ordenada pelo Nº Packing (mais recente primeiro): clique na
  linha para marcar o item; **Selecionar** / **Deselecionar** marcam ou desmarcam
  todos os itens da tabela.
- Itens que já entraram em algum EXP ficam em **âmbar**, com os números na coluna
  **Usado em**. É só um aviso: dá para usá-los de novo.
- **Gerar Romaneio** leva os itens marcados para a montagem (`/lista`);
  **Invoices Gerados** abre o histórico (`/invoices`).
- A seleção é mantida enquanto você navega entre as telas (só em memória).

### Montagem do invoice — `/lista`

Tabela editável com os itens selecionados, agrupados por OP consecutiva e com
totais (M², paletes, bobinas e pesos) no rodapé.

- **USD:** preço unitário de cada linha, já preenchido com o preço sugerido quando
  existe. **Gerar Arquivos** só libera quando todas as linhas têm USD.
- **Ordem Cliente:** editável por linha.
- **Tamanho Palete** e **M³:** ao editar uma linha, o valor vale para ela e para as
  linhas abaixo.
- **Paletes:** arraste uma linha sobre outra para agrupá-las no mesmo palete (cada
  grupo ganha uma cor); o botão da linha a separa de volta.
- **Excluir** tira o item do invoice.
- **Data do Documento:** hoje por padrão; pode ser alterada para um documento
  retroativo.
- Mostra um aviso com os itens que já foram usados em outro EXP.
- **Gerar Arquivos** abre **Informações Adicionais**:
  - Nº EXP preenchido automaticamente com o próximo número do ano;
  - prazo de pagamento (dias), transporte (Rodoviário, Marítimo ou Aéreo),
    Incoterm (agrupados por modal) e desconto em USD;
  - escolha de um dos endereços cadastrados do cliente, que define o endereço do
    importador e o local de desembarque (os dados do importador vêm do cadastro e
    não são editáveis).
- **Gerar PDF** (ou **Salvar edição**, ao editar) salva o invoice e baixa os dois
  PDFs (Romaneio e Fatura).

### Invoices gerados — `/invoices`

Histórico de todos os documentos, do mais novo para o mais antigo, com Nº EXP,
criação e última alteração (data e usuário).

- **Status de conferência** por invoice: Sem status, Aprovado, Errado ou Refazer;
  a cor da linha acompanha o status.
- **Romaneio** e **Fatura** regeneram o PDF a partir do que foi salvo e o abrem em
  uma nova aba.
- **Editar** reabre o invoice na montagem (`/lista`) com tudo como foi salvo,
  inclusive os paletes; ao gerar de novo, o mesmo Nº EXP é atualizado.
- **Excel** baixa um `.xlsx` com duas tabelas: uma linha por item e os itens
  agrupados como na Fatura.

### Administração — `/admin` (perfil ADMIN)

Acessada pelo menu do usuário → **Administração**. Três abas:

- **Novo usuário** (`/admin`): cadastro com nome, login, perfil (USUARIO ou ADMIN)
  e senha com confirmação.
- **Usuários** (`/admin/usuarios`): lista com perfil e situação; cada usuário pode
  ser ativado ou desativado (um usuário inativo não consegue entrar). O próprio
  usuário logado não pode se desativar.
- **Empresa** (`/admin/config`): dados que saem nos PDFs e no modal — bloco do
  exportador (uma linha por campo), local de embarque, dados bancários e a lista
  de Incoterms (sigla, nome e grupo), com linhas para adicionar e remover.

### Minha conta — `/conta`

Pelo menu do usuário → **Conta**: mostra o login e permite alterar o nome. Na
versão completa também permite trocar a senha; na demo esse bloco fica oculto.

## Stack

- [Next.js](https://nextjs.org) 16 (App Router) e React 19
- TypeScript
- Tailwind CSS 4
- [@react-pdf/renderer](https://react-pdf.org) para os PDFs
- [SheetJS (xlsx)](https://sheetjs.com) para a exportação em Excel

## Como rodar

Requer Node.js 20.9 ou mais recente.

```bash
npm install
npm run dev
```

Abra <http://localhost:3000>. Sem nenhuma configuração, o app sobe em modo demo.

Para gerar a versão de produção: `npm run build` e depois `npm start`.

## Variáveis de ambiente

Copie `.env.example` para `.env.local` se precisar mudar algo.

| Variável | Padrão | Para que serve |
|---|---|---|
| `NEXT_PUBLIC_DEMO` | ligado | `false` desliga o modo demo e passa a chamar a API real |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080` | URL base da API, sem barra final (só com o demo desligado) |
| `NEXT_PUBLIC_BASE_PATH` | vazio | Subcaminho onde o app é publicado (ex.: `/invoice`); vazio = raiz |

## Como funciona o modo demo

- **Um ponto único de acesso à API.** Todas as telas chamam `apiFetch()`
  (`lib/mock/index.ts`). No modo demo ele responde com os JSONs de
  `lib/mock/data/`, com um pequeno atraso de rede simulado; fora dele, chama o
  backend. As telas não sabem a diferença: recebem um `Response` como o do `fetch`.
- **Datas sempre atuais.** Os dados são gerados em torno de uma data de
  referência (`meta.json`) e todas as datas são deslocadas até hoje na hora da
  leitura, inclusive dentro do conteúdo salvo de cada invoice. O Nº EXP é
  renumerado pelo ano, então a demo não envelhece nem na virada do ano.
- **Já logado.** A sessão começa com o usuário demo (perfil ADMIN), sem tela de
  login e sem gravar nada no navegador (`lib/session.ts`).
- **Nada é salvo.** Salvar invoice, mudar status, cadastrar ou desativar usuário,
  editar a conta ou a empresa: tudo responde com sucesso, sem gravar, e um aviso
  "**Modo demo** — As alterações não são salvas" aparece no canto da tela. Ao
  recarregar a página, os dados voltam ao original.

## Regenerar os dados fictícios

Os JSONs de `lib/mock/data/` são gerados por script, com semente fixa (rodar de
novo produz os mesmos arquivos):

```bash
npm run mock:gerar    # escreve lib/mock/data/*.json
npm run mock:checar   # confere se toda referência existe (espera 0 inconsistências)
```

Volume atual: 12 importadores da América do Sul, 22 endereços, 388 solfats,
52 invoices e 6 usuários.

## Estrutura de pastas

```
app/            rotas (App Router): /, /lista, /invoices, /admin, /conta, /login
components/     telas e PDFs (fatura/, romaneio/, lista/), aviso do modo demo
context/        estado compartilhado (seleção de itens, toasts)
hooks/          uma função por chamada à API
lib/            regras e utilitários (PDFs, Excel, datas, sessão, endpoints)
lib/mock/       apiFetch, modo demo e os dados fictícios (data/)
scripts/        gerador e checagem dos dados fictícios
types/          tipos das entidades (cliente, solfat, invoice, usuário, empresa)
public/         ícone do app e logo usado nos PDFs
```

# 🌸 API da Floricultura Pétala Viva

**Disciplina:** Desenvolvimento WEB — UEPB, Campus V (Tecnologia em Análise e Desenvolvimento de Sistemas)
**Professor:** Prof. Dr. Gabriel de Sá
**Tema do grupo:** Floricultura
**Recurso principal:** `/flores` (arquivo `data/flores.json`)

## Integrantes

- Nome Completo do Integrante 1
- Nome Completo do Integrante 2
- Nome Completo do Integrante 3

> Todos os integrantes estão cadastrados em `data/usuarios.json`.

## Campos específicos do tema

Além de `id`, `nome` e `preco`, cada flor possui:

| Campo | Tipo | Descrição |
|---|---|---|
| `ocasiao` | texto | `aniversario`, `casamento`, `namorados`, `maes`, `funeral` ou `decoracao` |
| `diasDurabilidade` | inteiro | Quantos dias a flor dura depois de comprada (1 a 30) |
| `descricao` | texto (opcional) | Detalhes do arranjo |

## Como rodar

```bash
git clone <LINK-DO-REPOSITORIO>
cd floricultura-api
npm install
npm start
```

O servidor sobe em `http://localhost:3000`. O terminal exibe o log global com o nome do grupo, horário, método e rota.
O front-end simples fica disponível no mesmo endereço: `http://localhost:3000`.

## Rotas e middlewares

| Método | Rota | Middlewares | Códigos |
|---|---|---|---|
| Todas | — | `cors`, `express.json`, log global (com nome do grupo) | — |
| GET | `/flores` | `verificarArquivo` | 200, 500 |
| GET | `/flores/:id` | `validarId` | 200, 400, 404 |
| POST | `/flores` | `validarFlor` + `validarRegraFloricultura` (tema) | 201, 400 |
| PUT | `/flores/:id` | `validarId` + `validarFlor` + `validarRegraFloricultura` (tema) | 200, 400, 404 |
| DELETE | `/flores/:id` | `validarId` | 204, 400, 404 |
| POST | `/usuarios` | `validarUsuario` | 201, 400, 409 |
| POST | `/login` | `validarLogin` | 200, 400, 401 |

**Regra de negócio do tema (`validarRegraFloricultura`):** flor é produto perecível. Por isso a `ocasiao` precisa ser uma das atendidas pela loja e `diasDurabilidade` precisa ser um número inteiro entre 1 e 30.

## Exemplos de requisição

**POST /flores**
```json
{
  "nome": "Buquê de Margaridas",
  "preco": 45.9,
  "ocasiao": "maes",
  "diasDurabilidade": 6,
  "descricao": "Margaridas do campo com embalagem de papel"
}
```

**POST /usuarios**
```json
{ "nome": "Fulano de Tal", "email": "fulano@email.com", "senha": "1234" }
```

**POST /login**
```json
{ "email": "fulano@email.com", "senha": "1234" }
```

## Prints de testes

As capturas (Thunder Client/Postman e terminal) estão na pasta [`prints/`](./prints).

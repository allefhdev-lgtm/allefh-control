# allefh.control

**allefh.control** é um dashboard financeiro pessoal estático, com foco em disciplina de poupança. Você define uma meta, registra depósitos manualmente e acompanha progresso, streak de dias consecutivos, relatório e simulador de projeções — tudo no navegador, com dados salvos localmente (sem backend).

## Funcionalidades

- Meta financeira e resumo com barra de progresso
- Registro manual de valores (data, valor, descrição opcional)
- Histórico com edição e exclusão
- Dashboard com saldo, percentual da meta, falta para meta e streak
- Simulador simples (4 semanas por mês) e simulação com rendimento mensal (projeção)
- Plano de meta: estimativa de quanto guardar por semana e por mês para atingir a meta em 1 ano
- Gráfico de linha do saldo acumulado por mês
- Relatório: total no mês atual, melhor mês, média mensal e projeção anual pela média

## Tecnologias

- HTML5, CSS3, JavaScript (ES modules não utilizados; um único `app.js`)
- Armazenamento local com `localStorage`
- Deploy estático (GitHub Pages, Netlify, etc.)
- **100% offline** após carregar a página (sem CDNs ou APIs externas obrigatórias)

## Como rodar localmente

1. Clone ou baixe esta pasta (`allefh-control`).
2. Abra `index.html` no navegador (duplo clique ou servidor estático opcional).

Com Python (opcional), na pasta do projeto:

```bash
python -m http.server 8080
```

Acesse `http://localhost:8080`.

## Como publicar no GitHub Pages

1. Crie um repositório no GitHub e envie o conteúdo da pasta `allefh-control` para a **raiz** do repositório (com `index.html` na raiz).
2. No repositório: **Settings** → **Pages**.
3. Em **Build and deployment**, em **Source**, escolha **Deploy from a branch**.
4. Branch: `main` (ou `master`). Pasta: **`/ (root)`**.
5. Salve e aguarde alguns minutos. A URL será algo como `https://SEU_USUARIO.github.io/NOME_DO_REPO/`.

**Importante:** se o site não for na raiz do usuário (`username.github.io`), o app continuará funcionando porque todos os recursos usam caminhos relativos (`./styles.css`, `./app.js`).

## Autor

**Allefh**

# KM TV

Aplicação web instalável, criada de raiz para a referência visual enviada: tema escuro AMOLED, navegação por canais, pesquisa, filtros, cartões com artwork e leitor de vídeo.

## Fonte de canais

O projeto usa exclusivamente o manifesto do addon fornecido:
`https://tvs-de-portugal.fly.dev/tv/.../manifest.json`

A aplicação lê o manifesto, percorre os catálogos anunciados e pede o stream ao recurso `stream` do addon. Não contém URLs de emissão inventados nem reutiliza código de projetos anteriores.

## Executar e publicar

- Abrir `index.html` num servidor HTTP/HTTPS.
- O workflow em `.github/workflows/pages.yml` publica automaticamente no GitHub Pages após push para `main`, se GitHub Pages estiver permitido nas definições do repositório.
- A instalação PWA requer HTTPS (GitHub Pages fornece HTTPS).
- O service worker guarda apenas a estrutura estática; os streams continuam a depender da ligação à Internet.

## Limitações por validar

- A leitura do addon no browser depende de o servidor permitir CORS.
- A reprodução depende do formato e disponibilidade dos streams devolvidos pelo addon.
- O manifesto/catalogo/stream indicado não foi possível inspecionar diretamente nesta sessão. A app mostra erros claros em vez de simular canais.
- O addon não foi confirmado como fonte de EPG. A grelha de programação real só pode ser implementada quando existir um recurso ou feed de programação com dados de horários e programas.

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


## Aplicação Android (APK)

O projeto inclui uma aplicação Android nativa leve (android/) que abre a versão HTTPS publicada no GitHub Pages num WebView, com suporte a JavaScript, armazenamento local, reprodução multimédia e navegação por comando. O launcher inclui os atalhos Android e Android TV; o ecrã é apresentado em orientação horizontal.

### Compilar e obter a APK

- Cada push que altera android/ inicia o workflow **Build KM TV APK**.
- O workflow compila uma APK de debug assinada automaticamente para instalação direta.
- No GitHub: **Actions → Build KM TV APK → execução mais recente → Artifacts → KM-TV-Android-APK**.
- A APK é um invólucro Android da aplicação web alojada; requer Internet para carregar a interface, o addon, os logos e o EPG.
- Esta compilação não é uma versão de lançamento assinada com uma chave privada de distribuição.

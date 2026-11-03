# Janela.io — Web Push / Bloco 2 base

## Arquivo

Copiar:

`src/app/manifest.ts`

## O que já habilita

- nome do app instalado
- modo `standalone`
- start URL `/`
- idioma pt-BR
- theme/background escuro
- categorias game/sports

## Ainda não adicionar ícones fictícios

O manifest está propositalmente sem `icons`.

No próximo passo vamos usar os assets reais do Janela.io para:
- 192x192
- 512x512
- maskable 512x512
- apple-touch-icon

Também vamos ajustar o `src/app/layout.tsx` atual com os metadados PWA
sem trabalhar em uma versão histórica.

## Integrações visuais pendentes

Precisamos das versões atuais de:
- `src/app/admin/page.tsx`
- `src/app/profile/page.tsx`
- `src/components/game/Board.tsx`
- `src/app/layout.tsx`

A integração será feita sobre esses arquivos exatos.

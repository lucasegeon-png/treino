# FitTrack (Treino)

App pessoal de treino (PWA): plano de 5 dias com foco em estabilidade lombar, registro de carga, recordes, timer de descanso e cronômetro. Funciona offline e os dados ficam salvos no próprio celular (faça backup pela aba Histórico).

## O que o app faz
- Plano de 5 dias, treino do dia com um toque e atalho **Treinar hoje** no ícone instalado.
- Registro de séries com carga e repetições, **séries de aquecimento** (toque no número da série) que não contam para recordes nem volume.
- Recordes pessoais, gráfico de 1RM estimado, histórico e backup.
- **Substituir exercício** (menu ⋮ no treino ou na rotina): lista só opções do mesmo grupo muscular, ordenadas pelas mais parecidas.
- Link de GIF, imagem ou YouTube salvo num exercício vira a miniatura dele nas listas.
- Timer de descanso em barra fixa embaixo da tela, que só aparece durante o descanso,, cronômetro e **calculadora de anilhas** para exercícios com barra.
- Resumo do treino com **card para compartilhar** (imagem 1080×1350).
- Tema **claro, escuro ou automático** (aba Perfil) e perfil com nome e objetivo.
- Transições entre telas com a View Transitions API do navegador, sem biblioteca; tudo respeita a opção de reduzir movimento do sistema.

## Instalar no celular
- **Android (Chrome):** abra o site → menu ⋮ → *Instalar app* / *Adicionar à tela inicial*.
- **iPhone (Safari):** abra o site → botão Compartilhar → *Adicionar à Tela de Início*.

## Créditos e licenças
- GIFs dos exercícios: [Gif do Treino](https://www.gifdotreino.com/) (© Gif do Treino, todos os direitos reservados). Os GIFs **não** estão neste repositório: o app só aponta para o endereço deles e o celular guarda uma cópia em cache para uso offline. `catalog.js` contém apenas os nomes dos exercícios.
- Visual inspirado no tema "Terra" criado no Google Stitch (projeto FitTrack Workout Planner).
- Ilustrações dos exercícios: [Workout Guide](https://github.com/bryllim/workout-guide), de Bryl Lim, com base em [Everkinetic](https://github.com/everkinetic/data), licença [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Alterações: convertidas para WebP 360 px. Ver `ex/LICENSE-CC-BY-SA.txt`.
- Animações de curl-up, open book, 90/90, respiração 90/90, deslize de calcanhar, prancha urso, ponte com marcha e hollow ajustado: desenhadas para este app.
- Ícones: [Lucide](https://lucide.dev) (ISC), incluindo sun, moon, smartphone e calculator.
- Fontes: [Literata](https://github.com/googlefonts/literata) e [Nunito Sans](https://github.com/googlefonts/NunitoSans) (SIL Open Font License, ver `fonts/OFL-Literata.txt` e `fonts/OFL-NunitoSans.txt`).

## Uso comercial
Antes de vender o app, leia [docs/COMERCIALIZACAO.md](docs/COMERCIALIZACAO.md). O principal bloqueio são os GIFs do Gif do Treino, que não têm licença para uso comercial.

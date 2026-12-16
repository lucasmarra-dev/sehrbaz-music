# Treino & Áudios

Player de áudio pessoal para tocar os arquivos que você já tem, com playlists, fila de reprodução e uma aba para anotar os treinos. A interface segue o estilo do Apple Music: a página da playlist e a tela cheia adotam a cor da capa.

É feito com HTML, CSS e JavaScript puros, sem dependências. Áudios, capas e treinos ficam no IndexedDB do navegador, no próprio aparelho. Nenhum dado do usuário é enviado a servidor.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black) ![IndexedDB](https://img.shields.io/badge/armazenamento-IndexedDB-555555) ![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue)

**[Ver o app funcionando](https://sehrbazmusic.netlify.app)**

<p align="center">
  <img src="captura-inicio.png" alt="Tela inicial do app no iPhone com a grade de três playlists, cada uma com capa, nome e número de áudios" width="260">
  <img src="captura-playlist.png" alt="Página da playlist de exemplo no iPhone, com capa, botões Reproduzir e Aleatório, lista de faixas e barra de reprodução" width="260">
  <img src="captura-tela-cheia.png" alt="Tela cheia do player no iPhone com capa, título, barra de progresso, botões Anterior, Pausar e Próxima, e os botões Sequência e Fila" width="260">
</p>

<p align="center">
  <img src="captura-fila.png" alt="Tela da fila no iPhone com a faixa tocando agora e as próximas, cada uma com o nome da playlist de origem e o botão Remover" width="260">
  <img src="captura-menu-fila.png" alt="Menu aberto ao segurar uma faixa, com as opções Tocar em seguida, Adicionar ao fim da fila e Cancelar" width="260">
  <img src="captura-editar.png" alt="Playlist em modo de edição, com o nome da playlist e os nomes das faixas em campos de texto e o botão Remover em cada faixa" width="260">
</p>

<p align="center">
  <img src="captura-treinos.png" alt="Aba Treinos no iPhone com três dias preenchidos, cada um com título e texto livre" width="260">
  <img src="captura-nova-playlist.png" alt="Janela Nova playlist com o nome, os botões Adicionar áudios e Capa e o aviso de que de vídeo só o áudio é guardado" width="260">
  <img src="captura-tema-claro.png" alt="Página da playlist no tema claro, com o fundo na cor da capa" width="260">
</p>

<p align="center">
  <img src="captura-computador.png" alt="App aberto no Chrome no computador, mostrando a página de uma playlist em reprodução" width="640">
</p>

## Funcionalidades

**Playlists**
- Cria playlist com nome, capa opcional e vários arquivos de uma vez.
- Adiciona áudios a uma playlist existente e ignora arquivos repetidos (mesmo nome e tamanho).
- Extrai o áudio de vídeos mp4, mov, m4v e 3gp e guarda só o áudio.
- Limpa o nome do arquivo: remove o código de 11 caracteres entre colchetes no fim e corrige acentos quebrados.
- Renomeia a playlist e as faixas, remove faixas, troca a capa e exclui a playlist.
- Cria uma playlist de exemplo na primeira abertura vazia, quando a pasta `demo/` existe.

**Reprodução**
- Toca em sequência ou em ordem aleatória, a partir da faixa escolhida.
- No aleatório, não repete a mesma faixa em seguida e embaralha de novo quando a lista acaba.
- Mostra uma barra compacta e uma tela cheia com capa, progresso, tempo, anterior e próxima.
- Publica título, playlist, capa e posição nos controles do sistema, como a tela de bloqueio.
- Carrega a próxima faixa antes do fim e a inicia cerca de 0,7 s antes do término da atual.

**Fila**
- Lista a faixa atual e as seguintes, com o nome da playlist de cada uma.
- Abre, ao segurar uma faixa na playlist, um menu para tocar em seguida ou adicionar ao fim da fila, de qualquer playlist.
- Reordena os itens por arrastar, remove itens e salta para o item tocado.
- Mantém as faixas adicionadas à mão ao alternar entre sequência e aleatório.

**Treinos**
- Registra dias com nome e texto livres, salvos enquanto você digita.
- Adiciona e exclui dias. Na primeira abertura, cria cinco dias em branco.

**Interface e dados**
- Segue o tema claro ou escuro do sistema.
- Anima a troca de abas, a tela cheia, a fila e os menus, e respeita `prefers-reduced-motion`.
- Grava tudo no IndexedDB, solicita armazenamento persistente e mostra o espaço usado no rodapé da tela de áudios.
- Pode ser instalado na Tela de Início do iPhone, com ícone e abertura sem barra do navegador.

## Tecnologias

| Parte | Como foi feito |
|---|---|
| Interface | HTML5 e CSS3 sem frameworks: variáveis CSS, grid, flexbox, `backdrop-filter`, `color-mix()` e `prefers-color-scheme` |
| Lógica | JavaScript puro em um único arquivo, sem bibliotecas |
| Dados | IndexedDB, banco `treino-audios` versão 3, com os repositórios `pl` (playlists), `au` (áudios) e `tr` (treinos) |
| Player | Dois elementos `<audio>`, com a próxima faixa já carregada no segundo |
| Controles do sistema | Media Session API: título, playlist, capa, play, pausa, anterior, próxima e posição |
| Capas | Canvas: JPEG de até 1200 px, miniatura de 360 px e cor dominante calculada numa amostra de 24 por 24 px |
| Áudio de vídeo | Leitura do contêiner MP4 com `File.slice` e `Blob`, copiando a trilha de áudio sem recodificar |
| Instalação | Meta tags `apple-mobile-web-app-*`, `apple-touch-icon` e manifest em data URI |
| Build | Script opcional em Python 3, apenas com a biblioteca padrão |
| Hospedagem | Arquivos estáticos no Netlify |

## Estrutura

```
.
├── index.html                  # estrutura das telas, ícone e manifest
├── style.css                   # visual, tema claro e escuro, animações
├── script.js                   # armazenamento, player, fila, vídeo e treinos
├── build.py                    # gera dist/index.html e copia demo/
├── demo/
│   ├── playlist.json           # nome, capa e faixas da playlist de exemplo
│   ├── capa.jpg                # capa da playlist de exemplo
│   ├── pulso.m4a               # faixa de exemplo
│   ├── respira.m4a             # faixa de exemplo
│   └── subida.m4a              # faixa de exemplo
├── captura-inicio.png          # grade de playlists
├── captura-playlist.png        # página de uma playlist
├── captura-tela-cheia.png      # player em tela cheia
├── captura-fila.png            # fila de reprodução
├── captura-menu-fila.png       # menu ao segurar uma faixa
├── captura-editar.png          # modo de edição
├── captura-treinos.png         # aba Treinos
├── captura-nova-playlist.png   # janela de nova playlist
├── captura-tema-claro.png      # tema claro
├── captura-computador.png      # app no computador
├── LICENSE                     # licença MIT
├── README.md                   # esta documentação
└── .gitignore                  # ignora dist/ e .DS_Store
```

## Como rodar

1. Baixe o repositório (botão Code, Download ZIP) e extraia a pasta.
2. Dentro da pasta, execute `python3 -m http.server 8000`.
3. Abra `http://localhost:8000` no navegador.
4. Opcional: execute `python3 build.py` para gerar a pasta `dist/` com o arquivo único e a pasta `demo/`.

> Os dados ficam presos ao endereço onde o app abre. `localhost:8000` e o endereço publicado têm armazenamentos separados.
> Abrir o `index.html` direto do disco costuma impedir o carregamento da playlist de exemplo, porque os navegadores bloqueiam `fetch` em arquivos locais.

## Como publicar

O projeto é estático. Envie `index.html`, `style.css`, `script.js` e a pasta `demo/` para qualquer hospedagem de arquivos estáticos, ou envie o conteúdo de `dist/` depois de rodar `build.py`. A versão no ar está no Netlify e é atualizada pela área de Deploys do site. Sem a pasta `demo/`, o app abre vazio. Trocar de hospedagem ou de domínio também abre o app vazio, porque o navegador guarda os dados por endereço.

## Decisões de projeto

- **Sem framework e sem build:** são arquivos estáticos, simples de hospedar e de editar.
- **Playlists e áudios em repositórios separados:** a playlist guarda só nomes e capa, e cada áudio é lido do banco na hora de tocar. Isso evita carregar todos os áudios na memória ao abrir o app.
- **Dois `<audio>` simples em vez de Web Audio:** um protótipo com transição entre faixas via Web Audio mantinha o tempo andando, mas ficava sem som com o app minimizado ou o iPhone bloqueado. A transição foi descartada.
- **Próxima faixa pré-carregada e iniciada antes do fim:** com a tela bloqueada, o aviso de fim de faixa pode não chegar ao JavaScript. Iniciar a próxima um pouco antes reduz esse risco.
- **Cópia da trilha de áudio dos vídeos, sem recodificar:** mantém a qualidade original e usa pouca memória, porque o app lê só o índice do arquivo e os blocos de áudio.
- **Capas em duas resoluções:** 1200 px para a página da playlist, a tela cheia e a tela de bloqueio, e 360 px para a grade e a barra de reprodução.
- **Fila como a própria lista de reprodução:** reordenar muda a ordem real, então o botão Próxima e os controles do sistema seguem a ordem exibida.
- **Playlist de exemplo opcional e única:** vem de `demo/playlist.json`, e uma marca em `localStorage` impede que ela volte depois de excluída.
- **Edição com salvamento automático:** nomes e treinos são gravados 350 ms depois da última tecla, sem botão de salvar.

## Limitações conhecidas

- Não há transição (crossfade) entre faixas.
- Os dados ficam só no aparelho e no endereço usados: não há sincronização, e mudar de endereço abre o app vazio.
- No iOS, o Safari e o ícone na Tela de Início usam armazenamentos separados, e o sistema pode apagar dados de sites sem uso.
- Não há service worker, então o uso offline não é garantido. A página precisa ser carregada da hospedagem.
- A troca automática de faixa com a tela bloqueada depende de o iOS manter o JavaScript ativo. O comportamento pode variar entre versões do sistema.
- Só vídeos mp4, mov, m4v e 3gp não fragmentados são aceitos, e o áudio precisa estar num formato que o navegador toca. A extração foi verificada com arquivos de teste gerados no ffmpeg. Vídeos gravados pela câmera do iPhone ainda não foram verificados.
- Webm, mkv, avi, flv, wmv e MP4 fragmentado são recusados com um aviso.
- Não é possível importar uma pasta inteira. A seleção é por arquivos.
- Ao alternar entre sequência e aleatório, a ordem criada por arrastar na fila é refeita. Só as faixas adicionadas à mão são mantidas.
- Arquivos repetidos são detectados por nome e tamanho, não pelo conteúdo.
- O espaço disponível depende do aparelho. Quando acaba, o app mostra um aviso e não salva.

## Roadmap

- [ ] App nativo para o iPhone, com transição entre faixas.
- [ ] Service worker para uso offline.
- [ ] Exportar e importar backup das playlists.
- [ ] Importar uma pasta inteira de áudios.

## Créditos

- A tela de playlist do Apple Music serviu de referência visual de layout. O projeto não tem vínculo com a Apple.
- O código não usa bibliotecas de terceiros. A tipografia usa a fonte do sistema.
- As faixas e a capa de `demo/` foram geradas por código para este projeto, com Python (NumPy e Pillow) e ffmpeg. Não vêm de terceiros.
- A licença MIT cobre o código e os arquivos de `demo/`. Os áudios e as capas que cada pessoa adiciona ao app continuam sendo de seus donos e ficam apenas no aparelho.

## Autor

**Lucas Carvalho Marra**

- GitHub: [lucasmarra-dev](https://github.com/lucasmarra-dev)
- LinkedIn: [lucas-carvalho-marra](https://www.linkedin.com/in/lucas-carvalho-marra-074b10406/)

## Licença

MIT. Veja o arquivo [LICENSE](LICENSE).

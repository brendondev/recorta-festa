# Recorta Festa

Aplicativo em português para preparar painéis de festa em folhas A4, com tamanho final em centímetros, recortes e divisão em partes. As imagens são processadas no próprio aparelho.

## Abrir

No Windows, dê dois cliques em **Iniciar.cmd**. Abra **http://localhost:4173**. Deixe a janela aberta durante o uso.

No celular conectado à mesma rede Wi-Fi, abra o endereço “No celular, na mesma rede” mostrado na janela. O computador deve estar ligado e o firewall precisa permitir a conexão local ao Node. Não há servidor de upload nem cadastro.

Para disponibilizar sem depender do computador, publique o conteúdo de `dist/` em uma hospedagem HTTPS. O compartilhamento nativo e a instalação como aplicativo dependem do navegador e de HTTPS. Em HTTP na rede local, o PDF pode ser salvo e aberto no aplicativo da impressora.

## Usar

1. Escolha uma foto ou experimente a imagem de exemplo.
2. Escolha o formato e informe o tamanho final do painel em centímetros. No redondo, a largura é o diâmetro.
3. Em “Ajustar imagem e divisão”, aproxime, reposicione, gire ou escolha a quantidade de linhas e colunas. A opção automática usa a menor divisão que cabe em A4.
4. Toque em “Preparar impressão”. Imprima, salve o PDF ou compartilhe com um aplicativo compatível do celular.
5. Organize as folhas pelos números, corte as bordas brancas indicadas e sobreponha as imagens repetidas para colar. Recorte o contorno depois de montar.

## Impressão e medidas

- PDF com páginas A4 de 210 × 297 mm e preferência de impressão sem redimensionamento.
- Margens de segurança de 8 mm; sobreposição de 5 mm entre partes. As partes podem ser menores que a área útil A4 para terem tamanhos iguais.
- O tamanho em centímetros se refere à arte montada; margens brancas e trechos repetidos não entram nessa medida.
- A imagem preenche o formato sem esticar. As bordas excedentes são cortadas; os controles permitem ajustar o enquadramento.
- O navegador abre a tela de impressão do aparelho. Sites não podem selecionar uma impressora nem confirmar a impressão silenciosamente. Algumas telas de impressão podem substituir as preferências do documento: mantenha escala 100% / tamanho real, papel A4 e desative cabeçalhos se o navegador os adicionar.
- O compartilhamento mostra os aplicativos que o próprio aparelho oferece; a presença do aplicativo da impressora depende dele.
- Não foi feita uma impressão física: a precisão final também depende do serviço de impressão e da impressora.
- Saída rasterizada em 150 dpi; imagens pequenas recebem aviso. Limite de 60 folhas por painel e arquivos de até 35 MB. JPG, PNG e WebP são as opções mais compatíveis; HEIC depende do navegador.
- Na versão publicada em HTTPS (ou em localhost), abra uma vez com internet e espere o aviso “Pronto para usar sem internet neste aparelho”. O aplicativo guarda todos os arquivos da versão, inclusive os necessários para gerar o PDF. Depois ele pode ser reaberto sem conexão. A foto escolhida não é salva entre sessões.
- Para ter um ícone na tela inicial, use “Instalar no celular” quando disponível. No Android, também há “Instalar aplicativo” no menu do navegador. No iPhone, abra no Safari e use Compartilhar → Adicionar à Tela de Início. Limpar os dados do navegador ou a remoção dos arquivos pelo próprio aparelho pode exigir uma nova abertura com internet.
- Offline não dispensa a conexão local com a impressora. Escolher fotos da galeria, recortar e gerar as folhas funciona sem internet; enviar à impressora depende do serviço de impressão do celular.

## Desenvolvimento

Requer Node.js e npm. Comandos: `npm install`, `npm run dev`, `npm test`, `npm run build`, `npm start`.

O servidor local na porta 4173 serve apenas os arquivos de `dist/`. Para atualizar a versão local depois de alterar o código, execute `npm run build`.

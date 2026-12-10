# WA Monitor 0.4.5 RC · conectividade

Base 07bff17 (0.4.4). A página raiz da branch contém a candidata. As pastas v1 a v4 preservam os arquivos anteriores.

## Diagnóstico

O iframe carrega um aplicativo em outra origem. O WA não recebe diretamente o RTCPeerConnection nem observa a apresentação física de cada quadro. Na V0.4.4 o único temporizador de recuperação dependia de wasConnected e do evento de desconexão. Uma primeira negociação que nunca terminasse podia aguardar indefinidamente. O evento online também recarregava imediatamente o iframe, inclusive o publicador. Isso podia interromper a recuperação ICE do provedor. A causa de cada atraso observado na fazenda continua sem captura de rede ou telemetria de campo.

No código upstream 33c7a5b, getQuickStats separa inbound por streamID. updateInboundDecodeLatencyStat guarda _decodeFrames e há um caminho com _framesDecoded. A versão anterior só procurava framesDecoded. O módulo agora exige avanço entre duas amostras da mesma trilha e ignora outras câmeras, origem, janela e nonce incorretos. Os campos internos podem mudar entre versões hospedadas. Falta de telemetria também pode resultar em Sem sinal mesmo quando a imagem estiver visível. Decodificação não detecta câmera que codifica repetidamente a mesma imagem.

## Negociação e parâmetros

O provedor opera a sinalização e os pares negociam os candidatos ICE. STUN auxilia a descoberta de endereço e TURN retransmite quando a rota direta falha. O WA não escolhe os servidores, conhece previamente a rota nem mede a latência câmera–tela. Redes móveis com NAT, troca de IP ou bloqueio de UDP podem exigir outros candidatos. Forçar relay depende de TURN disponível.

| Parâmetros | Verificação e decisão |
|---|---|
| push, view, p no fragmento | Parser em main.js e mergeFragmentParams em lib.js. Identificação e senha entregues ao iframe. |
| cleanoutput, webcam, autostart, facing, quality, bitrate | Reconhecidos pelo parser. Autostart depende de permissão e da política de reprodução. Bitrate solicitado não garante a taxa real. |
| speakermute | Inicia o monitor silencioso; áudio continua disponível no botão. |
| relay | Alias de privacy que solicita iceTransportPolicy relay. Usar como diagnóstico. Capacidade do TURN público não foi medida. |
| pendingicettl | O parser reconhece o parâmetro. Removido o ajuste fixo, sem evidência de vantagem em redes móveis. |
| autorecover, autorelay, p2pfailtimeout, peerrecoversteps | Não confirmados no parser principal examinado. Removidos da candidata. |

O monitor consulta contadores a cada 1,5 s em primeiro plano. O início da sessão, iframe carregado, áudio e relógio não confirmam vídeo. Aos 9 s sem avanço sinaliza instabilidade após vídeo confirmado. Aos 20 s indica perda. Recarrega só o receptor após janelas de 22, 45 e 90 s, no máximo três vezes por sessão. A sondagem continua depois do limite. Em segundo plano ou offline não dispara recargas automáticas. Tempo até a primeira imagem é tempo até a primeira confirmação por amostragem. Última recepção é a hora local da observação. Indisponibilidade inclui a espera inicial e os intervalos sem confirmação segundo esses limiares. RTT é de ida e volta do par ICE quando fornecido.

## Credenciais e operação

Geração criptográfica de 12 caracteres; validação preserva compatibilidade com links longos anteriores. Favoritos guardam nome e código. O compartilhamento comum separa senha e link. O QR local contém ambos no fragmento e equivale a acesso por posse. O fragmento é removido da barra do receptor após leitura. O provedor e o aparelho autorizado ainda têm acesso aos dados da sessão. Trocar credenciais exige nova sessão. A prévia privada exige acesso do titular nos dois navegadores.

## Ensaios e critérios de campo

Teste automatizado reproduzível com Playwright disponível: CHROMIUM_PATH=/caminho/chromium node test/conectividade.cjs. Chromium real com viewport móvel, iframe e relógio simulados. Verifica preenchimento do QR a partir do fragmento, espera inicial, confirmação, tela cheia e saída, contador congelado, perda, recuperação, offline/online, duas horas virtuais sem quadros, limite de tentativas e encerramento. O ensaio não mede bateria, vazão ou estabilidade por duas horas reais.

Pendente em aparelhos físicos: cruzar câmera Android/Chrome e iPhone/Safari em operadoras diferentes, repetir invertendo os papéis, testar PWA instalada e comparar Wi-Fi, 4G e 5G. Registrar p50/p95 desde Assistir até imagem visível, último quadro após desligar a câmera, tempo de recuperação após troca de rede e comportamento em ronda de uma hora. Repetir com CarPlay ligado e desligado no mesmo iPhone, primeiro sem mudança de áudio e depois alterando a rota de som. Nenhuma interferência do CarPlay foi comprovada. A meta de 5 s exige medições físicas.

## Arquitetura e custos

VDO.Ninja continua sendo o candidato de menor esforço para piloto individual. Não há SLA medido, telemetria de renderização garantida nem controle completo do TURN. Para operação com requisito estrito de tempo ou muitos monitores, avaliar as alternativas abaixo antes de migrar.

| Opção | Controle e implantação | Custos e escala |
|---|---|---|
| WebRTC próprio + coturn | Cliente observa vídeo e getStats diretamente. Exige sinalização autenticada, HTTPS, credenciais TURN temporárias e manutenção. | P2P consome uma subida por espectador; TURN cobra infraestrutura e tráfego retransmitido. |
| MediaMTX | Servidor publica e distribui WebRTC, com autenticação e ICE/TURN configuráveis. Exige servidor público e operação. | Uma subida da câmera, saída proporcional aos espectadores. |
| LiveKit | SFU com SDKs, tokens de sala e TURN integrado na implantação própria. Mais componentes operacionais. | CPU, tráfego e infraestrutura crescem com qualidade e espectadores; serviço gerenciado depende do plano. |

A 2,5 Mbit/s constantes, uma hora de vídeo equivale a aproximadamente 1,125 GB por direção e espectador, antes de overhead. Custos monetários dependem de região, volume e provedor. Nenhum serviço pago contratado.

Fontes primárias: https://docs.vdo.ninja/guides/iframe-api-documentation/iframe-api-basics · https://github.com/steveseguin/vdo.ninja/tree/33c7a5b · https://mediamtx.org/docs/features/webrtc-specific-features · https://docs.livekit.io/transport/self-hosting/deployment/

Tentativa adicional com o iframe real do VDO.Ninja e câmera sintética do Chromium no mesmo ambiente: não houve confirmação de novos quadros durante a tentativa. Não foi determinada a etapa que bloqueou a recepção. Primeira imagem em até 5 segundos, conexão entre operadoras e recuperação com o provedor real continuam pendentes.

Prévia de teste privada: https://wa-monitor-teste-conectividade.silkenpartridge16.chatgpt.site

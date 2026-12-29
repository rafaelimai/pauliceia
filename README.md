# Pauliceia v0.9
Abra index.html diretamente no navegador. Sem dependências, servidor ou chave. O mapa padrão é sintético, não representa ruas reais. WASD/setas, E entrar/sair, espaço freio de mão. Seletor cria veículo na via mais próxima.

No menu, use ↑ e ↓ e confirme com Enter, clique ou toque. Esc pausa a partida, volta dos submenus e retoma o jogo. Em Configurações, ajuste trânsito, hora, relógio, chuva e eventos automáticos. Os ajustes valem para a sessão atual.

O logo em `assets/pauliceia.png` e o cenário em `assets/abertura.png` foram gerados com OpenAI ImageGen para Pauliceia. O teste do menu roda com `node tests/menu.cjs`.

## Dados reais
Abra https://overpass-turbo.eu/ e cole tools/paulista.overpassql. Execute e exporte os dados brutos JSON (não GeoJSON). Selecione o arquivo em Importar Overpass JSON no jogo. A consulta é um recorte aproximado da Paulista, não foi executada nesta entrega. Respeite limites do serviço; não automatize consultas repetidas. Dados reais © OpenStreetMap contributors, ODbL: https://www.openstreetmap.org/copyright. Preserve atribuição ao publicar.

## Arquitetura
world.js importa nodes/ways, projeta coordenadas localmente (4 unidades/m), cria polígonos e grafo direcionado. traffic.js percorre arestas e reage a obstáculos à frente. render.js desenha geometria importada. vehicles.js mantém física arcade. data/mock.json e mock.js são gerados por node tools/mock.cjs. Testes: node tests/smoke.cjs.

## Limitações
Semáforos, corredor de motos e ciclovias da versão anterior precisam ser reimplementados sobre o grafo. NPCs fazem curvas instantâneas, podem parar em vias sem saída e não têm resolução completa de colisões. Não há relações multipolígono, restrições de conversão, níveis de pontes/túneis, faixas reais ou streaming. Escala dos veículos ainda é arcade. Colisão com prédios apenas e limites do mapa. Importação em memória destinada a recortes pequenos. Teste visual em navegador pendente.

## v0.3 — engenharia de tráfego
- Faixas direcionais derivadas de `lanes`, `lanes:forward/backward` e `oneway`.
- Corredor de motos em vias com duas ou mais faixas por sentido; cedência lateral heurística.
- Patinetes usam faixa lateral quando `cycleway=lane/track` está presente.
- Semáforos em nós `highway=traffic_signals`, ciclo fictício de 24 s.
- Conversões por Bézier quadrática; não são trajetórias fisicamente exatas.
- Mock atualizado com três semáforos e ciclovia. Nenhuma API ou download necessário.
- Testes: `node tests/smoke.cjs`.

Limitações: não há reserva de cruzamento, resolução integral de colisões NPC-NPC, mudanças de faixa deliberadas, restrições de conversão OSM, ciclovias independentes ou sincronização semafórica real. Geometria e velocidades ainda são aproximações arcade. Não validado visualmente em navegador.

## v0.4 — camada visual
Abre offline como antes. `src/art.js` concentra desenhos procedurais de veículos, telhados e árvores e permite substituir sprites por PNG transparente (frente para a direita). Selecione o tipo e importe um PNG na interface. Não há assets externos obrigatórios. A simulação da v0.3 permanece. O mock continua fictício. Não há fachadas 3D nem sinalização brasileira completa. Sprites carregados não persistem após recarregar.

## v0.5 — percepção multiagente
Perfis determinísticos por ID, visão frontal e consultas intermitentes ao retrovisor, memória de 1,5 s, atraso de reação e previsão CPA com horizonte de 3 s. Alertas e episódios de risco por agente aparecem no HUD; não equivalem a acidentes ou conflitos únicos. Sensores vermelhos indicam risco. Unidades internas do mundo, não métricas calibradas de segurança viária. Sem oclusão, negociação de cruzamentos ou resolução completa de colisões NPC. Teste adicional: `node tests/perception.cjs`. Teste visual ainda pendente.

## v0.6 — Cidade viva
60 pedestres em trajetórias laterais às vias, travessias em semáforos, pontos de ônibus sintéticos, espera, embarque e desembarque, parada de quatro segundos e patinetes estacionados (E para pegar/devolver). Teste: `node tests/city.cjs`. Pontos e trajetórias são mocks; não há linhas reais, destinos comerciais, tarifa, reserva de cruzamentos ou garantia de segurança de travessia. A parada do ônibus é instantânea e o embarque ocorre no início da parada. Não validado em navegador.

## v0.7 — escalabilidade
- Índice espacial dinâmico para percepção; setores estáticos para vias, edifícios e colisões.
- Descarte visual fora da câmera e cache de árvores por mapa.
- Percepção distante (>900 unidades) limitada a uma consulta por segundo; física continua integral.
- Interface suporta até 500 veículos. Não há streaming de disco nem simulação agregada.
- Testes: `for f in tests/*.cjs; do node -r ./src/spatial.js "$f"; done`.
- Benchmark: `node tools/benchmark.cjs`. A comparação linear de 5000 pode demorar muito.
Use `--full` para incluir a comparação linear de 5000 veículos.

## v0.8 — Horários de pico e serviços
Abra index.html. Ajuste Hora para 03:00, 08:00 ou 18:00; o controle Trânsito define o teto da demanda. O relógio pode ficar pausado ou avançar. A demanda tem picos gaussianos às 8h e 18h, com piso de 22%. A população entra gradualmente em espaços livres e sai perto do início de segmentos; ônibus com passageiros não são removidos. O seguimento longitudinal limita avanço em filas. Não é uma calibração empírica de SP.
Selecione um serviço, dirija veículo compatível e pare dentro do marcador amarelo para coleta e entrega. Entrega: moto/patinete; aplicativo: carros civis; ônibus: articulado. Salvar progresso grava saldo e serviços concluídos no localStorage, quando disponível. Não salva missão ativa nem posição. Não há passageiros físicos associados às missões, itinerários reais, garagem ou despesas.
Testes: `for f in tests/*.cjs; do node "$f"; done` (Bash). Validação visual pendente.

## v0.9 — incidentes urbanos
Abra index.html. Configure 08h ou 18h, aumente a densidade e crie um incidente próximo. Acidente, pane e obras bloqueiam a faixa inicial; interdição bloqueia o sentido da via. Os eventos expiram após 90, 65, 150 e 110 segundos reais de simulação, respectivamente. Eventos automáticos são opcionais. Chuva reduz velocidade-alvo dos NPCs, aceleração e aderência lateral do jogador. A entrada em uma via ocupada é limitada por uma consulta ao snapshot de tráfego; não é uma reserva exclusiva de cruzamento. Não há desvio autônomo nem geração de acidentes por colisão. A chuva não altera o campo visual dos NPCs. Teste com `node tests/incidents.cjs`.

## Partida em tela cheia
O minimapa mantém o norte para cima. O marcador amarelo indica o jogador e vira uma seta ao dirigir. O quadrado verde indica o objetivo do serviço. A velocidade usa 4 unidades por metro. O zoom começa a diminuir acima de 18 km/h e leva cerca de 0,85 s para percorrer 63% da mudança de escala.

Use P ou Painel para pausar e acessar veículos, serviços, incidentes, diagnósticos e importações. Esc fecha o painel. Em telas de toque, use os botões na parte inferior. O som pode ser desligado em Configurações. O efeito de motor em `assets/motor.wav` foi gerado com OpenAI Sound e convertido para mono com transição suave para repetição. Teste com `node tests/dashboard.cjs`.

## Mapa de Pauliceia
O mapa inicial em `data/pauliceia.js` é fictício, com aproximadamente 1 km por 0,9 km de vias. O desenho foi criado em coordenadas locais e convertido para o formato do importador Overpass. Os nomes servem de referência para o jogo e não indicam posições reais.

A partida começa na Av. Paulista, ao lado do Parque Trianon. Siga para oeste para encontrar a Faria Lima ou para leste pela Bela Vista até a 23 de Maio. Ao norte ficam o Minhocão e o Rio das Pontes. As marginais têm três faixas por sentido, com setas no asfalto e três pontes sobre o rio. O Minhocão aparece em laranja no minimapa. Entre pela Rua do Porto, no extremo oeste, ou pela Av. 23 de Maio, no extremo leste. As rampas sobem até 6 m no mapa fictício. No trecho central, as vias transversais passam por baixo, sem conversão direta. O tabuleiro fica translúcido quando você passa por baixo. A altura é interpolada nas rampas e separa tráfego, colisões e interações. A câmera mantém a vista superior. O recurso vale para o Minhocão do mapa fictício e não interpreta níveis de arquivos Overpass importados. Teste com `node tests/elevation.cjs`.

Em Painel, escolha Pauliceia, Grade de testes ou um arquivo Overpass. Trocar o mapa encerra o serviço em andamento e reinicia o trânsito, preservando saldo e contagem de serviços. O cenário original de testes continua em `data/mock.js` e `data/mock.json`. Execute `node tests/pauliceia.cjs` para conferir a conectividade, as marginais, as pontes, o ponto de partida e a troca de mapas.

## Roubo de veículos
A pé, aproxime-se de um carro civil, moto ou ônibus articulado do trânsito. Pressione E ou toque em Roubar quando o veículo estiver destacado em amarelo. A ação vale para o veículo mais próximo ao alcance. Em caso de empate, o estacionado tem prioridade. O veículo mantém a direção e a velocidade, exceto quando o ônibus para para o desembarque. Use E também para sair e voltar ao carro estacionado. O alcance é de 8 m do centro do veículo ou de qualquer uma das duas partes do articulado. Os passageiros saem pelas duas portas, seguem para a calçada e voltam a andar. Cada saída conta como um desembarque. Patinetes, ambulâncias e viaturas do trânsito ficam fora dessa ação. Teste com `node tests/theft.cjs`.

## Corredor e cruzamentos
A simulação avança em passos de 1/60 s. Nas vias com duas ou mais faixas por sentido, a moto segue a divisão entre as duas primeiras. A largura dos veículos determina se existe espaço para passar. Em faixa única, a moto acompanha a fila. A posição usada pela simulação e pela pintura das faixas vem de `Traffic.track`. O deslocamento nominal do mapa continua disponível em `Traffic.offset`.

O trânsito admite uma manobra por cruzamento de cada vez. Entre os veículos com sinal aberto e saída livre, tem prioridade quem aguarda há mais tempo, com desempate pelo identificador. A reserva acompanha o veículo até o fim da curva. Filas, bloqueios de saída e espera por um jogador parado na via continuam possíveis. Essa é uma heurística do jogo. Execute `node tests/traffic.cjs` para testar o corredor, as reservas, o tráfego em sentidos opostos e a separação após contato.

## Veículos de emergência
No Painel, escolha Ambulância ou Viatura e clique em Dirigir veículo. H ou o botão Sirene alterna som e luzes. Sons dos veículos em Configurações controla apenas o áudio local. O efeito em `assets/sirene.wav` foi gerado com OpenAI Sound, convertido para mono e preparado para repetição offline.

As unidades do trânsito alternam patrulha e atendimento em ciclos simulados de 90 s, com sirene por 30 s. Os motoristas reagem com atraso individual a uma sirene próxima, reduzem a velocidade e abrem espaço entre as duas primeiras faixas. Em uma faixa só, tentam encostar à direita. Se não houver espaço, a unidade aguarda. A sirene dá prioridade entre pedidos de cruzamento elegíveis, preservando sinais, reservas existentes e saídas bloqueadas. São heurísticas do jogo. Testes em `node tests/emergency.cjs` e `node tests/dashboard.cjs`.

## Quedas e frenagem
Veículos em movimento, exceto patinetes, podem derrubar pedestres e o jogador a pé. A queda é uma animação de arcade sem sangue. O deslocamento varia com a velocidade. A pessoa se levanta e retoma o caminho, sem alterar a contagem de embarques e desembarques. O Painel exibe os atropelamentos da partida. Ao roubar um veículo com E, o condutor cai ao lado do veículo e depois se junta aos pedestres.

Segure Espaço ou o botão Freio em movimento para deixar marcas de pneus. Curvas com deslizamento lateral também ativam as marcas e o ruído, mesmo sem freio de mão. A chuva reduz a aderência e o limite de velocidade lateral necessário para iniciar a derrapagem. Ao recuperar a aderência, o som cessa e as marcas deixam de ser traçadas. Elas desaparecem em 14 segundos de simulação. O som de derrapagem acompanha a velocidade e pode ser silenciado em Configurações, em Sons dos veículos. O efeito em `assets/freio.wav` foi gerado com OpenAI Sound e convertido para mono com transição para repetição offline. Testes em `node tests/effects.cjs` e `node tests/dashboard.cjs`.

## Prédios e frota
O desenho dos prédios usa a planta original para projetar fachadas, coberturas e sombras. Os andares, telhas, caixas d’água e painéis solares são detalhes visuais gerados pelo jogo. As colisões continuam usando o contorno no chão.

Em Painel (P), selecione o veículo para ver a prévia, a máxima aproximada e o tempo de 0 a 60 km/h quando aplicável. O jogo calcula os valores acelerando em linha reta por dez segundos, em piso seco e sem obstáculos. São parâmetros arcade. A frota civil inclui o furgão Carga, o compacto Pingo, o Uno, a picape Trilha, o Corolla e o cupê Veloz GT. Todos aparecem no trânsito e podem ser usados no serviço de passageiro. Teste com `node tests/models.cjs`.

## Acessos do Minhocão e atendimento de ocorrências
Nas duas extremidades do elevado, a área de conversão é plana. A pista sobe depois da faixa de pedestres. As setas, as linhas de retenção e os semáforos marcam as entradas. Pauliceia começa com 260 pedestres, com maior concentração nas avenidas. A grade de testes e o importador mantêm os 60 pedestres originais.

Roubar um veículo inicia uma perseguição. A viatura segue a última posição vista e perde o jogador depois de 14 segundos sem contato visual. Ficar parado ou quase parado perto dela por dois segundos encerra a perseguição como interceptação, sem multa ou perda de progresso.

Para ver o atendimento, abra o Painel, selecione Acidente, clique em Criar incidente próximo e volte ao mapa. A ambulância usa a malha viária, para perto do local e dois paramédicos saem, atendem e voltam ao veículo. Atropelamentos também podem gerar chamados. A simulação limita o número de atendimentos simultâneos e usa reforços quando não há unidade disponível na via. Os marcadores azul e vermelho indicam viatura e ambulância em serviço. Teste com `node tests/dispatch.cjs`.

## Colisões e dano
O veículo conduzido pelo jogador recebe dano de 0 a 100% ao bater em obstáculos ou em outro veículo. O cálculo usa a velocidade antes do rebote e, entre veículos, a velocidade relativa de aproximação. Batidas a partir de 5 km/h produzem som e a partir de 10 km/h causam dano. O contato contínuo só volta a contar depois de 0,25 s sem colisão. O patinete não acumula dano.

O velocímetro mostra o dano. A carroceria exibe a marca do último impacto e, a partir de 60%, fumaça. A aceleração e a velocidade máxima diminuem gradualmente. Mesmo com 100% de dano, ainda é possível dirigir. O dano acompanha o veículo estacionado durante a partida. Um novo veículo criado pelo Painel começa intacto.

O efeito em `assets/batida.wav` foi gerado com OpenAI Sound e convertido para mono a 24 kHz. A opção Sons dos veículos também controla esse áudio. Testes em `node tests/damage.cjs` e `node tests/dashboard.cjs`.

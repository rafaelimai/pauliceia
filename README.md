# Pauliceia v0.2
Abra index.html diretamente no navegador. Sem dependências, servidor ou chave. O mapa padrão é sintético, não representa ruas reais. WASD/setas, E entrar/sair, espaço freio de mão. Seletor cria veículo na via mais próxima.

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
Selecione um serviço, dirija veículo compatível e pare dentro do marcador amarelo para coleta e entrega. Entrega: moto/patinete; aplicativo: Uno/Corolla; ônibus: articulado. Salvar progresso grava saldo e serviços concluídos no localStorage, quando disponível. Não salva missão ativa nem posição. Não há passageiros físicos associados às missões, itinerários reais, garagem ou despesas.
Testes: `for f in tests/*.cjs; do node "$f"; done` (Bash). Validação visual pendente.

## v0.9 — incidentes urbanos
Abra index.html. Configure 08h ou 18h, aumente a densidade e crie um incidente próximo. Acidente, pane e obras bloqueiam a faixa inicial; interdição bloqueia o sentido da via. Os eventos expiram após 90, 65, 150 e 110 segundos reais de simulação, respectivamente. Eventos automáticos são opcionais. Chuva reduz velocidade-alvo dos NPCs, aceleração e aderência lateral do jogador. A entrada em uma via ocupada é limitada por uma consulta ao snapshot de tráfego; não é uma reserva exclusiva de cruzamento. Não há desvio autônomo nem geração de acidentes por colisão. A chuva não altera o campo visual dos NPCs. Teste com `node tests/incidents.cjs`.

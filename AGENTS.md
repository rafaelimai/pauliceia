# Orientações para agentes
Mantenha execução offline sem build enquanto possível. Separe simulação de renderização. Use unidades explícitas e passo de tempo fixo ao evoluir o motor. Não introduza dependências sem justificar. Execute `node tests/smoke.cjs` e acrescente testes de regressão para cada mudança. Não declare realismo ou segurança viária sem validação. Preserve atribuição de dados e assets. Priorize mapa real pequeno e testes de cruzamentos antes de expandir a cidade.

v0.3: preserve o mock offline, o contrato Overpass e os testes de semáforos/faixas. Próxima etapa: reserva de cruzamentos, percepção individual e geometria de colisão; não confundir heurísticas com regras reais de trânsito.

v0.4: manter Art separado de física e tráfego. PNGs orientados para +X; preservar fallback procedural. Próxima etapa: percepção multiagente e testes de conflitos.

v0.5: `src/perception.js` controla perfis, memória, visibilidade e CPA. Não substituir percepção limitada por acesso onisciente aos agentes. Preservar snapshots e testar `node tests/perception.cjs` junto aos demais testes. Próximo passo: pedestres, travessias e reserva de cruzamentos; calibrar unidades e validar visualmente.

v0.6: City.create/update/position/draw em src/city.js; preservar estados walk/wait/cross/aboard e contadores. Executar tests/city.cjs junto aos testes anteriores. Próximo passo: grafo de calçadas independente, rotas de ônibus, conflitos pedestre-veículo e indexação espacial.

## v0.7
Spatial.Grid usa células e consultas por AABB com deduplicação. Consultas são conservadoras: mantenha filtros geométricos exatos. Carregue spatial.js antes de world.js. Não confunda culling com streaming de arquivos. Preserve a memória de percepção ao mudar a frequência de observação.

v0.8: economy.js concentra demanda temporal, admissão de agentes e serviços. Preserve mocks offline e testes de economia. Não confunda demanda-alvo com população efetiva; não remova ônibus ocupados. O relógio civil é separado do tempo físico dos semáforos.

v0.9: preserve Incidents as optional argument to Traffic.update; reset state on map reload. Incident positions are directed-edge coordinates. Keep incident expiry and downstream entry checks covered by tests. Next: lane changes, routing around closures, intersection reservations and emergency vehicles.

# GeoMol Quest – Geometria Molecular em Realidade Aumentada e Virtual

Plataforma do GEPTEC (IFAL Campus Batalha) para ensinar geometria molecular pelo modelo VSEPR (TRPECV), nos níveis médio e superior.
Tem Realidade Aumentada, Realidade Virtual (óculos de celular), cartões com QR Code, modelos 3D, construtor de moléculas, quizzes, gamificação, salas ao vivo com o professor como host e painel do professor com gráficos.
O visual segue a identidade do LABQUIM: fundo de caderno quadriculado, tinta azul-marinho, bordas grossas, verde-azulado como cor principal e as fontes Bricolage Grotesque e Plus Jakarta Sans.

**Linhas de Pesquisa:**
- Linha 1 – Tecnologias Educacionais e Jogos: ambiente virtual, gamificação, salas multijogador, acessibilidade.
- Linha 2 – Cultura Maker e Fabricação Digital: modelagem 3D e exportação STL para impressão 3D.
- Linha 4 – Recursos Didáticos e Inovação Pedagógica: modelos 3D interativos, banco de questões comentadas, autoavaliação e relatórios.

## Ambientes

| Rota | Ambiente |
|---|---|
| `#/inicio` | Narrativa, os 3 ambientes principais (RA, Construção, Quiz), progresso e missões do dia |
| `#/ra/<id>` | Realidade Aumentada: WebXR, AR Quick Look, câmera sobreposta e 3D |
| `#/rv/<id>` | Realidade Virtual: óculos VR Box/Cardboard (tela dividida + giroscópio), visor WebXR e tela inteira |
| `#/cartoes` | Cartões com QR Code (um por molécula) que abrem a molécula em RA e/ou RV; imprimir (4 por A4) ou baixar em PNG |
| `#/laboratorio/<id>` | 39 moléculas e íons com Lewis, AXE, geometrias, ângulos ideal × real, polaridade e fontes |
| `#/construtor` | Tabela periódica, ligações simples/duplas/triplas, pares isolados, validação ao vivo e desafios |
| `#/biblioteca/<id>` | As 12 geometrias e a comparação lado a lado |
| `#/arena` | Quiz individual ou em grupo, com explicação por alternativa, histórico e autoavaliação |
| `#/salas` · `#/sala/<código>` | Salas ao vivo: o professor cria a sala, mostra código e QR Code e controla o ritmo |
| `#/estudante` | Perfil, nível, conquistas, turmas, atividades, ranking (opcional), conta e dados (LGPD) |
| `#/professor` | Métricas, 9 gráficos (rosca, área polar, pizza, radar, linha, barras, histograma, dispersão e barras empilhadas), cada um salvo em PNG; dificuldades, turmas, atividades, salas, CSV/PDF e aprovações (admin) |

## Arquitetura

O projeto segue o padrão dos outros projetos da pasta `projetos`:
- páginas estáticas em HTML, CSS e JavaScript (módulos ES, sem etapa de build);
- conta, cadastro, login, recuperação de senha e acessibilidade compartilhados: `../auth.js`, `../acessibilidade.js` e `../api/*.php`;
- API em PHP 8 com MySQL (Hostinger): `../api/geomol.php` (perfil, XP, turmas, atividades, painel, relatórios, conta) e `../api/geomol-sala.php` (salas ao vivo). As tabelas `geomol_*` são criadas automaticamente na primeira chamada (`../api/_geomol.php`);
- faixa institucional, regras e autoavaliação: `geptec-kit.js`.

O prompt original sugeria React, TypeScript e Supabase. Não usamos essa pilha porque a hospedagem compartilhada não roda Node e porque o pedido foi reaproveitar o acesso e o cadastro do GEPTEC. O tempo real das salas é feito por consulta a cada 1,5 s com número de versão (o servidor só manda dados quando algo muda), a mesma técnica das salas do LABQUIM e da Aura Orgânica.

Os dados científicos ficam separados da interface, em `dados/`:
- `moleculas.json`: fórmula, nome, Lewis, átomo central, regiões, pares, AXE, geometria eletrônica e molecular, ângulos (ideal e experimental, com fonte), polaridade, coordenadas 3D, ligações, pares isolados e referências;
- `geometrias.json`, `elementos.json` (118 elementos) e `questoes.json` (banco comentado).

`moleculas.json`, `geometrias.json` e `elementos.json` são gerados a partir de `scripts/moleculas-spec.mjs` com o motor de `js/vsepr.js` e `js/quimica.js`:

```bash
node scripts/gerar-dados.mjs   # gera os JSON
node scripts/testar.mjs        # 3.005 verificações
```

Os testes conferem a forma de cada fórmula AXE com o livro, a diferença entre geometria eletrônica e molecular, os pares isolados no 3D, os ângulos medidos nas coordenadas, a polaridade, as cargas formais, as regras do construtor, o banco de questões e o gerador de questões.

## Dependências de hardware, navegador e serviços

| Recurso | Precisa de | Sem isso |
|---|---|---|
| RA com rastreamento (WebXR `immersive-ar` + hit-test) | Android 8+ com Google Play Services para RA (ARCore), Chrome atualizado, página em HTTPS | botão desativado, com o motivo |
| RA no iPhone/iPad (AR Quick Look; o USDZ é gerado na hora) | iOS 12+ e Safari | botão desativado |
| RV com óculos de celular (VR Box, Cardboard) | celular com giroscópio, página em HTTPS; no iPhone, permissão de movimento no Safari. Tela cheia e giro para a horizontal dependem do navegador | a molécula gira sozinha e pode ser girada com o dedo |
| RV em visor (WebXR `immersive-vr`) | visor com navegador compatível (Meta Quest, Pico…) | botão desativado, com o motivo |
| Cartões com QR Code | leitor de QR Code (a câmera do celular); o código aponta para o endereço em que a página foi aberta | — |
| Câmera sobreposta | navegador com câmera e permissão do usuário. **Não é RA com rastreamento**: o modelo não fica preso ao ambiente, e a tela avisa isso | usar o 3D |
| 3D | WebGL | descrição em texto e estrutura de Lewis |
| Salas ao vivo, XP, histórico e painel | servidor PHP/MySQL do GEPTEC e internet | o conteúdo de estudo continua funcionando |
| Leitura em voz alta | Web Speech API (pt-BR) | texto na tela |
| Libras | VLibras, pelo `acessibilidade.js` | legendas e texto |

As bibliotecas ficam em `vendor/` (nenhuma CDN em tempo de execução): Three.js r170 (MIT, `vendor/three/LICENSE`), Chart.js 4.4.4 (MIT, `vendor/chartjs/LICENSE.md`; gráficos do painel) e qrcode-generator 2.0.4 (MIT, de Kazuhiko Arase; o pacote não traz arquivo LICENSE e a licença está declarada no cabeçalho de `qrcode.mjs`). As fontes vêm do Google Fonts; se não carregarem, o navegador usa as fontes do sistema.

## Perfis e privacidade

- **Estudante**: é o padrão de toda conta GEPTEC.
- **Professor**: pedido em “Meu espaço” e aprovado pelo administrador em Painel → Administração.
- **Administrador**: `usuarios.admin = 1`, a mesma regra do GEPTEC.

O professor só vê os estudantes das turmas dele e quem participou das salas que ele criou. O nome no ranking geral depende de autorização do estudante, e nas salas cada um escolhe se o nome aparece para a turma. Sobre acessibilidade, o professor vê apenas os ajustes ligados (por exemplo, “mais tempo”). O tipo de deficiência só aparece para o administrador, como no resto do GEPTEC. O estudante pode baixar os próprios dados em “Meu espaço”.

## Validação pedagógica

O conteúdo segue Atkins & Jones, *Princípios de Química*, cap. 3 (o PDF está nesta pasta). Os ângulos e momentos de dipolo vêm do CRC Handbook e do NIST CCCBDB. Antes de usar com turmas, peça a um professor de Química que revise `scripts/moleculas-spec.mjs` e `dados/questoes.json`.

<div align="center">

# Kart na Serra

**Quatro pilotos. Três pistas. Uma copa decidida no terminal.**

![Node.js 18 ou superior](https://img.shields.io/badge/Node.js-18%2B-236B47?style=flat-square&logo=nodedotjs&logoColor=white)
![JavaScript com ES Modules](https://img.shields.io/badge/JavaScript-ES_Modules-23272F?style=flat-square&logo=javascript)
![Versão 3.0.0](https://img.shields.io/badge/vers%C3%A3o-3.0.0-006D77?style=flat-square)
![21 testes automatizados](https://img.shields.io/badge/testes-21-3849A0?style=flat-square)

[Jogar](#como-jogar) · [Arquitetura](#arquitetura) · [Testes](#testes)

</div>

Na última curva, você tem um Escudo e o piloto logo atrás carrega um Pulso. Vale usar a proteção agora ou guardar o item para a reta final?

**Kart na Serra** é um simulador de corridas por turnos desenvolvido em JavaScript com Node.js. A cada trecho, o jogador escolhe uma manobra e decide se usa um item. Três adversários fazem suas escolhas ao mesmo tempo. O jogo resolve os ataques, calcula os tempos e atualiza a classificação no terminal.

## Demonstração

[▶ Assistir à corrida no terminal](./video/Grava%C3%A7%C3%A3o%20de%20Tela%202026-12-17%20144838.mp4)

> **Destaque técnico**  
> A Copa da Serra pode ser interrompida entre dois trechos. Ao reabrir o jogo, o perfil recupera a pista, a classificação, os tempos parciais e os itens de cada piloto.

## Como jogar

Com o **Node.js 18 ou superior**, abra o terminal na pasta que contém o arquivo [package.json](./package.json). O jogo usa apenas módulos nativos e funciona offline.

```sh
node src/index.js
```

No PowerShell, você também pode iniciar com `npm.cmd start`.

1. Selecione **5 → 1** para criar seu perfil local ou jogue como Visitante.
2. Escolha **1** para uma corrida avulsa ou **2** para a Copa da Serra.
3. Selecione o piloto, a distância e a dificuldade. Na corrida avulsa, escolha também a pista.
4. Digite **S** para usar um item ou **N** para guardá-lo. Em seguida, escolha a manobra e confirme com **Enter**.

| Terreno | Comando | Piloto especialista |
| --- | :---: | --- |
| Reta | **A** · Acelerar | Lia |
| Curva | **D** · Derrapar | Caio |
| Terra | **T** · Tração | Lucky |

**Primeira corrida sugerida** · Escolha Lucky, Vale Vermelho e uma volta. Três dos cinco trechos são de terra. A sequência ideal é **T → A → T → D → T**. Para experimentar um piloto equilibrado nos três terrenos, escolha Bia.

<details>
<summary><strong>Itens, dificuldade e cálculo dos tempos</strong></summary>

Todos largam com um Turbo. A cada dois trechos, quem estiver sem item recebe um novo se a corrida ainda estiver em andamento.

| Item | Efeito |
| --- | --- |
| Turbo | Reduz o próprio tempo em 3 segundos. |
| Pulso | Acrescenta 3 segundos ao tempo do piloto logo à frente. |
| Banana | Acrescenta 3 segundos ao tempo do piloto logo atrás. |
| Escudo | Bloqueia todos os ataques recebidos naquele trecho. |

Cada trecho começa com 20 segundos. O motor desconta a habilidade do piloto no terreno e mais 3 segundos pela manobra ideal. Depois, aplica uma variação aleatória de 0 a 3 segundos e os efeitos dos itens.

No modo Fácil, os rivais escolhem diretamente a manobra ideal em 35% das decisões. No Normal, essa proporção sobe para 72% e, no Difícil, para 98%. Nas demais decisões, sorteiam uma das três manobras, incluindo a ideal.

</details>

## Campeonato e progressão

A **Copa da Serra** percorre Serra do Sol, Vale Vermelho e Alto da Neblina. O menor tempo vence cada prova. Ao final das três etapas, vence quem acumular mais pontos. Os desempates consideram vitórias, menor tempo total e ordem alfabética, nessa sequência.

| Resultado | 1º lugar | 2º lugar | 3º lugar | 4º lugar |
| --- | ---: | ---: | ---: | ---: |
| Pontos da copa | 10 | 7 | 5 | 3 |
| XP do jogador | 50 | 35 | 25 | 15 |

Cada prova no modo Normal rende mais 5 XP. No Difícil, o bônus é de 10 XP. A cada 100 XP, o perfil sobe um nível.

- **Opção 3** · Ranking geral dos pilotos, incluindo resultados dos rivais.
- **Opção 4** · Histórico de provas com data, pista, posição e tempo.
- **Opção 6** · Estatísticas do jogador, percentual de vitórias, títulos e seis conquistas.

Para pausar uma copa, digite **Q**. Volte ao mesmo perfil e escolha **2 → S** para continuar do último trecho concluído.

## Arquitetura

O motor da corrida recebe as escolhas do jogador e uma função de sorteio. Essa separação permite reproduzir cenários nos testes sem abrir o terminal ou depender de resultados aleatórios.

| Módulo | Responsabilidade |
| --- | --- |
| [index.js](./src/index.js) | Coordena menus, perfis, corridas e retomada da copa. |
| [corrida.js](./src/corrida.js) | Resolve manobras, decisões dos rivais, itens, parciais e posições. |
| [terminal.js](./src/terminal.js) | Gerencia entradas, cores ANSI, semáforo, animações e pódio. |
| [campeonato.js](./src/campeonato.js) | Registra chegadas e aplica critérios de pontuação e desempate. |
| [perfil.js](./src/perfil.js) | Valida apelidos e calcula níveis, estatísticas e conquistas. |
| [historico.js](./src/historico.js) | Lê, valida e grava os arquivos JSON. |

### Como o jogo resolve um ataque

Se Lucky usa Pulso contra Lia no mesmo trecho em que ela ativa o Escudo, o ataque é bloqueado. O motor coleta todas as decisões antes de aplicar os efeitos. Assim, a ordem em que os pilotos aparecem no placar não determina quem consegue se defender.

### Persistência local

O jogo salva os dados na pasta `dados/`, excluída do controle de versão pelo [.gitignore](./.gitignore).

- `perfis.json` guarda o perfil ativo e uma copa em andamento por jogador.
- `historico.json` registra as chegadas e fornece os dados para recalcular o ranking e o XP.

Cada etapa recebe um identificador formado pela copa e pelo número da prova. Se o processo fechar entre o registro da chegada e a troca de pista, a retomada reconhece o resultado já salvo e evita pontuar a mesma etapa duas vezes.

## Testes

Execute a suíte na raiz do projeto.

```sh
node --test
```

Os **21 testes** usam `node:test` e `node:assert/strict`. Os testes de integração iniciam processos separados e gravam em diretórios temporários para preservar o histórico pessoal.

| Suíte | Cenários |
| --- | --- |
| [Corrida](./test/corrida.test.js) | Uso de itens, alvos, empates e encerramento da prova. |
| [Perfil](./test/perfil.test.js) | Apelidos, dificuldade, percentual de vitórias, níveis e títulos. |
| [Temporada](./test/temporada.test.js) | Menus, persistência, retomada da copa e compatibilidade com a versão 2. |

<details>
<summary><strong>Configuração do terminal no PowerShell</strong></summary>

Use um terminal com suporte a cores ANSI e pelo menos 80 colunas para visualizar o painel completo. As variáveis abaixo são opcionais e valem para a sessão atual.

| Comando | Efeito |
| --- | --- |
| `$env:KART_SEM_ANIMACAO = "1"` | Desativa o movimento dos karts e as pausas da largada. |
| `$env:NO_COLOR = "1"` | Remove as cores. |
| `$env:KART_DADOS = "C:\KartDados"` | Define outra pasta de armazenamento. |

</details>

---

**[Gabriela Alves](https://github.com/gabrielaalvesx)** · Análise e Desenvolvimento de Sistemas · Engenharia de Software

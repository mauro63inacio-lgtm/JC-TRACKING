# JC Tracking

Projeto experimental para investigar o uso de controles Joy-Con como mãos virtuais em jogos e experiências VR para Android com headset VR Box.

## Estado atual

**Protótipo inicial de interface e leitura de controles.** Esta versão:
- mostra duas mãos virtuais na tela;
- tenta detectar controles compatíveis pela Gamepad API do navegador;
- exibe o nome e o estado de conexão dos controles;
- oferece modo de demonstração para testar a interface sem Joy-Con.

Ainda **não** faz leitura direta dos sensores IMU dos Joy-Con nem rastreamento 6DoF. A orientação e, principalmente, a posição absoluta precisam de uma solução de sensores e rastreamento que será pesquisada quando os controles estiverem disponíveis.

## Como testar

1. Abra `index.html` em um navegador compatível.
2. Toque em **Iniciar teste**.
3. Conecte um controle Bluetooth compatível e pressione um botão para o navegador reconhecê-lo.
4. Se ainda não tiver os Joy-Con, ative **Modo demonstração** para ver a interface.

> Observação: o suporte à Gamepad API e a controles Joy-Con varia conforme navegador, Android e dispositivo. Esta página não garante compatibilidade com todos os aparelhos.

## Próximas etapas

1. Testar conexão real dos Joy-Con.
2. Identificar quais botões e eixos o navegador consegue ler.
3. Pesquisar acesso seguro aos sensores de movimento.
4. Avaliar uma solução externa para posição espacial; IMU sozinha acumula erro e não fornece posição absoluta confiável.

## Estrutura

- `index.html` — interface.
- `style.css` — visual.
- `app.js` — lógica da demonstração e leitura da Gamepad API.

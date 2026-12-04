# JC Tracking

Protótipo experimental para investigar o uso de controles Joy-Con como controles virtuais em experiências VR para Android com headset VR Box.

## Interface desta versão

- Tela de demonstração em duas lentes lado a lado, com cenário de mansão, TV desligada e Joy-Cons flutuantes.
- Layout adaptável para celular.
- Leitura da orientação do celular pela API `DeviceOrientationEvent`, quando o navegador e o aparelho oferecem o sensor.
- Leitura básica de controles e botões pela Gamepad API.
- Modo demonstração que abre o cenário sem precisar conectar Joy-Con.

## Como testar

1. Abra o projeto pelo GitHub Pages ou sirva os arquivos em um servidor local.
2. Toque em **Entrar no teste** com **Modo demonstração** ativado para abrir a visão estéreo.
3. Mova o celular para testar a leitura de orientação, se o navegador permitir.
4. Desative o modo demonstração e entre novamente para procurar controles Bluetooth compatíveis.

## Limitações importantes

- O cenário desta versão é uma composição visual feita em CSS; a imagem panorâmica de referência de seis direções ainda não foi incorporada como arquivo de imagem ao repositório.
- A orientação do celular não é rastreamento de cabeça 6DoF nem fornece posição no espaço.
- A Gamepad API permite identificar alguns controles, botões e eixos, mas não garante acesso aos sensores IMU dos Joy-Con.
- Os Joy-Cons mostrados na demonstração são elementos visuais; não acompanham movimento real dos controles nesta versão.

## Arquivos

- `index.html` — interface e estrutura da experiência.
- `style.css` — visual estéreo, mansão e Joy-Cons flutuantes.
- `app.js` — modo demonstração, orientação do celular e leitura básica da Gamepad API.

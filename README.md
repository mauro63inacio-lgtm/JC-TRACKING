# JC Tracking

Protótipo experimental para controles Joy-Con e experiências VR em Android com headset VR Box.

## Referência visual

A pasta `assets` contém a imagem de referência da mansão aprovada para o protótipo. A tela de teste usa essa imagem real em vez de reconstruir a sala com formas CSS.

## Nesta versão

- Tela dividida em duas lentes para o headset VR Box.
- Imagem de referência com seis perspectivas: esquerda, frente, direita, atrás, cima e baixo.
- A orientação do celular troca a perspectiva apresentada.
- TV desligada e Joy-Cons azul/vermelho aparecem na própria referência visual.

## Como testar

1. Abra o site publicado pelo GitHub Pages.
2. Mantenha o modo demonstração ligado.
3. Toque em **Entrar no teste**.
4. Permita o sensor de orientação, se o navegador solicitar, e mova o celular.

## Limitações técnicas

- A imagem é uma composição de seis vistas, não um panorama 360° contínuo. A troca de direção seleciona a vista correspondente.
- As duas lentes mostram a mesma referência visual; esta etapa ainda não implementa renderização estereoscópica com paralaxe binocular real.
- A orientação do celular não é rastreamento de cabeça 6DoF.
- A Gamepad API detecta controles, botões e eixos compatíveis, mas não garante acesso aos sensores IMU dos Joy-Con.

## Arquivos

- `index.html` — interface.
- `style.css` — apresentação da imagem de referência em duas lentes.
- `app.js` — seleção das seis vistas pela orientação do celular.
- `assets/jc-mansion-directions.webp` — imagem da mansão com as seis direções.

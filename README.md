# Carrossel Studio

Transforma texto em carrosséis editáveis e exportáveis. Aplicação original, gratuita e executada no navegador.

## Funcionalidades

- Cola texto e separa automaticamente os parágrafos em slides.
- Divide parágrafos muito longos em blocos menores.
- Edita etiqueta, título e texto de apoio de cada slide.
- Reordena, adiciona e remove slides.
- Quatro temas escuros e três formatos de publicação.
- Exporta um slide em PNG ou todos num ZIP.
- Guarda o trabalho apenas no estado da sessão do navegador; não envia texto para servidores.
- Sem login, backend, API ou créditos.

## Executar localmente

Requer Node.js 20 ou superior.

```bash
npm install
npm run dev
```

## Publicar na Vercel

Importa este repositório na Vercel. O framework será detetado como Vite.

- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `dist`

Não são necessárias variáveis de ambiente.

## Exportação

Os PNGs são renderizados localmente no navegador e agrupados com JSZip. A exportação padrão gera slides em 1080 × 1350 (Instagram 4:5).

## Licença

MIT.

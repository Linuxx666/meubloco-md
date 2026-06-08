# Bloco.md

Bloco de notas moderno, leve e clean com suporte a formatação rich-text, screenshots, checklists e exportação Markdown.

---

## Pré-requisitos

Você precisa ter instalado na sua máquina Windows:

1. **Node.js** (v18 ou superior) → https://nodejs.org
2. **Git** (opcional) → https://git-scm.com

Para verificar se já tem:
```
node --version
npm --version
```

---

## Como instalar e gerar o .exe

### 1. Abra o terminal (PowerShell ou CMD) na pasta do projeto

```
cd caminho/para/bloco-md
```

### 2. Instale as dependências

```
npm install
```

### 3. Teste o app (opcional, para ver se está tudo certo)

```
npm start
```

O app vai abrir numa janela. Feche quando quiser.

### 4. Gere o instalador .exe

```
npm run build
```

Isso vai criar na pasta `dist/`:
- `Bloco.md Setup 1.0.0.exe` — instalador tradicional (Next > Next > Install)

### 5. (Alternativa) Gere um .exe portátil (sem instalação)

```
npm run build:portable
```

Cria um `BlocoMD-Portable-1.0.0.exe` que roda direto, sem instalar nada.

### 6. (Ambos de uma vez)

```
npm run build:all
```

---

## O que o instalador faz

- Instala o Bloco.md em `C:\Users\SeuUsuario\AppData\Local\Programs\Bloco.md\`
- Cria atalho na Área de Trabalho
- Cria entrada no Menu Iniciar
- Permite escolher pasta de instalação
- Inclui desinstalador no Painel de Controle

---

## Estrutura do projeto

```
bloco-md/
├── assets/
│   ├── icon.svg          ← ícone fonte
│   └── icon.png          ← ícone 256x256
├── src/
│   └── index.html        ← o app inteiro
├── main.js               ← processo principal do Electron
├── package.json          ← config + scripts de build
└── README.md
```

---

## Personalização

- **Ícone**: substitua `assets/icon.png` (256x256) e `assets/icon.ico` (multi-resolução) pelos seus
- **Nome**: edite `productName` e `shortcutName` no `package.json`
- **Tamanho da janela**: edite `width` e `height` no `main.js`

> Para gerar um `.ico` a partir do PNG, use: https://convertico.com

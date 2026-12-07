
# 🌤️ Weather App v1.0.0

<p align="center">
  <img src="public/banner.png" alt="Weather App Banner" width="100%"/>
</p>

<h1 align="center">Weather App</h1>

<p align="center">
  <strong>Real-time weather. Immersive experience.</strong>
  <br/>
  Uma experiência meteorológica moderna, dinâmica e visualmente imersiva.
</p>

<p align="center">
  <a href="https://joeln356.github.io/WeatherApp-v1.0/">
    <strong>Ver Demo →</strong>
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js"/>
  <img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React"/>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS"/>
  <img src="https://img.shields.io/badge/Open--Meteo-00A67E?style=for-the-badge" alt="Open-Meteo"/>
</p>

---

## 🌍 Sobre o Projeto

O **Weather App v1.0.0** é uma aplicação meteorológica desenvolvida com Next.js, React e TypeScript, que permite consultar condições climáticas em tempo real e previsões meteorológicas de diferentes cidades.

Mais do que apresentar dados meteorológicos, o projeto procura proporcionar uma experiência visual imersiva, na qual a interface se adapta às condições climáticas e ao ciclo natural do dia.

Esta versão representa uma evolução significativa em relação à implementação original desenvolvida com HTML, CSS e JavaScript Vanilla, introduzindo uma arquitetura moderna, componentes reutilizáveis, tipagem estática e uma experiência visual mais elaborada.

## ✨ Funcionalidades

### 🌡️ Informações Meteorológicas

- Temperatura atual.
- Condições meteorológicas.
- Sensação térmica.
- Humidade.
- Velocidade e direção do vento.
- Visibilidade.
- Pressão atmosférica.
- Probabilidade de precipitação.

### 📅 Previsões Meteorológicas

- Previsão horária.
- Previsão para os próximos 7 dias.
- Temperaturas máximas e mínimas.
- Probabilidade de precipitação.
- Navegação pelas previsões horárias.

### 🌍 Localização e Pesquisa

- Pesquisa de cidades.
- Consulta meteorológica por coordenadas geográficas.
- Deteção automática da localização através do endereço IP.
- Atualização dos dados meteorológicos conforme a localização selecionada.

### 🌅 Sun Cycle

- Representação do ciclo solar.
- Posição dinâmica do sol ao longo do dia.
- Acompanhamento do nascer e pôr do sol.
- Progressão visual do ciclo diário.

### 🎨 Dynamic Weather Background

Um dos principais destaques desta versão é o sistema de background meteorológico procedural, desenvolvido com CSS e SVG.

Em vez de utilizar imagens estáticas, a paisagem é construída matematicamente através de elementos vetoriais e animações.

**Elementos visuais:**

- Montanhas geradas proceduralmente.
- Lago com reflexos das montanhas.
- Florestas de pinheiros geradas por coordenadas.
- Céu dinâmico com gradientes adaptativos.
- Sol e lua com movimento orbital.
- Estrelas com distribuição pseudoaleatória.
- Nuvens com máscaras CSS e animações independentes.
- Chuva com padrões SVG gerados dinamicamente.
- Efeitos de tempestade e relâmpagos.
- Nevoeiro e efeitos atmosféricos.

**Adaptação meteorológica:**

O ambiente visual adapta-se automaticamente a diferentes condições:

- ☀️ Céu limpo.
- ☁️ Céu nublado.
- 🌧️ Chuva.
- ⛈️ Tempestades.
- 🌫️ Nevoeiro.
- 🌅 Nascer e pôr do sol.
- 🌙 Ambiente noturno.

As transições de iluminação, cores e atmosfera são realizadas através de animações e transições CSS, proporcionando continuidade entre diferentes estados meteorológicos.

### ⚙️ Personalização

- Alternância entre Celsius e Fahrenheit.
- Interface responsiva.
- Componentes reutilizáveis.
- Estados de carregamento e atualização dos dados.

---

## 🛠️ Tecnologias Utilizadas

| Tecnologia | Utilização |
|---|---|
| Next.js | Framework principal |
| React | Construção da interface |
| TypeScript | Tipagem estática |
| Tailwind CSS | Estilização |
| Open-Meteo API | Dados meteorológicos e previsões |
| Geolocation / IP API | Deteção de localização |
| Lucide React | Ícones |
| Git & GitHub | Controlo de versão |

## 🌐 APIs

### Open-Meteo

Utilizada para obter informações meteorológicas atuais, previsões horárias, previsões diárias e dados relacionados com o ciclo solar.

Documentação: https://open-meteo.com/

### Geolocation API

Utilizada para determinar a localização aproximada do utilizador através do endereço IP e obter as coordenadas necessárias para consultar os dados meteorológicos.

---

## 🧠 Destaques Técnicos

Este projeto também explora conceitos importantes do desenvolvimento Front-End:

- Component-Based Architecture.
- React Hooks (`useState`, `useEffect`, `useMemo`).
- TypeScript e tipagem de propriedades.
- Consumo de APIs REST.
- Gestão de estados assíncronos.
- Renderização condicional.
- CSS Animations e Transitions.
- SVG e geração procedural.
- Funções matemáticas aplicadas à renderização visual.
- Design responsivo.

---

## 🚀 Executar Localmente

### Pré-requisitos

- Node.js
- npm, pnpm ou yarn
- Git

### Instalação

```bash
git clone https://github.com/joeln356/WeatherApp-v1.0.git

cd WeatherApp-v1.0

pnpm install
```

### Executar em desenvolvimento

```bash
pnpm dev
```

Abre `http://localhost:3000` no navegador.

### Gerar build de produção

```bash
pnpm build
```

### Executar a versão de produção

```bash
pnpm start
```

---

## Screenshots

### Desktop

![Weather App Desktop](public/Desktop%20view.png)

### Mobile

<div align="center">
  <img src="public/mobile%20view.png" alt="Weather App Mobile View 1" width="300" />
  <img src="public/mobile%20view_2.png" alt="Weather App Mobile View 2" width="300" />
</div>

---

## 📌 Histórico de Versões

| Versão | Descrição |
|---|---|
| v0.0.0 | Primeira implementação com HTML, CSS e JavaScript Vanilla |
| v1.0.0 | Reestruturação com Next.js, React, TypeScript, Tailwind CSS, Open-Meteo e sistema visual meteorológico dinâmico |

**Repositório:** https://github.com/joeln356/WeatherApp-v1.0

---

## 👨‍💻 Autor

**Joel Ndala**

Estudante de Engenharia de Informação e Telecomunicações | Desenvolvedor Front-End

- GitHub: https://github.com/joeln356
- Portfolio: Em desenvolvimento

---

<p align="center">
  <strong>Weather App v1.0.0</strong>
  <br/>
  Built with React, Next.js and TypeScript.
</p>

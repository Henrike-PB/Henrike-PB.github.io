import type { ImageMetadata } from 'astro';
import type { Localized } from '@/lib/i18n';

export type ProjectCategory = 'web' | 'fullstack' | 'data' | 'game';

export type Project = {
  id: string;
  name: string;
  description: Localized<string>;
  category: ProjectCategory;
  tech: string[];
  image?: ImageMetadata;
  icon?: string;
  liveUrl?: string;
  repoUrl?: string;
  partner?: string;
  featured?: boolean;
  note?: Localized<string>;
};

const images = import.meta.glob<ImageMetadata>('/src/assets/projects/*.png', {
  eager: true,
  import: 'default',
});

function img(name: string): ImageMetadata | undefined {
  return images[`/src/assets/projects/${name}.png`];
}

export const projects: Project[] = [
  {
    id: 'sul-brasileiro-jj-tracker',
    name: 'Sul-Brasileiro JJ Tracker',
    description: {
      'pt-BR':
        'Pipeline de dados que mede quanto as academias gaúchas sobem no pódio do Campeonato Sul-Brasileiro de Jiu-Jitsu (CBJJ), de 2012 a 2026. Coleta os 8.116 pódios das páginas de resultados e grava em Parquet particionado por ano. Como o resultado não informa o estado da academia, cruza os nomes com os rankings de equipes do circuito gaúcho e classifica cada uma por uma regra explícita, validada com amostras pesquisadas às cegas. Análise em SQL com DuckDB direto sobre o Parquet, JSONs agregados e um site estático com gráficos em SVG desenhados à mão (modo escuro, tooltip pelo teclado e tabela para cada gráfico) no GitHub Pages. Um workflow mensal recoleta tudo e, se algo mudou, sobe as mudanças numa branch com um resumo para revisão.',
      en: "Data pipeline that measures how often academies from Rio Grande do Sul reach the podium at the Sul-Brasileiro Jiu-Jitsu Championship (CBJJ), 2012–2026. It collects 8,116 podium finishes from the results pages and stores them as year-partitioned Parquet. Since results don't say which state an academy is from, it matches names against team rankings from the state circuit and classifies each academy with an explicit rule, validated against blind-researched samples. SQL analysis with DuckDB straight on the Parquet files, aggregated JSONs and a static site with hand-drawn SVG charts (dark mode, keyboard tooltips and a table for every chart) on GitHub Pages. A monthly workflow re-collects everything and, when something changes, pushes it to a branch with a summary for review.",
    },
    category: 'data',
    tech: [
      'Python',
      'BeautifulSoup',
      'pandas',
      'Parquet',
      'DuckDB',
      'JavaScript',
      'GitHub Actions',
      'GitHub Pages',
    ],
    icon: 'lucide:medal',
    liveUrl: 'https://henrike-pb.github.io/sul-brasileiro-jj-tracker/',
    repoUrl: 'https://github.com/Henrike-PB/sul-brasileiro-jj-tracker',
    featured: true,
  },
  {
    id: 'versioned-serving-layer',
    name: 'Versioned Serving Layer',
    description: {
      'pt-BR':
        'Camada de serving de tabelas analíticas no PostgreSQL em que o leitor nunca vê carga pela metade: cada release é carregada num schema versionado, passa por um quality gate (contagens, chaves duplicadas, regras de negócio) e só então as views estáveis são reapontadas numa única transação. Inclui import server-side do object storage (padrão da extensão aws_s3 do RDS, emulado com LocalStack), controle de versões com view de freshness, limpeza automática, role de leitura com menor privilégio e arquitetura hexagonal com handlers no formato serverless. Testado contra Postgres real, com CI e benchmark próprio em 1M de linhas mockadas.',
      en: 'Serving layer for analytical tables on PostgreSQL where readers never see a half-loaded table: each release is loaded into a versioned schema, goes through a quality gate (row counts, duplicate keys, business rules) and only then are the stable views repointed in a single transaction. Includes server-side import from object storage (the RDS aws_s3 extension pattern, emulated with LocalStack), a release registry with a freshness view, automatic cleanup, a least-privilege read role and a hexagonal architecture with serverless-style handlers. Tested against a real Postgres, with CI and its own benchmark on 1M mock rows.',
    },
    category: 'data',
    tech: ['Python', 'PostgreSQL', 'Docker', 'LocalStack (S3)', 'pytest', 'mypy', 'GitHub Actions'],
    icon: 'lucide:database',
    repoUrl: 'https://github.com/Henrike-PB/versioned-serving-layer',
    featured: true,
  },
  {
    id: 'hubspot-incremental-collector',
    name: 'HubSpot Incremental Collector',
    description: {
      'pt-BR':
        'Coletor incremental do CRM do HubSpot: lê contatos e negócios em páginas de 100, já trazendo as associações na mesma requisição (sem N+1), compara a data de modificação de cada registro com a última versão salva e grava só o que é novo ou mudou em Parquet particionado por data, com schema explícito. O histórico de versões fica no SQLite, então dá para ver como um negócio estava em qualquer coleta anterior. Retry com backoff e Retry-After para limite de requisições, estado só avança depois que o arquivo foi gravado (nada se perde se a escrita falhar), entidades configuráveis por JSON, mypy strict e testes contra um HubSpot simulado.',
      en: "Incremental collector for the HubSpot CRM: reads contacts and deals 100 per page with their associations in the same request (no N+1), compares each record's modification date with the last stored version and writes only new or changed records to date-partitioned Parquet with an explicit schema. Version history lives in SQLite, so you can see what a deal looked like in any previous run. Retries with backoff and Retry-After on rate limits, state only moves forward after the file is written (nothing is lost if the write fails), entities configured via JSON, mypy strict and tests against a fake HubSpot.",
    },
    category: 'data',
    tech: [
      'Python',
      'HubSpot API',
      'PyArrow',
      'Parquet',
      'SQLite',
      'pytest',
      'mypy',
      'GitHub Actions',
    ],
    icon: 'lucide:history',
    repoUrl: 'https://github.com/Henrike-PB/hubspot-incremental-collector',
    featured: true,
  },
  {
    id: 'offtape',
    name: 'Offtape',
    description: {
      'pt-BR':
        'Pipeline local que leva uma playlist do Spotify pro pen drive do carro: lê as faixas com login OAuth + PKCE, procura cada música no YouTube e escolhe a melhor versão por pontuação (official audio, duração), baixa em MP3 320 kbps com tags ID3 e copia para o pen drive numa pasta compatível com FAT32. É idempotente (rodar de novo só baixa o que falta), faz 3 downloads em paralelo com fallback quando um vídeo está indisponível, guarda o histórico em SQLite e gera relatórios CSV de cada execução. Interface web local em Flask, modo terminal e CI.',
      en: 'Local pipeline that takes a Spotify playlist to a car USB drive: reads the tracks with OAuth + PKCE login, searches each song on YouTube and picks the best version by score (official audio, duration), downloads 320 kbps MP3 with ID3 tags and copies it to the drive in a FAT32-safe folder. It is idempotent (re-running only downloads what is missing), runs 3 downloads in parallel with a fallback when a video is unavailable, keeps history in SQLite and writes CSV reports for every run. Local Flask web UI, CLI mode and CI.',
    },
    category: 'data',
    tech: ['Python', 'Flask', 'Spotify API', 'yt-dlp', 'SQLite', 'GitHub Actions'],
    icon: 'lucide:music',
    repoUrl: 'https://github.com/Henrike-PB/offtape',
    featured: true,
  },
  {
    id: 'analise-desempenho-academico',
    name: 'Análise de Desempenho Acadêmico com Machine Learning',
    description: {
      'pt-BR':
        'Desafio final do Geração Caldeira 2024: análise de dados educacionais e previsão do GPA de estudantes do ensino médio com regressão linear, identificando fatores que influenciam o desempenho. Pré-processamento, modelagem com scikit-learn, avaliação com MSE/R² e visualizações com matplotlib e seaborn.',
      en: 'Final challenge of the 2024 Geração Caldeira program: analysis of educational data and prediction of high-school students GPA with linear regression, identifying factors that influence performance. Pre-processing, modeling with scikit-learn, evaluation with MSE/R² and visualizations with matplotlib and seaborn.',
    },
    category: 'data',
    tech: ['Python', 'pandas', 'scikit-learn', 'matplotlib', 'seaborn'],
    icon: 'lucide:line-chart',
    partner: 'Dafni Rosa, Raul Rotilli, João Vitor, Monique de Leon',
    featured: true,
    note: {
      'pt-BR': 'Repositório privado.',
      en: 'Private repository.',
    },
  },
  {
    id: 'pizzaria-code',
    name: 'Pizzaria Code',
    description: {
      'pt-BR':
        'Pizzaria com sabores inspirados em linguagens de programação. Landing page com cardápio dinâmico em PHP + MySQL, design UX/UI mobile first.',
      en: 'Pizzeria with flavors inspired by programming languages. Landing page with a dynamic menu in PHP + MySQL, mobile-first UX/UI design.',
    },
    category: 'fullstack',
    tech: ['PHP', 'MySQL', 'JavaScript', 'CSS'],
    image: img('pizza'),
    liveUrl: 'https://pizzaria-code.000webhostapp.com/',
    repoUrl: 'https://github.com/Henrike-PB/pizzaria-code',
    partner: 'Gabriel Mendes',
    featured: true,
  },
  {
    id: 'innova',
    name: 'INNOVA',
    description: {
      'pt-BR':
        'Projeto colaborativo do Instituto Percorre, antigo IOS ("Projeto Família"), com foco em soluções inovadoras para desafios sociais.',
      en: 'Collaborative project from Instituto Percorre, formerly IOS ("Projeto Família"), focused on innovative solutions for social challenges.',
    },
    category: 'web',
    tech: ['HTML', 'CSS', 'JavaScript'],
    image: img('innova'),
    liveUrl: 'https://henrike-pb.github.io/projeto-final/',
    repoUrl: 'https://github.com/Henrike-PB/projeto-final',
    featured: true,
  },
  {
    id: 'caps-letters',
    name: "CAP'S LETTERS",
    description: {
      'pt-BR':
        'Página de debate sobre o futuro da programação, com tema de IA e o impacto no mercado de trabalho dos desenvolvedores.',
      en: 'Discussion page about the future of programming, themed on AI and its impact on developers job market.',
    },
    category: 'web',
    tech: ['HTML', 'CSS', 'JavaScript'],
    image: img('cap'),
    liveUrl: 'https://henrike-pb.github.io/CAPS-LETTERS/',
    repoUrl: 'https://github.com/Henrike-PB/CAPS-LETTERS',
  },
  {
    id: 'cafeteria-ios',
    name: 'Cafeteria IOS',
    description: {
      'pt-BR':
        'Landing page imersiva sobre café usando técnicas avançadas de parallax para criar uma narrativa visual sensorial.',
      en: 'Immersive landing page about coffee using advanced parallax techniques to create a sensory visual narrative.',
    },
    category: 'web',
    tech: ['HTML', 'CSS'],
    image: img('cafe'),
    liveUrl: 'https://henrike-pb.github.io/parallax-text2/',
    repoUrl: 'https://github.com/Henrike-PB/parallax-text2',
  },
  {
    id: 'sistema-solar',
    name: 'Sistema Solar',
    description: {
      'pt-BR':
        'Landing page imersiva sobre astronomia com efeitos de parallax que conduzem o visitante por uma viagem visual pelo Sistema Solar.',
      en: 'Immersive landing page about astronomy with parallax effects that take the visitor on a visual journey through the Solar System.',
    },
    category: 'web',
    tech: ['HTML', 'CSS'],
    image: img('space'),
    liveUrl: 'https://henrike-pb.github.io/SOLAR356/',
    repoUrl: 'https://github.com/Henrike-PB/SOLAR356',
  },
  {
    id: 'vincents-calculator',
    name: "Vincent's Calculator",
    description: {
      'pt-BR':
        'Calculadora em JavaScript inspirada nas obras de Van Gogh, somando cálculo, arte e identidade visual.',
      en: 'JavaScript calculator inspired by Van Gogh works, blending calculation, art and visual identity.',
    },
    category: 'web',
    tech: ['HTML', 'CSS', 'JavaScript'],
    image: img('calc'),
    liveUrl: 'https://henrike-pb.github.io/vincents-calculator/',
    repoUrl: 'https://github.com/Henrike-PB/vincents-calculator',
  },
  {
    id: 'imc',
    name: 'Calcule seu IMC',
    description: {
      'pt-BR':
        'Landing page que vai além do cálculo simples de IMC, apresentando informações sobre saúde e bem-estar associadas ao resultado.',
      en: 'Landing page that goes beyond simple BMI calculation, presenting health and wellbeing information tied to the result.',
    },
    category: 'web',
    tech: ['HTML', 'CSS', 'JavaScript'],
    image: img('imc'),
    liveUrl: 'https://henrike-pb.github.io/calculadora-IMC/',
    repoUrl: 'https://github.com/Henrike-PB/calculadora-IMC',
  },
  {
    id: 'todo',
    name: 'To-Do List',
    description: {
      'pt-BR':
        'Lista de tarefas com lógica de persistência e funcionalidades dinâmicas para gerenciar e acompanhar o progresso das atividades.',
      en: 'To-do list with persistence logic and dynamic features to manage and track activity progress.',
    },
    category: 'web',
    tech: ['HTML', 'CSS', 'JavaScript'],
    image: img('todo'),
    liveUrl: 'https://henrike-pb.github.io/to-do-list-js/',
    repoUrl: 'https://github.com/Henrike-PB/to-do-list-js',
  },
  {
    id: 'tabuada',
    name: 'Gerador de Tabuada',
    description: {
      'pt-BR':
        'Ferramenta educacional voltada ao público infantil com abordagem lúdica e interativa para aprender matemática.',
      en: 'Educational tool for children with a playful, interactive approach to learning math.',
    },
    category: 'web',
    tech: ['HTML', 'CSS', 'JavaScript'],
    image: img('tabuada'),
    liveUrl: 'https://henrike-pb.github.io/tabuada-js/',
    repoUrl: 'https://github.com/Henrike-PB/tabuada-js',
  },
  {
    id: 'game-of-old-lady',
    name: 'Game of Old Lady',
    description: {
      'pt-BR':
        'Jogo da velha em JavaScript com personalização do tema da partida, oferecendo uma experiência única a cada rodada.',
      en: 'Tic-tac-toe in JavaScript with theme customization, offering a unique experience each round.',
    },
    category: 'game',
    tech: ['HTML', 'CSS', 'JavaScript'],
    image: img('gol'),
    liveUrl: 'https://henrike-pb.github.io/game-of-oldLady/',
    repoUrl: 'https://github.com/Henrike-PB/game-of-oldLady',
  },
  {
    id: 'quiz-soulslike',
    name: 'Quiz Soulslike',
    description: {
      'pt-BR':
        'Quiz interativo com tema do gênero de video game "Soulslike", feito em JavaScript puro.',
      en: 'Interactive quiz themed on the "Soulslike" video-game genre, built in vanilla JavaScript.',
    },
    category: 'game',
    tech: ['HTML', 'CSS', 'JavaScript'],
    image: img('souls'),
    liveUrl: 'https://henrike-pb.github.io/quiz-soulslike/',
    repoUrl: 'https://github.com/Henrike-PB/quiz-soulslike',
  },
  {
    id: 'mugiwara-jump',
    name: 'Mugiwara Jump',
    description: {
      'pt-BR':
        'Jogo de plataforma simples inspirado no universo de One Piece. Explore e salte obstáculos no mundo pirata.',
      en: 'Simple platformer inspired by the One Piece universe. Explore and jump obstacles in the pirate world.',
    },
    category: 'game',
    tech: ['HTML', 'CSS', 'JavaScript'],
    image: img('mugiwara'),
    liveUrl: 'https://henrike-pb.github.io/Mugiwara-Jump/',
    repoUrl: 'https://github.com/Henrike-PB/Mugiwara-Jump',
  },
  {
    id: 'kiko-clicker',
    name: 'Kiko Clicker',
    description: {
      'pt-BR': 'Jogo de clicker viciante: mecânica simples, competição por pontuações mais altas.',
      en: 'Addictive clicker game: simple mechanics, competition for higher scores.',
    },
    category: 'game',
    tech: ['HTML', 'CSS', 'JavaScript'],
    image: img('kiko'),
    liveUrl: 'https://cbrms1.github.io/Kiko_Clicker/',
    repoUrl: 'https://github.com/Henrike-PB/Kiko_Clicker',
    partner: 'Cauber Streck',
  },
];

export const projectCategoryIds = ['all', 'fullstack', 'web', 'game', 'data'] as const;
export type ProjectCategoryFilterId = (typeof projectCategoryIds)[number];

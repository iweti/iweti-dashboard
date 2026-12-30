interface Project {
  slug: string;
  name: string;
  description: string;
  productionUrl?: string;
  devUrl?: string;
}

export const projects: Project[] = [
  {
    slug: "debinatos",
    name: "Debinatos",
    description:
      "Catálogo de artesanatos, bijuterias e itens personalizados, com favoritos e carrinho para combinar compras pelo WhatsApp.",
    productionUrl: "https://debinatos.com/",
    devUrl: "https://debinatos.vercel.app/",
  },
  {
    slug: "newsletter-iweti",
    name: "Newsletter IWETI",
    description: "Gerencia inscrições e envia novidades da IWETI por e-mail.",
    productionUrl: "https://api.iweti.com/",
  },
  {
    slug: "igluu",
    name: "igluu",
    description:
      "Plataforma de agendamento e gestão de agenda, clientes, profissionais e finanças para barbearias e salões.",
    productionUrl: "https://igluu-kaizen.vercel.app/login",
    devUrl: "https://igluu-git-dev-iweti-team.vercel.app/agendamento",
  },
  {
    slug: "frattellianos",
    name: "Frattellianos",
    description:
      "Apresenta a comunidade cristã Frattellianos, sua história e missão, e compartilha mensagens e versículos bíblicos.",
    productionUrl: "https://frattellianos.com/",
  },
  {
    slug: "portfolio-iweti",
    name: "Portfólio IWETI",
    description:
      "Apresenta a IWETI, seus serviços e projetos, e facilita o contato de clientes.",
    productionUrl: "https://iweti.com/",
    devUrl: "https://iweti.vercel.app/",
  },
  {
    slug: "jiu-jitsu",
    name: "Jiu-jitsu",
    description:
      "Divulga eventos de jiu-jitsu e permite cadastrar atletas e atualizar seus pesos para campeonatos.",
  },
  {
    slug: "livesrun",
    name: "LivesRun",
    description:
      "Aplicativo para acompanhar corridas, caminhadas e histórico de atividades.",
    productionUrl: "https://livesrun.vercel.app/",
  },
  {
    slug: "projeto-academia-app",
    name: "Projeto Academia App",
    description: "Aplicativo para academia em fase inicial de desenvolvimento.",
  },
];

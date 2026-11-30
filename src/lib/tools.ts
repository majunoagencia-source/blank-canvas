import {
  Flame,
  Megaphone,
  Camera,
  MessageCircleHeart,
  BadgePercent,
  type LucideIcon,
} from "lucide-react";

export type ToolPath = "/vender-hoje" | "/anuncios" | "/fotos" | "/mensagens" | "/promocoes";
export const TOOLS: {
  to: ToolPath;
  title: string;
  short: string;
  desc: string;
  icon: LucideIcon;
}[] = [
  {
    to: "/vender-hoje",
    title: "Preciso vender hoje",
    short: "Vender hoje",
    desc: "Um plano de ação rápido para girar o estoque agora.",
    icon: Flame,
  },
  {
    to: "/anuncios",
    title: "Criador de anúncios",
    short: "Anúncios",
    desc: "Monte legendas e anúncios a partir do seu produto.",
    icon: Megaphone,
  },
  {
    to: "/fotos",
    title: "Estúdio de fotos",
    short: "Fotos",
    desc: "Ajuste luz, cor e corte das fotos no seu aparelho.",
    icon: Camera,
  },
  {
    to: "/mensagens",
    title: "Mensagens inteligentes",
    short: "Mensagens",
    desc: "Respostas prontas para orçamento, cobrança e pós-venda.",
    icon: MessageCircleHeart,
  },
  {
    to: "/promocoes",
    title: "Criador de promoções",
    short: "Promoções",
    desc: "Descontos com margem mínima e estoque sob controle.",
    icon: BadgePercent,
  },
];

import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Building2,
  CarFront,
  Clock3,
  CloudCog,
  Cpu,
  Database,
  Gauge,
  Layers3,
  MapPin,
  RadioTower,
  Route,
  ScanLine,
  ShieldCheck,
  Sparkles,
  TrafficCone,
} from "lucide-react";

export type ContentCard = {
  title: string;
  description: string;
  icon: LucideIcon;
  image?: string;
  imageAlt?: string;
};

export const problems: ContentCard[] = [
  {
    title: "Цаг хугацааны алдагдал",
    description: "Жолоочид сул зогсоол хайхад нэмэлт цаг зарцуулдаг.",
    icon: Clock3,
  },
  {
    title: "Мэдээллийн хүртээмж",
    description: "Сул болон эзэлсэн төлөвийг урьдчилан мэдэх боломж хязгаарлагдмал байдаг.",
    icon: ScanLine,
  },
  {
    title: "Үр ашиггүй удирдлага",
    description: "Ашиглалтыг гараар хянах нь байгууллагын өдөр тутмын ажиллагааг хүндрүүлдэг.",
    icon: Gauge,
  },
  {
    title: "Замын хөдөлгөөний ачаалал",
    description: "Зогсоол хайж хөдөлгөөнд оролцох нь ойр орчмын замын ачааллыг нэмэгдүүлдэг.",
    icon: TrafficCone,
  },
];

export const processSteps: ContentCard[] = [
  {
    title: "Мэдрэгч илрүүлнэ",
    description: "Төхөөрөмж зогсоол сул эсвэл эзэлсэн төлөвтэй байгааг илрүүлнэ.",
    icon: RadioTower,
  },
  {
    title: "Систем боловсруулна",
    description: "Мэдээллийг төвлөрүүлж, зогсоолын төлөвийг шинэчилнэ.",
    icon: Cpu,
  },
  {
    title: "Хэрэглэгч мэдээлэл авна",
    description: "Жолооч болон оператор зогсоолын мэдээллийг харах боломжтой.",
    icon: MapPin,
  },
  {
    title: "Ухаалаг шийдвэр",
    description: "Сул байрны мэдээлэлд тулгуурлан нэвтрэх шийдвэр гаргах боломж бүрдэнэ.",
    icon: Route,
  },
];

export const features: ContentCard[] = [
  {
    title: "Төлөв илрүүлэх мэдрэгч",
    description: "Зогсоол бүрийн бодит төлөвийг төхөөрөмжийн түвшинд илрүүлэх суурь шийдэл.",
    icon: RadioTower,
    image: "/images/features/sensor.jpg",
    imageAlt: "Мэдрэгч суурилуулах боломжтой орчин үеийн дотор зогсоол",
  },
  {
    title: "Байр бүрийн мэдээлэл",
    description: "Сул, эзэлсэн болон тодорхойгүй төлөвийг ойлгомжтой ялган харуулна.",
    icon: Database,
    image: "/images/features/space-status.jpg",
    imageAlt: "Дээрээс авсан дугаарласан автомашины зогсоолууд",
  },
  {
    title: "Автомат хаалтын удирдлага",
    description: "Нэвтрэх урсгалыг зогсоолын багтаамжтай уялдуулах боломжтой архитектур.",
    icon: ShieldCheck,
    image: "/images/features/access-gate.jpg",
    imageAlt: "Автомашин нэвтэрч буй автомат хаалт",
  },
  {
    title: "Операторын хяналтын самбар",
    description: "Байгууллагын ашиглалт, төлөвийг нэг дороос ажиглах нэгдсэн орчин.",
    icon: BarChart3,
    image: "/images/features/operator-dashboard.jpg",
    imageAlt: "Операторын дэлгэц дээрх аналитик үзүүлэлтүүд",
  },
  {
    title: "Олон байршлын мэдээлэл",
    description: "Өөр өөр зогсоолыг нэг бүтэц дотор өргөжүүлэн удирдах боломж.",
    icon: Layers3,
    image: "/images/features/multi-location.jpg",
    imageAlt: "Шөнийн олон хэсэгт хуваагдсан зогсоолын агаарын зураг",
  },
  {
    title: "Вебээр харах боломж",
    description: "Тусгай төхөөрөмж шаардахгүй, ойлгомжтой веб интерфэйсээр мэдээлэл хүргэнэ.",
    icon: CloudCog,
    image: "/images/features/web-access.jpg",
    imageAlt: "Зөөврийн компьютер болон утсан дээр нээгдсэн веб хяналтын самбар",
  },
];

export const benefits = [
  {
    title: "Жолоочдод",
    icon: CarFront,
    items: [
      "Зогсоолын мэдээллийг илүү хялбар авах",
      "Хайлт хийх шаардлагыг багасгах боломж",
      "Сонголтоо урьдчилан төлөвлөх",
    ],
  },
  {
    title: "Байгууллагуудад",
    icon: Building2,
    items: [
      "Зогсоолын ашиглалтыг хянах",
      "Удирдлагын ажлыг хөнгөвчлөх",
      "Өгөгдөлд суурилсан шийдвэр гаргах боломж",
    ],
  },
  {
    title: "Хот, орчинд",
    icon: Sparkles,
    items: [
      "Зогсоолын нөөцийг үр ашигтай ашиглах",
      "Замын ачааллыг бууруулах боломж",
      "Ухаалаг хотын дэд бүтцийг хөгжүүлэх",
    ],
  },
];

export const roadmap = [
  "Олон байршлын өргөтгөл",
  "Нарийвчилсан тайлан, аналитик",
  "Урьдчилан захиалга",
  "Цахим төлбөрийн интеграц",
  "AI-д суурилсан ачааллын таамаглал",
  "Ухаалаг хотын бусад системтэй холболт",
];

export const investmentPoints = [
  "Бодит хэрэгцээнд суурилсан шийдэл",
  "Олон байршилд нэвтрүүлэх боломж",
  "Төхөөрөмж болон программ хангамжийн нэгдэл",
  "Байгууллагын үйл ажиллагаанд ашиглах боломж",
  "Урт хугацааны хөгжүүлэлтийн боломж",
];

export const heroValues = [
  { icon: Cpu, value: "Мэдрэгч", label: "Төлөв илрүүлэлт" },
  { icon: Building2, value: "Удирдлага", label: "Нэгдсэн хяналт" },
  { icon: Layers3, value: "Өргөтгөл", label: "Олон байршил" },
];

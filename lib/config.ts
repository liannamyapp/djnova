// Business data shared by the site and the API. Edit prices, halls and add-ons here.

export type EventType = "wedding" | "birthday" | "corporate" | "engage" | "party" | "club";
export type PkgKey = "silver" | "gold" | "platinum";
export type Status = "new" | "ok" | "paid" | "done" | "cancelled";

export const EVENTS: [EventType, string, string][] = [
  ["wedding", "Հարսանիք", "Առաջին պար, մուտք, տորթ"],
  ["birthday", "Ծնունդ / տարեդարձ", "Անակնկալներ, տորթ"],
  ["corporate", "Կորպորատիվ", "Ամանոր, հոբելյան"],
  ["engage", "Նշանադրություն", "Ընտանեկան երեկո"],
  ["party", "Մասնավոր փարթի", "Տուն, վիլլա, տանիք"],
  ["club", "Ակումբ / բար", "Ամբողջ գիշեր"],
];
export const EVN: Record<string, string> = Object.fromEntries(EVENTS.map((e) => [e[0], e[1]]));

export type Hall = { id: string; name: string; area: string; cap: number; km: number };
export const HALLS: Hall[] = [
  { id: "h1", name: "«Լուսաբաց» սրահ", area: "Արաբկիր, Երևան", cap: 250, km: 4 },
  { id: "h2", name: "«Նռնենի» ռեստորան", area: "Կենտրոն, Երևան", cap: 180, km: 2 },
  { id: "h3", name: "«Ծիրանի այգի» բացօթյա", area: "Ավան, Երևան", cap: 400, km: 9 },
  { id: "h4", name: "«Արագած» համալիր", area: "Աշտարակ", cap: 500, km: 24 },
  { id: "h5", name: "«Լճափ» վիլլա", area: "Սևան", cap: 150, km: 65 },
  { id: "other", name: "Այլ վայր", area: "Մուտքագրիր հասցեն", cap: 0, km: 0 },
];

export type Pkg = { name: string; hours: number; price: number; extra: number; inc: string[]; hot?: boolean; list: string[] };
export const PK: Record<PkgKey, Pkg> = {
  silver: { name: "Silver", hours: 4, price: 150000, extra: 30000, inc: [], list: ["DJ սեթ՝ 4 ժամ", "Պրոֆեսիոնալ ձայնային համակարգ", "2 անլար միկրոֆոն", "Պլեյլիստի կոնստրուկտոր"] },
  gold: { name: "Gold", hours: 5, price: 260000, extra: 40000, inc: ["light"], hot: true, list: ["DJ սեթ՝ 5 ժամ", "Ձայնային համակարգ + սաբվուֆեր", "Լուսային շոու", "Live երգի պատվեր QR-ով", "Երեկոյի timeline DJ-ի հետ"] },
  platinum: { name: "Platinum", hours: 6, price: 420000, extra: 50000, inc: ["light", "smoke", "mc"], list: ["DJ սեթ՝ 6 ժամ", "Concert-level ձայն և լույս", "Ծուխ և CO2 էֆեկտներ", "MC / հաղորդավար", "Live պատվեր + քվեարկություն", "Անհատական ինտրո-միքս"] },
};

export const ADD: [string, string, number][] = [
  ["light", "Լուսային շոու", 45000],
  ["smoke", "Ծուխ / CO2", 30000],
  ["mc", "MC / հաղորդավար", 90000],
  ["sax", "Սաքսոֆոնիստ", 70000],
  ["led", "LED էկրան", 95000],
  ["cold", "Սառը կրակներ (2 հատ)", 60000],
];

export const STATUS: Record<Status, string> = { new: "Նոր", ok: "Հաստատված", paid: "Կանխավճարված", done: "Ավարտված", cancelled: "Չեղարկված" };
export const TIMES = ["12:00", "14:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00", "22:00"];
export const MSGRS = ["WhatsApp", "Telegram", "Viber", "Զանգ"];
export const PAYS = ["Idram", "Telcell", "Քարտ"];
export const POLL_GENRES = ["Հայկական", "Ռուսական", "Club", "Ռետրո"];

export const MONTHS = ["Հունվար", "Փետրվար", "Մարտ", "Ապրիլ", "Մայիս", "Հունիս", "Հուլիս", "Օգոստոս", "Սեպտեմբեր", "Հոկտեմբեր", "Նոյեմբեր", "Դեկտեմբեր"];
export const MGEN = ["հունվարի", "փետրվարի", "մարտի", "ապրիլի", "մայիսի", "հունիսի", "հուլիսի", "օգոստոսի", "սեպտեմբերի", "հոկտեմբերի", "նոյեմբերի", "դեկտեմբերի"];
export const WD = ["Երկ", "Երք", "Չրք", "Հնգ", "Ուրբ", "Շբթ", "Կիր"];

export type TimelineRow = [string, string, string];
export type Booking = {
  id: string;
  type: EventType;
  date: string; // YYYY-MM-DD
  time: string;
  hours: number;
  venue: string;
  addr: string;
  km: number;
  guests: number;
  pkg: PkgKey;
  addons: string[];
  name: string;
  phone: string;
  msgr: string;
  note: string;
  pay: string;
  status: Status;
  total: number;
  prepay: number;
  must: string[];
  never: string[];
  moments: Record<string, string>;
  timeline: TimelineRow[];
  created_at: string;
};
export type Review = { id: number; name: string; ev: string; stars: number; txt: string; approved: boolean; created_at: string };
export type LiveReq = { id: number; song: string; tbl: string; from_name: string; msg: string; vip: boolean; votes: number; played: boolean; created_at: string };

export const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const parseISO = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const fmtDate = (s?: string) => {
  if (!s) return "—";
  const d = parseISO(s);
  return d.getDate() + " " + MGEN[d.getMonth()] + " " + d.getFullYear();
};
export const amd = (n: number) => Math.round(n).toLocaleString("ru-RU").replace(/[\s,  ]/g, " ") + " ֏";

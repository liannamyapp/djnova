import Booking from "@/components/Booking";
import Cabinet from "@/components/Cabinet";
import { Chat, Reviews, Toast } from "@/components/Extras";
import Live from "@/components/Live";
import { Hero, Mixes, Mood, Packages } from "@/components/Music";

export const dynamic = "force-dynamic";

export default function Home() {
  const demo = !(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) && !process.env.BLOB_READ_WRITE_TOKEN;
  const phone = process.env.NEXT_PUBLIC_DJ_PHONE || "+374 00 000 000";
  const insta = process.env.NEXT_PUBLIC_DJ_INSTAGRAM || "dj.nova";
  return (
    <>
      {demo && <div className="notice">Դեմո ռեժիմ. բազան դեռ միացված չէ, տվյալները ժամանակավոր են։</div>}
      <header>
        <div className="hd">
          <a className="brand" href="#top">NOV<b>A</b></a>
          <nav className="scroll" aria-label="Մենյու">
            <a href="#mood">Մթնոլորտ</a><a href="#packages">Փաթեթներ</a><a href="#mixes">Միքսեր</a><a href="#book">Ամրագրել</a><a href="#cabinet">Կաբինետ</a><a href="#live">Live պատվեր</a><a href="#reviews">Կարծիքներ</a><a href="#faq">Հարցեր</a>
          </nav>
          <a className="btn pri sm" href="#book">Ամրագրել</a>
        </div>
      </header>
      <main id="top">
        <Hero />
        <Mood />
        <Packages />
        <Mixes />
        <Booking />
        <Cabinet />
        <Live />
        <Reviews />
        <section className="band" id="faq">
          <div className="wrap" style={{ maxWidth: 820 }}>
            <h2>Հաճախ տրվող հարցեր</h2>
            <details><summary>Որքա՞ն է կանխավճարը</summary><p>Ընդհանուր գումարի 30%-ը։ Կանխավճարից հետո օրը վերջնականապես ամրագրվում է քեզ համար։ Մնացածը վճարվում է միջոցառման օրը։</p></details>
            <details><summary>Կարո՞ղ եմ չեղարկել կամ տեղափոխել օրը</summary><p>Միջոցառումից 30 օր առաջ տեղափոխումն անվճար է։ Ավելի ուշ չեղարկելու դեպքում կանխավճարը չի վերադարձվում։</p></details>
            <details><summary>Աշխատո՞ւմ եք Երևանից դուրս</summary><p>Այո։ Երևանից 15 կմ-ից ավելի հեռավորության դեպքում ավելանում է ճանապարհածախս՝ 300 ֏ յուրաքանչյուր կմ-ի համար (երկու ուղղությամբ)։</p></details>
            <details><summary>Որքա՞ն ժամանակ առաջ է պետք ամրագրել</summary><p>Հարսանյաց սեզոնին (մայիս–հոկտեմբեր) և դեկտեմբերին՝ 2–4 ամիս առաջ։ Այլ ժամանակ՝ 2–3 շաբաթ։</p></details>
            <details><summary>Կարո՞ղ եմ ընտրել երգերը</summary><p>Այո։ Ամրագրումից հետո կաբինետում նշում ես «անպայման», «երբեք» երգերը և հատուկ պահերի երաժշտությունը։</p></details>
          </div>
        </section>
      </main>
      <footer className="band" id="contact">
        <div className="wrap ft">
          <div><a className="brand" href="#top">NOV<b>A</b></a><p className="small" style={{ marginTop: 10 }}>DJ ծառայություններ Երևանում և ամբողջ Հայաստանում։</p></div>
          <div><h3>Կապ</h3><p style={{ marginTop: 10 }}>Հեռ.՝ <a href={"tel:" + phone.replace(/[^\d+]/g, "")}>{phone}</a><br />Instagram՝ <a href={"https://instagram.com/" + insta} target="_blank" rel="noopener">@{insta}</a><br />Երևան</p></div>
          <div><h3>Արագ հղումներ</h3><p style={{ marginTop: 10 }}><a href="#book">Ամրագրել</a> · <a href="#cabinet">Կաբինետ</a> · <a href="#packages">Գներ</a> · <a href="#faq">Հարցեր</a> · <a href="/admin">DJ մուտք</a></p><p className="small">© {new Date().getFullYear()} DJ NOVA</p></div>
        </div>
      </footer>
      <Chat djPhone={phone} />
      <Toast />
    </>
  );
}

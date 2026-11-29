import * as React from "react"
import { ArrowRight, Check, Minus, Plus, RefreshCw, Ruler, ShieldCheck, Star, Truck } from "lucide-react"
import { cn } from "@/lib/utils"
import { ButtonLink } from "@/components/ui/button"
import { Reveal } from "@/components/ui/reveal"
import { formatPrice } from "@/components/ui/sneaker-product-hero"
import { brand, colourInfo, faqs, img, performance, ratingBreakdown, sizeTable, specs, story, variants, voices } from "@/data/product"
import { Bars, SectionHeading } from "./site-chrome"

/* ----------------------------------------------------------------- spec */
export function Spec() {
  return (
    <section id="spec" className="relative overflow-hidden bg-muted py-24 lg:py-36">
      <div className="mx-auto max-w-[1440px] px-5 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <Reveal variant="wipe" className="skew-clip-r aspect-[4/5] bg-ink">
              <img src={img("city.webp")} alt="夜明け前の濡れた舗装路を EDGE TR-1 で走るランナーの足元" loading="lazy" className="size-full object-cover" />
            </Reveal>
          </div>
          <div className="lg:col-span-7 lg:pl-6">
            <SectionHeading
              no="03"
              en="PERFORMANCE"
              jp="数字で見る、EDGE TR-1。"
              lead="突出した一点より、どの路面でも破綻しないバランスを。社内テストランナー12名・延べ6万kmの評価をもとに、6つの指標を10段階で示します。"
            />
            <Reveal className="mt-10 space-y-5" delay={120}>
              {performance.map((p, i) => (
                <div key={p.en} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-4 sm:grid-cols-[11rem_1fr_3rem]">
                  <p className="text-sm font-bold">
                    {p.label}
                    <span className="ml-2 hidden text-[10px] tracking-[0.18em] text-muted-foreground sm:inline">{p.en}</span>
                  </p>
                  <div className="h-2.5 overflow-hidden bg-white" role="img" aria-label={`${p.label} 10段階中 ${p.v * 10}`}>
                    <span className="bar-fill block h-full bg-primary" style={{ ["--v" as string]: p.v, ["--d" as string]: `${200 + i * 90}ms` }} />
                  </div>
                  <p className="font-display text-right text-2xl tabular-nums">{(p.v * 10).toFixed(1)}</p>
                </div>
              ))}
            </Reveal>
            <Reveal className="mt-10 border-l-4 border-primary bg-white p-6" delay={200}>
              <p className="text-xs font-bold tracking-[0.2em] text-primary">おすすめのシーン</p>
              <ul className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
                {["舗装路と土道が混ざる普段のジョグ", "里山・林道・河川敷のロング走", "〜50kmのトレイルレース入門", "旅先でのラン＆ハイク"].map((s) => (
                  <li key={s} className="flex items-start gap-2.5">
                    <Check className="mt-1 size-4 flex-none text-primary" strokeWidth={3} />
                    {s}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>

        <Reveal className="mt-20 bg-white p-6 sm:p-10 lg:mt-28">
          <h3 className="font-display text-3xl">
            Specifications <span className="ml-2 align-middle font-sans text-xs font-bold tracking-[0.2em] text-muted-foreground">製品仕様</span>
          </h3>
          <dl className="mt-6 grid gap-x-12 md:grid-cols-2">
            {specs.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-4 border-b border-border py-4 text-sm">
                <dt className="font-bold">{k}</dt>
                <dd className="text-muted-foreground">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-[11px] leading-relaxed text-muted-foreground">
            ※ 数値は当社基準による測定値・比較値（比較対象：当社プロトタイプ EDGE 0）です。走行距離は使用条件により異なります。
          </p>
        </Reveal>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------- colours */
export function Colours({ selected, onSelect }: { selected: number; onSelect: (i: number) => void }) {
  return (
    <section id="colour" className="relative overflow-hidden bg-white py-24 lg:py-36">
      <div className="mx-auto max-w-[1440px] px-5 lg:px-10">
        <SectionHeading
          align="center"
          no="04"
          en="COLOUR"
          jp="紅・墨・雲。三つの色。"
          lead="どの色にも、かかとに赤をひとつ。後ろ姿でTOGIとわかる、小さな約束です。"
        />
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {variants.map((v, i) => {
            const c = colourInfo[i]
            const on = i === selected
            return (
              <Reveal key={v.name} delay={i * 110}>
                <article
                  className={cn("group relative flex h-full flex-col overflow-hidden border-2 transition-colors duration-300", on ? "border-ink" : "border-transparent")}
                  style={{ background: `color-mix(in oklab, ${v.tint} 16%, var(--muted))` }}
                >
                  <span
                    className="font-head pointer-events-none absolute -right-2 -top-8 select-none text-[11rem] leading-none opacity-[0.09] transition-transform duration-700 group-hover:-translate-y-2"
                    aria-hidden="true"
                  >
                    {c.jp}
                  </span>
                  <div className="relative px-6 pt-7">
                    <p className="text-[10px] font-bold tracking-[0.25em] text-muted-foreground">{c.code}</p>
                    <h3 className="font-display mt-1 flex items-center gap-3 text-4xl">
                      <span className="size-4 rounded-full ring-1 ring-black/20" style={{ background: v.swatch }} />
                      {c.name}
                    </h3>
                  </div>
                  <div className="relative mt-2 aspect-[16/10]">
                    <span className="absolute inset-x-[18%] bottom-[9%] h-[9%] rounded-[50%] bg-black/25 blur-lg" aria-hidden="true" />
                    <img
                      src={v.gallery?.[1]?.src ?? v.src}
                      alt={`EDGE TR-1 ${c.name} を斜め前から見た写真`}
                      loading="lazy"
                      className="relative size-full object-contain transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:-translate-y-2 group-hover:-rotate-3 group-hover:scale-105"
                    />
                  </div>
                  <div className="relative flex flex-1 flex-col px-6 pb-7">
                    <p className="flex-1 text-sm leading-[1.95] text-muted-foreground">{c.note}</p>
                    <div className="mt-5 flex items-center justify-between gap-3">
                      <p className="font-display text-2xl tabular-nums">
                        {formatPrice("¥", brand.price)}
                        <span className="ml-1 font-sans text-[10px] font-normal text-muted-foreground">税込</span>
                      </p>
                      <a
                        href="#top"
                        onClick={() => onSelect(i)}
                        className={cn(
                          "inline-flex h-11 items-center gap-2 px-5 text-xs font-bold tracking-[0.08em] transition-colors",
                          on ? "bg-ink text-white" : "bg-white text-ink hover:bg-primary hover:text-white",
                        )}
                      >
                        {on ? "選択中" : "この色を選ぶ"}
                        <ArrowRight className="size-4" />
                      </a>
                    </div>
                  </div>
                </article>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* --------------------------------------------------------------- voices */
function StarRow({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-0.5", className)} role="img" aria-label={`5点中 ${n}点`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn("size-4", i <= Math.round(n) ? "fill-primary text-primary" : "fill-none text-steel")} />
      ))}
    </span>
  )
}

export function Voices() {
  return (
    <section id="voice" className="relative overflow-hidden bg-muted py-24 lg:py-36">
      <div className="mx-auto max-w-[1440px] px-5 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading no="05" en="VOICE" jp="走った人の、声。" lead="発売前のテストランに参加した636名のレビューから。良い点も、足りない点も、そのまま掲載しています。" />
            <Reveal className="mt-10 bg-white p-7" delay={120}>
              <div className="flex items-end gap-4">
                <p className="font-display text-7xl leading-none tabular-nums">4.7</p>
                <div className="pb-1">
                  <StarRow n={5} />
                  <p className="mt-1 text-xs text-muted-foreground">636件のレビュー</p>
                </div>
              </div>
              <ul className="mt-6 space-y-2">
                {ratingBreakdown.map((r, i) => (
                  <li key={r.stars} className="grid grid-cols-[2rem_1fr_2.5rem] items-center gap-3 text-xs tabular-nums">
                    <span className="font-bold">★{r.stars}</span>
                    <span className="h-1.5 overflow-hidden bg-muted">
                      <span className="bar-fill block h-full bg-ink" style={{ ["--v" as string]: r.pct / 100, ["--d" as string]: `${i * 80}ms` }} />
                    </span>
                    <span className="text-right text-muted-foreground">{r.pct}%</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground">
                <span className="font-bold text-ink">サイズ感：</span>「ちょうどよい」81% ／「やや大きい」12% ／「やや小さい」7%
              </p>
            </Reveal>
          </div>
          <div className="grid gap-5 lg:col-span-8 lg:grid-cols-3">
            {voices.map((v, i) => (
              <Reveal key={v.name} delay={i * 110}>
                <figure className="flex h-full flex-col bg-white p-7">
                  <StarRow n={v.rating} />
                  <blockquote className="mt-4 flex-1">
                    <p className="font-head text-lg leading-snug">「{v.title}」</p>
                    <p className="mt-4 text-sm leading-[2] text-muted-foreground">{v.body}</p>
                  </blockquote>
                  <figcaption className="mt-6 border-t border-border pt-5">
                    <p className="flex items-center gap-3 text-sm font-bold">
                      <span className="font-display grid size-9 place-items-center bg-ink text-base text-white" aria-hidden="true">
                        {v.name[0]}
                      </span>
                      {v.name}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">{v.meta}</p>
                    <p className="mt-1 text-xs font-bold text-primary">購入：{v.size}</p>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------- size & care */
export function Guide() {
  const services = [
    { icon: Truck, title: "全国送料無料", text: "平日14時までのご注文は当日出荷。最短翌日にお届けします。" },
    { icon: RefreshCw, title: "30日間 サイズ交換無料", text: "室内での試し履きOK。往復の送料も当社が負担します。" },
    { icon: ShieldCheck, title: "6か月の製品保証", text: "通常使用での剥がれ・破れは、無償で修理または交換します。" },
  ]
  return (
    <section id="size" className="bg-white py-24 lg:py-36">
      <div className="mx-auto max-w-[1440px] px-5 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 lg:col-span-5">
            <SectionHeading no="06" en="SIZE & FIT" jp="迷ったら、いつものサイズで。" lead="足幅は2E相当の標準ラスト。つま先に約1cmのゆとりが出るサイズが適正です。" />
            <Reveal className="mt-8 space-y-4" delay={120}>
              {[
                ["足長を測る", "かかとを壁につけて立ち、いちばん長い指の先までを測ります。夕方の計測がおすすめです。"],
                ["表の「足長の目安」と照らす", "左右で長さが違う場合は、長いほうの足に合わせてください。"],
                ["下りが多いなら +0.5cm", "トレイル中心の方、厚手ソックスの方、幅広の方はハーフサイズ上を。"],
              ].map(([t, d], i) => (
                <div key={t} className="flex gap-4">
                  <span className="font-display grid size-10 flex-none place-items-center bg-primary text-lg text-white">{i + 1}</span>
                  <div>
                    <p className="text-sm font-bold">{t}</p>
                    <p className="mt-1 text-sm leading-[1.9] text-muted-foreground">{d}</p>
                  </div>
                </div>
              ))}
            </Reveal>
          </div>
          <Reveal className="min-w-0 lg:col-span-7" delay={100}>
            <p className="flex items-center gap-2 bg-ink px-5 py-3 text-xs font-bold tracking-[0.2em] text-white" aria-hidden="true">
              <Ruler className="size-4" /> SIZE CHART（ユニセックス）
            </p>
            <div className="overflow-x-auto border border-t-0 border-border">
              <table className="w-full min-w-[330px] text-center text-sm tabular-nums">
                <caption className="sr-only">サイズ表（ユニセックス）</caption>
                <thead>
                  <tr className="bg-muted text-xs">
                    <th scope="col" className="px-3 py-3 font-bold">JP (cm)</th>
                    <th scope="col" className="px-3 py-3 font-bold">US</th>
                    <th scope="col" className="px-3 py-3 font-bold">EU</th>
                    <th scope="col" className="px-3 py-3 font-bold">足長の目安 (cm)</th>
                  </tr>
                </thead>
                <tbody>
                  {sizeTable.map((r) => (
                    <tr key={r[0]} className="border-t border-border transition-colors hover:bg-primary/5">
                      <th scope="row" className="font-display px-3 py-2.5 text-lg font-normal">{r[0]}</th>
                      <td className="px-3 py-2.5">{r[1]}</td>
                      <td className="px-3 py-2.5">{r[2]}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{r[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">※ 28.0cm は現在全色完売です。再入荷は2027年1月を予定しています。</p>
          </Reveal>
        </div>

        <ul className="mt-20 grid gap-px bg-border md:grid-cols-3">
          {services.map((s, i) => (
            <li key={s.title} className="bg-white">
              <Reveal delay={i * 100} className="flex h-full gap-5 p-7">
                <s.icon className="size-9 flex-none text-primary" strokeWidth={1.5} />
                <div>
                  <p className="font-head text-base">{s.title}</p>
                  <p className="mt-2 text-sm leading-[1.9] text-muted-foreground">{s.text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- story */
export function Story() {
  return (
    <section id="story" className="relative overflow-hidden bg-ink py-24 text-white lg:py-36">
      <Bars
        bars={[
          { l: "-10%", t: "5%", w: "28%", h: "12px", c: "var(--primary)" },
          { l: "-13%", t: "9%", w: "28%", h: "26px", c: "rgba(255,255,255,.07)" },
        ]}
      />
      <div className="relative mx-auto max-w-[1440px] px-5 lg:px-10">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <Reveal variant="wipe" className="aspect-[4/3] bg-black">
              <img src={img("workshop.webp")} alt="工房の作業台に置かれた EDGE TR-1 と木型、ノギスでラグを測る手" loading="lazy" className="size-full object-cover" />
            </Reveal>
            <Reveal delay={200}>
              <p className="mt-3 text-[11px] tracking-[0.15em] text-white/45">TOGI LAB — 東京・蔵前</p>
            </Reveal>
          </div>
          <div className="lg:col-span-6 lg:pl-8">
            <SectionHeading tone="dark" no="07" en="BRAND STORY" jp="研ぐように、つくる。" />
            <Reveal delay={120}>
              <div className="mt-6 space-y-5 text-[15px] leading-[2.1] text-white/75">
                <p>
                  TOGI（トギ）の名前は「研ぐ」から来ています。刃物は、足して鋭くするのではなく、削って鋭くします。
                  私たちは靴も同じだと考えました。
                </p>
                <p>
                  機能をひとつ足すたびに、重さと縫い目も増えていく。だから試作のたびに「これは無くても走れるか」と問い、
                  41本の木型と100足のプロトタイプを経て、いまのかたちに辿り着きました。
                </p>
              </div>
            </Reveal>
            <ol className="mt-10 border-l border-white/20">
              {story.map((s, i) => (
                <li key={s.year} className="relative pb-6 pl-7 last:pb-0">
                  <Reveal delay={i * 90}>
                    <span className="absolute -left-[5px] top-2 size-[9px] bg-primary" aria-hidden="true" />
                    <p className="font-display text-2xl text-primary">{s.year}</p>
                    <p className="mt-1 text-sm leading-[1.9] text-white/75">{s.text}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ faq */
export function Faq() {
  const [open, setOpen] = React.useState<number | null>(0)
  return (
    <section id="faq" className="bg-white py-24 lg:py-36">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 lg:grid-cols-12 lg:px-10">
        <div className="lg:col-span-4">
          <SectionHeading no="08" en="FAQ" jp="よくあるご質問。" lead="解決しない場合は、サポート窓口（平日10:00–18:00）までお気軽にどうぞ。" />
        </div>
        <div className="lg:col-span-8">
          {faqs.map((f, i) => {
            const on = open === i
            return (
              <Reveal key={f.q} delay={i * 50} className="border-b border-border first:border-t">
                <h3>
                  <button
                    type="button"
                    onClick={() => setOpen(on ? null : i)}
                    aria-expanded={on}
                    aria-controls={`faq-${i}`}
                    id={`faq-btn-${i}`}
                    className="group flex w-full items-center gap-5 py-6 text-left"
                  >
                    <span className={cn("font-display text-2xl transition-colors", on ? "text-primary" : "text-steel")}>Q{i + 1}</span>
                    <span className="flex-1 text-[15px] font-bold leading-relaxed group-hover:text-primary sm:text-base">{f.q}</span>
                    <span className={cn("grid size-9 flex-none place-items-center transition-colors", on ? "bg-primary text-white" : "bg-muted text-ink")}>
                      {on ? <Minus className="size-4" /> : <Plus className="size-4" />}
                    </span>
                  </button>
                </h3>
                <div
                  id={`faq-${i}`}
                  role="region"
                  aria-labelledby={`faq-btn-${i}`}
                  className={cn("grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]", on ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
                >
                  <div className="overflow-hidden" inert={!on}>
                    <p className="pb-7 pl-[3.2rem] pr-4 text-sm leading-[2.05] text-muted-foreground sm:pr-14">{f.a}</p>
                  </div>
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------ final CTA */
export function FinalCta() {
  return (
    <section id="start" className="relative overflow-hidden bg-white">
      <div className="mx-auto grid max-w-[1440px] lg:grid-cols-12">
        <div className="relative lg:col-span-7">
          <div className="relative overflow-hidden bg-primary px-5 py-12 text-white sm:py-16 lg:px-10">
            <Bars
              bars={[
                { r: "-12%", t: "20%", w: "40%", h: "10px", c: "rgba(255,255,255,.16)" },
                { r: "-16%", t: "44%", w: "40%", h: "26px", c: "rgba(35,31,32,.22)" },
              ]}
            />
            <Reveal>
              <p className="font-head relative whitespace-nowrap text-[clamp(1.9rem,5.2vw,4.6rem)] tracking-[0.08em]">さあ、走り出そう。</p>
            </Reveal>
          </div>
          <div className="px-5 pb-16 pt-12 lg:px-10 lg:pb-24">
            <Reveal aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <p key={i} className="font-display text-outline text-[clamp(2rem,5.4vw,4.6rem)] leading-[1.08]">
                  Let&apos;s start running!
                </p>
              ))}
            </Reveal>
            <Reveal delay={100} className="mt-10">
              <p className="inline-block bg-ink px-5 py-2 font-display text-lg tracking-[0.06em] text-white sm:text-xl">New model — {brand.model}</p>
              <p className="font-display mt-4 whitespace-nowrap text-[clamp(3rem,7.4vw,6.8rem)] leading-[0.9] text-primary">Running shoes</p>
            </Reveal>
            <Reveal delay={180} className="mt-10 flex flex-wrap items-center gap-4">
              <ButtonLink href="#top" size="lg">
                {brand.model} を購入する
                <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-1" />
              </ButtonLink>
              <ButtonLink href="#size" variant="outline" size="lg">
                サイズガイドを見る
              </ButtonLink>
              <p className="w-full text-sm text-muted-foreground">
                {formatPrice("¥", brand.price)}（税込）・全3色・24.5〜28.0cm・送料無料
              </p>
            </Reveal>
          </div>
        </div>
        <div className="relative min-h-[320px] bg-muted lg:col-span-5 lg:min-h-0">
          <span className="absolute inset-x-0 bottom-0 h-3 bg-primary" aria-hidden="true" />
          <Reveal className="absolute inset-0 grid place-items-center p-6" from="right">
            <img src={img("pair.webp")} alt="真上から見た EDGE TR-1 CRIMSON の一足" loading="lazy" className="max-h-full w-full max-w-[560px] object-contain mix-blend-multiply" />
          </Reveal>
        </div>
      </div>
    </section>
  )
}

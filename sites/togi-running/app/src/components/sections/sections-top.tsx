import * as React from "react"
import gsap from "gsap"
import { ArrowDown, ArrowRight, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import SneakerProductHero, { type SneakerVariant } from "@/components/ui/sneaker-product-hero"
import { Reveal } from "@/components/ui/reveal"
import { useInView } from "@/hooks/use-in-view"
import { brand, colourInfo, heroLabels, img, scenes, sizes, stats, techs, variants } from "@/data/product"
import { Bars, SectionHeading } from "./site-chrome"

/* ------------------------------------------------------------------- FV */
export function Hero({
  variant,
  heroKey,
  onAdd,
  onVariantChange,
}: {
  variant: number
  heroKey: number
  onAdd: (info: { variant: SneakerVariant; size: string; price: number }) => void
  onVariantChange: (i: number) => void
}) {
  const rootRef = React.useRef<HTMLDivElement | null>(null)

  // Opening sequence, once per page load: slanted bars cut across the screen
  // (the film's transition), then the colour name, the shoe and the two
  // columns arrive in turn. Skipped entirely with reduced motion.
  React.useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const q = (sel: string) => Array.from(root.querySelectorAll<HTMLElement>(sel))
    const shown = (els: HTMLElement[]) => els.filter((el) => el.style.visibility !== "hidden")
    const stage = q(".snp-stage")
    const word = shown(q(".snp-word"))
    const shoe = shown(q(".snp-float img.snp-shoe"))
    const info = q(".snp-eyebrow, .snp-title, .snp-desc, .snp-thumbs")
    const buy = q(".snp-buy > *")
    const extras = q("[data-intro-extra]")
    const cut = q("[data-intro-cut]")
    const sweep = q("[data-intro-cut] > span")

    const ctx = gsap.context(() => {
      gsap.set(cut, { autoAlpha: 1 })
      gsap.set([stage, info, buy, extras], { autoAlpha: 0 })
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } })
      tl.fromTo(sweep, { xPercent: -140 }, { xPercent: 420, duration: 1.05, ease: "power2.inOut", stagger: 0.07 }, 0)
        .set(cut, { autoAlpha: 0 })
        .to(stage, { autoAlpha: 1, duration: 0.3, ease: "none" }, 0.38)
        .fromTo(word, { yPercent: 55, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.9 }, 0.38)
        .fromTo(shoe, { yPercent: 60, rotation: 7, autoAlpha: 0 }, { yPercent: 0, rotation: 0, autoAlpha: 1, duration: 0.95, ease: "back.out(1.25)" }, 0.5)
        .fromTo(info, { x: -28, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.6, stagger: 0.08, clearProps: "transform,opacity,visibility" }, 0.7)
        .fromTo(buy, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55, stagger: 0.06, clearProps: "transform,opacity,visibility" }, 0.8)
        .to(extras, { autoAlpha: 1, duration: 0.6, clearProps: "opacity,visibility" }, 1.15)
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <div id="top" ref={rootRef} className="relative overflow-hidden">
      <SneakerProductHero
        key={heroKey}
        variants={variants}
        defaultVariant={variant}
        eyebrow="Road & Trail Running"
        title={`${brand.name} ${brand.model}`}
        description="研ぎ澄まされた、その機能美。片足268g、4.5mmラグ、足を「線」で支えるジグザグケージ。舗装路から山道まで、履き替えずに走り抜ける一足です。"
        sizes={sizes}
        price={brand.price}
        rating={4.7}
        reviews={636}
        currency="¥"
        lowStock={3}
        toast="カートに追加しました"
        likeColor="#c8232c"
        labels={heroLabels}
        onAddToCart={onAdd}
        onVariantChange={onVariantChange}
        height="max(600px, calc(100svh - 100px))"
        className="togi-hero"
      />
      <div data-intro-extra className="pointer-events-none absolute inset-0">
        {/* film-style bars in the corners; desktop only, never over the copy */}
        <Bars
          className="hidden lg:block"
          bars={[
            { r: "-12%", t: "2%", w: "24%", h: "14px", c: "var(--primary)" },
            { r: "-15%", t: "7%", w: "24%", h: "26px", c: "color-mix(in oklab, var(--steel) 70%, transparent)" },
            { r: "-17%", t: "13%", w: "22%", h: "8px", c: "var(--ink)" },
            { l: "-9%", b: "5%", w: "22%", h: "12px", c: "var(--primary)" },
            { l: "-11%", b: "0%", w: "22%", h: "22px", c: "color-mix(in oklab, var(--steel) 70%, transparent)" },
            { l: "-6%", b: "12%", w: "14%", h: "6px", c: "var(--ink)" },
          ]}
        />
        <p className="pointer-events-none absolute left-3 top-1/2 hidden origin-left -translate-y-1/2 rotate-90 whitespace-nowrap text-[10px] font-bold tracking-[0.4em] text-muted-foreground xl:block" aria-hidden="true">
          NEW MODEL — 2026 A/W
        </p>
        <a
          href="#concept"
          className="pointer-events-auto absolute bottom-5 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-[10px] font-bold tracking-[0.3em] text-muted-foreground transition-colors hover:text-primary lg:flex"
        >
          SCROLL
          <ArrowDown className="size-3.5 animate-bounce" />
        </a>
      </div>
      {/* opening cut: three slanted bars that cross the first view once */}
      <div data-intro-cut className="pointer-events-none invisible absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
        <span className="absolute inset-y-[-20%] left-0 w-[46%] -skew-x-[32deg] bg-primary" />
        <span className="absolute inset-y-[-20%] left-0 w-[14%] -skew-x-[32deg] bg-steel" />
        <span className="absolute inset-y-[-20%] left-0 w-[6%] -skew-x-[32deg] bg-ink" />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------- marquee */
export function Marquee() {
  const words = ["COMFORT TO RUN ENDLESSLY", "THE SHARPNESS OF FUNCTIONAL BEAUTY", "LET'S START RUNNING!"]
  const row = (outline: boolean) => (
    <>
      {[0, 1].map((k) => (
        <span key={k} className="flex flex-none items-center" aria-hidden={k === 1 || outline}>
          {words.map((w) => (
            <span key={w} className="flex items-center">
              <span className={cn("font-display px-6 text-[clamp(1.6rem,4vw,3.25rem)]", outline ? "text-outline-white" : "text-white")}>{w}</span>
              <svg viewBox="0 0 46 28" className="h-[0.9em] w-auto text-[clamp(1.6rem,4vw,3.25rem)]" aria-hidden="true">
                <path d="M0 28 24 0h14L14 28z" fill={outline ? "rgba(255,255,255,.5)" : "var(--ink)"} />
              </svg>
            </span>
          ))}
        </span>
      ))}
    </>
  )
  return (
    <div className="overflow-hidden bg-primary py-4 sm:py-5">
      <div className="marquee-track">{row(false)}</div>
      <div className="marquee-track mt-1" data-reverse="true" style={{ ["--speed" as string]: "40s" }}>
        {row(true)}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------- concept */
function CountUp({ to, decimals = 0, run }: { to: number; decimals?: number; run: boolean }) {
  const ref = React.useRef<HTMLSpanElement | null>(null)
  React.useEffect(() => {
    const el = ref.current
    if (!el || !run) return
    const fmt = (n: number) => (decimals ? n.toFixed(decimals) : String(Math.round(n)))
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = fmt(to)
      return
    }
    const o = { n: 0 }
    const tw = gsap.to(o, { n: to, duration: 1.4, ease: "power3.out", onUpdate: () => (el.textContent = fmt(o.n)) })
    return () => {
      tw.kill()
    }
  }, [run, to, decimals])
  return <span ref={ref}>{decimals ? (0).toFixed(decimals) : 0}</span>
}

export function Concept() {
  const [statRef, statIn] = useInView<HTMLDListElement>()
  return (
    <section id="concept" className="relative overflow-hidden bg-white py-24 lg:py-36">
      <Bars
        bars={[
          { l: "-14%", t: "10%", w: "34%", h: "10px", c: "var(--muted)" },
          { l: "-16%", t: "14%", w: "34%", h: "28px", c: "var(--muted)" },
        ]}
      />
      <div className="relative mx-auto max-w-[1440px] px-5 lg:px-10">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <Reveal>
              <p className="font-display text-[clamp(2.6rem,6.2vw,5.6rem)] text-primary">
                Comfort
                <br />
                to run
                <br />
                <span className="text-outline">endlessly.</span>
              </p>
            </Reveal>
            <SectionHeading className="mt-10" no="01" en="CONCEPT" jp="どこまでも走り続けられる快適さ。" />
            <Reveal delay={120}>
              <div className="mt-6 space-y-5 text-[15px] leading-[2.1] text-muted-foreground">
                <p>
                  家を出て、舗装路を数キロ。川沿いの砂利道を抜けて、そのまま里山へ。
                  <br className="hidden sm:block" />
                  走る人の道は、ロードとトレイルに分かれていません。
                </p>
                <p>
                  EDGE TR-1 は、その一本の道のためにつくりました。足すのではなく、削る。重さ、縫い目、余計な補強。
                  <strong className="font-bold text-ink">走りに要らないものを研ぎ落とした先に、最後の1kmまで変わらない履き心地</strong>
                  が残りました。
                </p>
              </div>
            </Reveal>
          </div>
          <div className="relative lg:col-span-7">
            <Reveal variant="wipe" className="skew-clip aspect-[16/10] bg-muted">
              <img src={img("trail.webp")} alt="朝の林道を EDGE TR-1 で走るランナーの足元" loading="lazy" className="size-full object-cover" />
            </Reveal>
            <Reveal delay={300} className="absolute -bottom-6 left-[4%] bg-ink px-5 py-3 text-white sm:left-[8%]">
              <p className="text-[10px] font-bold tracking-[0.3em] text-white/60">DOOR TO TRAIL</p>
              <p className="font-display mt-1 text-2xl">ROAD 50 : TRAIL 50</p>
            </Reveal>
            <span className="absolute -right-3 top-6 hidden h-24 w-3 bg-primary lg:block" aria-hidden="true" />
          </div>
        </div>

        <dl ref={statRef} className="mt-24 grid grid-cols-2 border-y border-border lg:mt-32 lg:grid-cols-4">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={cn("px-4 py-8 text-center lg:py-10", i % 2 === 1 && "border-l border-border", i >= 2 && "border-t border-border lg:border-t-0", i === 2 && "lg:border-l")}
            >
              <dt className="text-xs font-bold tracking-[0.2em] text-muted-foreground">{s.label}</dt>
              <dd className="mt-3">
                <span className="font-display text-[clamp(3rem,7vw,5.5rem)] tabular-nums text-ink">
                  <CountUp to={s.value} decimals={s.decimals} run={statIn} />
                </span>
                <span className="font-display ml-1 text-2xl normal-case text-primary">{s.unit}</span>
                <span className="mt-2 block text-[11px] text-muted-foreground">{s.sub}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

/* --------------------------------------------------------------- scenes */
export function Scenes({ onSelectColour }: { onSelectColour: (i: number) => void }) {
  const [active, setActive] = React.useState(0)
  return (
    <section id="scene" className="relative overflow-hidden bg-muted py-24 lg:py-36">
      <Bars
        bars={[
          { r: "-9%", t: "4%", w: "26%", h: "12px", c: "var(--primary)" },
          { r: "-12%", t: "8%", w: "26%", h: "24px", c: "color-mix(in oklab, var(--steel) 45%, transparent)" },
        ]}
      />
      <div className="relative mx-auto max-w-[1440px] px-5 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <SectionHeading
            className="lg:col-span-7"
            no="02"
            en="SCENE"
            jp="このシューズで、どこへ行く？"
            lead="山の稜線へ。友達と街のカフェへ。夕焼けの河川敷へ。行き先を決めるのは、靴ではなくあなたです。EDGE TR-1 は、どの場面にもそのまま履いて出かけられます。"
          />
          <Reveal className="lg:col-span-5 lg:text-right" delay={120}>
            <p className="font-display text-[clamp(2.4rem,5.2vw,4.8rem)] text-primary">
              Where to
              <br />
              <span className="text-outline">next?</span>
            </p>
          </Reveal>
        </div>

        {/* stacked cards on small screens, an expanding row from lg up */}
        <Reveal className="mt-14 flex flex-col gap-5 lg:h-[640px] lg:flex-row lg:gap-3" delay={100}>
          {scenes.map((sc, i) => {
            const on = i === active
            const v = variants[sc.colour]
            const c = colourInfo[sc.colour]
            return (
              <article
                key={sc.id}
                data-active={on}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className={cn(
                  "group/scene relative isolate flex flex-col overflow-hidden bg-ink text-white lg:justify-end",
                  "lg:transition-[flex-grow] lg:duration-700 lg:ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:lg:transition-none",
                  on ? "lg:flex-[3.4_1_0%]" : "lg:flex-[1_1_0%]",
                )}
              >
                <img
                  src={sc.src}
                  alt={sc.alt}
                  loading="lazy"
                  style={{ objectPosition: sc.focus }}
                  className={cn(
                    "aspect-[4/3] w-full object-cover transition-[transform,filter] duration-[1200ms] ease-out motion-reduce:transition-none lg:absolute lg:inset-0 lg:-z-10 lg:aspect-auto lg:size-full",
                    on ? "lg:scale-100" : "lg:scale-110 lg:brightness-[.72] lg:saturate-[.85]",
                  )}
                />
                <span className="absolute inset-0 -z-10 hidden bg-gradient-to-t from-black/90 via-black/35 to-black/10 lg:block" aria-hidden="true" />

                {/* collapsed label (lg only): number and title set vertically */}
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-expanded={on}
                  aria-controls={`scene-${sc.id}`}
                  tabIndex={on ? -1 : 0}
                  className={cn(
                    "absolute inset-0 hidden flex-col items-center justify-end gap-5 pb-8 transition-opacity duration-300 lg:flex",
                    on ? "pointer-events-none opacity-0" : "opacity-100",
                  )}
                >
                  <span className="font-head text-lg tracking-[0.2em] [writing-mode:vertical-rl]">{sc.title}</span>
                  <span className="font-display text-4xl text-white/90">{sc.no}</span>
                  <span className="sr-only">を開く</span>
                </button>

                <span className="font-display absolute left-4 top-3 text-[4.5rem] leading-none text-white/85 [text-shadow:0_2px_18px_rgba(0,0,0,.45)] sm:left-6 lg:hidden" aria-hidden="true">
                  {sc.no}
                </span>

                <div
                  id={`scene-${sc.id}`}
                  className={cn(
                    "relative p-6 sm:p-8 lg:w-[min(46rem,60vw)] lg:p-10 lg:transition-[opacity,transform] lg:duration-500 motion-reduce:lg:transition-none",
                    on ? "lg:translate-y-0 lg:opacity-100 lg:delay-200" : "lg:pointer-events-none lg:translate-y-4 lg:opacity-0",
                  )}
                >
                  <p className="flex items-center gap-3 text-xs font-bold tracking-[0.28em] text-white/85">
                    <span className="font-display hidden text-2xl tracking-[0.06em] text-white lg:inline">{sc.no}</span>
                    <span className="hidden h-px w-8 bg-white/60 lg:inline-block" />
                    <span className="font-display text-base tracking-[0.12em]">{sc.en}</span>
                  </p>
                  <h3 className="font-head mt-3 text-[clamp(1.7rem,3.2vw,2.75rem)]">{sc.title}</h3>
                  <p className="mt-2 text-[15px] font-bold text-white/90">{sc.lead}</p>
                  <p className="mt-4 max-w-[34em] text-sm leading-[2] text-white/80">{sc.body}</p>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {sc.tags.map((t) => (
                      <li key={t} className="flex items-center gap-1.5 border border-white/35 bg-black/25 px-3 py-1.5 text-xs backdrop-blur-sm">
                        <Check className="size-3.5 text-primary" strokeWidth={3.5} />
                        {t}
                      </li>
                    ))}
                  </ul>
                  <a
                    href="#top"
                    onClick={() => onSelectColour(sc.colour)}
                    tabIndex={on ? 0 : undefined}
                    className="group/link mt-6 inline-flex h-12 items-center gap-3 bg-white pl-4 pr-5 text-xs font-bold tracking-[0.08em] text-ink transition-colors hover:bg-primary hover:text-white"
                  >
                    <span className="size-4 rounded-full ring-1 ring-black/25" style={{ background: v.swatch }} />
                    着用カラー：{c.name}（{c.jp}）を見る
                    <ArrowRight className="size-4 transition-transform group-hover/link:translate-x-1" />
                  </a>
                </div>
              </article>
            )
          })}
        </Reveal>

        <Reveal className="mt-12 flex flex-col items-start gap-4 border-l-4 border-primary bg-white p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8" delay={150}>
          <div>
            <p className="font-head text-xl sm:text-2xl">ひとつの靴で、三つの週末。</p>
            <p className="mt-2 text-sm leading-[1.9] text-muted-foreground">
              トレイルで信頼できるグリップと、街になじむ細身のかたち。履き替えのいらない一足だから、予定を決めるのは出かける朝で間に合います。
            </p>
          </div>
          <a href="#technology" className="inline-flex flex-none items-center gap-2 text-sm font-bold text-primary underline-offset-4 hover:underline">
            その理由（テクノロジー）を見る
            <ArrowRight className="size-4" />
          </a>
        </Reveal>
      </div>
    </section>
  )
}

/* ----------------------------------------------------------- technology */
export function Technology() {
  const [active, setActive] = React.useState(0)
  const t = techs[active]
  const panelRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    const el = panelRef.current
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    gsap.fromTo(el.children, { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.06, ease: "power3.out" })
  }, [active])

  return (
    <section id="technology" className="relative overflow-hidden bg-ink py-24 text-white lg:py-36">
      <Bars
        bars={[
          { r: "-8%", t: "3%", w: "30%", h: "12px", c: "var(--primary)" },
          { r: "-12%", t: "7%", w: "30%", h: "30px", c: "rgba(255,255,255,.07)" },
          { l: "-10%", b: "4%", w: "26%", h: "16px", c: "rgba(255,255,255,.07)" },
        ]}
      />
      <div className="relative mx-auto max-w-[1440px] px-5 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <SectionHeading
            className="lg:col-span-6"
            tone="dark"
            no="03"
            en="TECHNOLOGY"
            jp="研ぎ澄まされた、その機能美。"
            lead="飾りの線は、一本もありません。アッパーを走るジグザグも、ソールの波形も、赤いヒールも。EDGE TR-1 のかたちは、すべて機能から決まっています。"
          />
          <Reveal className="lg:col-span-6 lg:text-right" delay={120}>
            <p className="font-display glow-white text-[clamp(2.2rem,5vw,4.6rem)]">
              The sharpness
              <br />
              of functional beauty.
            </p>
          </Reveal>
        </div>

        {/* interactive anatomy */}
        <div className="mt-16 grid gap-10 lg:grid-cols-12 lg:gap-6">
          <Reveal className="relative lg:col-span-8">
            <div className="relative mx-auto aspect-[16/9] w-full max-w-[980px]">
              <span className="absolute inset-x-[12%] bottom-[6%] h-[10%] rounded-[50%] bg-black/60 blur-2xl" aria-hidden="true" />
              <span
                className="absolute inset-0"
                style={{ background: "radial-gradient(46% 54% at 50% 56%, color-mix(in oklab, var(--primary) 34%, transparent), transparent 72%)" }}
                aria-hidden="true"
              />
              <img src={img("crimson-side.webp")} alt="EDGE TR-1 CRIMSON の側面。5つのテクノロジーの位置を示す" className="relative size-full object-contain" loading="lazy" />
              {techs.map((x, i) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => setActive(i)}
                  aria-pressed={i === active}
                  aria-label={`${x.no} ${x.name}`}
                  className={cn(
                    "absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full font-display text-sm transition-[background,color,transform] duration-300 sm:size-11 sm:text-base",
                    i === active ? "hotspot scale-110 bg-primary text-white" : "bg-white text-ink hover:bg-primary hover:text-white",
                  )}
                  style={{ left: `${x.at[0]}%`, top: `${x.at[1]}%` }}
                >
                  <span className="relative">{x.no}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-center text-[11px] tracking-[0.2em] text-white/45">番号をタップすると解説が切り替わります</p>
          </Reveal>

          <div className="lg:col-span-4">
            <div role="tablist" aria-label="テクノロジー" className="flex gap-1 overflow-x-auto pb-1">
              {techs.map((x, i) => (
                <button
                  key={x.id}
                  type="button"
                  role="tab"
                  id={`tech-tab-${x.id}`}
                  aria-selected={i === active}
                  aria-controls="tech-panel"
                  onClick={() => setActive(i)}
                  className={cn(
                    "font-display h-10 flex-1 border-b-2 px-2 text-lg transition-colors",
                    i === active ? "border-primary text-white" : "border-white/15 text-white/40 hover:text-white",
                  )}
                >
                  {x.no}
                </button>
              ))}
            </div>
            <div ref={panelRef} id="tech-panel" role="tabpanel" aria-labelledby={`tech-tab-${t.id}`} className="mt-8 min-h-[25rem]">
              <p className="font-display text-[clamp(2.4rem,4vw,3.4rem)] text-primary">{t.name}</p>
              <h3 className="font-head mt-4 text-xl leading-snug">{t.jp}</h3>
              <p className="mt-5 text-sm leading-[2.05] text-white/75">{t.body}</p>
              <ul className="mt-6 space-y-2.5 border-t border-white/15 pt-6">
                {t.facts.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-sm">
                    <Check className="mt-1 size-4 flex-none text-primary" strokeWidth={3} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* close-ups */}
        <div className="mt-20 grid gap-5 md:grid-cols-2">
          {[
            { src: "mesh.webp", alt: "赤い二層エアメッシュとシルバーのケージラインの接写", no: "01 + 02", name: "KIRE CAGE × AIRWEAVE MESH", text: "線で締め、面で逃がす。締めるほど足に沿い、走るほど風が抜ける組み合わせです。" },
            { src: "outsole.webp", alt: "赤い多方向ラグが並ぶアウトソール", no: "04", name: "FANG GRIP OUTSOLE", text: "38本のラグは、前後で刃の向きが逆。中足部の窓から、突き上げを防ぐロックプレートがのぞきます。" },
          ].map((c, i) => (
            <Reveal key={c.src} delay={i * 120} className="group relative overflow-hidden bg-black">
              <div className="aspect-[4/3] overflow-hidden">
                <img src={img(c.src)} alt={c.alt} loading="lazy" className="size-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105" />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/75 to-transparent p-6 pt-20 sm:p-8 sm:pt-24">
                <p className="font-display text-sm tracking-[0.2em] text-primary">{c.no}</p>
                <p className="font-display mt-1 text-2xl sm:text-3xl">{c.name}</p>
                <p className="mt-3 max-w-md text-sm leading-[1.9] text-white/80">{c.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

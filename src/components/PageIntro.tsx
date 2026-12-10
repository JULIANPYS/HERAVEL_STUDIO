export default function PageIntro({ title, lead }: { title: string; lead?: string }) {
  return (
    <section className="paper px-[max(5vw,16px)] pb-[clamp(40px,5vw,64px)] pt-[clamp(130px,14vw,170px)] text-center">
      <img src={`${import.meta.env.BASE_URL}brand/heravel-simbolo.webp`} alt="" aria-hidden className="reveal mx-auto h-14 w-auto" />
      <h1 className="reveal mx-auto mt-5 max-w-[20ch] text-[clamp(40px,5vw,64px)] [transition-delay:100ms]">{title}</h1>
      {lead && <p className="reveal mx-auto mt-5 max-w-[56ch] text-[17px] text-carbon/70 [transition-delay:200ms]">{lead}</p>}
      <div className="rule mx-auto mt-10 w-40" aria-hidden><i /></div>
    </section>
  )
}

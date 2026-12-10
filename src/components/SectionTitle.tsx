export default function SectionTitle({ title, lead, light = false }: { title: string; lead?: string; light?: boolean }) {
  return (
    <div className="reveal mx-auto max-w-[680px] text-center">
      <div className="rule mx-auto mb-6 w-28" aria-hidden><i /></div>
      <h2 className={`text-[clamp(32px,4.2vw,50px)] ${light ? 'text-ivory' : 'text-carbon'}`}>{title}</h2>
      {lead && <p className={`mt-4 text-[16.5px] ${light ? 'text-ivory/80' : 'text-carbon/70'}`}>{lead}</p>}
    </div>
  )
}

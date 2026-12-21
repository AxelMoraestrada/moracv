type Props = { id?: string; className?: string; children: React.ReactNode; labelledBy?: string };

export function SectionContainer({ id, className = '', children, labelledBy }: Props) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={`px-5 py-20 sm:px-8 ${className}`}>
      <div className="mx-auto max-w-6xl">{children}</div>
    </section>
  );
}

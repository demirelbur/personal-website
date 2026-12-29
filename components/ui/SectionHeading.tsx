interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  as?: "h1" | "h2";
}

export function SectionHeading({ title, subtitle, as: Heading = "h2" }: SectionHeadingProps) {
  return (
    <div className="mb-6 md:mb-8">
      <Heading className="text-2xl md:text-[40px] md:leading-[48px] font-semibold tracking-tight text-text-primary">
        {title}
      </Heading>
      {subtitle && (
        <p className="mt-2 text-sm text-text-secondary">{subtitle}</p>
      )}
    </div>
  );
}

import { Quote } from 'lucide-react';

const TESTIMONIALS = [
  {
    quote:
      'We ditched paper coffee cards in one afternoon. Regulars love watching the 10th-visit gift tile turn green, and our Google reviews doubled in six weeks.',
    name: 'Nadia Kapoor',
    role: 'Owner, Tea Post (Sample)',
  },
  {
    quote:
      'Our stylists used to hunt for rubber stamps behind the register. Now we tap once on a tablet and the client sees their stamp pop up immediately.',
    name: 'Devon Alvarez',
    role: 'Founder, Studio Luma Salon (Sample)',
  },
  {
    quote:
      'Having the lunch menu right next to the stamp card keeps customers browsing pastries while they wait in line. Zero app-store friction.',
    name: 'Tariq Hassan',
    role: 'Co-owner, Hearth & Crumb Bakery (Sample)',
  },
];

export function Testimonials() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            Sample Owner Stories
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-4xl">
            Loved by independent cafés, salons &amp; bakeries
          </h2>
          <p className="mt-2 text-xs text-muted">
            Fictional sample testimonials illustrating how local businesses use Repeatly.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <figure
              key={t.name}
              className="flex flex-col justify-between rounded-3xl border border-line bg-card p-6 shadow-sm"
            >
              <div>
                <Quote className="h-6 w-6 text-accent/50" />
                <blockquote className="mt-3 text-sm leading-relaxed text-ink/90">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
              </div>
              <figcaption className="mt-5 border-t border-line pt-4">
                <p className="font-display text-sm font-bold text-ink">{t.name}</p>
                <p className="text-xs text-muted">{t.role}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

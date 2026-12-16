import type { Dictionary } from '@/i18n/dictionary'

import { SparkleIcon } from './Sparkles'

/**
 * "How ordering works" (U7): the three steps from a piece to a delivery, so a first-time
 * visitor knows ordering happens in an Instagram message and that the link is copied for
 * them. Three columns on larger screens, a compact numbered list on phones.
 */
export function HowToOrder({ dict }: { dict: Dictionary }) {
  const steps = [
    { title: dict.home.howTo1Title, text: dict.home.howTo1Text },
    { title: dict.home.howTo2Title, text: dict.home.howTo2Text },
    { title: dict.home.howTo3Title, text: dict.home.howTo3Text },
  ]
  return (
    <section aria-labelledby="home-how-to">
      <h2 id="home-how-to" className="section-title flex items-center gap-2">
        <SparkleIcon className="h-5 w-5 text-accent-muted" />
        {dict.home.howToHeading}
      </h2>
      <ol className="mt-4 grid gap-3 sm:mt-5 sm:grid-cols-3 sm:gap-4" role="list">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="card card-hover how-step-card flex gap-3.5 p-4 sm:flex-col sm:gap-3 sm:p-5"
          >
            <span
              aria-hidden="true"
              className="how-step-badge flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-on-primary"
            >
              {index + 1}
            </span>
            <div>
              <h3 className="font-semibold text-heading">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

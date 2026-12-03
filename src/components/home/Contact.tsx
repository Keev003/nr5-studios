import { ArrowRight, Mail } from 'lucide-react'
import { Card, FacebookIcon, InstagramIcon, Section } from '@/components/ui'
import { useI18n } from '@/i18n/useI18n'
import { studio } from '@/lib/config'

/** Contact is by email only; the address lives in the footer, emails and calendar invitations. */
export function Contact() {
  const { t } = useI18n()
  return (
    <Section id="kontakt" tone="paper" eyebrow={t.home.contactEyebrow} title={t.home.contactTitle} intro={t.home.contactIntro}>
      <Card className="flex max-w-xl flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="min-w-0">
          <Mail className="size-6 text-olive" aria-hidden />
          <h3 className="mt-4 font-sans text-lg font-semibold">{t.home.emailPhone}</h3>
          <a
            href={`mailto:${studio.email}`}
            className="group mt-1 inline-flex items-center gap-2 break-all text-lg text-ink underline-offset-4 hover:text-olive hover:underline"
          >
            {studio.email}
            <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </a>
        </div>
        {(studio.social.instagram || studio.social.facebook) && (
          <div className="flex gap-2">
            {studio.social.instagram && (
              <a href={studio.social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="flex size-11 items-center justify-center rounded-full border border-line hover:border-olive hover:text-olive">
                <InstagramIcon className="size-5" aria-hidden />
              </a>
            )}
            {studio.social.facebook && (
              <a href={studio.social.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" className="flex size-11 items-center justify-center rounded-full border border-line hover:border-olive hover:text-olive">
                <FacebookIcon className="size-5" aria-hidden />
              </a>
            )}
          </div>
        )}
      </Card>
    </Section>
  )
}

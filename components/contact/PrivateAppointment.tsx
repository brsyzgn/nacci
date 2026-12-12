import type { Dictionary } from "@/content/en";
import type { Locale } from "@/lib/i18n";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { MaskImage, Reveal, RevealText } from "@/components/ui/Reveal";
import { AppointmentForm } from "./AppointmentForm";

/** The functional heart of the page: atmosphere on the left, the request on the right. */
export function PrivateAppointment({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { appointment } = dict.contact;
  return (
    <section
      id="appointment"
      data-tone="dark"
      aria-labelledby="appointment-title"
      className="bg-night py-[clamp(5rem,11vw,10rem)] text-pearl"
    >
      <div className="shell grid gap-12 lg:grid-cols-12 lg:gap-x-8">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
            <MaskImage from="bottom" scaleFrom={1.06} className="group aspect-[5/4] w-full bg-night-soft sm:aspect-[16/9] lg:aspect-[4/5]">
              <ImageSlot
                slot="contact.atelier"
                locale={locale}
                sizes="(min-width:1024px) 40vw, 92vw"
                imageClassName="transition-transform duration-[1600ms] ease-luxe group-hover:scale-[1.025]"
              />
              <span aria-hidden="true" className="pointer-events-none absolute inset-3 border border-champagne-soft/25 md:inset-4" />
            </MaskImage>
          </div>
        </div>

        <div className="lg:col-span-6 lg:col-start-7">
          <AppointmentForm locale={locale} dict={dict}>
            <Eyebrow className="mb-8 text-champagne-soft">{appointment.eyebrow}</Eyebrow>
            <RevealText
              as="h2"
              id="appointment-title"
              text={appointment.title}
              className="font-serif text-[clamp(2.1rem,3.8vw,3.5rem)] font-light leading-[1.06] tracking-[-0.016em] text-balance"
            />
            <Reveal delay={0.25} className="mt-6 max-w-md">
              <p className="lead text-pearl/75">{appointment.lead}</p>
            </Reveal>
          </AppointmentForm>
        </div>
      </div>
    </section>
  );
}

import { useNav } from '@/nav';

function InfoPage({ title, children }: { title: string; children: React.ReactNode }) {
  const { navigate } = useNav();
  return (
    <article className="space-y-6">
      <h1 className="text-h1 text-navy">{title}</h1>
      <div className="space-y-5 text-body text-navy">{children}</div>
      <button
        onClick={() => navigate('/')}
        className="min-h-[56px] rounded-lg bg-copper px-8 text-label font-bold text-white hover:bg-copperdark"
      >
        Check medicines
      </button>
    </article>
  );
}

export function HowItWorksPage() {
  return (
    <InfoPage title="How it works">
      <p>
        This tool is a screening aid for families of older adults. It looks at a list of medicines and
        highlights things that are worth asking a doctor or pharmacist about. It never tells you to stop or
        change a medicine.
      </p>
      <section>
        <h2 className="text-h2 text-navy">Step 1. List the medicines</h2>
        <p>
          Type each medicine one at a time, or paste several names separated by commas. You can also tick
          health conditions, which lets us run a few extra checks.
        </p>
      </section>
      <section>
        <h2 className="text-h2 text-navy">Step 2. Confirm each medicine</h2>
        <p>
          We match each name to its active ingredients. If a name is not certain, we show you our best guess
          and ask if it is right.
        </p>
      </section>
      <section>
        <h2 className="text-h2 text-navy">Step 3. Answer a few questions</h2>
        <p>
          Some checks only apply in certain situations, so we ask a few yes or no questions. If you are not
          sure, choose Not sure and we will list that check as not done.
        </p>
      </section>
      <section>
        <h2 className="text-h2 text-navy">Step 4. Read the report</h2>
        <p>
          The report shows every flag in plain words: what we noticed, why it was flagged, a question to ask
          your doctor, and the exact published source behind the flag. You can print the report or share it on
          WhatsApp.
        </p>
      </section>
    </InfoPage>
  );
}

export function SourcesPage() {
  return (
    <InfoPage title="Sources">
      <p>
        Every flag in the report names the rule behind it and where that rule comes from. The main reference
        is:
      </p>
      <p>
        <a
          href="https://link.springer.com/doi/10.1007/s41999-023-00777-y"
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold underline decoration-2 underline-offset-4 hover:text-copper"
        >
          O&#39;Mahony D, et al. STOPP/START criteria for potentially inappropriate prescribing in older
          people: version 3. European Geriatric Medicine, 2023;14(4):625-632.
        </a>
      </p>
      <p>
        STOPP rules list medicines that are potentially inappropriate for older adults. START rules list
        medicines that are often missed but should be considered. Each rule belongs to a section of the paper,
        such as the heart, the stomach, or the brain, and the report shows that section for every flag.
      </p>
      <p>
        Some checks, such as the duplicate-ingredient check, are our own and are marked as written by the
        project team rather than taken from a published criterion.
      </p>
      <p className="border-l-4 border-copper pl-4 font-bold">
        Prototype: rules are pending pharmacist review. Always talk to your doctor or pharmacist.
      </p>
    </InfoPage>
  );
}

export function AboutPage() {
  return (
    <InfoPage title="About">
      <p>
        The Medication Safety Checker was built for the SciX India Hackathon. It is for families of older
        adults who want a plain-language second look at a medicine list before the next doctor visit.
      </p>
      <p>
        Older people often take several medicines. Some combinations deserve a closer look, and some medicines
        need reviewing as the body changes with age. This tool applies published criteria used by doctors and
        pharmacists, then explains the result in everyday words with the exact source for every flag.
      </p>
      <p>
        The tool is a prototype. The rules behind its flags have not yet been reviewed by a pharmacist or
        doctor. It never tells you to stop a medicine, and it stores nothing about you.
      </p>
    </InfoPage>
  );
}

export function PrivacyPage() {
  return (
    <InfoPage title="Privacy">
      <p>
        Nothing is stored. The medicines you type, your answers, and your report exist only on this screen
        while you use the tool. Nothing is saved to a database, and nothing is sent to advertising or tracking
        services.
      </p>
      <p>
        When you close or refresh the page, everything you entered is gone. Printing or sharing the report is
        done entirely on your device.
      </p>
      <p>
        Because nothing is stored, we cannot recover a report after you leave the page. If you want to keep
        one, print it or save it as a PDF.
      </p>
    </InfoPage>
  );
}

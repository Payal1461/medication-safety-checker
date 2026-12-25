const pill = 'float absolute rounded-full border border-cardborder bg-white px-5 py-3 font-bold shadow-lg shadow-navy/10';

export function Hero() {
  return (
    <section className="no-print mb-16 grid items-center gap-10 py-8 md:grid-cols-2">
      <div>
        <h1 className="font-heading text-5xl leading-tight md:text-6xl">
          Check your parents’ medicines together.
        </h1>
        <p className="mt-5 text-body text-secondary">
          Type the names. Get plain questions to ask the doctor, with the source for each one.
        </p>
        <a href="#age-input" className="mt-7 inline-block rounded-full bg-navy px-8 py-4 text-label font-bold text-white shadow-xl shadow-navy/20 hover:bg-navydark">
          Start checking
        </a>
      </div>
      <figure>
        <div className="relative h-64" aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <path className="flow" d="M22 20 C22 55 50 45 50 76 M78 30 C78 60 50 50 50 76" fill="none" stroke="#B5471A" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className={`${pill} left-0 top-4`}>Dolo 650</span>
          <span className={`${pill} right-0 top-12`} style={{ animationDelay: '-2s' }}>Combiflam</span>
          <span className={`${pill} inset-x-8 bottom-4 text-center text-copper`}>Paracetamol, twice</span>
        </div>
        <figcaption className="text-center text-tiny text-secondary">
          Example: two different names can hide the same ingredient.
        </figcaption>
      </figure>
    </section>
  );
}

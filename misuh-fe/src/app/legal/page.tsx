const TERMS = ["Who can use MISUH!", "What you can post", "What is not allowed", "Reports and removal", "Your account"];
const PRIVACY = ["What we collect", "What other people can see", "How long we keep data", "Who processes data for us", "Your rights"];

function Column({ id, title, sections }: { id: string; title: string; sections: string[] }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="hairline scroll-mt-20 overflow-hidden rounded-[4px]">
      <div className="hairline-b p-3">
        <h2 id={`${id}-h`} className="font-semibold">
          {title}
        </h2>
        <p className="text-ink-muted">2026</p>
      </div>
      {sections.map((h, i) => (
        <div key={h} className={`flex flex-col gap-2 p-3 ${i ? "hairline-t" : ""}`}>
          <h3 className="font-semibold">{h}</h3>
          <p className="text-ink-muted">[Placeholder] Final text will come from legal review before launch.</p>
        </div>
      ))}
    </section>
  );
}

export default function Legal() {
  return (
    <>
      <h1 className="sr-only">Legal</h1>
      <div className="grid gap-5 xl:grid-cols-2">
        <Column id="terms" title="Terms and conditions" sections={TERMS} />
        <Column id="privacy" title="Privacy policy" sections={PRIVACY} />
      </div>
    </>
  );
}

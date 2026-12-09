import Link from "next/link";
import { Hero } from "@/components/Hero";
import { IntroLift } from "@/components/Intro";
import { Story } from "@/components/Story";
import { Footer, Header } from "@/components/Shell";

/** Landing page: intro (balloons lift the app into view), hero, how it works, call to action. */
export default function Home() {
  return (
    <IntroLift>
      <Header />
      <main id="main">
        <Hero />
        <Story />
        <section className="container cta-band" aria-labelledby="cta-title">
          <h2 id="cta-title">
            Ready in about <em>ten seconds.</em>
          </h2>
          <Link href="/plan" className="btn btn-primary">
            Plan an event →
          </Link>
        </section>
      </main>
      <Footer />
    </IntroLift>
  );
}

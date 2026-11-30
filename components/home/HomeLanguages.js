import Link from 'next/link';
import { Button } from '@/components/ui/button';

// Native scripts tell the multilingual story at a glance.
const LANGUAGES = ['English', 'हिन्दी', 'मराठी', 'தமிழ்', 'বাংলা', 'తెలుగు', 'ગુજરાતી', 'ಕನ್ನಡ', 'മലയാളം', 'ਪੰਜਾਬੀ'];

export default function HomeLanguages() {
  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 text-center">
        <h2 className="font-display text-2xl tracking-tight text-foreground sm:text-3xl">India runs on voice — in every language</h2>
        <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
          When a voice service is connected, patients hear their instructions in the Indian language they speak at home.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {LANGUAGES.map((name) => (
            <span key={name} className="font-deva rounded-full border bg-background px-4 py-1.5 text-sm text-foreground">
              {name}
            </span>
          ))}
        </div>
        <div className="mt-10">
          <Button asChild size="lg">
            <Link href="/login">Get started</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

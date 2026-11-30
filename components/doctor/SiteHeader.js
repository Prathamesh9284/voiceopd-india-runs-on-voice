'use client';

import { BellRing, LayoutDashboard, Menu, Mic, Users } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Suspense } from 'react';
import PatientSearch from '@/components/doctor/PatientSearch';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { api } from '@/lib/client/api';
import { t } from '@/lib/i18n';

const LINKS = [
  { href: '/dashboard', label: 'nav.dashboard', icon: LayoutDashboard },
  { href: '/patients', label: 'nav.patients', icon: Users },
  { href: '/alerts', label: 'nav.alerts', icon: BellRing },
];

const initials = (name) =>
  name
    .replace(/^Dr\.?\s*/i, '')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export default function SiteHeader({ doctor }) {
  const pathname = usePathname();
  const router = useRouter();
  const isActive = (href) => pathname === href || pathname.startsWith(`${href}/`);

  async function signOut() {
    await api('/api/auth/login', { method: 'DELETE' });
    router.push('/login');
    router.refresh();
  }

  const navLink = ({ href, label, icon: Icon }) => (
    <Button key={href} asChild variant={isActive(href) ? 'secondary' : 'ghost'} className="justify-start">
      <Link href={href}>
        <Icon />
        {t('en', label)}
      </Link>
    </Button>
  );

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Mic className="size-4" />
          </span>
          VoiceOPD
        </Link>

        <nav className="hidden items-center gap-1 md:flex">{LINKS.map(navLink)}</nav>

        <div className="ml-auto flex items-center gap-2">
          {/* Reads ?q= from the URL, which needs a Suspense boundary in the shared layout. */}
          <Suspense fallback={null}>
            <PatientSearch />
          </Suspense>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full" aria-label={doctor.name}>
                <Avatar className="size-8">
                  <AvatarFallback>{initials(doctor.name)}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <p className="font-medium">{doctor.name}</p>
                <p className="text-xs font-normal text-muted-foreground">{doctor.email}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={signOut}>{t('en', 'nav.logout')}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label={t('en', 'nav.menu')}>
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-64">
              <SheetHeader>
                <SheetTitle>VoiceOPD</SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-1 px-4">
                {LINKS.map((link) => (
                  <SheetClose asChild key={link.href}>
                    {navLink(link)}
                  </SheetClose>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

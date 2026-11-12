"use client";

import { Show, UserButton } from "@clerk/nextjs";
import * as Popover from "@radix-ui/react-popover";
import { MenuIcon, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";

// Single source of truth for desktop and mobile. Only list routes that exist.
const navLinks = [
  { label: "Pricing", href: "/pricing" },
  { label: "Manifesto", href: "/manifesto" },
];

const REPO_URL = "https://l.devwtf.in/gitty";

function StarButton({ className }: { className?: string }) {
  return (
    <Button variant="outline" asChild className={className}>
      <Link
        href={REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Star Gitty"
      >
        <Star aria-hidden="true" />
        23405
      </Link>
    </Button>
  );
}

export default function SiteNavbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-stone-50/80 px-5 py-1 backdrop-blur-lg">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4">
        {/* Left: Logo */}
        <Link href="/" className="flex items-center space-x-2 select-none">
          <Image
            src="/assets/gitty-logo.png"
            alt=""
            className="rounded object-cover object-center"
            width={64}
            height={60}
            priority
          />
          <span className="font-display text-2xl font-medium italic">
            Gitty
          </span>
        </Link>

        {/* Center: Nav links (desktop) */}
        <NavigationMenu
          aria-label="Main"
          className="hidden flex-1 justify-center md:flex"
        >
          <NavigationMenuList>
            {navLinks.map((link) => (
              <NavigationMenuItem key={link.href}>
                <NavigationMenuLink
                  asChild
                  className={navigationMenuTriggerStyle()}
                >
                  <Link href={link.href}>{link.label}</Link>
                </NavigationMenuLink>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>

        {/* Right: Actions (desktop) */}
        <div className="hidden items-center gap-2 md:flex">
          <StarButton />
          <Show when="signed-out">
            <Button asChild>
              <Link href="/auth">Get Started</Link>
            </Button>
          </Show>
          <Show when="signed-in">
            <Button asChild>
              <Link href="/app">Dashboard</Link>
            </Button>
            <UserButton />
          </Show>
        </div>

        {/* Mobile: Menu button + popover */}
        <div className="flex items-center gap-2 md:hidden">
          <Show when="signed-in">
            <UserButton />
          </Show>
          <Popover.Root>
            <Popover.Trigger asChild>
              <Button
                variant="outline"
                size="icon"
                aria-label="Open navigation menu"
              >
                <MenuIcon className="size-5" aria-hidden="true" />
              </Button>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                sideOffset={8}
                align="end"
                className="z-50 mt-1.5 w-56 rounded-lg border bg-popover p-2 shadow-lg outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
              >
                <nav aria-label="Main" className="flex flex-col gap-1">
                  {navLinks.map((link) => (
                    <Popover.Close asChild key={link.href}>
                      <Button
                        variant="ghost"
                        asChild
                        className="w-full justify-start shadow-none"
                      >
                        <Link href={link.href}>{link.label}</Link>
                      </Button>
                    </Popover.Close>
                  ))}
                </nav>
                <div className="mt-2 flex flex-col gap-2 border-t pt-2">
                  <StarButton />
                  <Show when="signed-out">
                    <Popover.Close asChild>
                      <Button asChild className="w-full">
                        <Link href="/auth">Get Started</Link>
                      </Button>
                    </Popover.Close>
                  </Show>
                  <Show when="signed-in">
                    <Popover.Close asChild>
                      <Button asChild className="w-full">
                        <Link href="/app">Dashboard</Link>
                      </Button>
                    </Popover.Close>
                  </Show>
                </div>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </div>
      </div>
    </header>
  );
}

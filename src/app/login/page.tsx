"use client";

import Image from "next/image";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function LoginPage() {
  return (
    <div className="flex h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm border-t-4 border-t-sidebar-primary">
        <CardContent className="flex flex-col items-center gap-6 py-6">
          {/* The white version is for dark mode */}
          <Image
            src="/odyssey-logo.svg"
            alt="Odyssey Xtreem"
            width={240}
            height={133}
            loading="eager"
            className="dark:hidden"
          />
          <Image
            src="/odyssey-logo-white.svg"
            alt="Odyssey Xtreem"
            width={240}
            height={133}
            loading="eager"
            className="hidden dark:block"
          />
          <p className="text-muted-foreground">
            Sign in to view and manage your loggers.
          </p>
          <Button
            size="lg"
            className="w-full"
            onClick={() =>
              signIn("cognito", { callbackUrl: "/dashboard" })
            }
          >
            Sign in
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

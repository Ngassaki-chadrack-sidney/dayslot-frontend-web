import { Suspense } from "react";

import { SignUpForm } from "@/components/sign-up-form";

function safeNext(value: string | string[] | undefined) {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate || !candidate.startsWith("/") || candidate.startsWith("//")) {
    return "/protected";
  }
  return candidate;
}

async function SignUpContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  return <SignUpForm next={safeNext(next)} />;
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<SignUpForm />}>
      <SignUpContent searchParams={searchParams} />
    </Suspense>
  );
}

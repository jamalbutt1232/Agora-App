"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ErrorState } from "@/components/common/state-messages";
import {
  LOGIN_FAILED_TITLE,
} from "@/lib/constants/auth-messages";
import { ApiError } from "@/lib/api/client";
import {
  adminLoginSchema,
  politicianLoginSchema,
  type AdminLoginFormValues,
  type PoliticianLoginFormValues,
} from "@/lib/validations/politician-signup";

type LoginValues = AdminLoginFormValues | PoliticianLoginFormValues;

type Props = {
  variant: "admin" | "politician";
  onSubmit: (values: LoginValues) => Promise<void>;
  redirectTo: string;
  submitLabel?: string;
};

export function LoginForm({
  variant,
  onSubmit,
  redirectTo,
  submitLabel = "Sign in",
}: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const schema =
    variant === "admin" ? adminLoginSchema : politicianLoginSchema;

  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  async function handleLogin(values: LoginValues) {
    setError(null);
    try {
      await onSubmit(values);
      router.push(redirectTo);
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
      } else {
        setError("Login failed");
      }
    }
  }

  const { register, handleSubmit, formState } = form;

  return (
    <Card>
      <form onSubmit={handleSubmit(handleLogin)}>
        <CardContent className="space-y-4 pt-6">
          {error ? (
            <ErrorState title={LOGIN_FAILED_TITLE} message={error} />
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...register("email")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" {...register("password")} />
          </div>
        </CardContent>
        <CardFooter>
          <Button
            type="submit"
            className="w-full"
            disabled={formState.isSubmitting}
          >
            {formState.isSubmitting ? "Signing in…" : submitLabel}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

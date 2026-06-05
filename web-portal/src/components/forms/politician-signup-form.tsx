"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ErrorState, SuccessState } from "@/components/common/state-messages";
import { politicianSignup } from "@/lib/api/politician";
import { routes } from "@/config/routes";
import {
  politicianSignupSchema,
  territoryTypes,
  type PoliticianSignupFormValues,
} from "@/lib/validations/politician-signup";

export function PoliticianSignupForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const form = useForm<PoliticianSignupFormValues>({
    resolver: zodResolver(politicianSignupSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      role: "",
      organization: "",
      territoryType: "municipality",
      territoryLabel: "",
      officialSourceUrl: "",
    },
  });

  async function onSubmit(values: PoliticianSignupFormValues) {
    setError(null);
    setSuccess(null);
    try {
      const res = await politicianSignup({
        ...values,
        officialSourceUrl: values.officialSourceUrl || undefined,
      });
      setSuccess(res.message);
      router.push(routes.auth.politicianLogin);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Signup failed");
    }
  }

  const { register, handleSubmit, formState } = form;

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-4 pt-6">
          {error ? <ErrorState message={error} /> : null}
          {success ? <SuccessState message={success} /> : null}

          <div className="space-y-2">
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" {...register("fullName")} />
            {formState.errors.fullName ? (
              <p className="text-xs text-destructive">
                {formState.errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...register("email")} />
            {formState.errors.email ? (
              <p className="text-xs text-destructive">
                {formState.errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" {...register("password")} />
            {formState.errors.password ? (
              <p className="text-xs text-destructive">
                {formState.errors.password.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">Role held</Label>
            <Input
              id="role"
              placeholder="e.g. Mayor, MP, Councillor"
              {...register("role")}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="organization">Organization / institution</Label>
            <Input id="organization" {...register("organization")} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="territoryType">Reference territory type</Label>
            <Select id="territoryType" {...register("territoryType")}>
              {territoryTypes.map((t) => (
                <option key={t} value={t}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="territoryLabel">
              Municipality / province / region / national reference
            </Label>
            <Input
              id="territoryLabel"
              placeholder="e.g. Comune di Roma"
              {...register("territoryLabel")}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="officialSourceUrl">
              Official source URL (optional)
            </Label>
            <Input
              id="officialSourceUrl"
              type="url"
              placeholder="https://..."
              {...register("officialSourceUrl")}
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-2">
          <Button
            type="submit"
            className="w-full"
            disabled={formState.isSubmitting}
          >
            {formState.isSubmitting ? "Submitting…" : "Register"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Participation fee applies after registration — see payment step.
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}

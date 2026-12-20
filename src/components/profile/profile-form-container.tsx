"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BasicCredentialsSection } from "./basic-credentials-section";
import { ExtraIdentifiersSection } from "./extra-identifiers-section";
import { AutofillReadinessGauge } from "./autofill-readiness-gauge";
import { LiveCoverPreview } from "./live-cover-preview";
import { saveStudentProfileAction } from "@/actions/profile";
import {
  calculateProfileCompletion,
  type ProfileFormValues,
} from "@/lib/validations/profile";
import { Check, AlertCircle } from "lucide-react";

interface ProfileFormContainerProps {
  initialValues: ProfileFormValues;
  uniqueUserId?: string;
}

export function ProfileFormContainer({
  initialValues,
  uniqueUserId: initialUniqueUserId,
}: ProfileFormContainerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [values, setValues] = useState<ProfileFormValues>(initialValues);
  const [uniqueUserId, setUniqueUserId] = useState<string>(initialUniqueUserId || "");
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const completionPercentage = calculateProfileCompletion(values);

  const handleFieldChange = (field: keyof ProfileFormValues, val: string) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    if (notification) setNotification(null);
  };

  const handleSave = (redirectAfter: boolean) => {
    setNotification(null);
    startTransition(async () => {
      const result = await saveStudentProfileAction(values);
      if (result.success) {
        if (result.uniqueUserId) {
          setUniqueUserId(result.uniqueUserId);
        }
        setNotification({
          type: "success",
          message: "Profile saved successfully.",
        });
        if (redirectAfter) {
          router.push("/dashboard");
          router.refresh();
        }
      } else {
        setNotification({
          type: "error",
          message: result.error || "Could not save profile right now.",
        });
      }
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 space-y-6 min-w-0">
        {notification && (
          <div
            className={`p-4 rounded-xl text-sm flex items-center gap-3 border ${
              notification.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-red-50 text-red-800 border-red-200"
            }`}
          >
            {notification.type === "success" ? (
              <Check className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
        )}

        <BasicCredentialsSection
          values={values}
          onChange={handleFieldChange}
          uniqueUserId={uniqueUserId}
        />

        <ExtraIdentifiersSection
          values={values}
          onChange={handleFieldChange}
        />

        <AutofillReadinessGauge
          percentage={completionPercentage}
          isSaving={isPending}
          onSave={handleSave}
        />
      </div>

      <div className="lg:col-span-5 min-w-0">
        <LiveCoverPreview values={values} uniqueUserId={uniqueUserId} />
      </div>
    </div>
  );
}
